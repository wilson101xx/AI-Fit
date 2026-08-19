import type { ActivityDraft, SyncProvider } from "./types";

export class GarminProvider implements SyncProvider {
  id = "garmin" as const;
  displayName = "Garmin";

  configured(): boolean {
    return Boolean(process.env.GARMIN_CLIENT_ID && process.env.GARMIN_CLIENT_SECRET);
  }

  authUrl(): string | null {
    if (!this.configured()) return null;
    const redirect = process.env.GARMIN_REDIRECT_URI ?? "http://localhost:3000/api/integrations/garmin/callback";
    const params = new URLSearchParams({
      client_id: process.env.GARMIN_CLIENT_ID ?? "",
      redirect_uri: redirect,
      response_type: "code",
      scope: "activity_read health_read",
    });
    return `https://connect.garmin.com/oauth2Confirm?${params.toString()}`;
  }

  async exchangeCode(code: string): Promise<{ accessToken: string; refreshToken: string; expiresAt: string }> {
    if (!this.configured()) {
      throw new Error("GARMIN_CLIENT_ID / GARMIN_CLIENT_SECRET are not set.");
    }
    void code;
    throw new Error(
      "Garmin token exchange is scaffolded. Plug in your approved Garmin Connect developer endpoint here.",
    );
  }

  async syncSince(sinceIso: string): Promise<ActivityDraft[]> {
    void sinceIso;
    throw new Error(
      "Garmin sync is a job, not a page-load fetch. Connect credentials first; activities land in the local store.",
    );
  }
}

export const garmin = new GarminProvider();
