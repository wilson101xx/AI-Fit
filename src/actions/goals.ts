"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "../db";
import { goals } from "../db/schema";
import { nowIso } from "../lib/dates";

export async function saveGoal(formData: FormData) {
  const db = getDb();
  const id = String(formData.get("id") || "goal_active");
  const payload = {
    sport: String(formData.get("sport") || "run"),
    eventName: String(formData.get("eventName") || "").trim(),
    eventDate: String(formData.get("eventDate") || ""),
    priority: String(formData.get("priority") || "A"),
    targetDescription: String(formData.get("targetDescription") || "").trim() || null,
    weeklyHoursTarget: formData.get("weeklyHoursTarget")
      ? Number(formData.get("weeklyHoursTarget"))
      : null,
    notes: String(formData.get("notes") || "").trim() || null,
    status: "active" as const,
    updatedAt: nowIso(),
  };

  if (!payload.eventName || !payload.eventDate) {
    throw new Error("Event name and date are required.");
  }

  const existing = db.select().from(goals).where(eq(goals.id, id)).all()[0];
  if (existing) {
    db.update(goals).set(payload).where(eq(goals.id, id)).run();
  } else {
    db.update(goals).set({ status: "paused", updatedAt: nowIso() }).run();
    db.insert(goals)
      .values({
        id,
        ...payload,
        targetTimeSec: null,
        createdAt: nowIso(),
      })
      .run();
  }

  revalidatePath("/");
  revalidatePath("/goal");
  revalidatePath("/schedule");
}
