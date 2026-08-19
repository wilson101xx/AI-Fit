export function localDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(value: string, days: number): string {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

export function daysBetween(from: string, to: string): number {
  const a = parseLocalDate(from);
  const b = parseLocalDate(to);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function startOfWeekMonday(value: string): string {
  const date = parseLocalDate(value);
  const dow = date.getDay();
  const offset = dow === 0 ? -6 : 1 - dow;
  date.setDate(date.getDate() + offset);
  return localDate(date);
}

export function isoWeekday(value: string): number {
  const dow = parseLocalDate(value).getDay();
  return dow === 0 ? 7 : dow;
}

export function nowIso(d = new Date()): string {
  return d.toISOString();
}

export function atLocalTime(date: string, hours: number, minutes: number): string {
  const d = parseLocalDate(date);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function weeksUntil(from: string, eventDate: string): number {
  return Math.max(1, Math.ceil(daysBetween(from, eventDate) / 7));
}

export function formatLongDate(value: string): string {
  return parseLocalDate(value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(value: string): string {
  return parseLocalDate(value).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
