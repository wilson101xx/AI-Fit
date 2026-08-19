export type LoadInput = {
  durationSec: number;
  avgHr?: number | null;
  avgPowerW?: number | null;
  sport: string;
};

/** Simple duration × intensity load. Not TSS; explainable. */
export function computeLoadScore(input: LoadInput): number {
  const hours = input.durationSec / 3600;
  let intensity = 0.68;

  if (input.avgHr) {
    intensity = clamp(input.avgHr / 185, 0.4, 1.15);
  } else if (input.avgPowerW) {
    intensity = clamp(input.avgPowerW / 250, 0.4, 1.15);
  } else if (input.sport === "strength") {
    intensity = 0.78;
  } else if (input.sport === "swim") {
    intensity = 0.72;
  }

  return Math.round(hours * intensity * 100);
}

export function weeklyLoads(
  activities: { startedAt: string; loadScore: number | null }[],
  weekStarts: string[],
): number[] {
  return weekStarts.map((start) => {
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const endIso = end.toISOString();
    return activities
      .filter((a) => a.startedAt >= `${start}T00:00:00` && a.startedAt < endIso)
      .reduce((sum, a) => sum + (a.loadScore ?? 0), 0);
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
