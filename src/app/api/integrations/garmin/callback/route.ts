import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { connections } from "@/db/schema";
import { garmin } from "@/integrations/garmin";
import { nowIso } from "@/lib/dates";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/connections?error=garmin_missing_code", request.url));
  }

  try {
    const tokens = await garmin.exchangeCode(code);
    getDb()
      .update(connections)
      .set({
        status: "connected",
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: tokens.expiresAt,
        lastError: null,
        updatedAt: nowIso(),
      })
      .where(eq(connections.provider, "garmin"))
      .run();
    return NextResponse.redirect(new URL("/connections?connected=garmin", request.url));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Garmin OAuth failed";
    getDb()
      .update(connections)
      .set({ lastError: message, updatedAt: nowIso() })
      .where(eq(connections.provider, "garmin"))
      .run();
    return NextResponse.redirect(new URL("/connections?error=garmin", request.url));
  }
}
