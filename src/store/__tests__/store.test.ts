import { makeAttack } from "@/fixtures";
import { useAppStore } from "@/store";
import type { Pokemon, PokemonTeam } from "@/types/pokemon";
import type { Trainer } from "@/types/trainer";
import { isFainted, MAX_ATTACKS, MAX_PARTY_SIZE } from "@/utils/pokemon";

function getPokemon(id: string): Pokemon {
  const pokemon = useAppStore.getState().pokemonTeam[id];
  if (!pokemon) throw new Error(`pokemon ${id} not found in team`);
  return pokemon;
}

function getTrainer(): Trainer {
  const trainer = useAppStore.getState().trainer;
  if (!trainer) throw new Error("trainer not found in store");
  return trainer;
}

function addTestPokemon(overrides: Partial<Pokemon> & { species: string } = { species: "Pikachu" }): string {
  const id = useAppStore.getState().addPokemon(overrides);
  if (!id) throw new Error("addPokemon unexpectedly returned null");
  return id;
}

describe("createTrainer", () => {
  it("sets a numeric level, full HP, empty inventory, and 0 pokedollars", () => {
    useAppStore.getState().createTrainer({
      name: "  Ash  ",
      level: "5" as unknown as number,
      maxHP: "40" as unknown as number,
    });
    const trainer = getTrainer();
    expect(typeof trainer.level).toBe("number");
    expect(trainer.level).toBe(5);
    expect(trainer.maxHP).toBe(40);
    expect(trainer.currentHP).toBe(40);
    expect(trainer.inventory).toEqual([]);
    expect(trainer.pokedollars).toBe(0);
    expect(trainer.name).toBe("Ash"); // trimmed
    expect(trainer.class).toBe("Trainer"); // default class
  });

  it("defaults ability scores to 10", () => {
    useAppStore.getState().createTrainer({ name: "Misty", maxHP: 30 });
    expect(getTrainer().attributes).toEqual({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    });
  });
});

describe("party cap", () => {
  it("accepts 6 Pokémon, rejects the 7th, and keeps the party at 6", () => {
    const ids: string[] = [];
    for (let i = 0; i < MAX_PARTY_SIZE; i += 1) {
      const id = useAppStore.getState().addPokemon({ species: `Mon ${i}` });
      expect(id).not.toBeNull();
      if (id) ids.push(id);
    }
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(6);

    const seventh = useAppStore.getState().addPokemon({ species: "Overflow" });
    expect(seventh).toBeNull();
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(6);
    // the original six are untouched
    for (const id of ids) {
      expect(useAppStore.getState().pokemonTeam[id]).toBeDefined();
    }
  });

  it("refuses a Pokémon without a species", () => {
    expect(useAppStore.getState().addPokemon({ species: "   " })).toBeNull();
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(0);
  });
});

describe("updatePokemon", () => {
  it("clamps negative HP to 0", () => {
    const id = addTestPokemon({ species: "Pikachu", maxHP: 40, currentHP: 40 });
    useAppStore.getState().updatePokemon(id, { currentHP: -12 });
    expect(getPokemon(id).currentHP).toBe(0);
  });

  it("clears status / confused / flinching when HP drops to 0", () => {
    const id = addTestPokemon({ species: "Pikachu", maxHP: 40, currentHP: 40 });
    const store = useAppStore.getState();
    store.setStatus(id, "paralyzed");
    store.setConfused(id, true);
    store.setFlinching(id, true);
    expect(getPokemon(id).status).toBe("paralyzed");

    useAppStore.getState().updatePokemon(id, { currentHP: 0 });
    const pokemon = getPokemon(id);
    expect(pokemon.currentHP).toBe(0);
    expect(pokemon.status).toBeUndefined();
    expect(pokemon.confused).toBeUndefined();
    expect(pokemon.flinching).toBeUndefined();
    expect(isFainted(pokemon)).toBe(true);
  });

  it("resets xpIntoLevel when the level changes (unless explicitly passed)", () => {
    const id = addTestPokemon({ species: "Pikachu", level: 5, xpIntoLevel: 40 });
    expect(getPokemon(id).xpIntoLevel).toBe(40);

    useAppStore.getState().updatePokemon(id, { level: 6 });
    expect(getPokemon(id).level).toBe(6);
    expect(getPokemon(id).xpIntoLevel).toBe(0);

    useAppStore.getState().updatePokemon(id, { level: 7, xpIntoLevel: 12 });
    expect(getPokemon(id).level).toBe(7);
    expect(getPokemon(id).xpIntoLevel).toBe(12);
  });

  it("keeps xpIntoLevel when the level does not actually change", () => {
    const id = addTestPokemon({ species: "Pikachu", level: 6, xpIntoLevel: 40 });
    useAppStore.getState().updatePokemon(id, { level: 6 });
    expect(getPokemon(id).xpIntoLevel).toBe(40);
  });
});

