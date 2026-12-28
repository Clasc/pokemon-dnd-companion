import type { AbilityScores } from "./ability";

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  description?: string;
}

export interface Trainer {
  name: string;
  class: string;
  level: number;
  currentHP: number;
  maxHP: number;
  attributes: AbilityScores;
  inventory: InventoryItem[];
  pokedollars: number;
}
