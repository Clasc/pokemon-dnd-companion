import { makeAttack, makePokemon } from "@/fixtures";
import type { InventoryItem, Trainer } from "@/types/trainer";
import { calculateDefaultAC, formatModifier, getAttributeModifier, normalizeAttributes } from "@/utils/attributes";
import { getHpTier, hpBarClass } from "@/utils/hp";
import { toInt } from "@/utils/number";
import {
  MAX_ATTACKS,
  createDefaultPokemon,
  normalizeAttacks,
  normalizePokemon,
} from "@/utils/pokemon";
import { mergeInventoryStacks, normalizeInventory, normalizeTrainer } from "@/utils/trainer";
import { MAX_LEVEL, applyExperience, xpForNextLevel } from "@/utils/xp";

describe("getHpTier", () => {
  it("classifies boundary HP ratios", () => {
    expect(getHpTier(0, 100)).toBe("fainted");
    expect(getHpTier(50, 0)).toBe("fainted"); // maxHP 0 is always fainted
    expect(getHpTier(50, 100)).toBe("mid"); // exactly 50% is not "high"
    expect(getHpTier(51, 100)).toBe("high");
    expect(getHpTier(25, 100)).toBe("mid"); // exactly 25% is not "low"
    expect(getHpTier(24.9, 100)).toBe("low");
    expect(getHpTier(1, 100)).toBe("low");
    expect(getHpTier(-5, 100)).toBe("fainted");
  });

  it("hpBarClass returns the bg-hp-* class for each tier", () => {
    expect(hpBarClass("high")).toBe("bg-hp-high-bar");
    expect(hpBarClass("mid")).toBe("bg-hp-mid-bar");
    expect(hpBarClass("low")).toBe("bg-hp-low-bar");
    expect(hpBarClass("fainted")).toBe("bg-hp-fainted");
  });
});

describe("xp.ts", () => {
  it("xpForNextLevel uses the Medium Fast cubic curve", () => {
    expect(xpForNextLevel(1)).toBe(7); // 3+3+1
    expect(xpForNextLevel(2)).toBe(19); // 12+6+1
    expect(xpForNextLevel(10)).toBe(331); // 300+30+1
    expect(xpForNextLevel(MAX_LEVEL)).toBe(0);
  });

  it("applyExperience levels up once with an exact threshold", () => {
    expect(applyExperience(1, 0, 7)).toEqual({ level: 2, xpIntoLevel: 0, levelsGained: 1 });
  });

  it("applyExperience carries multi-level overflow correctly (7 + 19 = 26)", () => {
    expect(applyExperience(1, 0, 26)).toEqual({ level: 3, xpIntoLevel: 0, levelsGained: 2 });
    expect(applyExperience(1, 0, 30)).toEqual({ level: 3, xpIntoLevel: 4, levelsGained: 2 });
  });

  it("negative delta clamps xpIntoLevel at 0 without dropping the level", () => {
    expect(applyExperience(5, 10, -50)).toEqual({ level: 5, xpIntoLevel: 0, levelsGained: 0 });
  });

  it("caps cleanly at MAX_LEVEL", () => {
    expect(applyExperience(MAX_LEVEL, 0, 5000)).toEqual({
      level: MAX_LEVEL,
      xpIntoLevel: 0,
      levelsGained: 0,
    });
    expect(applyExperience(MAX_LEVEL - 1, 0, 999_999)).toEqual({
      level: MAX_LEVEL,
      xpIntoLevel: 0,
      levelsGained: 1,
    });
  });

  it("handles extreme input without hanging and caps at level 100", () => {
    expect(applyExperience(99, 0, 1_000_000)).toEqual({
      level: MAX_LEVEL,
      xpIntoLevel: 0,
      levelsGained: 1,
    });
    expect(applyExperience(1, 0, 1_000_000)).toEqual({
      level: MAX_LEVEL,
      xpIntoLevel: 0,
      levelsGained: 99,
    });
    // Non-finite deltas are treated as 0 XP — never produce a bogus level.
    expect(applyExperience(1, 0, Number.POSITIVE_INFINITY)).toEqual({
      level: 1,
      xpIntoLevel: 0,
      levelsGained: 0,
    });
  });
});

describe("toInt", () => {
  it("uses the fallback for empty / invalid input instead of 0", () => {
    expect(toInt("", 42)).toBe(42);
    expect(toInt("   ", 42)).toBe(42);
    expect(toInt(undefined, 42)).toBe(42);
    expect(toInt(Number.NaN, 42)).toBe(42);
    expect(toInt("abc", 42)).toBe(42);
  });

  it("parses numeric strings and zero correctly", () => {
    expect(toInt("15", 0)).toBe(15);
    expect(toInt("0", 99)).toBe(0);
    expect(toInt(4.6, 0)).toBe(5);
  });

  it("clamps to min/max", () => {
    expect(toInt(100, 0, 1, 30)).toBe(30);
    expect(toInt(-5, 0, 1, 30)).toBe(1);
    expect(toInt("999", 0, 0, 50)).toBe(50);
  });
});

