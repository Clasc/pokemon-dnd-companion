import { makeAttack, makePokemon, makeTrainer } from "@/fixtures";
import {
  SAVE_APP_ID,
  SAVE_FILE_VERSION,
  buildSaveEnvelope,
  defaultSaveFilename,
  parseSaveText,
  serializeSave,
} from "@/lib/backup";
import { useAppStore } from "@/store";
import type { Pokemon } from "@/types/pokemon";
import type { SaveData } from "@/types/save";

function sampleSave(): SaveData {
  return {
    trainer: makeTrainer({
      inventory: [
        { id: "potion-1", name: "Potion", quantity: 3 },
        { id: "revive-1", name: "Revive", quantity: 1, description: "Revives a fainted Pokémon" },
      ],
      pokedollars: 4321,
    }),
    pokemonTeam: {
      "mon-1": makePokemon({
        attacks: [
          makeAttack({ name: "Thunderbolt", currentPp: 7, maxPp: 15 }),
          makeAttack({ name: "Quick Attack", currentPp: 20, maxPp: 20, moveBonus: 3 }),
        ],
      }),
      "mon-2": makePokemon({ species: "Bulbasaur", nickname: "Leafy", level: 12, maxHP: 44 }),
    },
  };
}

describe("serializeSave / parseSaveText round-trip", () => {
  it("preserves trainer, party, attacks, inventory, and money", () => {
    const original = sampleSave();
    const text = serializeSave(original);
    const parsed = parseSaveText(text);

    expect(parsed.trainer?.name).toBe("Red");
    expect(parsed.trainer?.class).toBe("Ace Trainer");
    expect(parsed.trainer?.pokedollars).toBe(4321);
    expect(parsed.trainer?.inventory).toEqual(original.trainer?.inventory);

    expect(Object.keys(parsed.pokemonTeam)).toEqual(["mon-1", "mon-2"]);
    expect(parsed.pokemonTeam["mon-1"].species).toBe("Pikachu");
    expect(parsed.pokemonTeam["mon-1"].nickname).toBe("Sparky");
    expect(parsed.pokemonTeam["mon-1"].attacks).toEqual([
      makeAttack({ name: "Thunderbolt", currentPp: 7, maxPp: 15 }),
      makeAttack({ name: "Quick Attack", currentPp: 20, maxPp: 20, moveBonus: 3 }),
    ]);
    expect(parsed.pokemonTeam["mon-2"].nickname).toBe("Leafy");
    expect(parsed.pokemonTeam["mon-2"].maxHP).toBe(44);
  });

  it("also accepts the raw Zustand persist shape { state, version }", () => {
    const original = sampleSave();
    const persistShape = JSON.stringify({ state: original, version: 2 });
    const parsed = parseSaveText(persistShape);

    expect(parsed.trainer?.pokedollars).toBe(4321);
    expect(Object.keys(parsed.pokemonTeam)).toEqual(["mon-1", "mon-2"]);
  });

  it("accepts a bare { trainer, pokemonTeam } object", () => {
    const parsed = parseSaveText(JSON.stringify({ trainer: null, pokemonTeam: {} }));
    expect(parsed).toEqual({ trainer: null, pokemonTeam: {} });
  });
});

