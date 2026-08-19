import type { ActivityDraft, SyncProvider } from "./types";

export class StravaProvider implements SyncProvider {
  id = "strava" as const;
  displayName = "Strava";

  configured(): boolean {
    return Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET);
  }

  authUrl(): string | null {
    if (!this.configured()) return null;
    const redirect = process.env.STRAVA_REDIRECT_URI ?? "http://localhost:3000/api/integrations/strava/callback";
    const params = new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID ?? "",
      redirect_uri: redirect,
      response_type: "code",
      approval_prompt: "auto",
      scope: "read,activity:read_all",
    });
    return `https://www.strava.com/oauth/authorize?${params.toString()}`;
  }

  async exchangeCode(_code: string): Promise<{ accessToken: string; refreshToken: string; expiresAt: string }> {
    if (!this.configured()) {
      throw new Error("STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET are not set.");
    }
    const body = new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID ?? "",
      client_secret: process.env.STRAVA_CLIENT_SECRET ?? "",
      code: _code,
      grant_type: "authorization_code",
    });
    const response = await fetch("https://www.strava.com/oauth/token", { method: "POST", body });
    if (!response.ok) {
      throw new Error(`Strava token exchange failed (${response.status}).`);
    }
    const json = (await response.json()) as {
      access_token: string;
      refresh_token: string;
      expires_at: number;
    };
    return {
      accessToken: json.access_token,
      refreshToken: json.refresh_token,
      expiresAt: new Date(json.expires_at * 1000).toISOString(),
    };
  }

  async syncSince(sinceIso: string): Promise<ActivityDraft[]> {
    void sinceIso;
    throw new Error(
      "Strava sync is scaffolded. Connect with OAuth, then this job writes into the local store. The UI never calls Strava on page load.",
    );
  }
}

export const strava = new StravaProvider();