describe("attributes", () => {
  it("computes modifiers from scores", () => {
    expect(getAttributeModifier(1)).toBe(-5);
    expect(getAttributeModifier(10)).toBe(0);
    expect(getAttributeModifier(14)).toBe(2);
    expect(getAttributeModifier(30)).toBe(10);
    expect(formatModifier(14)).toBe("+2");
    expect(formatModifier(1)).toBe("-5");
  });

  it("calculateDefaultAC(14) is 12", () => {
    expect(calculateDefaultAC(14)).toBe(12);
  });

  it("normalizeAttributes clamps to 1..30 integers and defaults missing scores to 10", () => {
    expect(
      normalizeAttributes({
        strength: 0,
        dexterity: 40,
        constitution: 18.6,
        charisma: "18",
      }),
    ).toEqual({
      strength: 1,
      dexterity: 30,
      constitution: 19,
      intelligence: 10,
      wisdom: 10,
      charisma: 18,
    });
    expect(normalizeAttributes(null)).toEqual({
      strength: 10,
      dexterity: 10,
      constitution: 10,
      intelligence: 10,
      wisdom: 10,
      charisma: 10,
    });
  });
});

describe("normalizePokemon", () => {
  it("never allows type2 === type1", () => {
    const same = normalizePokemon({ species: "Charizard", type1: "fire", type2: "fire" });
    expect(same.type1).toBe("fire");
    expect(same.type2).toBeUndefined();

    const dual = normalizePokemon({ species: "Bulbasaur", type1: "grass", type2: "poison" });
    expect(dual.type2).toBe("poison");
  });

  it("drops status / confused / flinching when currentHP is 0", () => {
    const fainted = normalizePokemon({
      species: "Pikachu",
      maxHP: 40,
      currentHP: 0,
      status: "paralyzed",
      confused: true,
      flinching: true,
    });
    expect(fainted.status).toBeUndefined();
    expect(fainted.confused).toBeUndefined();
    expect(fainted.flinching).toBeUndefined();
    expect(fainted.currentHP).toBe(0);

    const alive = normalizePokemon({
      species: "Pikachu",
      maxHP: 40,
      currentHP: 10,
      status: "paralyzed",
      confused: true,
      flinching: true,
    });
    expect(alive.status).toBe("paralyzed");
    expect(alive.confused).toBe(true);
    expect(alive.flinching).toBe(true);
  });

  it("clamps currentHP into 0..maxHP", () => {
    expect(normalizePokemon({ species: "X", maxHP: 50, currentHP: 999 }).currentHP).toBe(50);
    expect(normalizePokemon({ species: "X", maxHP: 50, currentHP: -12 }).currentHP).toBe(0);
  });

  it("clamps level into 1..100", () => {
    expect(normalizePokemon({ species: "X", level: 0 }).level).toBe(1);
    expect(normalizePokemon({ species: "X", level: 250 }).level).toBe(100);
    expect(normalizePokemon({ species: "X", level: Number.NaN }).level).toBe(1);
  });

  it("keeps xpIntoLevel below xpForNextLevel(level) below MAX_LEVEL and at 0 at MAX_LEVEL", () => {
    const low = normalizePokemon({ species: "X", level: 1, xpIntoLevel: 999 });
    expect(low.xpIntoLevel).toBe(xpForNextLevel(1) - 1);
    expect(low.xpIntoLevel).toBeLessThan(xpForNextLevel(low.level));

    const mid = normalizePokemon({ species: "X", level: 5, xpIntoLevel: 1_000_000 });
    expect(mid.xpIntoLevel).toBe(xpForNextLevel(5) - 1);

    const maxed = normalizePokemon({ species: "X", level: 100, xpIntoLevel: 5000 });
    expect(maxed.xpIntoLevel).toBe(0);
  });

  it("keeps attacks compact (filters null holes and blank names, caps at 4)", () => {
    const sparse = normalizeAttacks([
      makeAttack({ name: "Thunderbolt" }),
      null,
      undefined,
      { name: "   " },
      makeAttack({ name: "Tackle" }),
    ]);
    expect(sparse).toHaveLength(2);
    expect(sparse.map((a) => a.name)).toEqual(["Thunderbolt", "Tackle"]);
    expect(JSON.parse(JSON.stringify(sparse))).toEqual(sparse);

    const overflow = normalizeAttacks([
      makeAttack({ name: "A" }),
      makeAttack({ name: "B" }),
      makeAttack({ name: "C" }),
      makeAttack({ name: "D" }),
      makeAttack({ name: "E" }),
    ]);
    expect(overflow).toHaveLength(MAX_ATTACKS);
    expect(overflow.map((a) => a.name)).toEqual(["A", "B", "C", "D"]);
  });

  it("rejects attacks with blank names entirely", () => {
    expect(normalizeAttacks([{ name: "  ", maxPp: 5 }])).toEqual([]);
  });
});

