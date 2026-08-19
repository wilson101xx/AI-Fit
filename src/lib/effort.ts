import { formatDeltaPace, formatPace } from "./format";
import { classifyConditions, heatIndexC, heatLabel, heatPaceCostPct, heatStress } from "./heat";

export type EffortActivity = {
  id: string;
  sport: string;
  name: string;
  startedAt: string;
  distanceM?: number | null;
  avgPaceSecPerKm?: number | null;
  avgHr?: number | null;
  tempC?: number | null;
  humidityPct?: number | null;
  windKph?: number | null;
  heatIndexC?: number | null;
  loadScore?: number | null;
};

export type EffortResult = {
  effortScore: number;
  effortRead: string;
  rawPerformanceNote: string;
  peerId: string | null;
  paceDeltaSec: number | null;
};

export function resolveHeatIndex(activity: EffortActivity): number | null {
  if (activity.heatIndexC != null) return activity.heatIndexC;
  if (activity.tempC != null && activity.humidityPct != null) {
    return heatIndexC(activity.tempC, activity.humidityPct);
  }
  return null;
}

export function findSimilarPeer(activity: EffortActivity, others: EffortActivity[]): EffortActivity | null {
  if (!activity.distanceM) return null;
  const sameSport = others.filter(
    (other) =>
      other.id !== activity.id &&
      other.sport === activity.sport &&
      other.distanceM &&
      Math.abs((other.distanceM ?? 0) - activity.distanceM!) / activity.distanceM! <= 0.15,
  );
  if (sameSport.length === 0) return null;

  const cooler = sameSport
    .filter((other) => classifyConditions(other) === "cool" && other.avgPaceSecPerKm)
    .sort((a, b) => (resolveHeatIndex(a) ?? 0) - (resolveHeatIndex(b) ?? 0));

  return cooler[0] ?? sameSport.find((other) => other.avgPaceSecPerKm) ?? null;
}

export function scoreEffort(activity: EffortActivity, others: EffortActivity[] = []): EffortResult {
  const hi = resolveHeatIndex(activity);
  const stress = heatStress(hi);
  const load = activity.loadScore ?? 40;
  const effortScore = Math.round(load * (1 + stress * 0.4));
  const peer = findSimilarPeer(activity, others);

  const conditionsBits: string[] = [];
  if (activity.tempC != null) conditionsBits.push(`${Math.round(activity.tempC)}°C`);
  if (activity.humidityPct != null) conditionsBits.push(`${Math.round(activity.humidityPct)}% humidity`);
  if (hi != null) conditionsBits.push(`heat index ${Math.round(hi)}°C`);
  if (activity.windKph != null) conditionsBits.push(`wind ${Math.round(activity.windKph)} kph`);
  const conditions = conditionsBits.length > 0 ? conditionsBits.join(", ") : "no stored weather";

  let paceDeltaSec: number | null = null;
  let rawPerformanceNote = "No similar session to compare pace against.";
  let effortRead = `Effort scored from duration and heart-rate load, then lifted for ${heatLabel(hi).toLowerCase()} conditions (${conditions}). Weather is context, not an excuse to throw the session out.`;

  if (peer?.avgPaceSecPerKm && activity.avgPaceSecPerKm) {
    paceDeltaSec = activity.avgPaceSecPerKm - peer.avgPaceSecPerKm;
    const expectedHeatCostSec = peer.avgPaceSecPerKm * (heatPaceCostPct(hi, activity.sport) / 100);
    rawPerformanceNote = `Pace ${formatPace(activity.avgPaceSecPerKm)} vs ${formatPace(peer.avgPaceSecPerKm)} on ${peer.name}.`;

    if (paceDeltaSec > 8 && stress >= 0.5) {
      effortRead = `Pace was ${formatDeltaPace(paceDeltaSec)}/km off ${peer.name} (${formatPace(peer.avgPaceSecPerKm)}), but conditions were grim (${conditions}). Heat alone can explain about ${Math.round(expectedHeatCostSec)}s/km. This is effort in the heat, not a fitness loss.`;
    } else if (paceDeltaSec > 8 && stress < 0.5) {
      effortRead = `Pace was ${formatDeltaPace(paceDeltaSec)}/km slower than ${peer.name}. Conditions were ${heatLabel(hi).toLowerCase()} (${conditions}), so this one is more about execution or fatigue than weather.`;
    } else if (paceDeltaSec < -5 && stress >= 0.5) {
      effortRead = `You were ${formatDeltaPace(paceDeltaSec)}/km faster than ${peer.name} despite ${heatLabel(hi).toLowerCase()} conditions (${conditions}). Strong session.`;
    } else {
      effortRead = `Pace sat close to ${peer.name} (${formatPace(peer.avgPaceSecPerKm)}). Conditions: ${conditions}. Load ${load} becomes effort ${effortScore} after the heat adjustment.`;
    }
  } else if (stress >= 0.5) {
    effortRead = `No cool-weather twin for this ${activity.sport}, but ${conditions} is hard work. A slow clock here is heat cost, not decline.`;
  }

  return { effortScore, effortRead, rawPerformanceNote, peerId: peer?.id ?? null, paceDeltaSec };
}
