"use server";

import { and, eq, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "../db";
import { plannedSessions, plannerRuns } from "../db/schema";
import { localDate, nowIso } from "../lib/dates";
import { generateInitialPlan, planAdjustments } from "../lib/planner";
import {
  getActiveGoal,
  getAdherenceRate,
  getAllPlannedSessions,
  getCalendarBlocks,
  getForecast,
  getMorningRecovery,
  getWeeklyLoadSnapshot,
} from "../lib/queries";

function plannerInputs() {
  const goal = getActiveGoal();
  if (!goal) throw new Error("Set a goal before planning.");
  const weeks = getWeeklyLoadSnapshot().slice(0, 3).map((week) => week.load);
  return {
    goal: {
      id: goal.id,
      sport: goal.sport,
      eventName: goal.eventName,
      eventDate: goal.eventDate,
      priority: goal.priority,
      weeklyHoursTarget: goal.weeklyHoursTarget,
    },
    recentWeeklyLoads: weeks,
    recovery: getMorningRecovery(),
    calendar: getCalendarBlocks(),
    forecast: getForecast(),
    today: localDate(),
  };
}

export async function generatePlanAction() {
  const db = getDb();
  const inputs = plannerInputs();
  const existingFuture = db
    .select()
    .from(plannedSessions)
    .where(and(eq(plannedSessions.goalId, inputs.goal.id), gte(plannedSessions.scheduledDate, localDate())))
    .all();

  if (existingFuture.length > 0) {
    return;
  }

  const drafts = generateInitialPlan(inputs);
  const createdAt = nowIso();
  db.insert(plannedSessions)
    .values(
      drafts.map((draft, index) => ({
        id: `plan_${draft.scheduledDate}_${index}_${Date.now()}`,
        ...draft,
        intensityZone: null,
        completedActivityId: null,
        createdAt,
        updatedAt: createdAt,
      })),
    )
    .run();

  db.insert(plannerRuns)
    .values({
      id: `run_${Date.now()}`,
      goalId: inputs.goal.id,
      kind: "initial",
      reason: "Initial block from goal, last ~3 weeks of load, this morning's recovery, next 7 days calendar/weather.",
      inputsJson: JSON.stringify({
        recentWeeklyLoads: inputs.recentWeeklyLoads,
        recovery: inputs.recovery?.readinessScore ?? null,
        forecastDays: inputs.forecast.length,
      }),
      createdAt,
    })
    .run();

  revalidatePath("/");
  revalidatePath("/schedule");
  revalidatePath("/goal");
}

export async function adjustPlanAction() {
  const db = getDb();
  const inputs = plannerInputs();
  const existing = getAllPlannedSessions();
  if (existing.length === 0) {
    throw new Error("No plan to adjust. Generate an initial block first.");
  }

  const changes = planAdjustments({
    ...inputs,
    existing,
    adherenceRate: getAdherenceRate(),
  });

  const updatedAt = nowIso();
  for (const change of changes) {
    const row = existing.find((session) => session.scheduledDate === change.sessionDate && session.status === "planned");
    if (!row) continue;
    db.update(plannedSessions)
      .set({
        title: change.title,
        sessionType: change.sessionType,
        rationale: `${change.rationale} (previous: ${row.rationale ?? "—"})`,
        weatherOutlook: change.weatherOutlook ?? row.weatherOutlook,
        targetLoad: change.targetLoad ?? row.targetLoad,
        updatedAt,
      })
      .where(eq(plannedSessions.id, row.id))
      .run();
  }

  db.insert(plannerRuns)
    .values({
      id: `run_${Date.now()}`,
      goalId: inputs.goal.id,
      kind: "adjust",
      reason:
        changes.length === 0
          ? "Checked adherence + recovery. No session rewrites needed."
          : `Adjusted ${changes.length} upcoming session(s) from adherence + recovery. Did not regenerate the block.`,
      inputsJson: JSON.stringify({
        adherenceRate: getAdherenceRate(),
        recovery: inputs.recovery?.readinessScore ?? null,
        changed: changes.map((change) => change.sessionDate),
      }),
      createdAt: updatedAt,
    })
    .run();

  revalidatePath("/");
  revalidatePath("/schedule");
  revalidatePath("/goal");
}
