import { eq } from "drizzle-orm";
import { scoreEffort } from "../lib/effort";
import { addDays, atLocalTime, localDate, nowIso, startOfWeekMonday } from "../lib/dates";
import { heatIndexC } from "../lib/heat";
import { computeLoadScore } from "../lib/load";
import { generateInitialPlan } from "../lib/planner";
import type { AppDb } from "./index";
import {
  activities,
  calendarBlocks,
  connections,
  dailyRecovery,
  goals,
  plannedSessions,
  plannerRuns,
  weatherForecasts,
} from "./schema";

type NewActivity = typeof activities.$inferInsert;

const AUSTIN = { lat: 30.2672, lng: -97.7431 };

export function seedIfEmpty(db: AppDb): void {
  const existing = db.select({ id: activities.id }).from(activities).all();
  if (existing.length > 0) return;
  seedExampleData(db);
}

export function seedExampleData(db: AppDb): void {
  const today = localDate();
  const createdAt = nowIso();
  const monday = startOfWeekMonday(today);

  const activityRows = buildActivities(today);
  const scored = activityRows.map((row) => {
    const effort = scoreEffort(row, activityRows);
    return {
      ...row,
      effortScore: effort.effortScore,
      effortRead: effort.effortRead,
      rawPerformanceNote: effort.rawPerformanceNote,
    };
  });

  db.insert(activities).values(scored).run();

  const recoveryRows = Array.from({ length: 21 }, (_, index) => {
    const date = addDays(today, -20 + index);
    const readiness = date === today ? 58 : 62 + ((index * 7) % 17);
    return {
      id: `rec_${date}`,
      date,
      readinessScore: readiness,
      hrvMs: 48 + (index % 9),
      restingHr: 49 + (index % 5),
      sleepHours: 6.6 + (index % 4) * 0.3,
      sleepScore: 74 + (index % 12),
      soreness: 2 + (index % 3),
      bodyWeightKg: null,
      spo2: null,
      subjectiveFeel: readiness > 70 ? 4 : 3,
      notes: date === today ? "EXAMPLE: slightly flat this morning after yesterday's work." : null,
      source: "seed",
      isExample: true,
      createdAt,
    };
  });
  db.insert(dailyRecovery).values(recoveryRows).run();

  db.insert(goals)
    .values({
      id: "goal_coastal_half",
      sport: "run",
      eventName: "Coastal Half Marathon",
      eventDate: addDays(monday, 8 * 7),
      priority: "A",
      targetDescription: "Finish strong, even splits. Example goal for the sample athlete.",
      targetTimeSec: 1 * 3600 + 38 * 60,
      weeklyHoursTarget: 6.5,
      status: "active",
      notes: "EXAMPLE DATA. Not Adam Wilson’s race.",
      createdAt,
      updatedAt: createdAt,
    })
    .run();

  db.insert(calendarBlocks)
    .values([
      {
        id: "cal_conference",
        date: addDays(monday, 1),
        startTime: "09:00",
        endTime: "13:00",
        title: "Example: morning conference",
        kind: "unavailable",
        location: "Office",
        notes: "Planner should not force a hard session here.",
        isExample: true,
      },
      {
        id: "cal_dinner",
        date: addDays(monday, 3),
        startTime: "18:30",
        endTime: "20:30",
        title: "Example: dinner",
        kind: "event",
        location: null,
        notes: "Evening only — morning training still fine.",
        isExample: true,
      },
    ])
    .run();

  const forecast = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);
    const hot = index === 1 || index === 2;
    const tempC = hot ? 33 + index : 18 + index;
    const humidityPct = hot ? 72 : 48;
    const heat = heatIndexC(tempC, humidityPct);
    return {
      id: `wx_${date}`,
      date,
      tempC,
      humidityPct,
      windKph: hot ? 8 : 14,
      heatIndexC: heat,
      summary: hot ? "Hot and humid afternoon" : "Mild, usable for quality work",
      source: "seed",
      isExample: true,
    };
  });
  db.insert(weatherForecasts).values(forecast).run();

  db.insert(connections)
    .values([
      {
        id: "conn_strava",
        provider: "strava",
        status: "disconnected",
        athleteName: null,
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
        scopes: null,
        lastSyncAt: null,
        lastError: null,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: "conn_garmin",
        provider: "garmin",
        status: "disconnected",
        athleteName: null,
        accessToken: null,
        refreshToken: null,
        expiresAt: null,
        scopes: null,
        lastSyncAt: null,
        lastError: null,
        createdAt,
        updatedAt: createdAt,
      },
    ])
    .run();

  const weeklyLoads = [0, 1, 2].map((weeksBack) => {
    const start = addDays(monday, -7 * (weeksBack + 1));
    const end = addDays(start, 7);
    return scored
      .filter((row) => row.startedAt >= atLocalTime(start, 0, 0) && row.startedAt < atLocalTime(end, 0, 0))
      .reduce((sum, row) => sum + (row.loadScore ?? 0), 0);
  });

  const drafts = generateInitialPlan({
    goal: {
      id: "goal_coastal_half",
      sport: "run",
      eventName: "Coastal Half Marathon",
      eventDate: addDays(monday, 8 * 7),
      priority: "A",
    },
    recentWeeklyLoads: weeklyLoads,
    recovery: { date: today, readinessScore: 58 },
    calendar: [
      { date: addDays(monday, 1), title: "Example: morning conference", kind: "unavailable" },
    ],
    forecast,
    today,
  });

  db.insert(plannedSessions)
    .values(
      drafts.map((draft, index) => ({
        id: `plan_${draft.scheduledDate}_${index}`,
        ...draft,
        intensityZone: null,
        completedActivityId: null,
        createdAt,
        updatedAt: createdAt,
      })),
    )
    .run();

  for (const activity of scored) {
    const date = localDate(new Date(activity.startedAt));
    if (date > today) continue;
    const match = db
      .select()
      .from(plannedSessions)
      .where(eq(plannedSessions.scheduledDate, date))
      .all()
      .find((session) => session.sport === activity.sport || session.sessionType === "recovery");
    if (!match || match.status === "done") continue;
    db.update(plannedSessions)
      .set({
        status: "done",
        completedActivityId: activity.id,
        updatedAt: createdAt,
      })
      .where(eq(plannedSessions.id, match.id))
      .run();
  }

  db.insert(plannerRuns)
    .values({
      id: "run_initial_seed",
      goalId: "goal_coastal_half",
      kind: "initial",
      reason: "Seeded example plan from goal + last 3 weeks of example load. Not regenerated daily.",
      inputsJson: JSON.stringify({
        example: true,
        recentWeeklyLoads: weeklyLoads,
        recovery: 58,
        note: "EXAMPLE DATA — sample athlete, not Adam Wilson",
      }),
      createdAt,
    })
    .run();
}

