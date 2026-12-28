import { POKEMON_TYPES } from "@/data/pokemonTypes";
import { TYPE_CHART, type Effectiveness } from "@/data/typeChart";
import type { PokemonType } from "@/types/pokemon";
import {
  formatMultiplier,
  getDefensiveMatchupGroups,
  getOffensiveMatchupGroups,
  getSingleEffectiveness,
  type MultiplierGroup,
} from "@/utils/typeEffectiveness";

/**
 * Independent official Gen VI+ damage-relations spec, written out per attacking type.
 * Neutral (1x) matchups are implicit. Written from the official type chart so the
 * product's TYPE_CHART is verified cell-by-cell against ground truth.
 */
type SpecRow = { two: PokemonType[]; half: PokemonType[]; zero: PokemonType[] };

const EXPECTED_SPEC: Record<PokemonType, SpecRow> = {
  normal: { two: [], half: ["rock", "steel"], zero: ["ghost"] },
  fire: { two: ["grass", "ice", "bug", "steel"], half: ["fire", "water", "rock", "dragon"], zero: [] },
  water: { two: ["fire", "ground", "rock"], half: ["water", "grass", "dragon"], zero: [] },
  electric: { two: ["water", "flying"], half: ["electric", "grass", "dragon"], zero: ["ground"] },
  grass: { two: ["water", "ground", "rock"], half: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], zero: [] },
  ice: { two: ["grass", "ground", "flying", "dragon"], half: ["fire", "water", "ice", "steel"], zero: [] },
  fighting: { two: ["normal", "ice", "rock", "dark", "steel"], half: ["poison", "flying", "psychic", "bug", "fairy"], zero: ["ghost"] },
  poison: { two: ["grass", "fairy"], half: ["poison", "ground", "rock", "ghost"], zero: ["steel"] },
  ground: { two: ["fire", "electric", "poison", "rock", "steel"], half: ["grass", "bug"], zero: ["flying"] },
  flying: { two: ["grass", "fighting", "bug"], half: ["electric", "rock", "steel"], zero: [] },
  psychic: { two: ["fighting", "poison"], half: ["psychic", "steel"], zero: ["dark"] },
  bug: { two: ["grass", "psychic", "dark"], half: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], zero: [] },
  rock: { two: ["fire", "ice", "flying", "bug"], half: ["fighting", "ground", "steel"], zero: [] },
  ghost: { two: ["psychic", "ghost"], half: ["dark"], zero: ["normal"] },
  dragon: { two: ["dragon"], half: ["steel"], zero: ["fairy"] },
  dark: { two: ["psychic", "ghost"], half: ["fighting", "dark", "fairy"], zero: [] },
  steel: { two: ["ice", "rock", "fairy"], half: ["fire", "water", "electric", "steel"], zero: [] },
  fairy: { two: ["fighting", "dragon", "dark"], half: ["fire", "poison", "steel"], zero: [] },
};

function buildExpectedMatrix(): Record<PokemonType, Record<PokemonType, Effectiveness>> {
  const matrix = {} as Record<PokemonType, Record<PokemonType, Effectiveness>>;
  for (const attacker of POKEMON_TYPES) {
    const row = {} as Record<PokemonType, Effectiveness>;
    for (const defender of POKEMON_TYPES) {
      row[defender] = 1;
    }
    const spec = EXPECTED_SPEC[attacker];
    for (const defender of spec.two) row[defender] = 2;
    for (const defender of spec.half) row[defender] = 0.5;
    for (const defender of spec.zero) row[defender] = 0;
    matrix[attacker] = row;
  }
  return matrix;
}

function allZeros(): string[] {
  const zeros: string[] = [];
  for (const attacker of POKEMON_TYPES) {
    for (const defender of POKEMON_TYPES) {
      if (TYPE_CHART[attacker][defender] === 0) zeros.push(`${attacker}->${defender}`);
    }
  }
  return zeros;
}

