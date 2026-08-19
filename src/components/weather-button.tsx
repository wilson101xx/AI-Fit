"use client";

import { useState } from "react";
import { fetchActivityWeather } from "@/actions/weather";

export function WeatherButton({ activityId }: { activityId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          try {
            await fetchActivityWeather(activityId);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Weather fetch failed");
          } finally {
            setPending(false);
          }
        }}
        className="rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink"
      >
        {pending ? "Fetching…" : "Fetch conditions from weather provider"}
      </button>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </div>
  );
}