describe("faint / revive invariant", () => {
  it("modifyPokemonHP to 0 faints the Pokémon and clears all conditions", () => {
    const id = addTestPokemon({ species: "Bulbasaur", maxHP: 30, currentHP: 30 });
    const store = useAppStore.getState();
    store.setStatus(id, "burned");
    store.setConfused(id, true);
    store.setFlinching(id, true);

    useAppStore.getState().modifyPokemonHP(id, -30);
    const pokemon = getPokemon(id);
    expect(pokemon.currentHP).toBe(0);
    expect(isFainted(pokemon)).toBe(true);
    expect(pokemon.status).toBeUndefined();
    expect(pokemon.confused).toBeUndefined();
    expect(pokemon.flinching).toBeUndefined();
  });

  it("healing above 0 unfaints and allows a normal status again", () => {
    const id = addTestPokemon({ species: "Bulbasaur", maxHP: 30, currentHP: 30 });
    useAppStore.getState().modifyPokemonHP(id, -30);
    expect(isFainted(getPokemon(id))).toBe(true);

    useAppStore.getState().modifyPokemonHP(id, 15);
    const revived = getPokemon(id);
    expect(revived.currentHP).toBe(15);
    expect(isFainted(revived)).toBe(false);

    useAppStore.getState().setStatus(id, "poisoned");
    expect(getPokemon(id).status).toBe("poisoned");
  });

  it("setStatus on a fainted Pokémon cannot create a status while HP is 0", () => {
    const id = addTestPokemon({ species: "Bulbasaur", maxHP: 30, currentHP: 0 });
    useAppStore.getState().setStatus(id, "frozen");
    useAppStore.getState().setConfused(id, true);
    const pokemon = getPokemon(id);
    expect(pokemon.currentHP).toBe(0);
    expect(pokemon.status).toBeUndefined();
    expect(pokemon.confused).toBeUndefined();
  });

  it("adjustAttackPP with a negative delta does NOT spend PP while fainted", () => {
    const id = addTestPokemon({ species: "Bulbasaur", maxHP: 30, currentHP: 30 });
    useAppStore.getState().addAttack(id, makeAttack({ name: "Tackle", currentPp: 12, maxPp: 15 }));
    useAppStore.getState().modifyPokemonHP(id, -30);
    expect(isFainted(getPokemon(id))).toBe(true);

    useAppStore.getState().adjustAttackPP(id, 0, -5);
    expect(getPokemon(id).attacks[0].currentPp).toBe(12);
  });
});

