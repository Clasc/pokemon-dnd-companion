import type { Attack, Pokemon } from "@/types/pokemon";
import { isPokemonType } from "@/data/pokemonTypes";
import { isPrimaryCondition } from "@/data/statuses";
import { calculateDefaultAC, normalizeAttributes } from "./attributes";
import { toInt } from "./number";
import { MAX_LEVEL, clampLevel, xpForNextLevel } from "./xp";

export const MAX_PARTY_SIZE = 6;
export const MAX_ATTACKS = 4;
export const POKE_CENTER_COST_PER_POKEMON = 50;

export function getPokemonDisplayName(pokemon: Pick<Pokemon, "nickname" | "species">): string {
  return pokemon.nickname?.trim() || pokemon.species.trim() || "Unnamed Pokémon";
}

export function isFainted(pokemon: Pick<Pokemon, "currentHP">): boolean {
  return pokemon.currentHP <= 0;
}

export function normalizeAttack(raw: unknown): Attack | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  if (!name) return null;

  const maxPp = toInt(r.maxPp, 10, 1, 999);
  const currentPp = toInt(r.currentPp, maxPp, 0, maxPp);
  const actionType = r.actionType === "bonus action" ? "bonus action" : "action";
  const moveBonus = toInt(r.moveBonus, 0, -99, 99);
  const damageDice = r.damageDice === "d4" || r.damageDice === "d6" || r.damageDice === "d10" ? r.damageDice : undefined;
  const specialEffect =
    typeof r.specialEffect === "string" && r.specialEffect.trim() ? r.specialEffect.trim() : undefined;
  const description =
    typeof r.description === "string" && r.description.trim() ? r.description.trim() : undefined;

  return {
    name,
    currentPp,
    maxPp,
    actionType,
    moveBonus,
    ...(damageDice ? { damageDice } : {}),
    ...(specialEffect ? { specialEffect } : {}),
    ...(description ? { description } : {}),
  };
}

export function normalizeAttacks(raw: unknown): Attack[] {
  if (!Array.isArray(raw)) return [];
  const result: Attack[] = [];
  for (const entry of raw) {
    const normalized = normalizeAttack(entry);
    if (normalized) result.push(normalized);
    if (result.length >= MAX_ATTACKS) break;
  }
  return result;
}

export function createDefaultPokemon(overrides: Partial<Pokemon> = {}): Pokemon {
  const maxHP = overrides.maxHP ?? 20;
  return normalizePokemon({
    species: "",
    level: 1,
    armorClass: 10,
    attacks: [],
    ...overrides,
    maxHP,
    currentHP: overrides.currentHP ?? maxHP,
    xpIntoLevel: overrides.xpIntoLevel ?? 0,
  });
}

export function normalizePokemon(raw: Partial<Pokemon>): Pokemon {
  const level = clampLevel(toInt(raw.level, 1));
  const maxHP = toInt(raw.maxHP, 20, 1, 9999);
  const currentHP = toInt(raw.currentHP, maxHP, 0, maxHP);
  const attributes = normalizeAttributes(raw.attributes);
  const type1 = isPokemonType(raw.type1) ? raw.type1 : undefined;
  const type2Raw = isPokemonType(raw.type2) ? raw.type2 : undefined;
  const type2 = type2Raw && type2Raw !== type1 ? type2Raw : undefined;

  const xpCap = level >= MAX_LEVEL ? 0 : Math.max(0, xpForNextLevel(level) - 1);
  const xpIntoLevel = level >= MAX_LEVEL ? 0 : toInt(raw.xpIntoLevel, 0, 0, xpCap);

  const fainted = currentHP <= 0;
  const status = !fainted && isPrimaryCondition(raw.status) ? raw.status : undefined;

  const nickname = typeof raw.nickname === "string" && raw.nickname.trim() ? raw.nickname.trim() : undefined;
  const species = typeof raw.species === "string" ? raw.species.trim() : "";
  const specialSprite =
    typeof raw.spriteUrl === "string" && raw.spriteUrl.trim() ? raw.spriteUrl.trim() : undefined;

  return {
    species,
    ...(nickname ? { nickname } : {}),
    ...(type1 ? { type1 } : {}),
    ...(type2 ? { type2 } : {}),
    level,
    currentHP,
    maxHP,
    xpIntoLevel,
    attributes,
    armorClass: toInt(raw.armorClass, calculateDefaultAC(attributes.dexterity), 0, 999),
    attacks: normalizeAttacks(raw.attacks),
    ...(status ? { status } : {}),
    ...( !fainted && raw.confused ? { confused: true } : {}),
    ...( !fainted && raw.flinching ? { flinching: true } : {}),
    ...(specialSprite ? { spriteUrl: specialSprite } : {}),
  };
}
