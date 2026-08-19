import { NextResponse } from "next/server";
import { runSyncJob } from "@/integrations/sync";
import type { ProviderId } from "@/integrations/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { provider?: string };
  const provider = body.provider;
  if (provider !== "strava" && provider !== "garmin") {
    return NextResponse.json({ error: "provider must be strava or garmin" }, { status: 400 });
  }
  const result = await runSyncJob(provider as ProviderId);
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}
