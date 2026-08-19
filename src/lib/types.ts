export const SPORTS = ["run", "ride", "swim", "strength", "other"] as const;
export type Sport = (typeof SPORTS)[number];

export const SESSION_TYPES = [
  "easy",
  "tempo",
  "intervals",
  "long",
  "strength",
  "rest",
  "recovery",
  "brick",
] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

export const PRIORITIES = ["A", "B", "C"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const HARD_SESSION_TYPES: SessionType[] = ["tempo", "intervals", "long"];
