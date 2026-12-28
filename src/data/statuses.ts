import type { PrimaryCondition } from "@/types/pokemon";

export const PRIMARY_CONDITIONS: PrimaryCondition[] = [
  "burned",
  "poisoned",
  "badly-poisoned",
  "paralyzed",
  "frozen",
  "asleep",
];

export const PRIMARY_CONDITION_SET: ReadonlySet<string> = new Set(PRIMARY_CONDITIONS);

export type ConditionKey = PrimaryCondition | "confused" | "flinching";

export interface StatusMeta {
  label: string;
  bg: string;
  text: string;
  dot: string;
  /** Homebrew reminder text from campaign status notes (no turn-duration counters). */
  summary: string;
}

export const STATUS_META: Record<ConditionKey, StatusMeta> = {
  burned: {
    label: "Burned",
    bg: "#FDE8DF",
    text: "#AD3512",
    dot: "#E85D2A",
    summary: "Takes damage at end of turn; physical attack is reduced.",
  },
  poisoned: {
    label: "Poisoned",
    bg: "#F4E6F7",
    text: "#7B2C8F",
    dot: "#8E44AD",
    summary: "Takes damage at end of turn.",
  },
  "badly-poisoned": {
    label: "Badly Poisoned",
    bg: "#EFE2F5",
    text: "#5E217A",
    dot: "#6C3483",
    summary: "Takes increasing damage each turn.",
  },
  paralyzed: {
    label: "Paralyzed",
    bg: "#FBF3D0",
    text: "#7A5B00",
    dot: "#D4A700",
    summary: "Reduced speed; chance to be unable to act.",
  },
  frozen: {
    label: "Frozen",
    bg: "#E3F5F7",
    text: "#1A6673",
    dot: "#2FA7B8",
    summary: "Cannot take actions; chance to thaw each turn.",
  },
  asleep: {
    label: "Asleep",
    bg: "#E3F0FC",
    text: "#1D5DA8",
    dot: "#4A94D4",
    summary: "Cannot take actions; chance to wake up.",
  },
  confused: {
    label: "Confused",
    bg: "#FBF0DC",
    text: "#8C5300",
    dot: "#D98A0B",
    summary: "May hurt itself instead of attacking. Coexists with a primary condition.",
  },
  flinching: {
    label: "Flinch",
    bg: "#ECEAE6",
    text: "#57524A",
    dot: "#7E786F",
    summary: "Cannot act this turn. Clears when resolved or when fainted.",
  },
};

export function isPrimaryCondition(value: unknown): value is PrimaryCondition {
  return typeof value === "string" && PRIMARY_CONDITION_SET.has(value);
}
