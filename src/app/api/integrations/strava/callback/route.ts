import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { connections } from "@/db/schema";
import { strava } from "@/integrations/strava";
import { nowIso } from "@/lib/dates";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/connections?error=strava_missing_code", request.url));
  }

  try {
    const tokens = await strava.exchangeCode(code);
    const db = getDb();
    db.update(connections)
      .set({
        status: "connected",
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
        lastError: null,
        updatedAt: nowIso(),
      })
      .where(eq(connections.provider, "strava"))
      .run();
    return NextResponse.redirect(new URL("/connections?connected=strava", request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Strava OAuth failed";
    getDb()
      .update(connections)
      .set({ lastError: message, updatedAt: nowIso() })
      .where(eq(connections.provider, "strava"))
      .run();
    return NextResponse.redirect(new URL("/connections?error=strava", request.url));
  }
}
