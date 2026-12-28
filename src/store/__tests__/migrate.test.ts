import { makeAttack } from "@/fixtures";
import { useAppStore } from "@/store";
import { SAVE_SCHEMA_VERSION, migratePersistedState, normalizeSaveData } from "@/store/migrate";
import type { Attack, Pokemon } from "@/types/pokemon";
import { isFainted } from "@/utils/pokemon";
import { totalXpForLevel, xpForNextLevel } from "@/utils/xp";

function legacyPokemon(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    type: "Pikachu",
    name: "Pikachu",
    level: 3,
    maxHP: 30,
    currentHP: 30,
    ...overrides,
  };
}

function migrateOne(raw: Record<string, unknown>): Pokemon {
  const data = normalizeSaveData({ trainer: null, pokemonTeam: { legacy: raw } });
  const pokemon = data.pokemonTeam.legacy;
  if (!pokemon) throw new Error("legacy Pokémon failed to migrate");
  return pokemon;
}

describe("normalizeSaveData — legacy trainer", () => {
  it("coerces string level, defaults pokedollars and inventory", () => {
    const data = normalizeSaveData({
      trainer: {
        name: "Ash",
        level: "5", // legacy stored numbers as strings
        maxHP: 40,
        currentHP: 20,
        pokedollars: undefined, // legacy key missing entirely
        // no inventory key at all
      },
    });
    const trainer = data.trainer;
    expect(trainer).not.toBeNull();
    if (!trainer) throw new Error("trainer should have migrated");
    expect(trainer.level).toBe(5);
    expect(typeof trainer.level).toBe("number");
    expect(trainer.maxHP).toBe(40);
    expect(trainer.currentHP).toBe(20);
    expect(trainer.pokedollars).toBe(0);
    expect(typeof trainer.pokedollars).toBe("number");
    expect(trainer.inventory).toEqual([]);
    expect(trainer.name).toBe("Ash");
    expect(trainer.class).toBe("Trainer");
    expect(trainer.attributes).toEqual({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    });
  });

  it("treats a completely empty trainer record as absent", () => {
    expect(normalizeSaveData({ trainer: {}, pokemonTeam: {} }).trainer).toBeNull();
    expect(normalizeSaveData({ trainer: null, pokemonTeam: {} }).trainer).toBeNull();
  });
});

