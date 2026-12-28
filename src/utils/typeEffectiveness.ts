import { POKEMON_TYPES } from "@/data/pokemonTypes";
import { TYPE_CHART, type Effectiveness } from "@/data/typeChart";
import type { PokemonType } from "@/types/pokemon";

export interface MultiplierGroup {
  multiplier: number;
  types: PokemonType[];
}

export function getSingleEffectiveness(attacking: PokemonType, defending: PokemonType): Effectiveness {
  return TYPE_CHART[attacking][defending];
}

/**
 * Computes combined defensive multipliers for 1 or 2 defending types across all 18 attacking types.
 * Groups by multiplier in useful triage order: 4x, 2x, 1/2x, 1/4x, 0x, 1x (1x last so UI can hide it).
 */
export function getDefensiveMatchupGroups(defenderTypes: PokemonType[]): MultiplierGroup[] {
  const [first, second] = defenderTypes;
  const groups = new Map<number, PokemonType[]>();

  for (const attacker of POKEMON_TYPES) {
    const m1 = TYPE_CHART[attacker][first];
    const m2 = second ? TYPE_CHART[attacker][second] : 1;
    const combined = m1 * m2;
    const list = groups.get(combined) ?? [];
    list.push(attacker);
    groups.set(combined, list);
  }

  const order = [4, 2, 0.5, 0.25, 0, 1];
  const result: MultiplierGroup[] = [];
  for (const multiplier of order) {
    const types = groups.get(multiplier);
    if (types && types.length > 0) result.push({ multiplier, types });
  }
  return result;
}

export function getOffensiveMatchupGroups(attackingType: PokemonType): MultiplierGroup[] {
  const groups = new Map<number, PokemonType[]>();
  for (const defender of POKEMON_TYPES) {
    const m = TYPE_CHART[attackingType][defender];
    const list = groups.get(m) ?? [];
    list.push(defender);
    groups.set(m, list);
  }
  const order = [2, 0.5, 0, 1];
  const result: MultiplierGroup[] = [];
  for (const multiplier of order) {
    const types = groups.get(multiplier);
    if (types && types.length > 0) result.push({ multiplier, types });
  }
  return result;
}

export function formatMultiplier(multiplier: number): string {
  if (multiplier === 0.5) return "½×";
  if (multiplier === 0.25) return "¼×";
  return `${multiplier}×`;
}
