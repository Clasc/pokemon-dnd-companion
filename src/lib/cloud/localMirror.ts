import type { SaveData } from "@/types/save";
import { migratePersistedState, normalizeSaveData, SAVE_SCHEMA_VERSION } from "@/store/migrate";
import { useAppStore } from "@/store";

const APP_STORE_KEY = "app-store";
const USER_MIRROR_PREFIX = "cloud-mirror:";
const IMPORT_PROMPT_PREFIX = "cloud-import-prompted:";

function getStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function userMirrorKey(userId: string): string {
  return `${USER_MIRROR_PREFIX}${userId}`;
}

function importPromptKey(userId: string): string {
  return `${IMPORT_PROMPT_PREFIX}${userId}`;
}

function hasSaveContent(data: SaveData): boolean {
  return Boolean(data.trainer) || Object.keys(data.pokemonTeam).length > 0;
}

/**
 * Reads a non-empty legacy localStorage save (`app-store`), whether stored as a Zustand
 * persist envelope (`{ state, version }`) or a bare SaveData object. Returns null when empty.
 */
export function readLegacySaveData(): SaveData | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(APP_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    const stateRoot =
      parsed && typeof parsed === "object" && "state" in (parsed as Record<string, unknown>)
        ? (parsed as { state: unknown }).state
        : parsed;
    const normalized = migratePersistedState(stateRoot);
    return hasSaveContent(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

/**
 * Mirrors the current Zustand persisted slice directly from store state into this user's private
 * mirror key (never lags behind async persist storage writes). Cleared on logout.
 */
export function mirrorActiveStoreToUser(userId: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const s = useAppStore.getState();
    const state = {
      trainer: s.trainer,
      pokemonTeam: s.pokemonTeam,
      ...(s.activePokemonId ? { activePokemonId: s.activePokemonId } : {}),
    };
    storage.setItem(userMirrorKey(userId), JSON.stringify({ state, version: SAVE_SCHEMA_VERSION }));
  } catch {
    // Quota/private-mode errors never break play — cloud push still runs.
  }
}

/**
 * Reads this user's offline mirror (`cloud-mirror:{uid}`) if one exists and parses it into SaveData.
 */
export function readUserMirror(userId: string): SaveData | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(userMirrorKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: unknown } | SaveData;
    const root = parsed && typeof parsed === "object" && "state" in parsed ? parsed.state : parsed;
    return normalizeSaveData(root);
  } catch {
    return null;
  }
}

/** Explicit logout clears this user's mirror and the active app-store mirror. */
export function clearUserLocalData(userId: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(userMirrorKey(userId));
    storage.removeItem(APP_STORE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function hasPromptedImport(userId: string): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    return storage.getItem(importPromptKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function markPromptedImport(userId: string): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(importPromptKey(userId), "1");
  } catch {
    // ignore
  }
}