describe("normalizeSaveData — legacy Pokémon", () => {
  it("takes species from legacy `name` field when it matches `type`, without a nickname", () => {
    const pokemon = migrateOne(legacyPokemon({}));
    expect(pokemon.species).toBe("Pikachu");
    expect(pokemon.nickname).toBeUndefined();
    expect(pokemon.level).toBe(3);
    expect(pokemon.maxHP).toBe(30);
    expect(pokemon.currentHP).toBe(30);
  });

  it("keeps a distinct legacy `name` as the nickname", () => {
    const pokemon = migrateOne(legacyPokemon({ name: "Sparky" }));
    expect(pokemon.species).toBe("Pikachu");
    expect(pokemon.nickname).toBe("Sparky");
  });

  it("maps xpSinceLevelUp into xpIntoLevel when it fits the level window", () => {
    const pokemon = migrateOne(legacyPokemon({ level: 5, xpSinceLevelUp: 20 }));
    expect(pokemon.level).toBe(5);
    expect(pokemon.xpIntoLevel).toBe(20);
    expect(pokemon.xpIntoLevel).toBeLessThan(xpForNextLevel(pokemon.level));
  });

  it("preserves saved level on legacy xpSinceLevelUp overflow and keeps remainder in-window", () => {
    // applyExperience(1, 0, 10) consumes the level-1 threshold (7) and keeps 3; saved level 1 is authoritative.
    const pokemon = migrateOne(legacyPokemon({ level: 1, xpSinceLevelUp: 10 }));
    expect(pokemon.level).toBe(1);
    expect(pokemon.xpIntoLevel).toBe(3);
    expect(pokemon.xpIntoLevel).toBeLessThan(xpForNextLevel(pokemon.level));

    // Exactly 7 + 19 = 26 XP: both thresholds' worth consumed, remainder 0, level preserved.
    const exact = migrateOne(legacyPokemon({ level: 1, xpSinceLevelUp: 26 }));
    expect(exact.level).toBe(1);
    expect(exact.xpIntoLevel).toBe(0);
    expect(exact.xpIntoLevel).toBeLessThan(xpForNextLevel(exact.level));
  });

  it("never hangs on legacy experienceToNext: 0 and keeps XP in-window", () => {
    const inWindow = migrateOne(
      legacyPokemon({ level: 5, experience: totalXpForLevel(5) + 10, experienceToNext: 0 }),
    );
    expect(inWindow.xpIntoLevel).toBe(10);

    const overflowed = migrateOne(legacyPokemon({ level: 5, experience: 1000, experienceToNext: 0 }));
    expect(overflowed.xpIntoLevel).toBeLessThan(xpForNextLevel(overflowed.level));
    expect(overflowed.species).toBe("Pikachu");
  });

  it("does NOT mark a Pokémon fainted from legacy primaryStatus when HP says otherwise", () => {
    const pokemon = migrateOne(
      legacyPokemon({
        currentHP: 40,
        maxHP: 40,
        primaryStatus: { condition: "fainted", turnsActive: 0 },
      }),
    );
    expect(pokemon.currentHP).toBe(40);
    expect(pokemon.status).toBeUndefined(); // "fainted" is not a PrimaryCondition — HP is source of truth
    expect(isFainted(pokemon)).toBe(false);
  });

  it("clears primaryStatus when currentHP is 0 (HP wins over status)", () => {
    const pokemon = migrateOne(
      legacyPokemon({
        currentHP: 0,
        primaryStatus: { condition: "poisoned", turnsActive: 2 },
      }),
    );
    expect(pokemon.currentHP).toBe(0);
    expect(pokemon.status).toBeUndefined();
    expect(isFainted(pokemon)).toBe(true);
  });

  it("maps legacy primaryStatus objects onto the string status field and drops metadata", () => {
    const pokemon = migrateOne(
      legacyPokemon({
        primaryStatus: { condition: "burned", duration: 3, turnsActive: 2 },
      }),
    );
    expect(pokemon.status).toBe("burned");
    expect(pokemon).not.toHaveProperty("duration");
    expect(pokemon).not.toHaveProperty("turnsActive");
  });

  it("maps legacy confusion objects onto confused: true", () => {
    const pokemon = migrateOne(
      legacyPokemon({ confusion: { condition: "confused", duration: 3 } }),
    );
    expect(pokemon.confused).toBe(true);
  });

  it("maps legacy temporaryEffects flinching onto flinching: true", () => {
    const pokemon = migrateOne(
      legacyPokemon({ temporaryEffects: [{ condition: "flinching", duration: 1 }] }),
    );
    expect(pokemon.flinching).toBe(true);
  });

  it("compacts sparse legacy attacks arrays (null / undefined holes)", () => {
    const attackA: Attack = makeAttack({ name: "Thunderbolt" });
    const attackB: Attack = makeAttack({ name: "Quick Attack", currentPp: 20, maxPp: 20 });
    const pokemon = migrateOne(legacyPokemon({ attacks: [attackA, null, undefined, attackB] }));
    expect(pokemon.attacks).toHaveLength(2);
    expect(pokemon.attacks).toEqual([attackA, attackB]);
    expect(JSON.parse(JSON.stringify(pokemon.attacks))).toEqual(pokemon.attacks);
  });

  it("coerces string maxPp (including \"\") to a safe integer >= 1", () => {
    const pokemon = migrateOne(
      legacyPokemon({
        attacks: [{ name: "Tackle", maxPp: "", currentPp: "", moveBonus: "3", actionType: "action" }],
      }),
    );
    expect(pokemon.attacks).toHaveLength(1);
    expect(pokemon.attacks[0].maxPp).toBeGreaterThanOrEqual(1);
    expect(pokemon.attacks[0].maxPp).toBe(10);
    expect(pokemon.attacks[0].currentPp).toBeLessThanOrEqual(pokemon.attacks[0].maxPp);
    expect(pokemon.attacks[0].moveBonus).toBe(3);
  });

  it("drops Pokémon entries without any species information", () => {
    const data = normalizeSaveData({
      trainer: null,
      pokemonTeam: { a: { level: 5 }, b: { type: "Pikachu", level: 5 } },
    });
    expect(Object.keys(data.pokemonTeam)).toEqual(["b"]);
  });
});

