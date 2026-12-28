import type { PokemonType } from "@/types/pokemon";

export type Effectiveness = 0 | 0.5 | 1 | 2;

/**
 * Official Gen VI+ type effectiveness specification, verified against PokeAPI damage_relations.
 * Neutral (1x) matchups are implicit so entries cannot be misaligned across 324 columns.
 */
const CHART_SPEC: Record<PokemonType, { two: PokemonType[]; half: PokemonType[]; zero: PokemonType[] }> = {
  grass: { two: ["water", "ground", "rock"], half: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], zero: [] },
  electric: { two: ["water", "flying"], half: ["electric", "grass", "dragon"], zero: ["ground"] },
  dark: { two: ["psychic", "ghost"], half: ["fighting", "dark", "fairy"], zero: [] },
  water: { two: ["fire", "ground", "rock"], half: ["water", "grass", "dragon"], zero: [] },
  fairy: { two: ["fighting", "dragon", "dark"], half: ["fire", "poison", "steel"], zero: [] },
  fighting: { two: ["normal", "ice", "rock", "dark", "steel"], half: ["poison", "flying", "psychic", "bug", "fairy"], zero: ["ghost"] },
  rock: { two: ["fire", "ice", "flying", "bug"], half: ["fighting", "ground", "steel"], zero: [] },
  bug: { two: ["grass", "psychic", "dark"], half: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], zero: [] },
  normal: { two: [], half: ["rock", "steel"], zero: ["ghost"] },
  psychic: { two: ["fighting", "poison"], half: ["psychic", "steel"], zero: ["dark"] },
  dragon: { two: ["dragon"], half: ["steel"], zero: ["fairy"] },
  ice: { two: ["grass", "ground", "flying", "dragon"], half: ["fire", "water", "ice", "steel"], zero: [] },
  poison: { two: ["grass", "fairy"], half: ["poison", "ground", "rock", "ghost"], zero: ["steel"] },
  fire: { two: ["grass", "ice", "bug", "steel"], half: ["fire", "water", "rock", "dragon"], zero: [] },
  ghost: { two: ["psychic", "ghost"], half: ["dark"], zero: ["normal"] },
  flying: { two: ["grass", "fighting", "bug"], half: ["electric", "rock", "steel"], zero: [] },
  steel: { two: ["ice", "rock", "fairy"], half: ["fire", "water", "electric", "steel"], zero: [] },
  ground: { two: ["fire", "electric", "poison", "rock", "steel"], half: ["grass", "bug"], zero: ["flying"] },
};

export const TYPE_CHART: Record<PokemonType, Record<PokemonType, Effectiveness>> = Object.fromEntries(
  (Object.keys(CHART_SPEC) as PokemonType[]).map((attacker) => {
    const row = {} as Record<PokemonType, Effectiveness>;
    for (const defender of Object.keys(CHART_SPEC) as PokemonType[]) {
      row[defender] = 1;
    }
    for (const d of CHART_SPEC[attacker].two) row[d] = 2;
    for (const d of CHART_SPEC[attacker].half) row[d] = 0.5;
    for (const d of CHART_SPEC[attacker].zero) row[d] = 0;
    return [attacker, row];
  }),
) as Record<PokemonType, Record<PokemonType, Effectiveness>>;
