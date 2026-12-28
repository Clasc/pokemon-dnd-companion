import { useAppStore } from "@/store";
import { createSampleSave } from "@/data/sampleSave";

const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const originalRandomUUID = globalThis.crypto.randomUUID;

beforeEach(() => {
  // Simulate http://<lan-ip> non-secure contexts where crypto.randomUUID is undefined.
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    configurable: true,
    value: undefined,
  });
  useAppStore.getState().resetAll();
});

afterAll(() => {
  Object.defineProperty(globalThis.crypto, "randomUUID", {
    configurable: true,
    value: originalRandomUUID,
  });
});

describe("ID generation without crypto.randomUUID (LAN http://)", () => {
  it("adds Pokémon to the party with unique valid UUID keys", () => {
    const id1 = useAppStore.getState().addPokemon({ species: "Bulbasaur" });
    const id2 = useAppStore.getState().addPokemon({ species: "Charmander" });

    expect(id1).not.toBeNull();
    expect(id2).not.toBeNull();
    expect(id1).not.toBe(id2);
    expect(UUID_V4_RE.test(id1!)).toBe(true);
    expect(Object.keys(useAppStore.getState().pokemonTeam)).toHaveLength(2);
  });

  it("adds inventory items with unique valid UUIDs", () => {
    useAppStore.getState().createTrainer({ name: "Red", maxHP: 40 });
    useAppStore.getState().addInventoryItem("Potion", 1, "First stack");
    useAppStore.getState().addInventoryItem("Super Potion", 2);

    const items = useAppStore.getState().trainer!.inventory;
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(UUID_V4_RE.test(item.id)).toBe(true);
    }
  });

  it("builds a sample save with distinct party and inventory IDs", () => {
    const save = createSampleSave();
    const keys = Object.keys(save.pokemonTeam);
    expect(keys).toHaveLength(4);
    for (const key of keys) {
      expect(UUID_V4_RE.test(key)).toBe(true);
    }
    for (const item of save.trainer!.inventory) {
      expect(UUID_V4_RE.test(item.id)).toBe(true);
    }
  });
});
