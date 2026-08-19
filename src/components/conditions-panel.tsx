import { formatPct, formatTemp, formatWind } from "@/lib/format";
import { heatLabel, heatStress } from "@/lib/heat";

export function ConditionsPanel({
  tempC,
  humidityPct,
  windKph,
  heatIndexC,
  summary,
}: {
  tempC?: number | null;
  humidityPct?: number | null;
  windKph?: number | null;
  heatIndexC?: number | null;
  summary?: string | null;
}) {
  const stress = heatStress(heatIndexC);
  return (
    <section className="rounded-xl border border-line bg-bg-elev p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium text-muted">Session conditions</h3>
        <span className="text-xs uppercase tracking-wide text-ember">{heatLabel(heatIndexC)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Metric label="Temp" value={formatTemp(tempC)} />
        <Metric label="Humidity" value={formatPct(humidityPct)} />
        <Metric label="Wind" value={formatWind(windKph)} />
        <Metric label="Heat index" value={formatTemp(heatIndexC)} />
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-bg-soft">
        <div
          className="h-full bg-ember"
          style={{ width: `${Math.max(8, stress * 100)}%` }}
        />
      </div>
      {summary ? <p className="mt-3 text-sm leading-6 text-muted">{summary}</p> : null}
      <p className="mt-2 text-xs text-muted">
        Weather is stored on the activity and used to read effort. It does not cancel the session.
      </p>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className="font-mono text-base">{value}</div>
    </div>
  );
}
