import { NextResponse } from "next/server";
import { strava } from "@/integrations/strava";

export const runtime = "nodejs";

export function GET() {
  const url = strava.authUrl();
  if (!url) {
    return NextResponse.json(
      {
        error: "STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET are not set. v1 runs on seed data without them.",
      },
      { status: 501 },
    );
  }
  return NextResponse.redirect(url);
}
