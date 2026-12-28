import type { AbilityKey } from "@/types/ability";

export type FieldErrors = Record<string, string>;

export function validateTrainerBasics(input: {
  name: string;
  level: number | string;
  maxHP: number | string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) {
    errors.name = "Enter your trainer's name.";
  }
  const level = Number(input.level);
  if (!Number.isFinite(level) || level < 1 || level > 100) {
    errors.level = "Level must be between 1 and 100.";
  }
  const maxHP = Number(input.maxHP);
  if (input.maxHP === "" || !Number.isFinite(maxHP) || maxHP < 1) {
    errors.maxHP = "Max HP must be at least 1.";
  }
  return errors;
}

export function validatePokemonBasics(input: {
  species: string;
  level: number | string;
  maxHP: number | string;
  currentHP?: number | string;
  armorClass?: number | string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.species.trim()) {
    errors.species = "Choose or type a Pokémon species.";
  }
  const level = Number(input.level);
  if (input.level === "" || !Number.isFinite(level) || level < 1 || level > 100) {
    errors.level = "Level must be between 1 and 100.";
  }
  const maxHP = Number(input.maxHP);
  if (input.maxHP === "" || !Number.isFinite(maxHP) || maxHP < 1) {
    errors.maxHP = "Max HP must be at least 1.";
  } else if (input.currentHP !== undefined && input.currentHP !== "") {
    const currentHP = Number(input.currentHP);
    if (!Number.isFinite(currentHP) || currentHP < 0 || currentHP > maxHP) {
      errors.currentHP = `Current HP must be between 0 and ${Math.round(maxHP)}.`;
    }
  }
  if (input.armorClass !== undefined && input.armorClass !== "") {
    const ac = Number(input.armorClass);
    if (!Number.isFinite(ac) || ac < 0) {
      errors.armorClass = "AC cannot be negative.";
    }
  }
  return errors;
}

export function validateAttackInput(input: {
  name: string;
  maxPp: number | string;
  currentPp?: number | string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) {
    errors.name = "Attack needs a name.";
  }
  const maxPp = Number(input.maxPp);
  if (input.maxPp === "" || !Number.isFinite(maxPp) || maxPp < 1) {
    errors.maxPp = "Max PP must be at least 1.";
  } else if (input.currentPp !== undefined && input.currentPp !== "") {
    const currentPp = Number(input.currentPp);
    if (!Number.isFinite(currentPp) || currentPp < 0 || currentPp > maxPp) {
      errors.currentPp = `PP must be between 0 and ${Math.round(maxPp)}.`;
    }
  }
  return errors;
}

export function validateAbilityStrings(attrs: Record<AbilityKey, string>): FieldErrors {
  const errors: FieldErrors = {};
  for (const [key, raw] of Object.entries(attrs)) {
    if (raw.trim() === "") continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 1 || n > 30) {
      errors[key] = "Score must be 1–30.";
    }
  }
  return errors;
}

/** Focuses the first invalid input inside a container, keyed by `name` or `id` attribute. */
export function focusFirstInvalidField(container: HTMLElement | null, errors: FieldErrors): void {
  if (!container) return;
  const firstKey = Object.keys(errors)[0];
  if (!firstKey) return;
  const target =
    container.querySelector<HTMLElement>(`[name="${firstKey}"]`) ??
    container.querySelector<HTMLElement>(`#${CSS.escape(firstKey)}`);
  target?.focus();
}
