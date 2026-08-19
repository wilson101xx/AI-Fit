import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { activities, connections } from "../db/schema";
import { nowIso } from "../lib/dates";
import { scoreEffort } from "../lib/effort";
import { computeLoadScore } from "../lib/load";
import { garmin } from "./garmin";
import { strava } from "./strava";
import type { ProviderId, SyncResult } from "./types";

export function getSyncProvider(id: ProviderId) {
  return id === "garmin" ? garmin : strava;
}

export async function runSyncJob(providerId: ProviderId): Promise<SyncResult> {
  const db = getDb();
  const provider = getSyncProvider(providerId);
  const connection = db.select().from(connections).where(eq(connections.provider, providerId)).all()[0];

  if (!connection || connection.status !== "connected") {
    const message = `${provider.displayName} is not connected. v1 runs on seed data — add keys and complete OAuth, then sync writes into the local store. The UI never hits this API on page load.`;
    if (connection) {
      db.update(connections)
        .set({ lastError: message, updatedAt: nowIso() })
        .where(eq(connections.id, connection.id))
        .run();
    }
    return { ok: false, provider: providerId, upserted: 0, message };
  }

  try {
    const drafts = await provider.syncSince(connection.lastSyncAt ?? new Date(Date.now() - 21 * 86400000).toISOString());
    let upserted = 0;
    const existing = db.select().from(activities).all();

    for (const draft of drafts) {
      const loadScore = computeLoadScore(draft);
      const id = `${draft.source}_${draft.sourceId}`;
      const row = {
        id,
        source: draft.source,
        sourceId: draft.sourceId,
        sport: draft.sport,
        name: draft.name,
        startedAt: draft.startedAt,
        durationSec: draft.durationSec,
        distanceM: draft.distanceM ?? null,
        elevationGainM: draft.elevationGainM ?? null,
        avgPaceSecPerKm: draft.avgPaceSecPerKm ?? null,
        avgPowerW: draft.avgPowerW ?? null,
        avgHr: draft.avgHr ?? null,
        maxHr: draft.maxHr ?? null,
        startLat: draft.startLat ?? null,
        startLng: draft.startLng ?? null,
        loadScore,
        isExample: false,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        normalizedPowerW: null,
        cadence: null,
        calories: null,
        rpe: null,
        tempC: null,
        humidityPct: null,
        windKph: null,
        heatIndexC: null,
        weatherSummary: null,
        weatherSource: null,
        effortScore: null,
        effortRead: null,
        rawPerformanceNote: null,
        notes: null,
      };
      const effort = scoreEffort(row, [...existing, row]);
      db.insert(activities)
        .values({ ...row, effortScore: effort.effortScore, effortRead: effort.effortRead, rawPerformanceNote: effort.rawPerformanceNote })
        .onConflictDoUpdate({
          target: activities.id,
          set: {
            name: row.name,
            durationSec: row.durationSec,
            loadScore,
            updatedAt: nowIso(),
          },
        })
        .run();
      upserted += 1;
    }

    db.update(connections)
      .set({ lastSyncAt: nowIso(), lastError: null, updatedAt: nowIso() })
      .where(eq(connections.id, connection.id))
      .run();

    return { ok: true, provider: providerId, upserted, message: `Wrote ${upserted} activities into the local store.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Sync failed.";
    db.update(connections)
      .set({ lastError: message, updatedAt: nowIso() })
      .where(eq(connections.id, connection.id))
      .run();
    return { ok: false, provider: providerId, upserted: 0, message };
  }
}