function buildActivities(today: string): NewActivity[] {
  const rows: Omit<NewActivity, "loadScore" | "effortScore" | "effortRead" | "rawPerformanceNote">[] = [
    sampleRun("act_hot_run", addDays(today, -12), {
      name: "August heat slog",
      distanceM: 8050,
      durationSec: 46 * 60 + 22,
      avgHr: 172,
      maxHr: 181,
      tempC: 33,
      humidityPct: 74,
      windKph: 7,
      weatherSummary: "Oppressive humidity, little shade",
      notes: "EXAMPLE. Slow on the clock. Keep this next to the cool 8k.",
    }),
    sampleRun("act_cool_run", addDays(today, -5), {
      name: "Cool morning 8k",
      distanceM: 8120,
      durationSec: 42 * 60 + 38,
      avgHr: 156,
      maxHr: 168,
      tempC: 12,
      humidityPct: 52,
      windKph: 11,
      weatherSummary: "Crisp, dry, easy breathing",
      notes: "EXAMPLE. Same-ish distance as the heat slog, honest comparison.",
    }),
    sampleRun("act_easy_w3c", addDays(today, -20), {
      name: "Easy miles",
      distanceM: 8000,
      durationSec: 44 * 60,
      avgHr: 140,
      maxHr: 150,
      tempC: 18,
      humidityPct: 47,
      windKph: 8,
      weatherSummary: "Mild",
    }),
    sampleRide("act_ride_w3b", addDays(today, -19), {
      name: "Commute loop",
      distanceM: 24000,
      durationSec: 54 * 60,
      avgHr: 126,
      avgPowerW: 160,
      tempC: 19,
      humidityPct: 42,
      windKph: 12,
    }),
    sampleRun("act_easy_w3", addDays(today, -18), {
      name: "Easy neighborhood loop",
      distanceM: 7200,
      durationSec: 39 * 60,
      avgHr: 141,
      maxHr: 152,
      tempC: 16,
      humidityPct: 50,
      windKph: 9,
      weatherSummary: "Mild",
    }),
    sampleRun("act_tempo_w3", addDays(today, -16), {
      name: "Tempo 6k",
      distanceM: 10000,
      durationSec: 48 * 60,
      avgHr: 168,
      maxHr: 176,
      tempC: 15,
      humidityPct: 46,
      windKph: 12,
      weatherSummary: "Cool",
    }),
    sampleRun("act_long_w3", addDays(today, -15), {
      name: "Weekend long",
      distanceM: 14000,
      durationSec: 76 * 60,
      avgHr: 151,
      maxHr: 164,
      tempC: 14,
      humidityPct: 55,
      windKph: 10,
      weatherSummary: "Overcast",
    }),
    sampleRide("act_ride_w3", addDays(today, -14), {
      name: "Easy spin",
      distanceM: 28000,
      durationSec: 62 * 60,
      avgHr: 128,
      avgPowerW: 168,
      tempC: 17,
      humidityPct: 44,
      windKph: 16,
    }),
    sampleRun("act_intervals_w2", addDays(today, -11), {
      name: "Track intervals",
      distanceM: 9000,
      durationSec: 50 * 60,
      avgHr: 171,
      maxHr: 184,
      tempC: 21,
      humidityPct: 48,
      windKph: 8,
      weatherSummary: "Warm but not grim",
    }),
    sampleRide("act_ride_w2", addDays(today, -9), {
      name: "Endurance ride",
      distanceM: 42000,
      durationSec: 88 * 60,
      avgHr: 134,
      avgPowerW: 182,
      tempC: 24,
      humidityPct: 40,
      windKph: 18,
    }),
    sampleStrength("act_strength_w2", addDays(today, -8), {
      name: "Full-body strength",
      durationSec: 48 * 60,
    }),
    sampleRun("act_long_w2", addDays(today, -8), {
      name: "Hilly long run",
      distanceM: 15000,
      durationSec: 84 * 60,
      avgHr: 154,
      maxHr: 170,
      tempC: 19,
      humidityPct: 61,
      windKph: 9,
      weatherSummary: "Warming up late",
    }),
    sampleRun("act_tempo_w1", addDays(today, -4), {
      name: "Threshold 25",
      distanceM: 11000,
      durationSec: 54 * 60,
      avgHr: 166,
      maxHr: 175,
      tempC: 14,
      humidityPct: 49,
      windKph: 10,
      weatherSummary: "Cool",
    }),
    sampleRun("act_long_w1", addDays(today, -3), {
      name: "Progressive long",
      distanceM: 16000,
      durationSec: 86 * 60,
      avgHr: 153,
      maxHr: 168,
      tempC: 13,
      humidityPct: 57,
      windKph: 8,
      weatherSummary: "Cool and grey",
    }),
    sampleRun("act_monday", addDays(today, -2), {
      name: "Easy shakeout",
      distanceM: 6800,
      durationSec: 37 * 60,
      avgHr: 138,
      maxHr: 149,
      tempC: 17,
      humidityPct: 54,
      windKph: 6,
      weatherSummary: "Mild morning",
    }),
  ];

  return rows.map((row) => {
    const pace =
      row.distanceM && row.distanceM > 0 ? row.durationSec / (row.distanceM / 1000) : null;
    const loadScore = computeLoadScore({
      durationSec: row.durationSec,
      avgHr: row.avgHr,
      avgPowerW: row.avgPowerW,
      sport: row.sport,
    });
    return {
      ...row,
      avgPaceSecPerKm: pace,
      loadScore,
      effortScore: null,
      effortRead: null,
      rawPerformanceNote: null,
    };
  });
}

