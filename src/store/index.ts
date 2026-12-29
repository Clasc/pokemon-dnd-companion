import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AbilityScores } from "@/types/ability";
import type { Attack, Pokemon, PokemonTeam, PrimaryCondition } from "@/types/pokemon";
import type { SaveData } from "@/types/save";
import type { InventoryItem, Trainer } from "@/types/trainer";
import { defaultAbilities, normalizeAttributes } from "@/utils/attributes";
import { createId } from "@/utils/id";
import { toInt } from "@/utils/number";
import {
  MAX_ATTACKS,
  MAX_PARTY_SIZE,
  POKE_CENTER_COST_PER_POKEMON,
  createDefaultPokemon,
  isFainted,
  normalizeAttack,
  normalizePokemon,
} from "@/utils/pokemon";
import { createDefaultTrainer, mergeInventoryStacks, normalizeTrainer } from "@/utils/trainer";
import { applyExperience, clampLevel } from "@/utils/xp";
import { SAVE_SCHEMA_VERSION, migratePersistedState, normalizeSaveData } from "./migrate";

export interface RestRecoverySnapshot {
  trainerHP: number;
  pokedollars: number;
  activePokemonId?: string;
  pokemonStates: Record<
    string,
    {
      currentHP: number;
      status?: PrimaryCondition;
      confused?: boolean;
      flinching?: boolean;
      pp: number[];
    }
  >;
}

export interface AppState extends SaveData {
  // Trainer
  createTrainer: (input: {
    name: string;
    class?: string;
    level?: number;
    maxHP: number;
    attributes?: AbilityScores;
  }) => void;
  updateTrainer: (patch: Partial<Omit<Trainer, "inventory">>) => void;
  modifyTrainerHP: (delta: number) => void;
  setTrainerHP: (value: number) => void;

  // Party
  addPokemon: (pokemon: Partial<Pokemon> & { species: string }) => string | null;
  updatePokemon: (id: string, patch: Partial<Pokemon>) => void;
  removePokemon: (id: string) => { pokemon: Pokemon; index: number; wasActive: boolean } | null;
  restorePokemon: (id: string, pokemon: Pokemon, index?: number, makeActive?: boolean) => void;
  setActivePokemon: (id: string | undefined) => void;

  // HP / XP / Status
  modifyPokemonHP: (id: string, delta: number) => void;
  setPokemonHP: (id: string, value: number) => void;
  adjustExperience: (
    id: string,
    delta: number,
  ) => { level: number; xpIntoLevel: number; levelsGained: number } | null;
  setStatus: (id: string, status: PrimaryCondition | undefined) => void;
  setConfused: (id: string, value: boolean) => void;
  setFlinching: (id: string, value: boolean) => void;
  clearConditions: (id: string) => void;

  // Attacks
  addAttack: (id: string, attack: Omit<Attack, "currentPp"> & { currentPp?: number }) => boolean;
  updateAttack: (id: string, index: number, patch: Partial<Attack>) => void;
  removeAttack: (id: string, index: number) => Attack | null;
  restoreAttack: (id: string, index: number, attack: Attack) => void;
  moveAttack: (id: string, fromIndex: number, toIndex: number) => void;
  adjustAttackPP: (id: string, index: number, delta: number) => void;
  setAttackPP: (id: string, index: number, value: number) => void;
  restorePokemonPP: (id: string) => void;
  restoreAllPartyPP: () => Record<string, number[]>;
  restorePartyPPSnapshot: (snapshot: Record<string, number[]>) => void;

  // Rest & Poké Center
  visitPokeCenter: (
    pokemonIds: string[],
    options?: { healHpAndStatus?: boolean },
  ) => { snapshot: RestRecoverySnapshot; count: number; cost: number } | null;
  takeLongRest: () => RestRecoverySnapshot | null;
  restoreRecoverySnapshot: (snapshot: RestRecoverySnapshot) => void;

  // Money & Bag
  adjustPokedollars: (delta: number) => void;
  setPokedollars: (value: number) => void;
  addInventoryItem: (name: string, quantity?: number, description?: string) => void;
  adjustInventoryQuantity: (itemId: string, delta: number) => void;
  removeInventoryItem: (itemId: string) => { item: InventoryItem; index: number } | null;
  restoreInventoryItem: (item: InventoryItem, index?: number) => void;

  // Whole save
  importSaveData: (data: SaveData) => void;
  resetAll: () => void;
}

