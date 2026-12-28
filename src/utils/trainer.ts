import type { InventoryItem, Trainer } from "@/types/trainer";
import { defaultAbilities, normalizeAttributes } from "./attributes";
import { toInt } from "./number";
import { clampLevel } from "./xp";

function slugId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || "item";
}

/** Merges duplicate item rows by case-insensitive name and keeps positive integer quantities. */
export function mergeInventoryStacks(items: InventoryItem[]): InventoryItem[] {
  const byKey = new Map<string, InventoryItem>();

  for (const item of items) {
    const name = item.name.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const qty = toInt(item.quantity, 1, 1, 9999);
    const existing = byKey.get(key);
    if (existing) {
      existing.quantity = toInt(existing.quantity + qty, qty, 1, 9999);
      if (!existing.description && item.description) existing.description = item.description;
    } else {
      byKey.set(key, {
        id: item.id?.trim() || slugId(name),
        name,
        quantity: qty,
        ...(item.description ? { description: item.description } : {}),
      });
    }
  }

  return Array.from(byKey.values());
}

export function normalizeInventory(raw: unknown): InventoryItem[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: InventoryItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const r = entry as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.trim() : "";
    if (!name) continue;
    const quantity = toInt(r.quantity, 1, 0, 9999);
    if (quantity <= 0) continue;
    cleaned.push({
      id: typeof r.id === "string" && r.id.trim() ? r.id.trim() : slugId(name),
      name,
      quantity,
      ...(typeof r.description === "string" && r.description.trim()
        ? { description: r.description.trim() }
        : {}),
    });
  }
  return mergeInventoryStacks(cleaned);
}

export function createDefaultTrainer(overrides: Partial<Trainer> = {}): Trainer {
  return normalizeTrainer({
    name: "",
    class: "Trainer",
    level: 1,
    maxHP: 30,
    currentHP: 30,
    attributes: defaultAbilities(10),
    inventory: [],
    pokedollars: 0,
    ...overrides,
  });
}

export function normalizeTrainer(raw: Partial<Trainer>): Trainer {
  const maxHP = toInt(raw.maxHP, 30, 1, 9999);
  return {
    name: typeof raw.name === "string" ? raw.name.trim() : "",
    class: typeof raw.class === "string" && raw.class.trim() ? raw.class.trim() : "Trainer",
    level: clampLevel(toInt(raw.level, 1)),
    maxHP,
    currentHP: toInt(raw.currentHP, maxHP, 0, maxHP),
    attributes: normalizeAttributes(raw.attributes),
    inventory: normalizeInventory(raw.inventory),
    pokedollars: toInt(raw.pokedollars, 0, 0, 999999999),
  };
}
