# AI-Fit

Personal training OS for Adam Wilson. It pulls **Strava** and **Garmin** into a store the app owns, reads the **conditions on the session**, and builds a schedule around **what you’re actually training for**.

The first run is a working local app on **example data**. That data is labeled in the UI. It is not Adam’s real training.

## What v1 does

- **Owned store.** Pages read SQLite. They do not call Strava or Garmin on load.
- **Weather is session context.** Temp, humidity, wind, and heat index live on each activity. A slow run on a hot, humid day is scored as effort in the heat, not “you got worse.” Weather is not a cancel-the-ride feature.
- **Goal → plan.** “What are you training for?” writes sport, event, date, and priority. A simple planner turns that into a week-by-week `planned_sessions` calendar stored next to real activities (planned vs done).
- **The plan is not rewritten every day.** Generate once. Later passes only **adjust** upcoming sessions from adherence and this morning’s recovery.
- **v1 inputs that actually steer the plan:** the goal, last ~3 weeks of load, this morning’s recovery, next 7 days of calendar + weather. Other fields exist on the schema as optionals and are not all wired live yet.

## Stack

Next.js App Router, TypeScript, Tailwind, SQLite, Drizzle. No hosted database.

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The first request creates `data/ai-fit.db` and seeds **example** activities, recovery, a half-marathon goal, a plan, and the next week of weather.

Useful scripts:

```bash
npm test          # heat index, effort read, planner rules
npm run db:seed   # wipe the local db and reload example data
npm run build     # production build
```

## Example data (not Adam)

The seed athlete is a stand-in. Look for the amber banner and “Example” chips.

The pair to open first:

- **August heat slog** — ~8 km, slow pace, 33°C / 74% humidity
- **Cool morning 8k** — similar distance, faster pace, ~12°C

The dashboard and activity page should read: pace was off, conditions were grim.

## Pages

| Route | What you see |
| --- | --- |
| `/` | Recent sessions, 3-week load, current goal, this week planned vs done |
| `/goal` | “What are you training for?” create/edit + generate / adjust plan |
| `/schedule` | Upcoming planned sessions with why they exist |
| `/activities/[id]` | Pace / power / HR, stored conditions, honest effort read |
| `/connections` | Strava + Garmin OAuth scaffolding and a sync **job** |

## Schema (SQLite)

- `activities` — source session plus condition fields (`temp_c`, `humidity_pct`, `wind_kph`, `heat_index_c`) and effort fields (`load_score`, `effort_score`, `effort_read`)
- `daily_recovery` — this morning’s readiness / HRV / sleep
- `goals` — sport, event, date, priority
- `planned_sessions` — week-by-week plan, status planned/done, rationale
- `calendar_blocks` — optional unavailability (used by the planner)
- `weather_forecasts` — next-few-days outlook for planning
- `connections` — Strava / Garmin status (no secrets in git)
- `planner_runs` — initial vs adjust, so the app does not pretend it rebuilds daily

Optional columns (cadence, NP, body weight, SpO2, target time, intensity zone, …) can be filled later without a product change.

## Planner (explainable, not ML)

1. Take recent weekly load. Do not jump more than a small step week to week.
2. Lay a sport template (easy / intervals / easy / tempo / rest / long / recovery).
3. If this morning’s readiness is low, the next hard day becomes easy.
4. Calendar `unavailable` / `travel` days become rest.
5. Hot forecast **keeps** the session and writes heat context onto it.

Adjust uses last-week adherence + today’s recovery and only rewrites the next few days.

## Integrations (later)

Copy `.env.example` to `.env.local`. Leave keys empty and the app still runs.

```
DATABASE_PATH=./data/ai-fit.db

STRAVA_CLIENT_ID=
STRAVA_CLIENT_SECRET=
STRAVA_REDIRECT_URI=http://localhost:3000/api/integrations/strava/callback

GARMIN_CLIENT_ID=
GARMIN_CLIENT_SECRET=
GARMIN_REDIRECT_URI=http://localhost:3000/api/integrations/garmin/callback

WEATHER_PROVIDER=open-meteo
# OPENWEATHER_API_KEY=
```

Do not commit `.env.local` or tokens.

- **Strava / Garmin:** `/api/integrations/{provider}` starts OAuth when keys exist. `POST /api/sync` `{ "provider": "strava" | "garmin" }` is the job interface. Disconnected providers refuse the job and leave seed data in place.
- **Weather:** seeded activities already have conditions. Activity detail can optionally fetch from Open-Meteo using GPS time/place (`POST /api/weather/[activityId]`). Open-Meteo needs no key.

## Product rules this repo is holding

- UI never talks to Strava/Garmin on page load.
- Weather explains the session. It does not cancel it.
- A goal is a real row. A plan is a real calendar. Planned vs done live together.
- Do not regenerate the whole plan every day.
