"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "../db";
import { activities } from "../db/schema";
import { getWeatherProvider } from "../integrations/weather";
import { nowIso } from "../lib/dates";
import { scoreEffort } from "../lib/effort";

export async function fetchActivityWeather(activityId: string) {
  const db = getDb();
  const activity = db.select().from(activities).where(eq(activities.id, activityId)).all()[0];
  if (!activity) throw new Error("Activity not found.");
  if (activity.startLat == null || activity.startLng == null) {
    throw new Error("No GPS start point stored on this activity.");
  }

  const conditions = await getWeatherProvider().getConditions({
    lat: activity.startLat,
    lng: activity.startLng,
    startedAt: activity.startedAt,
  });

  const others = db.select().from(activities).all();
  const next = {
    ...activity,
    tempC: conditions.tempC,
    humidityPct: conditions.humidityPct,
    windKph: conditions.windKph,
    heatIndexC: conditions.heatIndexC,
    weatherSummary: conditions.summary,
    weatherSource: conditions.source,
  };
  const effort = scoreEffort(next, others);

  db.update(activities)
    .set({
      tempC: conditions.tempC,
      humidityPct: conditions.humidityPct,
      windKph: conditions.windKph,
      heatIndexC: conditions.heatIndexC,
      weatherSummary: conditions.summary,
      weatherSource: conditions.source,
      effortScore: effort.effortScore,
      effortRead: effort.effortRead,
      rawPerformanceNote: effort.rawPerformanceNote,
      updatedAt: nowIso(),
    })
    .where(eq(activities.id, activityId))
    .run();

  revalidatePath(`/activities/${activityId}`);
  revalidatePath("/");
}