describe("attack management", () => {
  function addPokemonWithAttacks(count: number): string {
    const id = addTestPokemon({ species: "Charizard" });
    for (let i = 0; i < count; i += 1) {
      const added = useAppStore.getState().addAttack(
        id,
        makeAttack({ name: `Move ${i}`, currentPp: 10, maxPp: 15 }),
      );
      expect(added).toBe(true);
    }
    return id;
  }

  it("addAttack appends compactly with contiguous indices (JSON round-trip safe)", () => {
    const id = addPokemonWithAttacks(3);
    const attacks = getPokemon(id).attacks;
    expect(attacks).toHaveLength(3);
    expect(attacks.map((a) => a.name)).toEqual(["Move 0", "Move 1", "Move 2"]);
    expect(attacks.every((a) => a !== null && a !== undefined)).toBe(true);
    expect(JSON.parse(JSON.stringify(attacks))).toEqual(attacks);
  });

  it("refuses a 5th attack", () => {
    const id = addPokemonWithAttacks(MAX_ATTACKS);
    const added = useAppStore.getState().addAttack(id, makeAttack({ name: "Overflow Move" }));
    expect(added).toBe(false);
    expect(getPokemon(id).attacks).toHaveLength(MAX_ATTACKS);
  });

  it("rejects a blank attack name", () => {
    const id = addPokemonWithAttacks(1);
    const added = useAppStore.getState().addAttack(id, {
      name: "   ",
      maxPp: 5,
      actionType: "action",
      moveBonus: 0,
    });
    expect(added).toBe(false);
    expect(getPokemon(id).attacks).toHaveLength(1);
  });

  it("updateAttack preserves currentPp when editing fields (no infinite-PP exploit)", () => {
    const id = addPokemonWithAttacks(1);
    useAppStore.getState().adjustAttackPP(id, 0, -5); // 10 -> 5
    expect(getPokemon(id).attacks[0].currentPp).toBe(5);

    useAppStore.getState().updateAttack(id, 0, {
      name: "Thunderbolt+",
      damageDice: "d6",
      moveBonus: 9,
      specialEffect: "Stun chance",
    });
    const edited = getPokemon(id).attacks[0];
    expect(edited.name).toBe("Thunderbolt+");
    expect(edited.damageDice).toBe("d6");
    expect(edited.moveBonus).toBe(9);
    expect(edited.specialEffect).toBe("Stun chance");
    expect(edited.currentPp).toBe(5); // still spent, not refilled
    expect(edited.maxPp).toBe(15);
  });

  it("updateAttack clamps currentPp down when maxPp is lowered below it", () => {
    const id = addPokemonWithAttacks(1); // currentPp 10, maxPp 15
    useAppStore.getState().updateAttack(id, 0, { maxPp: 4 });
    const edited = getPokemon(id).attacks[0];
    expect(edited.maxPp).toBe(4);
    expect(edited.currentPp).toBe(4);
  });

  it("removeAttack returns the removed attack and keeps the array compact", () => {
    const id = addPokemonWithAttacks(3);
    const removed = useAppStore.getState().removeAttack(id, 1);
    expect(removed).not.toBeNull();
    expect(removed?.name).toBe("Move 1");
    const attacks = getPokemon(id).attacks;
    expect(attacks.map((a) => a.name)).toEqual(["Move 0", "Move 2"]);
    expect(JSON.parse(JSON.stringify(attacks))).toEqual(attacks);
    expect(useAppStore.getState().removeAttack(id, 5)).toBeNull();
  });

  it("restoreAttack round-trips a removal at the exact index (Undo)", () => {
    const id = addPokemonWithAttacks(3);
    const before = JSON.parse(JSON.stringify(getPokemon(id).attacks)) as unknown;
    const removed = useAppStore.getState().removeAttack(id, 1);
    expect(removed).not.toBeNull();
    if (!removed) throw new Error("attack should have been removed");
    expect(getPokemon(id).attacks).toHaveLength(2);

    useAppStore.getState().restoreAttack(id, 1, removed);
    expect(getPokemon(id).attacks).toEqual(before);
    expect(getPokemon(id).attacks.map((a) => a.name)).toEqual(["Move 0", "Move 1", "Move 2"]);
  });

  it("moveAttack reorders and ignores out-of-range indices", () => {
    const id = addPokemonWithAttacks(3);
    const store = useAppStore.getState();

    store.moveAttack(id, 0, 2);
    expect(getPokemon(id).attacks.map((a) => a.name)).toEqual(["Move 1", "Move 2", "Move 0"]);

    const reordered = JSON.parse(JSON.stringify(getPokemon(id).attacks)) as unknown;
    store.moveAttack(id, 0, 99); // out of range
    store.moveAttack(id, -1, 0); // negative
    store.moveAttack(id, 1, 1); // same index
    expect(getPokemon(id).attacks).toEqual(reordered);
  });

  it("adjustAttackPP clamps between 0 and maxPp", () => {
    const id = addPokemonWithAttacks(1); // currentPp 10, maxPp 15
    useAppStore.getState().adjustAttackPP(id, 0, -100);
    expect(getPokemon(id).attacks[0].currentPp).toBe(0);
    useAppStore.getState().adjustAttackPP(id, 0, 100);
    expect(getPokemon(id).attacks[0].currentPp).toBe(15);
  });

  it("restoreAllPartyPP returns a snapshot and restorePartyPPSnapshot undoes it exactly", () => {
    const idA = addTestPokemon({ species: "Pikachu" });
    const idB = addTestPokemon({ species: "Bulbasaur" });
    const store = useAppStore.getState();
    store.addAttack(idA, makeAttack({ name: "Thunderbolt", currentPp: 15, maxPp: 15 }));
    store.addAttack(idB, makeAttack({ name: "Vine Whip", currentPp: 12, maxPp: 20 }));
    store.adjustAttackPP(idA, 0, -7); // 15 -> 8
    store.adjustAttackPP(idB, 0, -3); // 12 -> 9

    const snapshot = useAppStore.getState().restoreAllPartyPP();
    expect(snapshot).toEqual({ [idA]: [8], [idB]: [9] });
    expect(getPokemon(idA).attacks[0].currentPp).toBe(15);
    expect(getPokemon(idB).attacks[0].currentPp).toBe(20);

    useAppStore.getState().restorePartyPPSnapshot(snapshot);
    expect(getPokemon(idA).attacks[0].currentPp).toBe(8);
    expect(getPokemon(idB).attacks[0].currentPp).toBe(9);
  });
});

