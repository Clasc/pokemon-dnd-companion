export const MIN_LEVEL = 1;
export const MAX_LEVEL = 100;

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(level)));
}

/** Medium Fast (n³) XP required to advance from `level` to `level + 1`. Always >= 7 for valid levels. */
export function xpForNextLevel(level: number): number {
  const l = clampLevel(level);
  if (l >= MAX_LEVEL) return 0;
  return 3 * l * l + 3 * l + 1;
}

export function totalXpForLevel(level: number): number {
  const l = clampLevel(level);
  return l * l * l;
}

export interface ExperienceResult {
  level: number;
  xpIntoLevel: number;
  levelsGained: number;
}

/**
 * Pure XP delta application. Handles multi-level gains up to MAX_LEVEL and clamps negative
 * corrections at 0 XP into the current level (never drops below MIN_LEVEL).
 * `xpForNextLevel` is always >= 7 below MAX_LEVEL, so a level-up loop can never spin infinitely.
 */
export function applyExperience(
  currentLevel: number,
  currentXpIntoLevel: number,
  delta: number,
): ExperienceResult {
  let level = clampLevel(currentLevel);
  let xp = Math.max(0, Number.isFinite(currentXpIntoLevel) ? Math.round(currentXpIntoLevel) : 0);
  const startLevel = level;

  if (level >= MAX_LEVEL) {
    return { level: MAX_LEVEL, xpIntoLevel: 0, levelsGained: 0 };
  }

  xp += Number.isFinite(delta) ? Math.round(delta) : 0;

  while (level < MAX_LEVEL && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }

  if (level >= MAX_LEVEL) {
    xp = 0;
  } else if (xp < 0) {
    xp = 0;
  }

  return { level, xpIntoLevel: xp, levelsGained: level - startLevel };
}
