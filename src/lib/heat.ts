/** NWS heat index. Weather is session context, not a cancel flag. */
export function heatIndexC(tempC: number, humidityPct: number): number {
  const tF = tempC * (9 / 5) + 32;
  const rh = humidityPct;

  const simple = 0.5 * (tF + 61 + (tF - 68) * 1.2 + rh * 0.094);
  if (tF < 80) {
    return round1(((simple + tF) / 2 - 32) * (5 / 9));
  }

  let hi =
    -42.379 +
    2.04901523 * tF +
    10.14333127 * rh -
    0.22475541 * tF * rh -
    0.00683783 * tF * tF -
    0.05481717 * rh * rh +
    0.00122874 * tF * tF * rh +
    0.00085282 * tF * rh * rh -
    0.00000199 * tF * tF * rh * rh;

  if (rh < 13 && tF >= 80 && tF <= 112) {
    hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(tF - 95)) / 17);
  } else if (rh > 85 && tF >= 80 && tF <= 87) {
    hi += ((rh - 85) / 10) * ((87 - tF) / 5);
  }

  return round1((hi - 32) * (5 / 9));
}

export function heatStress(heatIndex: number | null | undefined): number {
  if (heatIndex == null) return 0;
  if (heatIndex < 22) return 0;
  if (heatIndex < 27) return 0.25;
  if (heatIndex < 32) return 0.5;
  if (heatIndex < 39) return 0.75;
  return 1;
}

export function heatLabel(heatIndex: number | null | undefined): string {
  const stress = heatStress(heatIndex);
  if (stress === 0) return "Cool / neutral";
  if (stress === 0.25) return "Warm";
  if (stress === 0.5) return "Hot";
  if (stress === 0.75) return "Very hot / humid";
  return "Extreme heat";
}

/** Approximate running pace cost from heat index above 22°C. */
export function heatPaceCostPct(heatIndex: number | null | undefined, sport: string): number {
  if (heatIndex == null) return 0;
  const excess = Math.max(0, heatIndex - 22);
  const perDegree = sport === "ride" ? 0.7 : 1.5;
  return round1(excess * perDegree);
}

export function classifyConditions(input: {
  tempC?: number | null;
  humidityPct?: number | null;
  heatIndexC?: number | null;
}): "cool" | "mild" | "grim" | "unknown" {
  const hi = input.heatIndexC ?? (input.tempC != null && input.humidityPct != null
    ? heatIndexC(input.tempC, input.humidityPct)
    : null);
  if (hi == null) return "unknown";
  if (hi >= 32) return "grim";
  if (hi >= 24) return "mild";
  return "cool";
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