describe("parseSaveText rejections (friendly errors, store untouched)", () => {
  it("rejects invalid JSON", () => {
    expect(() => parseSaveText("{not json")).toThrow(/isn't valid JSON/);
  });

  it("rejects a JSON array", () => {
    expect(() => parseSaveText("[]")).toThrow(/doesn't contain a save object/);
  });

  it("rejects an object missing trainer / pokemonTeam fields", () => {
    expect(() => parseSaveText("{}")).toThrow(/missing trainer or party fields/);
    expect(() => parseSaveText(JSON.stringify({ trainer: null }))).toThrow(
      /missing trainer or party fields/,
    );
  });

  it("rejects a Pokémon with no species and no legacy type", () => {
    const bad = JSON.stringify({ trainer: null, pokemonTeam: { a: { level: 5 } } });
    expect(() => parseSaveText(bad)).toThrow(/missing its species name/);
  });

  it("accepts a legacy Pokémon that still stores species in `type`", () => {
    const legacy = JSON.stringify({
      trainer: null,
      pokemonTeam: { a: { type: "Pikachu", name: "Sparky", level: 5, maxHP: 30, currentHP: 30 } },
    });
    const parsed = parseSaveText(legacy);
    expect(parsed.pokemonTeam.a.species).toBe("Pikachu");
    expect(parsed.pokemonTeam.a.nickname).toBe("Sparky");
  });

  it("rejects a trainer that is a number or a string", () => {
    expect(() => parseSaveText(JSON.stringify({ trainer: 5, pokemonTeam: {} }))).toThrow(
      /Trainer record in backup is malformed/,
    );
    expect(() => parseSaveText(JSON.stringify({ trainer: "Ash", pokemonTeam: {} }))).toThrow(
      /Trainer record in backup is malformed/,
    );
    expect(() => parseSaveText(JSON.stringify({ trainer: [], pokemonTeam: {} }))).toThrow(
      /Trainer record in backup is malformed/,
    );
  });

  it("rejects an envelope from a different app", () => {
    const text = JSON.stringify({
      app: "some-other-app",
      schemaVersion: 2,
      data: { trainer: null, pokemonTeam: {} },
    });
    expect(() => parseSaveText(text)).toThrow(/different app/);
  });

  it("rejects a schemaVersion newer than supported", () => {
    const text = JSON.stringify({
      app: SAVE_APP_ID,
      schemaVersion: 999,
      data: { trainer: null, pokemonTeam: {} },
    });
    expect(() => parseSaveText(text)).toThrow(/newer version/);
  });

  it("does not mutate the store on either failure or success (parseSaveText is pure)", () => {
    useAppStore.getState().createTrainer({ name: "Brock", maxHP: 40 });
    const id = useAppStore.getState().addPokemon({ species: "Geodude" });
    expect(id).not.toBeNull();
    const before = {
      trainer: JSON.parse(JSON.stringify(useAppStore.getState().trainer)),
      pokemonTeam: JSON.parse(JSON.stringify(useAppStore.getState().pokemonTeam)),
    };

    expect(() => parseSaveText("{broken")).toThrow();
    const otherSave = serializeSave(sampleSave());
    const imported = parseSaveText(otherSave);
    expect(imported.trainer?.name).toBe("Red");

    expect(useAppStore.getState().trainer).toEqual(before.trainer);
    expect(useAppStore.getState().pokemonTeam).toEqual(before.pokemonTeam);
  });
});

describe("buildSaveEnvelope", () => {
  it("produces the app envelope with schemaVersion 2 and an ISO exportedAt", () => {
    const data: SaveData = { trainer: null, pokemonTeam: {} };
    const envelope = buildSaveEnvelope(data);

    expect(envelope.app).toBe("pokemon-dnd-companion");
    expect(envelope.app).toBe(SAVE_APP_ID);
    expect(envelope.schemaVersion).toBe(2);
    expect(envelope.schemaVersion).toBe(SAVE_FILE_VERSION);
    expect(Number.isNaN(Date.parse(envelope.exportedAt))).toBe(false);
    expect(envelope.data).toEqual(data);
  });

  it("normalizes the data it wraps (envelope data is always clean v2)", () => {
    const legacyEntry = {
      type: "Pikachu",
      name: "Pikachu",
      level: "3",
      maxHP: 30,
      currentHP: 30,
    } as unknown as Pokemon;
    const envelope = buildSaveEnvelope({
      trainer: null,
      pokemonTeam: { legacy: legacyEntry },
    });
    expect(envelope.data.pokemonTeam.legacy.species).toBe("Pikachu");
    expect(envelope.data.pokemonTeam.legacy.level).toBe(3);
  });
});

describe("defaultSaveFilename", () => {
  it("formats a stable field-guide filename", () => {
    expect(defaultSaveFilename(new Date(2026, 0, 5))).toBe("pokemon-field-guide-2026-01-05.json");
  });
});
