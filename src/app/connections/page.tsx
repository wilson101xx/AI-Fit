import { SyncButton } from "@/components/sync-button";
import { garmin } from "@/integrations/garmin";
import { strava } from "@/integrations/strava";
import { getConnections } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function ConnectionsPage() {
  const rows = getConnections();
  const stravaRow = rows.find((row) => row.provider === "strava");
  const garminRow = rows.find((row) => row.provider === "garmin");

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Connections</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Strava and Garmin</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          The UI never hits these APIs on page load. Connect writes tokens into the local store. A sync job
          pulls activities later. v1 is fully usable on the example seed without keys.
        </p>
      </div>

      <ProviderCard
        name="Strava"
        configured={strava.configured()}
        connectHref="/api/integrations/strava"
        status={stravaRow?.status ?? "disconnected"}
        lastSyncAt={stravaRow?.lastSyncAt}
        lastError={stravaRow?.lastError}
        provider="strava"
      />
      <ProviderCard
        name="Garmin"
        configured={garmin.configured()}
        connectHref="/api/integrations/garmin"
        status={garminRow?.status ?? "disconnected"}
        lastSyncAt={garminRow?.lastSyncAt}
        lastError={garminRow?.lastError}
        provider="garmin"
      />
    </div>
  );
}

function ProviderCard({
  name,
  configured,
  connectHref,
  status,
  lastSyncAt,
  lastError,
  provider,
}: {
  name: string;
  configured: boolean;
  connectHref: string;
  status: string;
  lastSyncAt: string | null | undefined;
  lastError: string | null | undefined;
  provider: "strava" | "garmin";
}) {
  return (
    <section className="space-y-3 rounded-xl border border-line bg-bg-elev p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-medium">{name}</h2>
        <span className="text-xs uppercase tracking-wide text-muted">{status}</span>
      </div>
      {configured ? (
        <a href={connectHref} className="inline-block rounded-full bg-ember px-4 py-2 text-sm text-bg">
          Connect {name}
        </a>
      ) : (
        <p className="text-sm leading-6 text-muted">
          Add {name.toUpperCase()}_CLIENT_ID and {name.toUpperCase()}_CLIENT_SECRET to <code>.env.local</code> to
          enable OAuth. Until then, stay on seed data.
        </p>
      )}
      <SyncButton provider={provider} />
      {lastSyncAt ? <p className="text-xs text-muted">Last sync job: {lastSyncAt}</p> : null}
      {lastError ? <p className="text-sm text-danger">{lastError}</p> : null}
    </section>
  );
}