describe("createDefaultPokemon", () => {
  it("starts at full HP (regression: old bug created 10/50)", () => {
    const pokemon = createDefaultPokemon({ species: "Snorlax", maxHP: 50 });
    expect(pokemon.currentHP).toBe(50);
    expect(pokemon.maxHP).toBe(50);
  });

  it("defaults to maxHP 20 and full HP when unspecified", () => {
    const pokemon = createDefaultPokemon({ species: "Snorlax" });
    expect(pokemon.maxHP).toBe(20);
    expect(pokemon.currentHP).toBe(20);
    expect(pokemon.xpIntoLevel).toBe(0);
  });

  it("explicit currentHP wins over maxHP", () => {
    const pokemon = createDefaultPokemon({ species: "Snorlax", maxHP: 50, currentHP: 12 });
    expect(pokemon.currentHP).toBe(12);
  });
});

describe("inventory helpers", () => {
  it("mergeInventoryStacks merges case-insensitive names summing quantities", () => {
    const merged = mergeInventoryStacks([
      { id: "a", name: "Super Potion", quantity: 2 },
      { id: "b", name: "super potion", quantity: 3 },
      { id: "c", name: "Revive", quantity: 1 },
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({ name: "Super Potion", quantity: 5 });
    expect(merged[1]).toMatchObject({ name: "Revive", quantity: 1 });
  });

  it("mergeInventoryStacks drops blank names and keeps quantities at least 1", () => {
    const merged = mergeInventoryStacks([
      { id: "a", name: "   ", quantity: 9 },
      { id: "b", name: "Potion", quantity: 2 },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged.every((item) => item.quantity >= 1)).toBe(true);
  });

  it("normalizeInventory drops 0-quantity rows, junk entries, and merges duplicates", () => {
    const inventory = normalizeInventory([
      { id: "p1", name: "Potion", quantity: 2 },
      { name: "potion", quantity: 3 },
      { id: "r1", name: "Revive", quantity: 0 },
      { name: "Antidote", quantity: -4 },
      { name: "   ", quantity: 5 },
      null,
      "junk",
      42,
    ]);
    expect(inventory).toHaveLength(1);
    expect(inventory[0]).toMatchObject({ name: "Potion", quantity: 5 });
    expect(inventory.map((i) => i.name)).toEqual(["Potion"]);
  });

  it("normalizeInventory falls back to a slug id and trims descriptions", () => {
    const inventory = normalizeInventory([
      { name: " Max Potion ", quantity: 1, description: "  Heals fully  " },
    ]);
    expect(inventory[0]).toEqual({
      id: "max-potion",
      name: "Max Potion",
      quantity: 1,
      description: "Heals fully",
    });
    expect(normalizeInventory("not-an-array")).toEqual([]);
  });

  it("mergeInventoryStacks preserves the first row's id and description", () => {
    const items: InventoryItem[] = [
      { id: "keep-me", name: "Potion", quantity: 1, description: "Heals 20 HP" },
      { id: "other", name: "potion", quantity: 1 },
    ];
    const merged = mergeInventoryStacks(items);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe("keep-me");
    expect(merged[0].description).toBe("Heals 20 HP");
    expect(merged[0].quantity).toBe(2);
  });
});

describe("normalizeTrainer", () => {
  it("coerces bad numbers, drops empty inventory rows, and clamps levels", () => {
    const trainer = normalizeTrainer({
      name: "  Ash  ",
      level: "5",
      maxHP: 40,
      currentHP: 999,
      pokedollars: -20,
      inventory: [{ id: "x", name: "Potion", quantity: 0 }],
    } as unknown as Partial<Trainer>);
    expect(trainer.name).toBe("Ash");
    expect(trainer.level).toBe(5);
    expect(trainer.maxHP).toBe(40);
    expect(trainer.currentHP).toBe(40); // clamped to maxHP
    expect(trainer.pokedollars).toBe(0); // never negative
    expect(trainer.inventory).toEqual([]); // 0-quantity row dropped
    expect(trainer.class).toBe("Trainer");
  });

  it("survives a completely malformed trainer record", () => {
    const trainer = normalizeTrainer({ level: "abc", maxHP: "" } as unknown as Partial<Trainer>);
    expect(trainer.level).toBe(1);
    expect(trainer.maxHP).toBe(30);
    expect(trainer.currentHP).toBe(30);
  });
});

describe("fixture sanity", () => {
  it("makePokemon fixture is normalized and battle-ready", () => {
    const pokemon = makePokemon();
    expect(pokemon.species).toBe("Pikachu");
    expect(pokemon.nickname).toBe("Sparky");
    expect(pokemon.currentHP).toBe(pokemon.maxHP);
    expect(pokemon.xpIntoLevel).toBeLessThan(xpForNextLevel(pokemon.level));
  });
});
