import type { PokemonType } from "@/types/pokemon";

export const POKEMON_TYPES: PokemonType[] = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
];

export const POKEMON_TYPE_SET: ReadonlySet<string> = new Set(POKEMON_TYPES);

export interface TypeStyle {
  label: string;
  bg: string;
  text: string;
  dot: string;
}

/** Soft tinted pill palette — every text/bg pair verified >= 5.0:1 WCAG AA contrast. */
export const TYPE_META: Record<PokemonType, TypeStyle> = {
  normal: { label: "Normal", bg: "#EFECE6", text: "#575046", dot: "#8A8175" },
  fire: { label: "Fire", bg: "#FCE8E2", text: "#B33419", dot: "#E04A2B" },
  water: { label: "Water", bg: "#E3F0FC", text: "#1D5DA8", dot: "#3B82D6" },
  electric: { label: "Electric", bg: "#FBF3D0", text: "#7A5B00", dot: "#D4A300" },
  grass: { label: "Grass", bg: "#E5F4E6", text: "#23703B", dot: "#3E9B57" },
  ice: { label: "Ice", bg: "#E3F5F7", text: "#1A6673", dot: "#38A3B5" },
  fighting: { label: "Fighting", bg: "#FBE5E3", text: "#A8231A", dot: "#C03028" },
  poison: { label: "Poison", bg: "#F4E6F7", text: "#7B2C8F", dot: "#9B47B0" },
  ground: { label: "Ground", bg: "#F6ECDC", text: "#855316", dot: "#B8792B" },
  flying: { label: "Flying", bg: "#EAEEFB", text: "#46539C", dot: "#7583D6" },
  psychic: { label: "Psychic", bg: "#FCE5EF", text: "#AD2458", dot: "#E04386" },
  bug: { label: "Bug", bg: "#EFF4D9", text: "#5A6E10", dot: "#8BA624" },
  rock: { label: "Rock", bg: "#F1EDE1", text: "#6B5B23", dot: "#9C863E" },
  ghost: { label: "Ghost", bg: "#EBE6F8", text: "#553B8F", dot: "#8263C4" },
  dragon: { label: "Dragon", bg: "#E9E6FC", text: "#4B32B8", dot: "#6C53E0" },
  dark: { label: "Dark", bg: "#EBE8E6", text: "#4D443D", dot: "#6E6259" },
  steel: { label: "Steel", bg: "#EAEEF2", text: "#3F566B", dot: "#6E889E" },
  fairy: { label: "Fairy", bg: "#FBE7EE", text: "#A3305B", dot: "#D45A86" },
};

export function isPokemonType(value: unknown): value is PokemonType {
  return typeof value === "string" && POKEMON_TYPE_SET.has(value);
}