function sampleRun(
  id: string,
  date: string,
  extra: {
    name: string;
    distanceM: number;
    durationSec: number;
    avgHr: number;
    maxHr?: number;
    tempC: number;
    humidityPct: number;
    windKph: number;
    weatherSummary?: string;
    notes?: string;
  },
): Omit<NewActivity, "loadScore" | "effortScore" | "effortRead" | "rawPerformanceNote" | "avgPaceSecPerKm"> {
  const heat = heatIndexC(extra.tempC, extra.humidityPct);
  const createdAt = nowIso();
  return {
    id,
    source: "seed",
    sourceId: id,
    sport: "run",
    name: extra.name,
    startedAt: atLocalTime(date, 6, 35),
    durationSec: extra.durationSec,
    distanceM: extra.distanceM,
    elevationGainM: 48,
    avgPowerW: null,
    normalizedPowerW: null,
    avgHr: extra.avgHr,
    maxHr: extra.maxHr ?? extra.avgHr + 12,
    cadence: 172,
    calories: Math.round(extra.durationSec / 6),
    rpe: extra.tempC >= 30 ? 8 : 6,
    startLat: AUSTIN.lat,
    startLng: AUSTIN.lng,
    tempC: extra.tempC,
    humidityPct: extra.humidityPct,
    windKph: extra.windKph,
    heatIndexC: heat,
    weatherSummary: extra.weatherSummary ?? null,
    weatherSource: "seed",
    notes: extra.notes ?? "EXAMPLE DATA",
    isExample: true,
    createdAt,
    updatedAt: createdAt,
  };
}

