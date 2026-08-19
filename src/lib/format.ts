export function formatDuration(sec: number | null | undefined): string {
  if (sec == null) return "—";
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = Math.round(sec % 60);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatPace(secPerKm: number | null | undefined): string {
  if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0) return "—";
  const minutes = Math.floor(secPerKm / 60);
  const seconds = Math.round(secPerKm % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}/km`;
}

export function formatDistanceKm(meters: number | null | undefined): string {
  if (meters == null) return "—";
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatTemp(tempC: number | null | undefined): string {
  if (tempC == null) return "—";
  return `${Math.round(tempC)}°C`;
}

export function formatPct(value: number | null | undefined): string {
  if (value == null) return "—";
  return `${Math.round(value)}%`;
}

export function formatWind(kph: number | null | undefined): string {
  if (kph == null) return "—";
  return `${Math.round(kph)} kph`;
}

export function formatDeltaPace(sec: number): string {
  const abs = Math.abs(Math.round(sec));
  const minutes = Math.floor(abs / 60);
  const seconds = abs % 60;
  const body = minutes > 0 ? `${minutes}:${String(seconds).padStart(2, "0")}` : `${seconds}s`;
  return sec >= 0 ? `+${body}` : `−${body}`;
}

export function titleCase(value: string): string {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}
