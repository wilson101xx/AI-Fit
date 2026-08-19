import { addDays, daysBetween, isoWeekday, localDate, startOfWeekMonday, weeksUntil } from "./dates";
import { heatIndexC, heatLabel } from "./heat";
import { HARD_SESSION_TYPES, type SessionType, type Sport } from "./types";

export type PlannerGoal = {
  id: string;
  sport: Sport | string;
  eventName: string;
  eventDate: string;
  priority: string;
  weeklyHoursTarget?: number | null;
};

export type RecoverySnapshot = {
  date: string;
  readinessScore?: number | null;
  hrvMs?: number | null;
  restingHr?: number | null;
  sleepHours?: number | null;
};

export type CalendarBlock = {
  date: string;
  title: string;
  kind: string;
};

export type ForecastDay = {
  date: string;
  tempC?: number | null;
  humidityPct?: number | null;
  heatIndexC?: number | null;
  summary?: string | null;
};

export type ExistingSession = {
  id: string;
  scheduledDate: string;
  sessionType: string;
  status: string;
  title: string;
};

export type PlannedDraft = {
  goalId: string;
  weekNumber: number;
  scheduledDate: string;
  sport: string;
  sessionType: SessionType;
  title: string;
  description: string;
  targetDurationMin: number | null;
  targetDistanceM: number | null;
  targetLoad: number | null;
  rationale: string;
  status: "planned";
  weatherOutlook: string | null;
};

export type PlannerInputs = {
  goal: PlannerGoal;
  recentWeeklyLoads: number[];
  recovery: RecoverySnapshot | null;
  calendar: CalendarBlock[];
  forecast: ForecastDay[];
  today?: string;
};

const RUN_TEMPLATE: { dow: number; type: SessionType; title: string; loadFrac: number }[] = [
  { dow: 1, type: "easy", title: "Easy aerobic", loadFrac: 0.12 },
  { dow: 2, type: "intervals", title: "Intervals / VO2", loadFrac: 0.18 },
  { dow: 3, type: "easy", title: "Easy + strides", loadFrac: 0.1 },
  { dow: 4, type: "tempo", title: "Tempo / threshold", loadFrac: 0.16 },
  { dow: 5, type: "rest", title: "Rest or walk", loadFrac: 0 },
  { dow: 6, type: "long", title: "Long run", loadFrac: 0.28 },
  { dow: 7, type: "recovery", title: "Recovery jog or spin", loadFrac: 0.08 },
];

const RIDE_TEMPLATE: { dow: number; type: SessionType; title: string; loadFrac: number }[] = [
  { dow: 1, type: "easy", title: "Endurance spin", loadFrac: 0.14 },
  { dow: 2, type: "intervals", title: "Bike intervals", loadFrac: 0.18 },
  { dow: 3, type: "strength", title: "Strength", loadFrac: 0.1 },
  { dow: 4, type: "tempo", title: "Sweet spot / tempo", loadFrac: 0.16 },
  { dow: 5, type: "rest", title: "Rest", loadFrac: 0 },
  { dow: 6, type: "long", title: "Long ride", loadFrac: 0.3 },
  { dow: 7, type: "recovery", title: "Recovery spin", loadFrac: 0.08 },
];

