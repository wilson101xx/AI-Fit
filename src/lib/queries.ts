import { and, desc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "../db";
import {
  activities,
  calendarBlocks,
  connections,
  dailyRecovery,
  goals,
  plannedSessions,
  plannerRuns,
  weatherForecasts,
  type Activity,
} from "../db/schema";
import { addDays, localDate, startOfWeekMonday } from "./dates";
import { findSimilarPeer } from "./effort";

export function getActiveGoal() {
  const db = getDb();
  return (
    db.select().from(goals).where(eq(goals.status, "active")).all()[0] ??
    db.select().from(goals).orderBy(desc(goals.createdAt)).all()[0] ??
    null
  );
}

export function getRecentActivities(limit = 12): Activity[] {
  return getDb().select().from(activities).orderBy(desc(activities.startedAt)).limit(limit).all();
}

export function getActivity(id: string): Activity | undefined {
  return getDb().select().from(activities).where(eq(activities.id, id)).all()[0];
}

export function getActivityPeer(activity: Activity): Activity | null {
  const others = getDb().select().from(activities).all();
  const peer = findSimilarPeer(activity, others);
  if (!peer) return null;
  return others.find((row) => row.id === peer.id) ?? null;
}

export function getMorningRecovery() {
  const today = localDate();
  return getDb().select().from(dailyRecovery).where(eq(dailyRecovery.date, today)).all()[0] ?? null;
}

export function getRecoveryHistory(days = 14) {
  const start = addDays(localDate(), -days + 1);
  return getDb()
    .select()
    .from(dailyRecovery)
    .where(gte(dailyRecovery.date, start))
    .orderBy(dailyRecovery.date)
    .all();
}

export function getWeekSessions(weekStart = startOfWeekMonday(localDate())) {
  const weekEnd = addDays(weekStart, 6);
  return getDb()
    .select()
    .from(plannedSessions)
    .where(and(gte(plannedSessions.scheduledDate, weekStart), lte(plannedSessions.scheduledDate, weekEnd)))
    .orderBy(plannedSessions.scheduledDate)
    .all();
}

export function getUpcomingSessions(days = 21) {
  const today = localDate();
  return getDb()
    .select()
    .from(plannedSessions)
    .where(and(gte(plannedSessions.scheduledDate, today), lte(plannedSessions.scheduledDate, addDays(today, days))))
    .orderBy(plannedSessions.scheduledDate)
    .all();
}

export function getAllPlannedSessions() {
  return getDb().select().from(plannedSessions).orderBy(plannedSessions.scheduledDate).all();
}

export function getCalendarBlocks() {
  return getDb().select().from(calendarBlocks).orderBy(calendarBlocks.date).all();
}

export function getForecast() {
  return getDb().select().from(weatherForecasts).orderBy(weatherForecasts.date).all();
}

export function getConnections() {
  return getDb().select().from(connections).all();
}

export function getLatestPlannerRun() {
  return getDb().select().from(plannerRuns).orderBy(desc(plannerRuns.createdAt)).all()[0] ?? null;
}

export function getWeeklyLoadSnapshot() {
  const monday = startOfWeekMonday(localDate());
  const all = getDb().select().from(activities).all();
  const weeks = [3, 2, 1, 0].map((back) => {
    const start = addDays(monday, -7 * back);
    const end = addDays(start, 7);
    const rows = all.filter((row) => {
      const date = localDate(new Date(row.startedAt));
      return date >= start && date < end;
    });
    return {
      start,
      label: back === 0 ? "This week" : back === 1 ? "Last week" : `${back} weeks ago`,
      load: rows.reduce((sum, row) => sum + (row.loadScore ?? 0), 0),
      count: rows.length,
    };
  });
  return weeks;
}

export function getAdherenceRate(): number {
  const monday = startOfWeekMonday(localDate());
  const lastStart = addDays(monday, -7);
  const lastEnd = addDays(lastStart, 6);
  const rows = getDb()
    .select()
    .from(plannedSessions)
    .where(and(gte(plannedSessions.scheduledDate, lastStart), lte(plannedSessions.scheduledDate, lastEnd)))
    .all()
    .filter((row) => row.sessionType !== "rest");
  if (rows.length === 0) return 1;
  const done = rows.filter((row) => row.status === "done").length;
  return done / rows.length;
}
