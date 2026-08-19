import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const activities = sqliteTable("activities", {
  id: text("id").primaryKey(),
  source: text("source").notNull(),
  sourceId: text("source_id"),
  sport: text("sport").notNull(),
  name: text("name").notNull(),
  startedAt: text("started_at").notNull(),
  durationSec: integer("duration_sec").notNull(),
  distanceM: real("distance_m"),
  elevationGainM: real("elevation_gain_m"),
  avgPaceSecPerKm: real("avg_pace_sec_per_km"),
  avgPowerW: real("avg_power_w"),
  normalizedPowerW: real("normalized_power_w"),
  avgHr: integer("avg_hr"),
  maxHr: integer("max_hr"),
  cadence: integer("cadence"),
  calories: integer("calories"),
  rpe: integer("rpe"),
  startLat: real("start_lat"),
  startLng: real("start_lng"),
  tempC: real("temp_c"),
  humidityPct: real("humidity_pct"),
  windKph: real("wind_kph"),
  heatIndexC: real("heat_index_c"),
  weatherSummary: text("weather_summary"),
  weatherSource: text("weather_source"),
  loadScore: real("load_score"),
  effortScore: real("effort_score"),
  effortRead: text("effort_read"),
  rawPerformanceNote: text("raw_performance_note"),
  notes: text("notes"),
  isExample: integer("is_example", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const dailyRecovery = sqliteTable("daily_recovery", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  readinessScore: integer("readiness_score"),
  hrvMs: real("hrv_ms"),
  restingHr: integer("resting_hr"),
  sleepHours: real("sleep_hours"),
  sleepScore: integer("sleep_score"),
  soreness: integer("soreness"),
  bodyWeightKg: real("body_weight_kg"),
  spo2: real("spo2"),
  subjectiveFeel: integer("subjective_feel"),
  notes: text("notes"),
  source: text("source").notNull(),
  isExample: integer("is_example", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
});

export const goals = sqliteTable("goals", {
  id: text("id").primaryKey(),
  sport: text("sport").notNull(),
  eventName: text("event_name").notNull(),
  eventDate: text("event_date").notNull(),
  priority: text("priority").notNull(),
  targetDescription: text("target_description"),
  targetTimeSec: integer("target_time_sec"),
  weeklyHoursTarget: real("weekly_hours_target"),
  status: text("status").notNull().default("active"),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const plannedSessions = sqliteTable("planned_sessions", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull(),
  weekNumber: integer("week_number").notNull(),
  scheduledDate: text("scheduled_date").notNull(),
  sport: text("sport").notNull(),
  sessionType: text("session_type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  targetDurationMin: integer("target_duration_min"),
  targetDistanceM: real("target_distance_m"),
  targetLoad: real("target_load"),
  intensityZone: text("intensity_zone"),
  rationale: text("rationale"),
  status: text("status").notNull().default("planned"),
  completedActivityId: text("completed_activity_id"),
  weatherOutlook: text("weather_outlook"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const calendarBlocks = sqliteTable("calendar_blocks", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  startTime: text("start_time"),
  endTime: text("end_time"),
  title: text("title").notNull(),
  kind: text("kind").notNull(),
  location: text("location"),
  notes: text("notes"),
  isExample: integer("is_example", { mode: "boolean" }).notNull().default(true),
});

export const connections = sqliteTable("connections", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(),
  status: text("status").notNull().default("disconnected"),
  athleteName: text("athlete_name"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: text("expires_at"),
  scopes: text("scopes"),
  lastSyncAt: text("last_sync_at"),
  lastError: text("last_error"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const plannerRuns = sqliteTable("planner_runs", {
  id: text("id").primaryKey(),
  goalId: text("goal_id").notNull(),
  kind: text("kind").notNull(),
  reason: text("reason").notNull(),
  inputsJson: text("inputs_json").notNull(),
  createdAt: text("created_at").notNull(),
});

export const weatherForecasts = sqliteTable("weather_forecasts", {
  id: text("id").primaryKey(),
  date: text("date").notNull(),
  tempC: real("temp_c"),
  humidityPct: real("humidity_pct"),
  windKph: real("wind_kph"),
  heatIndexC: real("heat_index_c"),
  summary: text("summary"),
  source: text("source").notNull(),
  isExample: integer("is_example", { mode: "boolean" }).notNull().default(true),
});

export type Activity = typeof activities.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type PlannedSession = typeof plannedSessions.$inferSelect;
export type DailyRecovery = typeof dailyRecovery.$inferSelect;
export type CalendarBlock = typeof calendarBlocks.$inferSelect;
export type Connection = typeof connections.$inferSelect;
export type PlannerRun = typeof plannerRuns.$inferSelect;
export type WeatherForecast = typeof weatherForecasts.$inferSelect;