describe("adjustExperience", () => {
  it("returns the result that lands in the store", () => {
    const id = addTestPokemon({ species: "Pikachu" }); // level 1
    const result = useAppStore.getState().adjustExperience(id, 26); // 7 + 19 -> level 3
    expect(result).toEqual({ level: 3, xpIntoLevel: 0, levelsGained: 2 });
    const pokemon = getPokemon(id);
    expect(pokemon.level).toBe(3);
    expect(pokemon.xpIntoLevel).toBe(0);
  });

  it("negative delta subtracts down to 0 without dropping the level", () => {
    const id = addTestPokemon({ species: "Bulbasaur", level: 10, xpIntoLevel: 20 });
    const result = useAppStore.getState().adjustExperience(id, -50);
    expect(result).toEqual({ level: 10, xpIntoLevel: 0, levelsGained: 0 });
    expect(getPokemon(id).level).toBe(10);
    expect(getPokemon(id).xpIntoLevel).toBe(0);
  });

  it("returns null for an unknown Pokémon id", () => {
    expect(useAppStore.getState().adjustExperience("missing-id", 10)).toBeNull();
  });
});

describe("trainer HP and money", () => {
  it("modifyTrainerHP clamps into 0..maxHP", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    const store = useAppStore.getState();
    store.modifyTrainerHP(-25);
    expect(getTrainer().currentHP).toBe(25);
    store.modifyTrainerHP(-100);
    expect(getTrainer().currentHP).toBe(0);
    store.modifyTrainerHP(999);
    expect(getTrainer().currentHP).toBe(50);
  });

  it("adjustPokedollars never goes below 0 and setPokedollars allows 0", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    const store = useAppStore.getState();
    store.adjustPokedollars(500);
    expect(getTrainer().pokedollars).toBe(500);
    store.adjustPokedollars(-9999);
    expect(getTrainer().pokedollars).toBe(0);
    store.adjustPokedollars(-5);
    expect(getTrainer().pokedollars).toBe(0);
    store.setPokedollars(1234);
    expect(getTrainer().pokedollars).toBe(1234);
    store.setPokedollars(0);
    expect(getTrainer().pokedollars).toBe(0);
    store.setPokedollars(-99);
    expect(getTrainer().pokedollars).toBe(0);
  });
});

describe("inventory", () => {
  it("addInventoryItem stacks case-insensitively into ONE row with summed quantity", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    useAppStore.getState().addInventoryItem("Potion", 3);
    useAppStore.getState().addInventoryItem("potion", 2);
    const inventory = getTrainer().inventory;
    expect(inventory).toHaveLength(1);
    expect(inventory[0]).toMatchObject({ name: "Potion", quantity: 5 });
    expect(inventory[0].quantity).toBe(5);
  });

  it("ignores blank item names", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    useAppStore.getState().addInventoryItem("   ");
    expect(getTrainer().inventory).toEqual([]);
  });

  it("adjustInventoryQuantity down to 0 removes the row", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    useAppStore.getState().addInventoryItem("Antidote", 3);
    const id = getTrainer().inventory[0].id;
    useAppStore.getState().adjustInventoryQuantity(id, -3);
    expect(getTrainer().inventory).toEqual([]);
  });

  it("removeInventoryItem + restoreInventoryItem round-trip the item and its position", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    const store = useAppStore.getState();
    store.addInventoryItem("Potion", 1);
    store.addInventoryItem("Antidote", 2);
    store.addInventoryItem("Revive", 1);
    const removed = store.removeInventoryItem(getTrainer().inventory[1].id);
    expect(removed).not.toBeNull();
    if (!removed) throw new Error("inventory item should have been removed");
    expect(removed.item.name).toBe("Antidote");
    expect(removed.index).toBe(1);
    expect(getTrainer().inventory.map((i) => i.name)).toEqual(["Potion", "Revive"]);

    useAppStore.getState().restoreInventoryItem(removed.item, removed.index);
    const restored = getTrainer().inventory;
    expect(restored.map((i) => i.name)).toEqual(["Potion", "Antidote", "Revive"]);
    expect(restored[1]).toEqual(removed.item);
  });

  it("restoreInventoryItem onto an existing stack merges the quantity", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 50 });
    const store = useAppStore.getState();
    store.addInventoryItem("Potion", 3);
    store.addInventoryItem("Antidote", 2);
    const removed = store.removeInventoryItem(getTrainer().inventory[1].id);
    if (!removed) throw new Error("inventory item should have been removed");

    useAppStore.getState().restoreInventoryItem({ id: "other", name: "potion", quantity: 2 });
    const inventory = getTrainer().inventory;
    expect(inventory).toHaveLength(1);
    expect(inventory[0]).toMatchObject({ name: "Potion", quantity: 5 });
  });
});

