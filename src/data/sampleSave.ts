import type { SaveData } from "@/types/save";
import { createDefaultPokemon } from "@/utils/pokemon";
import { createDefaultTrainer } from "@/utils/trainer";
import { getPixelSpriteUrl } from "@/lib/pokeapi";
import { createId } from "@/utils/id";

/** Explicit, user-triggered demo save — never auto-injected into the store. */
export function createSampleSave(): SaveData {
  const id = createId;

  const trainer = createDefaultTrainer({
    name: "Ash",
    class: "Ace Trainer",
    level: 6,
    maxHP: 58,
    currentHP: 43,
    pokedollars: 6400,
    attributes: {
      strength: 14,
      dexterity: 13,
      constitution: 15,
      intelligence: 12,
      wisdom: 11,
      charisma: 14,
    },
    inventory: [
      { id: id(), name: "Potion", quantity: 5, description: "Restores HP (house rule)" },
      { id: id(), name: "Super Potion", quantity: 2 },
      { id: id(), name: "Poké Ball", quantity: 8 },
      { id: id(), name: "Great Ball", quantity: 3 },
      { id: id(), name: "Antidote", quantity: 3 },
    ],
  });

  const sparkyId = id();

  const pokemonTeam = {
    [sparkyId]: createDefaultPokemon({
      species: "Pikachu",
      nickname: "Sparky",
      type1: "electric",
      level: 12,
      maxHP: 62,
      currentHP: 54,
      xpIntoLevel: 180,
      armorClass: 14,
      attributes: { strength: 8, dexterity: 16, constitution: 12, intelligence: 12, wisdom: 12, charisma: 13 },
      spriteUrl: getPixelSpriteUrl(25),
      attacks: [
        { name: "Thunderbolt", currentPp: 10, maxPp: 15, actionType: "action", moveBonus: 5, damageDice: "d10", specialEffect: "Paralyze on 20" },
        { name: "Quick Attack", currentPp: 20, maxPp: 20, actionType: "bonus action", moveBonus: 5, damageDice: "d4", description: "Strikes first" },
        { name: "Iron Tail", currentPp: 6, maxPp: 15, actionType: "action", moveBonus: 3, damageDice: "d10" },
      ],
    }),
    [id()]: createDefaultPokemon({
      species: "Charizard",
      nickname: "Blaze",
      type1: "fire",
      type2: "flying",
      level: 18,
      maxHP: 110,
      currentHP: 21,
      xpIntoLevel: 420,
      armorClass: 15,
      status: undefined,
      attributes: { strength: 16, dexterity: 14, constitution: 15, intelligence: 14, wisdom: 13, charisma: 14 },
      spriteUrl: getPixelSpriteUrl(6),
      attacks: [
        { name: "Flamethrower", currentPp: 0, maxPp: 15, actionType: "action", moveBonus: 6, damageDice: "d10" },
        { name: "Air Slash", currentPp: 15, maxPp: 15, actionType: "action", moveBonus: 5, damageDice: "d10" },
      ],
    }),
    [id()]: createDefaultPokemon({
      species: "Bulbasaur",
      nickname: "Ivy",
      type1: "grass",
      type2: "poison",
      level: 8,
      maxHP: 48,
      currentHP: 36,
      xpIntoLevel: 90,
      armorClass: 13,
      status: "poisoned",
      confused: true,
      attributes: { strength: 10, dexterity: 11, constitution: 14, intelligence: 13, wisdom: 14, charisma: 10 },
      spriteUrl: getPixelSpriteUrl(1),
      attacks: [
        { name: "Vine Whip", currentPp: 25, maxPp: 25, actionType: "action", moveBonus: 4, damageDice: "d6" },
        { name: "Sleep Powder", currentPp: 15, maxPp: 15, actionType: "action", moveBonus: 3, specialEffect: "Asleep on 16+ Con save fail" },
      ],
    }),
    [id()]: createDefaultPokemon({
      species: "Squirtle",
      type1: "water",
      level: 7,
      maxHP: 44,
      currentHP: 0,
      armorClass: 14,
      attributes: { strength: 12, dexterity: 10, constitution: 14, intelligence: 10, wisdom: 12, charisma: 11 },
      spriteUrl: getPixelSpriteUrl(7),
      attacks: [
        { name: "Water Gun", currentPp: 25, maxPp: 25, actionType: "action", moveBonus: 3, damageDice: "d6" },
      ],
    }),
  };

  return { trainer, pokemonTeam, activePokemonId: sparkyId };
}
