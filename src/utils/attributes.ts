import type { AbilityKey, AbilityScores } from "@/types/ability";
import { toInt } from "./number";

export const ABILITY_KEYS: AbilityKey[] = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
];

export const ABILITY_SHORT: Record<AbilityKey, string> = {
  strength: "STR",
  dexterity: "DEX",
  constitution: "CON",
  intelligence: "INT",
  wisdom: "WIS",
  charisma: "CHA",
};

export const ABILITY_LABEL: Record<AbilityKey, string> = {
  strength: "Strength",
  dexterity: "Dexterity",
  constitution: "Constitution",
  intelligence: "Intelligence",
  wisdom: "Wisdom",
  charisma: "Charisma",
};

export const ABILITY_ROLE: Record<AbilityKey, string> = {
  strength: "Physical power & melee attack",
  dexterity: "Agility, reflexes & AC",
  constitution: "Endurance & toughness",
  intelligence: "Reasoning & special attacks",
  wisdom: "Perception & special defense",
  charisma: "Presence & persuasion",
};

export function getAttributeModifier(score: number): number {
  return Math.floor((toInt(score, 10, 1, 30) - 10) / 2);
}

export function formatModifier(score: number): string {
  const mod = getAttributeModifier(score);
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function calculateDefaultAC(dexterity: number): number {
  return Math.max(0, 10 + getAttributeModifier(dexterity));
}

export function defaultAbilities(value = 10): AbilityScores {
  return {
    strength: value,
    dexterity: value,
    constitution: value,
    intelligence: value,
    wisdom: value,
    charisma: value,
  };
}

export function normalizeAttributes(raw: unknown): AbilityScores {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    strength: toInt(r.strength, 10, 1, 30),
    dexterity: toInt(r.dexterity, 10, 1, 30),
    constitution: toInt(r.constitution, 10, 1, 30),
    intelligence: toInt(r.intelligence, 10, 1, 30),
    wisdom: toInt(r.wisdom, 10, 1, 30),
    charisma: toInt(r.charisma, 10, 1, 30),
  };
}