function sampleRide(
  id: string,
  date: string,
  extra: {
    name: string;
    distanceM: number;
    durationSec: number;
    avgHr: number;
    avgPowerW: number;
    tempC: number;
    humidityPct: number;
    windKph: number;
  },
): Omit<NewActivity, "loadScore" | "effortScore" | "effortRead" | "rawPerformanceNote" | "avgPaceSecPerKm"> {
  const heat = heatIndexC(extra.tempC, extra.humidityPct);
  const createdAt = nowIso();
  return {
    id,
    source: "seed",
    sourceId: id,
    sport: "ride",
    name: extra.name,
    startedAt: atLocalTime(date, 7, 10),
    durationSec: extra.durationSec,
    distanceM: extra.distanceM,
    elevationGainM: 220,
    avgPowerW: extra.avgPowerW,
    normalizedPowerW: extra.avgPowerW + 8,
    avgHr: extra.avgHr,
    maxHr: extra.avgHr + 18,
    cadence: 86,
    calories: Math.round(extra.durationSec / 5),
    rpe: 5,
    startLat: AUSTIN.lat,
    startLng: AUSTIN.lng,
    tempC: extra.tempC,
    humidityPct: extra.humidityPct,
    windKph: extra.windKph,
    heatIndexC: heat,
    weatherSummary: "EXAMPLE ride weather",
    weatherSource: "seed",
    notes: "EXAMPLE DATA",
    isExample: true,
    createdAt,
    updatedAt: createdAt,
  };
}

function sampleStrength(
  id: string,
  date: string,
  extra: { name: string; durationSec: number },
): Omit<NewActivity, "loadScore" | "effortScore" | "effortRead" | "rawPerformanceNote" | "avgPaceSecPerKm"> {
  const createdAt = nowIso();
  return {
    id,
    source: "seed",
    sourceId: id,
    sport: "strength",
    name: extra.name,
    startedAt: atLocalTime(date, 17, 30),
    durationSec: extra.durationSec,
    distanceM: null,
    elevationGainM: null,
    avgPowerW: null,
    normalizedPowerW: null,
    avgHr: 118,
    maxHr: 142,
    cadence: null,
    calories: 280,
    rpe: 7,
    startLat: null,
    startLng: null,
    tempC: 22,
    humidityPct: 40,
    windKph: 0,
    heatIndexC: 21,
    weatherSummary: "Indoor",
    weatherSource: "seed",
    notes: "EXAMPLE DATA",
    isExample: true,
    createdAt,
    updatedAt: createdAt,
  };
}