export function mean(values: number[]): number {
  if (values.length === 0) return 80;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function generateInitialPlan(input: PlannerInputs): PlannedDraft[] {
  const today = input.today ?? localDate();
  const weekStart = startOfWeekMonday(today);
  const weeksOut = Math.min(8, weeksUntil(weekStart, input.goal.eventDate));
  const baseline = Math.max(60, mean(input.recentWeeklyLoads));
  const template = input.goal.sport === "ride" ? RIDE_TEMPLATE : RUN_TEMPLATE;
  const blocked = new Set(
    input.calendar.filter((block) => block.kind === "unavailable" || block.kind === "travel").map((b) => b.date),
  );

  const drafts: PlannedDraft[] = [];

  for (let week = 1; week <= weeksOut; week += 1) {
    const cutback = week % 4 === 0;
    const progress = 1 + Math.min(0.24, (week - 1) * 0.06);
    const weekLoad = Math.round(baseline * (cutback ? 0.82 : progress));
    const weekStartDate = addDays(weekStart, (week - 1) * 7);

    for (const slot of template) {
      const date = addDays(weekStartDate, slot.dow - 1);
      if (daysBetween(date, input.goal.eventDate) < 0) continue;

      const forecast = input.forecast.find((day) => day.date === date);
      const hi =
        forecast?.heatIndexC ??
        (forecast?.tempC != null && forecast?.humidityPct != null
          ? heatIndexC(forecast.tempC, forecast.humidityPct)
          : null);

      let sessionType = slot.type;
      let title = slot.title;
      let loadFrac = slot.loadFrac;
      const reasons: string[] = [];

      if (week === 1 && input.recovery && (input.recovery.readinessScore ?? 70) < 55 && HARD_SESSION_TYPES.includes(sessionType)) {
        sessionType = "easy";
        title = "Easy (readiness rewrite)";
        loadFrac = 0.1;
        reasons.push(`This morning's readiness was ${input.recovery.readinessScore}. First hard day became easy.`);
      }

      if (blocked.has(date) && sessionType !== "rest") {
        sessionType = "rest";
        title = "Moved to rest — calendar block";
        loadFrac = 0;
        const block = input.calendar.find((item) => item.date === date);
        reasons.push(`Calendar: ${block?.title ?? "unavailable"}. Session not forced onto a blocked day.`);
      }

      let weatherOutlook: string | null = null;
      if (hi != null && forecast) {
        weatherOutlook = `${heatLabel(hi)} · ${Math.round(forecast.tempC ?? hi)}°C${forecast.humidityPct != null ? `, ${Math.round(forecast.humidityPct)}% RH` : ""}`;
        if (hi >= 32 && HARD_SESSION_TYPES.includes(sessionType)) {
          reasons.push(`Forecast heat index ~${Math.round(hi)}°C. Session stays; expect slower splits — this is heat work, not a miss.`);
        } else if (hi >= 32 && sessionType === "easy") {
          reasons.push("Hot day. Keep it easy and count the heat toward effort.");
        }
      }

      reasons.push(
        `Week ${week}/${weeksOut} toward ${input.goal.eventName} (${input.goal.priority} priority). Target week load ${weekLoad} from last-3-week average ${Math.round(baseline)}.`,
      );
      if (cutback) reasons.push("Cutback week (~82% volume).");

      const targetLoad = loadFrac === 0 ? 0 : Math.round(weekLoad * loadFrac);
      const durationMin =
        sessionType === "rest" ? null : sessionType === "long" ? 70 + week * 8 : sessionType === "intervals" ? 50 : 45;
      const distanceM =
        input.goal.sport === "run" && durationMin
          ? Math.round((durationMin / 60) * (sessionType === "long" ? 10500 : 9000))
          : null;

      drafts.push({
        goalId: input.goal.id,
        weekNumber: week,
        scheduledDate: date,
        sport: sessionType === "strength" ? "strength" : input.goal.sport,
        sessionType,
        title,
        description: describeSession(sessionType, input.goal.sport, week, weeksOut),
        targetDurationMin: durationMin,
        targetDistanceM: distanceM,
        targetLoad,
        rationale: reasons.join(" "),
        status: "planned",
        weatherOutlook,
      });
    }
  }

  return drafts;
}

export type Adjustment = {
  sessionDate: string;
  title: string;
  sessionType: SessionType;
  rationale: string;
  weatherOutlook?: string | null;
  targetLoad?: number;
};

export function planAdjustments(
  input: PlannerInputs & { existing: ExistingSession[]; adherenceRate: number },
): Adjustment[] {
  const today = input.today ?? localDate();
  const horizon = addDays(today, 7);
  const upcoming = input.existing
    .filter((session) => session.scheduledDate >= today && session.scheduledDate <= horizon && session.status === "planned")
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  const adjustments: Adjustment[] = [];
  const readiness = input.recovery?.readinessScore ?? 70;
  let rewroteHard = false;

  for (const session of upcoming) {
    const notes: string[] = [];
    let nextType = session.sessionType as SessionType;
    let title = session.title;
    let targetLoad: number | undefined;

    if (!rewroteHard && readiness < 60 && HARD_SESSION_TYPES.includes(nextType)) {
      nextType = "easy";
      title = "Easy (recovery adjust)";
      notes.push(`Readiness ${readiness} this morning. Kept the plan; next hard session became easy.`);
      rewroteHard = true;
    }

    if (input.adherenceRate < 0.5 && HARD_SESSION_TYPES.includes(nextType) && isoWeekday(session.scheduledDate) >= isoWeekday(today)) {
      nextType = nextType === "long" ? "easy" : "easy";
      title = "Easy (adherence adjust)";
      notes.push(`Last week adherence was ${Math.round(input.adherenceRate * 100)}%. Trimmed load instead of rewriting the block.`);
      targetLoad = 20;
    }

    const forecast = input.forecast.find((day) => day.date === session.scheduledDate);
    const hi =
      forecast?.heatIndexC ??
      (forecast?.tempC != null && forecast.humidityPct != null
        ? heatIndexC(forecast.tempC, forecast.humidityPct)
        : null);
    let weatherOutlook: string | null | undefined;
    if (hi != null && forecast) {
      weatherOutlook = `${heatLabel(hi)} · ${Math.round(forecast.tempC ?? hi)}°C`;
      if (hi >= 32) {
        notes.push("Hot forecast stays on the calendar. Score the session for conditions, do not cancel from the dashboard.");
      }
    }

    if (notes.length > 0) {
      adjustments.push({
        sessionDate: session.scheduledDate,
        title,
        sessionType: nextType,
        rationale: notes.join(" "),
        weatherOutlook,
        targetLoad,
      });
    }
  }

  return adjustments;
}

function describeSession(type: SessionType, sport: string, week: number, weeksOut: number): string {
  const phase = week / weeksOut < 0.5 ? "base" : week / weeksOut < 0.8 ? "build" : "sharpen";
  switch (type) {
    case "intervals":
      return sport === "ride"
        ? `${phase}: 5×4 min hard / 3 min easy. Controlled, not a hero day.`
        : `${phase}: 6×3 min at 5k effort, jog recoveries.`;
    case "tempo":
      return `${phase}: 20–30 min continuous at comfortably hard.`;
    case "long":
      return `${phase}: aerobic long ${sport}. Fuel it. Finish able to talk.`;
    case "strength":
      return "Full-body strength, 40–50 min. Leave two reps in the tank.";
    case "recovery":
      return "Very easy. Legs only. If it feels like training, back off.";
    case "rest":
      return "No structured work. Sleep and food are the session.";
    default:
      return `Easy ${sport}. Nasal breathing / zone 2.`;
  }
}
