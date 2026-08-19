import Link from "next/link";
import { adjustPlanAction } from "@/actions/planner";
import { formatShortDate, localDate, startOfWeekMonday } from "@/lib/dates";
import { getAllPlannedSessions, getLatestPlannerRun } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function SchedulePage() {
  const sessions = getAllPlannedSessions();
  const lastRun = getLatestPlannerRun();
  const today = localDate();
  const upcoming = sessions.filter((session) => session.scheduledDate >= today);
  const grouped = new Map<number, typeof upcoming>();
  for (const session of upcoming) {
    const list = grouped.get(session.weekNumber) ?? [];
    list.push(session);
    grouped.set(session.weekNumber, list);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted">Schedule</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Upcoming planned sessions</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Stored beside real activities. Planned vs done is a status on the same week, not a new plan every day.
          </p>
        </div>
        <form action={adjustPlanAction}>
          <button type="submit" className="rounded-full border border-ember/50 px-4 py-2 text-sm text-ember">
            Adjust from adherence + recovery
          </button>
        </form>
      </div>

      {lastRun ? (
        <p className="rounded-xl border border-line bg-bg-elev px-4 py-3 text-sm text-muted">
          Last planner action: <span className="text-ink">{lastRun.kind}</span> — {lastRun.reason}
        </p>
      ) : null}

      {upcoming.length === 0 ? (
        <p className="text-sm text-muted">
          No future sessions. Set a goal and generate an initial block on the{" "}
          <Link href="/goal" className="text-ember hover:underline">
            goal page
          </Link>
          .
        </p>
      ) : (
        Array.from(grouped.entries()).map(([week, rows]) => {
          const weekStart = startOfWeekMonday(rows[0]?.scheduledDate ?? today);
          return (
            <section key={week} className="rounded-xl border border-line bg-bg-elev p-5">
              <h2 className="text-lg font-medium">
                Week {week} · from {formatShortDate(weekStart)}
              </h2>
              <ul className="mt-4 space-y-4">
                {rows.map((session) => (
                  <li key={session.id} className="border-t border-line pt-4 first:border-t-0 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-muted">
                          {formatShortDate(session.scheduledDate)} · {session.sport} · {session.sessionType}
                        </div>
                        <h3 className="mt-1 font-medium">{session.title}</h3>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs uppercase tracking-wide ${
                          session.status === "done" ? "bg-sage/20 text-sage" : "bg-steel/15 text-steel"
                        }`}
                      >
                        {session.status}
                      </span>
                    </div>
                    {session.description ? (
                      <p className="mt-2 text-sm leading-6 text-ink/90">{session.description}</p>
                    ) : null}
                    {session.rationale ? (
                      <p className="mt-2 text-sm leading-6 text-muted">{session.rationale}</p>
                    ) : null}
                    {session.weatherOutlook ? (
                      <p className="mt-2 text-xs text-ember">Outlook: {session.weatherOutlook}</p>
                    ) : null}
                    {session.completedActivityId ? (
                      <Link
                        href={`/activities/${session.completedActivityId}`}
                        className="mt-2 inline-block text-sm text-ember hover:underline"
                      >
                        Open completed activity
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
