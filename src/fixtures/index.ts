import type { Attack, Pokemon } from "@/types/pokemon";
import type { Trainer } from "@/types/trainer";
import { createDefaultPokemon } from "@/utils/pokemon";
import { createDefaultTrainer } from "@/utils/trainer";

/** Deterministic valid attack fixture for tests. */
export function makeAttack(overrides: Partial<Attack> = {}): Attack {
  return {
    name: "Thunderbolt",
    currentPp: 15,
    maxPp: 15,
    actionType: "action",
    moveBonus: 5,
    damageDice: "d10",
    ...overrides,
  };
}

/** Deterministic normalized Pokémon fixture for tests. */
export function makePokemon(overrides: Partial<Pokemon> = {}): Pokemon {
  return createDefaultPokemon({
    species: "Pikachu",
    nickname: "Sparky",
    type1: "electric",
    level: 5,
    maxHP: 40,
    currentHP: 40,
    armorClass: 13,
    ...overrides,
  });
}

/** Deterministic normalized Trainer fixture for tests. */
export function makeTrainer(overrides: Partial<Trainer> = {}): Trainer {
  return createDefaultTrainer({
    name: "Red",
    class: "Ace Trainer",
    level: 5,
    maxHP: 50,
    currentHP: 50,
    pokedollars: 2500,
    ...overrides,
  });
}
