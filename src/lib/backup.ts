import type { SaveData, SaveFileEnvelope } from "@/types/save";
import { normalizeSaveData } from "@/store/migrate";

export const SAVE_APP_ID = "pokemon-dnd-companion" as const;
export const SAVE_FILE_VERSION = 2 as const;

export function buildSaveEnvelope(data: SaveData): SaveFileEnvelope {
  return {
    app: SAVE_APP_ID,
    schemaVersion: SAVE_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    data: normalizeSaveData(data),
  };
}

export function serializeSave(data: SaveData): string {
  return JSON.stringify(buildSaveEnvelope(data), null, 2);
}

export function defaultSaveFilename(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `pokemon-field-guide-${y}-${m}-${d}.json`;
}

/**
 * Strictly validates an imported save file before touching current state.
 * Throws an Error with a user-friendly message on any structural problem.
 */
export function parseSaveText(text: string): SaveData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON. Choose a backup file exported from this app.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("That backup file doesn't contain a save object.");
  }

  const root = parsed as Record<string, unknown>;

  // Accept both our full envelope and raw Zustand persist storage envelopes ({ state, version }).
  let candidateData: unknown;
  if (root.app !== undefined) {
    if (root.app !== SAVE_APP_ID) {
      throw new Error("This backup belongs to a different app.");
    }
    if (root.schemaVersion !== undefined && Number(root.schemaVersion) > SAVE_FILE_VERSION) {
      throw new Error("This backup was created by a newer version of the app.");
    }
    candidateData = root.data;
  } else if (root.state && typeof root.state === "object") {
    candidateData = root.state;
  } else {
    candidateData = root;
  }

  if (!candidateData || typeof candidateData !== "object" || Array.isArray(candidateData)) {
    throw new Error("Backup is missing its save data.");
  }

  const c = candidateData as Record<string, unknown>;
  if (!("trainer" in c) || !("pokemonTeam" in c)) {
    throw new Error("Backup is missing trainer or party fields — nothing was changed.");
  }
  if (c.trainer !== null && (typeof c.trainer !== "object" || Array.isArray(c.trainer))) {
    throw new Error("Trainer record in backup is malformed — nothing was changed.");
  }
  if (typeof c.pokemonTeam !== "object" || c.pokemonTeam === null || Array.isArray(c.pokemonTeam)) {
    throw new Error("Party record in backup is malformed — nothing was changed.");
  }

  for (const value of Object.values(c.pokemonTeam as Record<string, unknown>)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("A Pokémon entry in this backup is malformed.");
    }
    const p = value as Record<string, unknown>;
    const species = typeof p.species === "string" ? p.species : p.type;
    if (typeof species !== "string" || !species.trim()) {
      throw new Error("A Pokémon in this backup is missing its species name.");
    }
  }

  return normalizeSaveData({
    trainer: c.trainer,
    pokemonTeam: c.pokemonTeam,
    activePokemonId: c.activePokemonId,
  });
}
