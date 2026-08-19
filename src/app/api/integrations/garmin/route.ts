import { NextResponse } from "next/server";
import { garmin } from "@/integrations/garmin";

export const runtime = "nodejs";

export function GET() {
  const url = garmin.authUrl();
  if (!url) {
    return NextResponse.json(
      {
        error: "GARMIN_CLIENT_ID and GARMIN_CLIENT_SECRET are not set. v1 runs on seed data without them.",
      },
      { status: 501 },
    );
  }
  return NextResponse.redirect(url);
}