describe("normalizeSaveData — idempotency", () => {
  it("normalizeSaveData(normalizeSaveData(x)) deep-equals normalizeSaveData(x)", () => {
    const legacyState = {
      trainer: {
        name: "Ash",
        level: "5",
        maxHP: 40,
        currentHP: 20,
        pokedollars: undefined,
        inventory: [
          { name: "Potion", quantity: 2 },
          { name: "potion", quantity: 1 },
        ],
      },
      pokemonTeam: {
        a: legacyPokemon({
          name: "Sparky",
          level: 5,
          xpSinceLevelUp: 20,
          primaryStatus: { condition: "burned", duration: 3 },
          confusion: { condition: "confused", duration: 3 },
          temporaryEffects: [{ condition: "flinching" }],
          attacks: [makeAttack({ name: "Thunderbolt" }), null, makeAttack({ name: "Tackle" })],
        }),
        b: legacyPokemon({
          type: "Bulbasaur",
          name: "Bulbasaur",
          level: 10,
          maxHP: 50,
          currentHP: 0,
          primaryStatus: { condition: "poisoned" },
        }),
      },
    };

    const once = normalizeSaveData(legacyState);
    const twice = normalizeSaveData(once);
    expect(twice).toEqual(once);
    // and a third pass stays stable too
    expect(normalizeSaveData(twice)).toEqual(once);
  });

  it("survives garbage input without throwing", () => {
    expect(normalizeSaveData(undefined)).toEqual({ trainer: null, pokemonTeam: {} });
    expect(normalizeSaveData("junk")).toEqual({ trainer: null, pokemonTeam: {} });
    expect(normalizeSaveData(42)).toEqual({ trainer: null, pokemonTeam: {} });
    expect(normalizeSaveData({ pokemonTeam: "not-an-object" })).toEqual({
      trainer: null,
      pokemonTeam: {},
    });
  });
});

describe("migratePersistedState", () => {
  it("normalizes every historical version through the same pure path", () => {
    expect(SAVE_SCHEMA_VERSION).toBe(2);
    const legacy = {
      trainer: { name: "Ash", level: "5", maxHP: 40, currentHP: 20 },
      pokemonTeam: { a: legacyPokemon({}) },
    };
    expect(migratePersistedState(legacy)).toEqual(normalizeSaveData(legacy));
    expect(migratePersistedState(undefined)).toEqual({ trainer: null, pokemonTeam: {} });
  });
});

describe("store hydration from legacy persisted localStorage", () => {
  it("rehydrates a version-0 payload into clean v2 state without crashing on pokedollars", async () => {
    const legacyState = {
      trainer: { name: "Misty", level: "7", maxHP: 45, currentHP: 30 },
      pokemonTeam: {
        x: {
          type: "Starmie",
          name: "Starmie",
          level: 20,
          maxHP: 50,
          currentHP: 50,
          xpSinceLevelUp: 100,
        },
      },
    };
    window.localStorage.setItem("app-store", JSON.stringify({ state: legacyState, version: 0 }));

    await useAppStore.persist.rehydrate();

    const state = useAppStore.getState();
    expect(state.trainer).not.toBeNull();
    expect(state.trainer?.name).toBe("Misty");
    expect(state.trainer?.level).toBe(7);
    expect(typeof state.trainer?.pokedollars).toBe("number");
    expect(state.trainer?.pokedollars).toBe(0);
    expect(state.trainer?.inventory).toEqual([]);
    expect(state.trainer?.currentHP).toBe(30);

    const pokemon = Object.values(state.pokemonTeam)[0];
    expect(pokemon).toBeDefined();
    expect(pokemon?.species).toBe("Starmie");
    expect(pokemon?.nickname).toBeUndefined();
    expect(pokemon?.level).toBe(20);
    expect(pokemon?.xpIntoLevel).toBe(100);
    expect(pokemon?.xpIntoLevel).toBeLessThan(xpForNextLevel(pokemon?.level ?? 1));
  });
});
