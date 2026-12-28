import type { AbilityScores } from "./ability";

export type ActionType = "action" | "bonus action";

/** Homebrew damage dice from the campaign's attack rules (doc/attacks.md). */
export type DamageDice = "d4" | "d6" | "d10";

export interface Attack {
  name: string;
  currentPp: number;
  maxPp: number;
  actionType: ActionType;
  moveBonus: number;
  specialEffect?: string;
  damageDice?: DamageDice;
  description?: string;
}

export type PokemonType =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

/** Mutually exclusive primary status conditions (fainted is derived from HP = 0). */
export type PrimaryCondition =
  | "burned"
  | "poisoned"
  | "badly-poisoned"
  | "paralyzed"
  | "frozen"
  | "asleep";

export interface Pokemon {
  /** Species name, e.g. "Pikachu". Renamed from legacy `type` to avoid confusion with elemental types. */
  species: string;
  /** Optional nickname. Display name falls back to species. */
  nickname?: string;
  type1?: PokemonType;
  type2?: PokemonType;
  level: number;
  currentHP: number;
  maxHP: number;
  /** Progress toward next level (0 <= xpIntoLevel < xpForNextLevel(level)). */
  xpIntoLevel: number;
  attributes: AbilityScores;
  armorClass: number;
  /** Compact array of 0..4 attacks — never sparse. */
  attacks: Attack[];
  status?: PrimaryCondition;
  confused?: boolean;
  flinching?: boolean;
  spriteUrl?: string;
}

export type PokemonTeam = Record<string, Pokemon>;
