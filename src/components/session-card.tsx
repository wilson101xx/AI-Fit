import Link from "next/link";
import type { Activity } from "@/db/schema";
import { formatDistanceKm, formatDuration, formatPace, formatTemp } from "@/lib/format";
import { heatLabel } from "@/lib/heat";

export function SessionCard({ activity }: { activity: Activity }) {
  return (
    <Link
      href={`/activities/${activity.id}`}
      className="block rounded-xl border border-line bg-bg-elev p-4 transition-colors hover:border-ember/50"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted">
            {activity.sport} · {new Date(activity.startedAt).toLocaleDateString()}
          </div>
          <h3 className="mt-1 text-base font-medium">{activity.name}</h3>
        </div>
        {activity.isExample ? (
          <span className="rounded-full border border-ember/40 px-2 py-0.5 text-[10px] uppercase tracking-wide text-ember">
            Example
          </span>
        ) : null}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-sm text-ink/90">
        <span>{formatDistanceKm(activity.distanceM)}</span>
        <span>{formatDuration(activity.durationSec)}</span>
        <span>{formatPace(activity.avgPaceSecPerKm)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
        <span className="rounded-full bg-bg-soft px-2 py-1">
          {formatTemp(activity.tempC)} · {heatLabel(activity.heatIndexC)}
        </span>
        {activity.avgHr ? <span className="rounded-full bg-bg-soft px-2 py-1">{activity.avgHr} bpm</span> : null}
        {activity.effortScore != null ? (
          <span className="rounded-full bg-bg-soft px-2 py-1">effort {Math.round(activity.effortScore)}</span>
        ) : null}
      </div>
    </Link>
  );
}
