import { NextResponse } from "next/server";
import { fetchActivityWeather } from "@/actions/weather";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ activityId: string }> }) {
  const { activityId } = await context.params;
  try {
    await fetchActivityWeather(activityId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Weather fetch failed";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
