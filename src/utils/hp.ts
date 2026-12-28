export type HpTier = "high" | "mid" | "low" | "fainted";

/**
 * Single canonical HP tier rule used by cards, trainer strip, sheets, and party pips:
 *   >50% green · 25–50% amber · 0 < hp < 25% red · 0 HP fainted (stone)
 */
export function getHpTier(currentHP: number, maxHP: number): HpTier {
  if (maxHP <= 0 || currentHP <= 0) return "fainted";
  const ratio = currentHP / maxHP;
  if (ratio > 0.5) return "high";
  if (ratio >= 0.25) return "mid";
  return "low";
}

export function getHpPercent(currentHP: number, maxHP: number): number {
  if (maxHP <= 0) return 0;
  return Math.min(100, Math.max(0, (currentHP / maxHP) * 100));
}

export function hpBarClass(tier: HpTier): string {
  switch (tier) {
    case "high":
      return "bg-hp-high-bar";
    case "mid":
      return "bg-hp-mid-bar";
    case "low":
      return "bg-hp-low-bar";
    case "fainted":
      return "bg-hp-fainted";
  }
}

export function hpTextClass(tier: HpTier): string {
  switch (tier) {
    case "high":
      return "text-ink";
    case "mid":
      return "text-hp-mid";
    case "low":
      return "text-hp-low";
    case "fainted":
      return "text-ink-muted";
  }
}

export function hpRingHex(tier: HpTier): string {
  switch (tier) {
    case "high":
      return "#22704A";
    case "mid":
      return "#C47B12";
    case "low":
      return "#C62828";
    case "fainted":
      return "#B5ADA0";
  }
}
