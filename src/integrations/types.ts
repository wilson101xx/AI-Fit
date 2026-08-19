export type ProviderId = "strava" | "garmin";

export type ActivityDraft = {
  source: ProviderId;
  sourceId: string;
  sport: string;
  name: string;
  startedAt: string;
  durationSec: number;
  distanceM?: number | null;
  elevationGainM?: number | null;
  avgPaceSecPerKm?: number | null;
  avgPowerW?: number | null;
  avgHr?: number | null;
  maxHr?: number | null;
  startLat?: number | null;
  startLng?: number | null;
};

export type SyncResult = {
  ok: boolean;
  provider: ProviderId;
  upserted: number;
  message: string;
};

export type WeatherConditions = {
  tempC: number | null;
  humidityPct: number | null;
  windKph: number | null;
  heatIndexC: number | null;
  summary: string;
  source: string;
};

export interface SyncProvider {
  id: ProviderId;
  displayName: string;
  configured(): boolean;
  authUrl(): string | null;
  syncSince(sinceIso: string): Promise<ActivityDraft[]>;
}

export interface WeatherProvider {
  id: string;
  getConditions(input: { lat: number; lng: number; startedAt: string }): Promise<WeatherConditions>;
}
