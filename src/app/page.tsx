import Link from "next/link";
import { EffortRead } from "@/components/effort-read";
import { SessionCard } from "@/components/session-card";
import { daysBetween, formatLongDate, localDate } from "@/lib/dates";
import { formatPace, titleCase } from "@/lib/format";
import {
  getActiveGoal,
  getActivity,
  getMorningRecovery,
  getRecentActivities,
  getWeekSessions,
  getWeeklyLoadSnapshot,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const goal = getActiveGoal();
  const recovery = getMorningRecovery();
  const activities = getRecentActivities(8);
  const week = getWeekSessions();
  const loads = getWeeklyLoadSnapshot();
  const maxLoad = Math.max(1, ...loads.map((weekLoad) => weekLoad.load));
  const hot = activities.find((activity) => activity.id === "act_hot_run");
  const cool = activities.find((activity) => activity.id === "act_cool_run") ?? getActivity("act_cool_run");
  const today = localDate();
  const done = week.filter((session) => session.status === "done" && session.sessionType !== "rest").length;
  const planned = week.filter((session) => session.sessionType !== "rest").length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted">This morning</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Training desk</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Activities live in AI-Fit’s store. The dashboard never calls Strava, Garmin, or weather on load.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-xl border border-line bg-bg-elev p-5 md:col-span-2">
          <p className="text-xs uppercase tracking-wide text-muted">Current goal</p>
          {goal ? (
            <>
              <h2 className="mt-2 text-2xl font-medium">{goal.eventName}</h2>
              <p className="mt-1 text-sm text-muted">
                {titleCase(goal.sport)} · {goal.priority} priority · {formatLongDate(goal.eventDate)} ·{" "}
                {daysBetween(today, goal.eventDate)} days out
              </p>
              {goal.targetDescription ? <p className="mt-3 text-sm leading-6">{goal.targetDescription}</p> : null}
              <Link href="/goal" className="mt-4 inline-block text-sm text-ember hover:underline">
                What are you training for?
              </Link>
            </>
          ) : (
            <p className="mt-3 text-sm">
              No goal yet.{" "}
              <Link href="/goal" className="text-ember hover:underline">
                Write one
              </Link>
              .
            </p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-bg-elev p-5">
          <p className="text-xs uppercase tracking-wide text-muted">This morning’s recovery</p>
          {recovery ? (
            <>
              <div className="mt-3 font-mono text-4xl">{recovery.readinessScore ?? "—"}</div>
              <p className="mt-1 text-sm text-muted">readiness · example</p>
              <dl className="mt-4 space-y-1 text-sm text-muted">
                <div className="flex justify-between">
                  <dt>HRV</dt>
                  <dd className="font-mono text-ink">{recovery.hrvMs ?? "—"} ms</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Resting HR</dt>
                  <dd className="font-mono text-ink">{recovery.restingHr ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Sleep</dt>
                  <dd className="font-mono text-ink">{recovery.sleepHours ?? "—"} h</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="mt-3 text-sm text-muted">No recovery row for today.</p>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-line bg-bg-elev p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted">Load snapshot</p>
            <h2 className="mt-1 text-lg font-medium">Last ~3 weeks plus this week</h2>
          </div>
          <p className="text-sm text-muted">
            This week {done}/{planned} quality sessions done
          </p>
        </div>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {loads.map((weekLoad) => (
            <div key={weekLoad.start}>
              <div className="flex h-24 items-end rounded-lg bg-bg-soft px-2 pb-2">
                <div
                  className="w-full rounded-sm bg-sage"
                  style={{ height: `${Math.max(8, (weekLoad.load / maxLoad) * 100)}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-muted">{weekLoad.label}</div>
              <div className="font-mono text-sm">{Math.round(weekLoad.load)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-bg-elev p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">This week · planned vs done</h2>
          <Link href="/schedule" className="text-sm text-ember hover:underline">
            Full schedule
          </Link>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {week.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div>
                <div className="font-medium">{session.title}</div>
                <div className="text-xs text-muted">
                  {session.scheduledDate} · {session.sessionType}
                  {session.weatherOutlook ? ` · ${session.weatherOutlook}` : ""}
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs uppercase tracking-wide ${
                  session.status === "done"
                    ? "bg-sage/20 text-sage"
                    : session.sessionType === "rest"
                      ? "text-muted"
                      : "bg-steel/15 text-steel"
                }`}
              >
                {session.status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {hot?.effortRead ? (
        <section className="rounded-xl border border-ember/40 bg-bg-elev p-5">
          <p className="text-xs uppercase tracking-wide text-ember">Pace was off, conditions were grim</p>
          <h2 className="mt-1 text-lg font-medium">{hot.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {formatPace(hot.avgPaceSecPerKm)} in {Math.round(hot.tempC ?? 0)}°C / {Math.round(hot.humidityPct ?? 0)}% humidity
            {cool
              ? ` vs ${cool.name} at ${formatPace(cool.avgPaceSecPerKm)} in ${Math.round(cool.tempC ?? 0)}°C`
              : ""}
            .
          </p>
          <div className="mt-4">
            <EffortRead text={hot.effortRead} />
          </div>
          <Link href={`/activities/${hot.id}`} className="mt-4 inline-block text-sm text-ember hover:underline">
            Open the heat slog
          </Link>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-medium">Recent sessions</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {activities.map((activity) => (
            <SessionCard key={activity.id} activity={activity} />
          ))}
        </div>
      </section>
    </div>
  );
}