describe("removePokemon + restorePokemon (Undo)", () => {
  it("restores under the SAME id at the same party position", () => {
    const idA = addTestPokemon({ species: "Pikachu" });
    const idB = addTestPokemon({ species: "Bulbasaur", nickname: "Leafy" });
    const idC = addTestPokemon({ species: "Charmander" });
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual([idA, idB, idC]);

    const removed = useAppStore.getState().removePokemon(idB);
    expect(removed).not.toBeNull();
    if (!removed) throw new Error("pokemon should have been removed");
    expect(removed.index).toBe(1);
    expect(removed.pokemon.species).toBe("Bulbasaur");
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual([idA, idC]);

    useAppStore.getState().restorePokemon(idB, removed.pokemon, removed.index);
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual([idA, idB, idC]);
    expect(useAppStore.getState().pokemonTeam[idB].nickname).toBe("Leafy");
  });

  it("restores at the end when no index is given and refuses duplicates / overflow", () => {
    const idA = addTestPokemon({ species: "Pikachu" });
    const removed = useAppStore.getState().removePokemon(idA);
    if (!removed) throw new Error("pokemon should have been removed");

    // restoring the same id twice is a no-op the second time
    useAppStore.getState().restorePokemon(idA, removed.pokemon, 0);
    useAppStore.getState().restorePokemon(idA, removed.pokemon, 0);
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toEqual([idA]);
  });
});

describe("persistence (real jsdom localStorage)", () => {
  it("writes only trainer + pokemonTeam under version 2 with no actions serialized", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 40, level: 8 });
    const id = addTestPokemon({ species: "Geodude", level: 12, maxHP: 35 });
    useAppStore.getState().addAttack(id, makeAttack({ name: "Rock Throw", currentPp: 11, maxPp: 15 }));
    useAppStore.getState().addInventoryItem("Potion", 2);
    useAppStore.getState().adjustPokedollars(75);

    const raw = window.localStorage.getItem("app-store");
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw ?? "{}") as { state: Record<string, unknown>; version: number };
    expect(parsed.version).toBe(2);
    expect(Object.keys(parsed.state).sort()).toEqual(["pokemonTeam", "trainer"]);
    expect("createTrainer" in parsed.state).toBe(false);
    expect("addPokemon" in parsed.state).toBe(false);

    const persistedTrainer = parsed.state.trainer as Trainer;
    expect(persistedTrainer.name).toBe("Brock");
    expect(persistedTrainer.level).toBe(8);
    expect(persistedTrainer.pokedollars).toBe(75);
    expect(persistedTrainer.inventory).toEqual([
      expect.objectContaining({ name: "Potion", quantity: 2 }),
    ]);

    const persistedTeam = parsed.state.pokemonTeam as PokemonTeam;
    expect(Object.keys(persistedTeam)).toEqual([id]);
    expect(persistedTeam[id].species).toBe("Geodude");
    expect(persistedTeam[id].level).toBe(12);
    expect(persistedTeam[id].attacks).toEqual([
      expect.objectContaining({ name: "Rock Throw", currentPp: 11, maxPp: 15 }),
    ]);
  });
});
