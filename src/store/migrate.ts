import type { Pokemon, PokemonTeam, PrimaryCondition } from "@/types/pokemon";
import type { SaveData } from "@/types/save";
import type { Trainer } from "@/types/trainer";
import { isPrimaryCondition } from "@/data/statuses";
import { toInt } from "@/utils/number";
import { isFainted, normalizePokemon } from "@/utils/pokemon";
import { normalizeTrainer } from "@/utils/trainer";
import { applyExperience, clampLevel, totalXpForLevel, xpForNextLevel } from "@/utils/xp";

export const SAVE_SCHEMA_VERSION = 2;

function migrateLegacyPokemon(raw: Record<string, unknown>): Pokemon {
  const legacySpecies = typeof raw.type === "string" ? raw.type : "";
  const species =
    typeof raw.species === "string" && raw.species.trim() ? raw.species : legacySpecies;

  let nickname: string | undefined;
  if (typeof raw.nickname === "string" && raw.nickname.trim()) {
    nickname = raw.nickname;
  } else if (typeof raw.name === "string" && raw.name.trim()) {
    // Legacy `name` held nickname OR species name; avoid duplicating species name as nickname.
    if (raw.name.trim().toLowerCase() !== species.trim().toLowerCase()) {
      nickname = raw.name;
    }
  }

  const level = clampLevel(toInt(raw.level, 1));
  let xpIntoLevel = 0;
  if (raw.xpIntoLevel !== undefined) {
    xpIntoLevel = toInt(raw.xpIntoLevel, 0, 0);
  } else if (raw.xpSinceLevelUp !== undefined) {
    // Preserve the saved level (authoritative); normalize only the XP remainder into a valid window.
    const legacyXp = toInt(raw.xpSinceLevelUp, 0, 0);
    xpIntoLevel = applyExperience(level, 0, legacyXp).xpIntoLevel;
  } else if (raw.experience !== undefined && level < 100) {
    const legacyTotal = toInt(raw.experience, 0, 0);
    const floorXp = totalXpForLevel(level);
    if (legacyTotal >= floorXp && legacyTotal - floorXp < xpForNextLevel(level)) {
      xpIntoLevel = legacyTotal - floorXp;
    }
  }

  // Primary condition: new string field or legacy StatusEffect object.
  let status: PrimaryCondition | undefined;
  if (isPrimaryCondition(raw.status)) {
    status = raw.status;
  } else if (raw.primaryStatus && typeof raw.primaryStatus === "object") {
    const cond = (raw.primaryStatus as Record<string, unknown>).condition;
    if (isPrimaryCondition(cond)) status = cond;
  }

  let confused = raw.confused === true;
  if (!confused && raw.confusion && typeof raw.confusion === "object") {
    confused = (raw.confusion as Record<string, unknown>).condition === "confused";
  }

  let flinching = raw.flinching === true;
  if (!flinching && Array.isArray(raw.temporaryEffects)) {
    flinching = raw.temporaryEffects.some(
      (e) => e && typeof e === "object" && (e as Record<string, unknown>).condition === "flinching",
    );
  }

  return normalizePokemon({
    species,
    nickname,
    type1: raw.type1 as Pokemon["type1"],
    type2: raw.type2 as Pokemon["type2"],
    level,
    maxHP: toInt(raw.maxHP, 20, 1),
    currentHP: raw.currentHP as number,
    xpIntoLevel,
    attributes: raw.attributes as Pokemon["attributes"],
    armorClass: raw.armorClass as number,
    attacks: raw.attacks as Pokemon["attacks"],
    status,
    confused,
    flinching,
    spriteUrl: raw.spriteUrl as string | undefined,
  });
}

export function migrateLegacyTrainer(raw: unknown): Trainer | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === "string" ? r.name.trim() : "";
  // A trainer record that is completely empty (no name and zero maxHP) is treated as absent.
  if (!name && toInt(r.maxHP, 0, 0) <= 0) return null;
  return normalizeTrainer(r as Partial<Trainer>);
}

/**
 * Normalizes any persisted or imported state into clean v2 SaveData.
 * Idempotent: running it on already-normalized v2 data preserves it.
 */
export function normalizeSaveData(input: unknown): SaveData {
  const root = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const trainer = migrateLegacyTrainer(root.trainer);

  const pokemonTeam: PokemonTeam = {};
  const rawTeam = root.pokemonTeam;
  if (rawTeam && typeof rawTeam === "object" && !Array.isArray(rawTeam)) {
    for (const [id, value] of Object.entries(rawTeam as Record<string, unknown>)) {
      if (!value || typeof value !== "object") continue;
      const pokemon = migrateLegacyPokemon(value as Record<string, unknown>);
      if (!pokemon.species) continue;
      pokemonTeam[id] = pokemon;
    }
  }

  const rawActiveId = typeof root.activePokemonId === "string" ? root.activePokemonId : undefined;
  const activeTarget = rawActiveId ? pokemonTeam[rawActiveId] : undefined;
  const activePokemonId = activeTarget && !isFainted(activeTarget) ? rawActiveId : undefined;

  return {
    trainer,
    pokemonTeam,
    ...(activePokemonId ? { activePokemonId } : {}),
  };
}

export function migratePersistedState(persistedState: unknown): SaveData {
  // All historical versions (unversioned 0/1 through 2) normalize through the same pure path.
  return normalizeSaveData(persistedState);
}
