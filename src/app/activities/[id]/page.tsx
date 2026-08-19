import Link from "next/link";
import { notFound } from "next/navigation";
import { ConditionsPanel } from "@/components/conditions-panel";
import { EffortRead } from "@/components/effort-read";
import { WeatherButton } from "@/components/weather-button";
import { formatDistanceKm, formatDuration, formatPace, titleCase } from "@/lib/format";
import { getActivity, getActivityPeer } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const activity = getActivity(id);
  if (!activity) notFound();
  const peer = getActivityPeer(activity);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/" className="text-sm text-muted hover:text-ink">
        ← Dashboard
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted">
            {titleCase(activity.sport)} · {activity.source}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{activity.name}</h1>
          <p className="mt-2 text-sm text-muted">{new Date(activity.startedAt).toLocaleString()}</p>
        </div>
        {activity.isExample ? (
          <span className="rounded-full border border-ember/40 px-3 py-1 text-xs uppercase tracking-wide text-ember">
            Example data
          </span>
        ) : null}
      </div>

      <section className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-bg-elev p-5 sm:grid-cols-4">
        <Stat label="Distance" value={formatDistanceKm(activity.distanceM)} />
        <Stat label="Time" value={formatDuration(activity.durationSec)} />
        <Stat label="Pace" value={formatPace(activity.avgPaceSecPerKm)} />
        <Stat label="Avg HR" value={activity.avgHr ? `${activity.avgHr}` : "—"} />
        <Stat label="Max HR" value={activity.maxHr ? `${activity.maxHr}` : "—"} />
        <Stat label="Power" value={activity.avgPowerW ? `${Math.round(activity.avgPowerW)} W` : "—"} />
        <Stat label="Load" value={activity.loadScore != null ? String(Math.round(activity.loadScore)) : "—"} />
        <Stat label="Effort" value={activity.effortScore != null ? String(Math.round(activity.effortScore)) : "—"} />
      </section>

      <ConditionsPanel
        tempC={activity.tempC}
        humidityPct={activity.humidityPct}
        windKph={activity.windKph}
        heatIndexC={activity.heatIndexC}
        summary={activity.weatherSummary}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Honest effort read</h2>
        {activity.effortRead ? <EffortRead text={activity.effortRead} /> : <p className="text-sm text-muted">No effort read yet.</p>}
        {activity.rawPerformanceNote ? (
          <p className="text-sm text-muted">Raw comparison: {activity.rawPerformanceNote}</p>
        ) : null}
      </section>

      {peer ? (
        <section className="rounded-xl border border-line bg-bg-elev p-5">
          <p className="text-xs uppercase tracking-wide text-muted">Similar session</p>
          <Link href={`/activities/${peer.id}`} className="mt-2 block text-lg font-medium hover:text-ember">
            {peer.name}
          </Link>
          <p className="mt-1 text-sm text-muted">
            {formatPace(peer.avgPaceSecPerKm)} · {peer.tempC != null ? `${Math.round(peer.tempC)}°C` : "no temp"} ·{" "}
            {peer.humidityPct != null ? `${Math.round(peer.humidityPct)}% RH` : ""}
          </p>
        </section>
      ) : null}

      {activity.notes ? <p className="text-sm leading-6 text-muted">{activity.notes}</p> : null}

      <WeatherButton activityId={activity.id} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 font-mono text-lg">{value}</div>
    </div>
  );
}
