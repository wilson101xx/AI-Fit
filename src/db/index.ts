import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { seedIfEmpty } from "./seed";
import * as schema from "./schema";

export type AppDb = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as {
  aiFitDb?: AppDb;
  aiFitSqlite?: Database.Database;
};

const CREATE_SQL = `
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  source_id TEXT,
  sport TEXT NOT NULL,
  name TEXT NOT NULL,
  started_at TEXT NOT NULL,
  duration_sec INTEGER NOT NULL,
  distance_m REAL,
  elevation_gain_m REAL,
  avg_pace_sec_per_km REAL,
  avg_power_w REAL,
  normalized_power_w REAL,
  avg_hr INTEGER,
  max_hr INTEGER,
  cadence INTEGER,
  calories INTEGER,
  rpe INTEGER,
  start_lat REAL,
  start_lng REAL,
  temp_c REAL,
  humidity_pct REAL,
  wind_kph REAL,
  heat_index_c REAL,
  weather_summary TEXT,
  weather_source TEXT,
  load_score REAL,
  effort_score REAL,
  effort_read TEXT,
  raw_performance_note TEXT,
  notes TEXT,
  is_example INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS daily_recovery (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  readiness_score INTEGER,
  hrv_ms REAL,
  resting_hr INTEGER,
  sleep_hours REAL,
  sleep_score INTEGER,
  soreness INTEGER,
  body_weight_kg REAL,
  spo2 REAL,
  subjective_feel INTEGER,
  notes TEXT,
  source TEXT NOT NULL,
  is_example INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS goals (
  id TEXT PRIMARY KEY,
  sport TEXT NOT NULL,
  event_name TEXT NOT NULL,
  event_date TEXT NOT NULL,
  priority TEXT NOT NULL,
  target_description TEXT,
  target_time_sec INTEGER,
  weekly_hours_target REAL,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS planned_sessions (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  week_number INTEGER NOT NULL,
  scheduled_date TEXT NOT NULL,
  sport TEXT NOT NULL,
  session_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  target_duration_min INTEGER,
  target_distance_m REAL,
  target_load REAL,
  intensity_zone TEXT,
  rationale TEXT,
  status TEXT NOT NULL DEFAULT 'planned',
  completed_activity_id TEXT,
  weather_outlook TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS calendar_blocks (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  location TEXT,
  notes TEXT,
  is_example INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS connections (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'disconnected',
  athlete_name TEXT,
  access_token TEXT,
  refresh_token TEXT,
  expires_at TEXT,
  scopes TEXT,
  last_sync_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS planner_runs (
  id TEXT PRIMARY KEY,
  goal_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  reason TEXT NOT NULL,
  inputs_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS weather_forecasts (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  temp_c REAL,
  humidity_pct REAL,
  wind_kph REAL,
  heat_index_c REAL,
  summary TEXT,
  source TEXT NOT NULL,
  is_example INTEGER NOT NULL DEFAULT 1
);
`;

function databasePath(): string {
  return path.resolve(
    /* turbopackIgnore: true */ process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "ai-fit.db"),
  );
}

export function getSqlite(): Database.Database {
  if (globalForDb.aiFitSqlite) return globalForDb.aiFitSqlite;
  const file = databasePath();
  mkdirSync(path.dirname(file), { recursive: true });
  const sqlite = new Database(file);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.exec(CREATE_SQL);
  globalForDb.aiFitSqlite = sqlite;
  return sqlite;
}

export function getDb(): AppDb {
  if (globalForDb.aiFitDb) return globalForDb.aiFitDb;
  const db = drizzle(getSqlite(), { schema });
  seedIfEmpty(db);
  globalForDb.aiFitDb = db;
  return db;
}

export function resetDbConnection(): void {
  globalForDb.aiFitSqlite?.close();
  globalForDb.aiFitSqlite = undefined;
  globalForDb.aiFitDb = undefined;
}
