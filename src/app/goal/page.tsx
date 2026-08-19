import type { ReactNode } from "react";
import { adjustPlanAction, generatePlanAction } from "@/actions/planner";
import { saveGoal } from "@/actions/goals";
import { daysBetween, formatLongDate, localDate } from "@/lib/dates";
import { getActiveGoal, getAllPlannedSessions, getLatestPlannerRun } from "@/lib/queries";
import { PRIORITIES, SPORTS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function GoalPage() {
  const goal = getActiveGoal();
  const planned = getAllPlannedSessions();
  const lastRun = getLatestPlannerRun();
  const hasFuture = planned.some((session) => session.scheduledDate >= localDate());

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Goal</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">What are you training for?</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Writes a goal the planner can turn into a week-by-week schedule. The plan is stored next to real
          activities. It is not regenerated every morning.
        </p>
      </div>

      {goal ? (
        <section className="rounded-xl border border-line bg-bg-elev p-5">
          <p className="text-xs uppercase tracking-wide text-ember">Active · example</p>
          <h2 className="mt-2 text-2xl font-medium">{goal.eventName}</h2>
          <p className="mt-1 text-sm text-muted">
            {goal.sport} · {goal.priority} · {formatLongDate(goal.eventDate)} ·{" "}
            {daysBetween(localDate(), goal.eventDate)} days
          </p>
        </section>
      ) : null}

      <form action={saveGoal} className="space-y-4 rounded-xl border border-line bg-bg-elev p-5">
        <input type="hidden" name="id" defaultValue={goal?.id ?? "goal_active"} />
        <Field label="Event">
          <input
            name="eventName"
            required
            defaultValue={goal?.eventName ?? ""}
            placeholder="Coastal Half Marathon"
            className="input"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Sport">
            <select name="sport" defaultValue={goal?.sport ?? "run"} className="input">
              {SPORTS.map((sport) => (
                <option key={sport} value={sport}>
                  {sport}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Event date">
            <input type="date" name="eventDate" required defaultValue={goal?.eventDate ?? ""} className="input" />
          </Field>
          <Field label="Priority">
            <select name="priority" defaultValue={goal?.priority ?? "A"} className="input">
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="What does good look like?">
          <textarea
            name="targetDescription"
            rows={3}
            defaultValue={goal?.targetDescription ?? ""}
            className="input"
          />
        </Field>
        <Field label="Weekly hours target (optional)">
          <input
            name="weeklyHoursTarget"
            type="number"
            step="0.5"
            defaultValue={goal?.weeklyHoursTarget ?? ""}
            className="input"
          />
        </Field>
        <Field label="Notes">
          <textarea name="notes" rows={2} defaultValue={goal?.notes ?? ""} className="input" />
        </Field>
        <button type="submit" className="rounded-full bg-ember px-5 py-2 text-sm font-medium text-bg">
          Save goal
        </button>
      </form>

      <section className="space-y-3 rounded-xl border border-line bg-bg-elev p-5">
        <h2 className="text-lg font-medium">Planner</h2>
        <p className="text-sm leading-6 text-muted">
          v1 steers from: this goal, last ~3 weeks of load, this morning’s recovery, next 7 days of calendar
          and weather. Simple rules, written on each session.
        </p>
        {lastRun ? (
          <p className="text-sm text-muted">
            Last run: {lastRun.kind} — {lastRun.reason}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <form action={generatePlanAction}>
            <button
              type="submit"
              disabled={hasFuture}
              className="rounded-full border border-line px-4 py-2 text-sm disabled:opacity-40"
            >
              Generate initial block
            </button>
          </form>
          <form action={adjustPlanAction}>
            <button type="submit" className="rounded-full border border-ember/50 px-4 py-2 text-sm text-ember">
              Adjust from adherence + recovery
            </button>
          </form>
        </div>
        {hasFuture ? (
          <p className="text-xs text-muted">
            A plan already exists. Adjustments rewrite upcoming sessions only.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted">{label}</span>
      <div className="[&_.input]:w-full [&_.input]:rounded-lg [&_.input]:border [&_.input]:border-line [&_.input]:bg-bg [&_.input]:px-3 [&_.input]:py-2 [&_.input]:text-ink">
        {children}
      </div>
    </label>
  );
}