const INITIAL_DATA: SaveData = { trainer: null, pokemonTeam: {}, activePokemonId: undefined };

function captureRecoverySnapshot(state: SaveData): RestRecoverySnapshot {
  const pokemonStates: RestRecoverySnapshot["pokemonStates"] = {};
  for (const [id, pokemon] of Object.entries(state.pokemonTeam)) {
    pokemonStates[id] = {
      currentHP: pokemon.currentHP,
      status: pokemon.status,
      confused: pokemon.confused,
      flinching: pokemon.flinching,
      pp: pokemon.attacks.map((a) => a.currentPp),
    };
  }
  return {
    trainerHP: state.trainer?.currentHP ?? 0,
    pokedollars: state.trainer?.pokedollars ?? 0,
    activePokemonId: state.activePokemonId,
    pokemonStates,
  };
}

function patchPokemonInTeam(
  team: PokemonTeam,
  id: string,
  updater: (pokemon: Pokemon) => Pokemon,
): PokemonTeam {
  const existing = team[id];
  if (!existing) return team;
  const next = updater(existing);
  if (next === existing) return team;
  return { ...team, [id]: next };
}

const noopStorage: Storage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
  key: () => null,
  length: 0,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...INITIAL_DATA,

      createTrainer: (input) => {
        const maxHP = toInt(input.maxHP, 30, 1);
        set({
          trainer: createDefaultTrainer({
            name: input.name.trim(),
            class: input.class?.trim() || "Trainer",
            level: clampLevel(toInt(input.level, 1)),
            maxHP,
            currentHP: maxHP,
            attributes: input.attributes
              ? normalizeAttributes(input.attributes)
              : defaultAbilities(10),
          }),
        });
      },

      updateTrainer: (patch) => {
        const current = get().trainer;
        if (!current) return;
        const merged = { ...current, ...patch, inventory: current.inventory };
        // Changing maxHP keeps currentHP clamped to 0..maxHP unless currentHP explicitly supplied.
        set({ trainer: normalizeTrainer(merged) });
      },

      modifyTrainerHP: (delta) => {
        const current = get().trainer;
        if (!current) return;
        get().setTrainerHP(current.currentHP + delta);
      },

      setTrainerHP: (value) => {
        const current = get().trainer;
        if (!current) return;
        set({ trainer: { ...current, currentHP: toInt(value, current.currentHP, 0, current.maxHP) } });
      },

      addPokemon: (input) => {
        const state = get();
        if (Object.keys(state.pokemonTeam).length >= MAX_PARTY_SIZE) return null;
        const normalized = createDefaultPokemon(input);
        if (!normalized.species) return null;
        const id = createId();
        set({ pokemonTeam: { ...state.pokemonTeam, [id]: normalized } });
        return id;
      },

      updatePokemon: (id, patch) => {
        set((state) => {
          const nextTeam = patchPokemonInTeam(state.pokemonTeam, id, (existing) => {
            const next = { ...existing, ...patch };
            if (patch.level !== undefined && clampLevel(patch.level) !== existing.level && patch.xpIntoLevel === undefined) {
              next.xpIntoLevel = 0;
            }
            return normalizePokemon(next);
          });
          const activeFainted =
            state.activePokemonId === id && nextTeam[id] ? isFainted(nextTeam[id]) : false;
          return {
            pokemonTeam: nextTeam,
            ...(activeFainted ? { activePokemonId: undefined } : {}),
          };
        });
      },

      removePokemon: (id) => {
        const team = get().pokemonTeam;
        const pokemon = team[id];
        if (!pokemon) return null;
        const index = Object.keys(team).indexOf(id);
        const wasActive = get().activePokemonId === id;
        const next = { ...team };
        delete next[id];
        set({
          pokemonTeam: next,
          ...(wasActive ? { activePokemonId: undefined } : {}),
        });
        return { pokemon, index, wasActive };
      },

      restorePokemon: (id, pokemon, index, makeActive) => {
        const state = get();
        const team = state.pokemonTeam;
        if (team[id]) return;
        if (Object.keys(team).length >= MAX_PARTY_SIZE) return;
        const normalized = normalizePokemon(pokemon);
        const entries = Object.entries(team);
        const insertAt = index !== undefined ? Math.max(0, Math.min(index, entries.length)) : entries.length;
        entries.splice(insertAt, 0, [id, normalized]);
        set({
          pokemonTeam: Object.fromEntries(entries),
          ...(makeActive && !state.activePokemonId && !isFainted(normalized)
            ? { activePokemonId: id }
            : {}),
        });
      },

      setActivePokemon: (id) => {
        if (!id) {
          set({ activePokemonId: undefined });
          return;
        }
        const pokemon = get().pokemonTeam[id];
        if (!pokemon || isFainted(pokemon)) return;
        set({ activePokemonId: id });
      },

      modifyPokemonHP: (id, delta) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon) return;
        get().setPokemonHP(id, pokemon.currentHP + delta);
      },

      setPokemonHP: (id, value) => {
        set((state) => {
          const nextTeam = patchPokemonInTeam(state.pokemonTeam, id, (pokemon) =>
            normalizePokemon({ ...pokemon, currentHP: value }),
          );
          const activeFainted =
            state.activePokemonId === id && nextTeam[id] ? isFainted(nextTeam[id]) : false;
          return {
            pokemonTeam: nextTeam,
            ...(activeFainted ? { activePokemonId: undefined } : {}),
          };
        });
      },

      adjustExperience: (id, delta) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon) return null;
        const result = applyExperience(pokemon.level, pokemon.xpIntoLevel, delta);
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            level: result.level,
            xpIntoLevel: result.xpIntoLevel,
          })),
        }));
        return result;
      },

      setStatus: (id, status) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) =>
            normalizePokemon({ ...pokemon, status }),
          ),
        }));
      },

      setConfused: (id, value) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) =>
            normalizePokemon({ ...pokemon, confused: value }),
          ),
        }));
      },

      setFlinching: (id, value) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) =>
            normalizePokemon({ ...pokemon, flinching: value }),
          ),
        }));
      },

      clearConditions: (id) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) =>
            normalizePokemon({ ...pokemon, status: undefined, confused: false, flinching: false }),
          ),
        }));
      },

      addAttack: (id, attack) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon || pokemon.attacks.length >= MAX_ATTACKS) return false;
        const normalized = normalizeAttack({ ...attack, currentPp: attack.currentPp ?? attack.maxPp });
        if (!normalized) return false;
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            attacks: [...current.attacks, normalized],
          })),
        }));
        return true;
      },

      updateAttack: (id, index, patch) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon || !pokemon.attacks[index]) return;
        const existing = pokemon.attacks[index];
        // Editing fields never refills PP: currentPp only changes if explicitly patched or maxPp shrinks below it.
        const merged = normalizeAttack({ ...existing, ...patch });
        if (!merged) return;
        const attacks = pokemon.attacks.slice();
        attacks[index] = merged;
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            attacks,
          })),
        }));
      },

      removeAttack: (id, index) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon || !pokemon.attacks[index]) return null;
        const removed = pokemon.attacks[index];
        const attacks = pokemon.attacks.filter((_, i) => i !== index);
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            attacks,
          })),
        }));
        return removed;
      },

      restoreAttack: (id, index, attack) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon || pokemon.attacks.length >= MAX_ATTACKS) return;
        const normalized = normalizeAttack(attack);
        if (!normalized) return;
        const insertAt = Math.max(0, Math.min(index, pokemon.attacks.length));
        const attacks = pokemon.attacks.slice();
        attacks.splice(insertAt, 0, normalized);
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            attacks,
          })),
        }));
      },

      moveAttack: (id, fromIndex, toIndex) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon) return;
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= pokemon.attacks.length ||
          toIndex >= pokemon.attacks.length ||
          fromIndex === toIndex
        ) {
          return;
        }
        const attacks = pokemon.attacks.slice();
        const [moved] = attacks.splice(fromIndex, 1);
        attacks.splice(toIndex, 0, moved);
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (current) => ({
            ...current,
            attacks,
          })),
        }));
      },

      adjustAttackPP: (id, index, delta) => {
        const pokemon = get().pokemonTeam[id];
        if (!pokemon) return;
        if (delta < 0 && isFainted(pokemon)) return;
        const attack = pokemon.attacks[index];
        if (!attack) return;
        get().setAttackPP(id, index, attack.currentPp + delta);
      },

      setAttackPP: (id, index, value) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) => {
            const attack = pokemon.attacks[index];
            if (!attack) return pokemon;
            const nextValue = toInt(value, attack.currentPp, 0, attack.maxPp);
            if (nextValue === attack.currentPp) return pokemon;
            const attacks = pokemon.attacks.slice();
            attacks[index] = { ...attack, currentPp: nextValue };
            return { ...pokemon, attacks };
          }),
        }));
      },

      restorePokemonPP: (id) => {
        set((state) => ({
          pokemonTeam: patchPokemonInTeam(state.pokemonTeam, id, (pokemon) => ({
            ...pokemon,
            attacks: pokemon.attacks.map((a) => ({ ...a, currentPp: a.maxPp })),
          })),
        }));
      },

      restoreAllPartyPP: () => {
        const snapshot: Record<string, number[]> = {};
        for (const [id, pokemon] of Object.entries(get().pokemonTeam)) {
          snapshot[id] = pokemon.attacks.map((a) => a.currentPp);
        }
        set((state) => {
          const nextTeam: PokemonTeam = { ...state.pokemonTeam };
          for (const [id, pokemon] of Object.entries(nextTeam)) {
            if (pokemon.attacks.some((a) => a.currentPp !== a.maxPp)) {
              nextTeam[id] = {
                ...pokemon,
                attacks: pokemon.attacks.map((a) => ({ ...a, currentPp: a.maxPp })),
              };
            }
          }
          return { pokemonTeam: nextTeam };
        });
        return snapshot;
      },

      restorePartyPPSnapshot: (snapshot) => {
        set((state) => {
          const nextTeam: PokemonTeam = { ...state.pokemonTeam };
          for (const [id, ppValues] of Object.entries(snapshot)) {
            const pokemon = nextTeam[id];
            if (!pokemon) continue;
            nextTeam[id] = {
              ...pokemon,
              attacks: pokemon.attacks.map((a, i) => ({
                ...a,
                currentPp: ppValues[i] !== undefined ? toInt(ppValues[i], a.currentPp, 0, a.maxPp) : a.currentPp,
              })),
            };
          }
          return { pokemonTeam: nextTeam };
        });
      },

      visitPokeCenter: (pokemonIds, options) => {
        const state = get();
        const trainer = state.trainer;
        if (!trainer) return null;
        const uniqueIds = Array.from(new Set(pokemonIds)).filter((id) => Boolean(state.pokemonTeam[id]));
        if (uniqueIds.length === 0) return null;
        const cost = uniqueIds.length * POKE_CENTER_COST_PER_POKEMON;
        if (trainer.pokedollars < cost) return null;

        const healHpAndStatus = options?.healHpAndStatus ?? true;
        const snapshot = captureRecoverySnapshot(state);
        const nextTeam: PokemonTeam = { ...state.pokemonTeam };

        for (const id of uniqueIds) {
          const pokemon = nextTeam[id];
          if (!pokemon) continue;
          const restoredAttacks = pokemon.attacks.map((a) => ({ ...a, currentPp: a.maxPp }));
          nextTeam[id] = healHpAndStatus
            ? normalizePokemon({
                ...pokemon,
                currentHP: pokemon.maxHP,
                status: undefined,
                confused: false,
                flinching: false,
                attacks: restoredAttacks,
              })
            : { ...pokemon, attacks: restoredAttacks };
        }

        set({
          trainer: { ...trainer, pokedollars: trainer.pokedollars - cost },
          pokemonTeam: nextTeam,
        });
        return { snapshot, count: uniqueIds.length, cost };
      },

      takeLongRest: () => {
        const state = get();
        const trainer = state.trainer;
        if (!trainer) return null;
        const snapshot = captureRecoverySnapshot(state);
        const nextTeam: PokemonTeam = {};

        for (const [id, pokemon] of Object.entries(state.pokemonTeam)) {
          nextTeam[id] = normalizePokemon({
            ...pokemon,
            currentHP: pokemon.maxHP,
            status: undefined,
            confused: false,
            flinching: false,
            attacks: pokemon.attacks.map((a) => ({ ...a, currentPp: a.maxPp })),
          });
        }

        set({
          trainer: { ...trainer, currentHP: trainer.maxHP },
          pokemonTeam: nextTeam,
        });
        return snapshot;
      },

      restoreRecoverySnapshot: (snapshot) => {
        set((state) => {
          const nextTrainer = state.trainer
            ? {
                ...state.trainer,
                currentHP: toInt(snapshot.trainerHP, state.trainer.currentHP, 0, state.trainer.maxHP),
                pokedollars: toInt(snapshot.pokedollars, state.trainer.pokedollars, 0, 999999999),
              }
            : null;
          const nextTeam: PokemonTeam = { ...state.pokemonTeam };
          for (const [id, saved] of Object.entries(snapshot.pokemonStates)) {
            const pokemon = nextTeam[id];
            if (!pokemon) continue;
            nextTeam[id] = normalizePokemon({
              ...pokemon,
              currentHP: saved.currentHP,
              status: saved.status,
              confused: saved.confused,
              flinching: saved.flinching,
              attacks: pokemon.attacks.map((a, i) => ({
                ...a,
                currentPp:
                  saved.pp[i] !== undefined
                    ? toInt(saved.pp[i], a.currentPp, 0, a.maxPp)
                    : a.currentPp,
              })),
            });
          }
          const activeTarget = snapshot.activePokemonId ? nextTeam[snapshot.activePokemonId] : undefined;
          const nextActiveId =
            activeTarget && !isFainted(activeTarget) ? snapshot.activePokemonId : undefined;
          return {
            trainer: nextTrainer,
            pokemonTeam: nextTeam,
            activePokemonId: nextActiveId,
          };
        });
      },

      adjustPokedollars: (delta) => {
        const trainer = get().trainer;
        if (!trainer) return;
        get().setPokedollars(trainer.pokedollars + delta);
      },

      setPokedollars: (value) => {
        const trainer = get().trainer;
        if (!trainer) return;
        set({ trainer: { ...trainer, pokedollars: toInt(value, trainer.pokedollars, 0, 999999999) } });
      },

      addInventoryItem: (name, quantity = 1, description) => {
        const trainer = get().trainer;
        const cleanName = name.trim();
        if (!trainer || !cleanName) return;
        const qty = toInt(quantity, 1, 1, 9999);
        const nextItem: InventoryItem = {
          id: createId(),
          name: cleanName,
          quantity: qty,
          ...(description?.trim() ? { description: description.trim() } : {}),
        };
        set({
          trainer: {
            ...trainer,
            inventory: mergeInventoryStacks([...trainer.inventory, nextItem]),
          },
        });
      },

      adjustInventoryQuantity: (itemId, delta) => {
        const trainer = get().trainer;
        if (!trainer) return;
        const inventory = trainer.inventory
          .map((item) =>
            item.id === itemId ? { ...item, quantity: toInt(item.quantity + delta, item.quantity, 0, 9999) } : item,
          )
          .filter((item) => item.quantity > 0);
        set({ trainer: { ...trainer, inventory } });
      },

      removeInventoryItem: (itemId) => {
        const trainer = get().trainer;
        if (!trainer) return null;
        const index = trainer.inventory.findIndex((i) => i.id === itemId);
        if (index === -1) return null;
        const removed = trainer.inventory[index];
        set({
          trainer: {
            ...trainer,
            inventory: trainer.inventory.filter((i) => i.id !== itemId),
          },
        });
        return { item: removed, index };
      },

      restoreInventoryItem: (item, index) => {
        const trainer = get().trainer;
        if (!trainer) return;
        const existing = trainer.inventory.find((i) => i.name.toLowerCase() === item.name.toLowerCase());
        if (existing) {
          get().addInventoryItem(item.name, item.quantity, item.description);
          return;
        }
        const next = trainer.inventory.slice();
        const insertAt = index !== undefined ? Math.max(0, Math.min(index, next.length)) : next.length;
        next.splice(insertAt, 0, { ...item });
        set({ trainer: { ...trainer, inventory: next } });
      },

      importSaveData: (data) => {
        const normalized = normalizeSaveData(data);
        set({
          trainer: normalized.trainer,
          pokemonTeam: normalized.pokemonTeam,
          activePokemonId: normalized.activePokemonId,
        });
      },

      resetAll: () => set({ trainer: null, pokemonTeam: {}, activePokemonId: undefined }),
    }),
    {
      name: "app-store",
      version: SAVE_SCHEMA_VERSION,
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : noopStorage,
      ),
      partialize: (state) => ({
        trainer: state.trainer,
        pokemonTeam: state.pokemonTeam,
        ...(state.activePokemonId ? { activePokemonId: state.activePokemonId } : {}),
      }),
      migrate: (persistedState) => migratePersistedState(persistedState),
    },
  ),
);

export { normalizeSaveData };