describe("TYPE_CHART — official 18×18 Gen VI+ matrix", () => {
  it("covers all 18 attacker rows with every one of the 18 defenders", () => {
    expect(POKEMON_TYPES).toHaveLength(18);
    expect(Object.keys(TYPE_CHART).sort()).toEqual([...POKEMON_TYPES].sort());
    for (const attacker of POKEMON_TYPES) {
      expect(Object.keys(TYPE_CHART[attacker]).sort()).toEqual([...POKEMON_TYPES].sort());
    }
  });

  it("the inline spec itself covers every attacking type (so the matrix comparison is exhaustive)", () => {
    expect(Object.keys(EXPECTED_SPEC).sort()).toEqual([...POKEMON_TYPES].sort());
  });

  it("matches the independent expected matrix in all 324 cells", () => {
    const expected = buildExpectedMatrix();
    const mismatches: string[] = [];
    let compared = 0;
    for (const attacker of POKEMON_TYPES) {
      for (const defender of POKEMON_TYPES) {
        compared += 1;
        const actual = TYPE_CHART[attacker][defender];
        const want = expected[attacker][defender];
        if (actual !== want) {
          mismatches.push(`${attacker}->${defender}: expected ${want}, got ${actual}`);
        }
      }
    }
    expect(compared).toBe(324);
    expect(mismatches).toEqual([]);
  });

  it("every cell is one of 0 / 0.5 / 1 / 2", () => {
    const invalid: string[] = [];
    for (const attacker of POKEMON_TYPES) {
      for (const defender of POKEMON_TYPES) {
        const value = TYPE_CHART[attacker][defender];
        if (value !== 0 && value !== 0.5 && value !== 1 && value !== 2) {
          invalid.push(`${attacker}->${defender}: ${String(value)}`);
        }
      }
    }
    expect(invalid).toEqual([]);
  });

  it("key verified relations hold", () => {
    expect(TYPE_CHART.electric.rock).toBe(1); // rock does NOT resist electric
    expect(TYPE_CHART.fighting.ghost).toBe(0);
    expect(TYPE_CHART.ghost.normal).toBe(0);
    expect(TYPE_CHART.normal.ghost).toBe(0);
    expect(TYPE_CHART.poison.fairy).toBe(2);
    expect(TYPE_CHART.fairy.poison).toBe(0.5);
    expect(TYPE_CHART.electric.ground).toBe(0);
    expect(TYPE_CHART.dragon.fairy).toBe(0);
    expect(TYPE_CHART.ice.dragon).toBe(2);
    expect(getSingleEffectiveness("electric", "rock")).toBe(1);
    expect(getSingleEffectiveness("ice", "dragon")).toBe(2);
  });

  it("contains exactly the eight official immunity relations", () => {
    const expectedZeros = [
      "dragon->fairy",
      "electric->ground",
      "fighting->ghost",
      "ghost->normal",
      "ground->flying",
      "normal->ghost",
      "poison->steel",
      "psychic->dark",
    ].sort();
    expect(allZeros().sort()).toEqual(expectedZeros);
  });

  it("symmetric sanity invariants", () => {
    // The one symmetric immunity pair: normal <-> ghost.
    expect(TYPE_CHART.normal.ghost).toBe(0);
    expect(TYPE_CHART.ghost.normal).toBe(0);

    // Classic SE / NVE inversion (super-effective one way, not-very-effective the other).
    expect(TYPE_CHART.fire.grass).toBe(2);
    expect(TYPE_CHART.grass.fire).toBe(0.5);

    // Asymmetric immunity: immune to Electric, but Ground still hits Electric super-effective.
    expect(TYPE_CHART.electric.ground).toBe(0);
    expect(TYPE_CHART.ground.electric).toBe(2);

    // A type can never be immune to X while X is simultaneously resisted by it.
    const violations: string[] = [];
    for (const attacker of POKEMON_TYPES) {
      for (const defender of POKEMON_TYPES) {
        if (TYPE_CHART[attacker][defender] === 0 && TYPE_CHART[defender][attacker] === 0.5) {
          violations.push(`${attacker}<->${defender}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});

function typesByMultiplier(groups: MultiplierGroup[], multiplier: number): PokemonType[] {
  return groups.find((g) => g.multiplier === multiplier)?.types ?? [];
}

function totalTypes(groups: MultiplierGroup[]): number {
  return groups.reduce((sum, g) => sum + g.types.length, 0);
}

describe("getDefensiveMatchupGroups", () => {
  it("grass/poison (Venusaur-like) buckets", () => {
    const groups = getDefensiveMatchupGroups(["grass", "poison"]);
    expect(groups.map((g) => g.multiplier)).toEqual([2, 0.5, 0.25, 1]);
    expect([...typesByMultiplier(groups, 2)].sort()).toEqual(["fire", "flying", "ice", "psychic"]);
    expect([...typesByMultiplier(groups, 0.5)].sort()).toEqual([
      "electric",
      "fairy",
      "fighting",
      "water",
    ]);
    expect(typesByMultiplier(groups, 0.25)).toEqual(["grass"]);
    expect(typesByMultiplier(groups, 4)).toEqual([]);
    expect(typesByMultiplier(groups, 0)).toEqual([]);
    expect(typesByMultiplier(groups, 1)).toHaveLength(9);
    expect(totalTypes(groups)).toBe(18);
  });

  it("fire/steel has a 4x ground weakness", () => {
    const groups = getDefensiveMatchupGroups(["fire", "steel"]);
    expect(groups.map((g) => g.multiplier)).toEqual([4, 2, 0.5, 0.25, 0, 1]);
    expect(typesByMultiplier(groups, 4)).toEqual(["ground"]);
    expect([...typesByMultiplier(groups, 2)].sort()).toEqual(["fighting", "water"]);
    expect(typesByMultiplier(groups, 0)).toEqual(["poison"]);
    expect([...typesByMultiplier(groups, 0.25)].sort()).toEqual(["bug", "fairy", "grass", "ice", "steel"]);
    expect(totalTypes(groups)).toBe(18);
  });

  it("fire/flying (Charizard-like): 4x rock, 0x ground, 2x water & electric", () => {
    const groups = getDefensiveMatchupGroups(["fire", "flying"]);
    expect(typesByMultiplier(groups, 4)).toEqual(["rock"]);
    expect(typesByMultiplier(groups, 0)).toEqual(["ground"]);
    expect([...typesByMultiplier(groups, 2)].sort()).toEqual(["electric", "water"]);
    expect([...typesByMultiplier(groups, 0.25)].sort()).toEqual(["bug", "grass"]);
    expect(totalTypes(groups)).toBe(18);
  });

  it("single-type electric has no 4x or 0.25x buckets (weak to ground, resists 5, no immunity)", () => {
    const groups = getDefensiveMatchupGroups(["electric"]);
    const multipliers = groups.map((g) => g.multiplier);
    expect(multipliers).not.toContain(4);
    expect(multipliers).not.toContain(0.25);
    expect(typesByMultiplier(groups, 2)).toEqual(["ground"]);
    expect(typesByMultiplier(groups, 0)).toEqual([]); // an Electric defender is immune to nothing
    expect([...typesByMultiplier(groups, 0.5)].sort()).toEqual(["electric", "flying", "steel"]);
    expect(totalTypes(groups)).toBe(18);
  });

  it("water/ground is immune to electric (immunity multiplies, never adds)", () => {
    const groups = getDefensiveMatchupGroups(["water", "ground"]);
    const zeroGroup = typesByMultiplier(groups, 0);
    expect(zeroGroup).toEqual(["electric"]);
    expect(totalTypes(groups)).toBe(18);
  });

  it("group type lists always sum to 18 across every defender combination checked", () => {
    const combos: PokemonType[][] = [
      ["grass", "poison"],
      ["fire", "steel"],
      ["fire", "flying"],
      ["electric"],
      ["water", "ground"],
      ["psychic", "ghost"],
      ["normal"],
      ["dragon", "flying"],
    ];
    for (const combo of combos) {
      expect(totalTypes(getDefensiveMatchupGroups(combo))).toBe(18);
    }
  });
});

describe("getOffensiveMatchupGroups", () => {
  it("electric offense: 2x water/flying, 0x ground, 1/2x grass/electric/dragon", () => {
    const groups = getOffensiveMatchupGroups("electric");
    expect(groups.map((g) => g.multiplier)).toEqual([2, 0.5, 0, 1]);
    expect([...typesByMultiplier(groups, 2)].sort()).toEqual(["flying", "water"]);
    expect(typesByMultiplier(groups, 0)).toEqual(["ground"]);
    expect([...typesByMultiplier(groups, 0.5)].sort()).toEqual(["dragon", "electric", "grass"]);
    expect(totalTypes(groups)).toBe(18);
  });

  it("every attacking type partitions all 18 defenders exactly once", () => {
    for (const attacking of POKEMON_TYPES) {
      expect(totalTypes(getOffensiveMatchupGroups(attacking))).toBe(18);
    }
  });
});

describe("formatMultiplier", () => {
  it("renders fractional and whole multipliers", () => {
    expect(formatMultiplier(0.25)).toBe("¼×");
    expect(formatMultiplier(0.5)).toBe("½×");
    expect(formatMultiplier(4)).toBe("4×");
    expect(formatMultiplier(2)).toBe("2×");
    expect(formatMultiplier(1)).toBe("1×");
    expect(formatMultiplier(0)).toBe("0×");
  });
});
