---
title: Session QoL — Active Pokémon, Poké Center & Long Rest
version: 1.0
date_created: 2026-12-29
started: 2026-12-29
completed: 2026-12-29
owner: Pokemon DnD Companion
status: done
tags: [feature, session, combat, economy]
---

# Session QoL — Active Pokémon, Poké Center & Long Rest

## Problem Statement

The `/rules` tabletop rulebook documents three core campaign mechanics confirmed by the player (`doc/design/field-guide.md` §10.5) that did not yet have dedicated session controls on `/`:

1. **Active party slot (1 active, others benched):** Only 1 of up to 6 party Pokémon is active on the battlefield at a time; players currently have no way to mark which Pokémon is active or quickly switch when swapping or replacing a fainted Pokémon.
2. **Poké Center recovery (50 PD per Pokémon):** Players can spend Pokédollars to restore PP (and optionally heal HP/conditions) between long rests, selecting only the Pokémon they want (or can afford) at `50 PD` each.
3. **Long Rest (free full recovery):** Camping restores Trainer HP, all party HP (reviving fainted Pokémon), all party PP, and clears all conditions in one action instead of editing every card individually.

## Goals & Non-Goals

### Goals
- Track an optional `activePokemonId` in `SaveData` / Zustand store with full persistence, backup import/export, and normalization.
- Enforce the tabletop invariant that a fainted (`currentHP <= 0`) or removed Pokémon cannot remain active.
- Surface the active Pokémon cleanly on `PokemonCard` (1-tap `Send out` / `Active` toggle) and `TrainerStrip` (active ring + accessible label on the party pip).
- Add a unified `RestSheet` (`Poké Center` and `Long Rest` modes) accessible from the Party header on `/`, supporting selective Poké Center healing (`50 PD` per Pokémon), Long Rest full recovery, and atomic **Undo** toasts for both.
- Keep the existing 1-tap `Restore PP` shortcut in the Party header intact.

### Non-Goals
- No Action-economy turn lock or combat tracker / initiative order.
- No PC Box / storage beyond the 6-member party cap.
- No automatic potion/item consumption from Bag.

## Requirements

### Active Pokémon
- `SaveData` adds optional `activePokemonId?: string` (omitted when unset so empty saves remain `{ trainer: null, pokemonTeam: {} }`).
- `setActivePokemon(id: string | undefined)` sets `activePokemonId` if `id` exists in `pokemonTeam` and is not fainted (`!isFainted`), or clears it when `undefined`.
- Fainting (`currentHP <= 0` via `setPokemonHP`, `modifyPokemonHP`, `updatePokemon`, or `normalizeSaveData`) clears `activePokemonId` if the fainted Pokémon was active.
- `removePokemon(id)` clears `activePokemonId` if `id` was active and reports `wasActive` so Undo (`restorePokemon`) can restore active state cleanly.
- `createSampleSave()` marks Sparky (`Pikachu`) as active.
- `PokemonCard` shows an `Active` / `Send out` button in its header row (sibling to the details button, never nested) that is disabled when fainted.
- `TrainerStrip` highlights the active Pokémon's pip with an accent ring and includes `active` in its `aria-label`.

### Poké Center & Long Rest
- Export canonical constant `POKE_CENTER_COST_PER_POKEMON = 50` from `src/utils/pokemon.ts` and reuse it in `RulesScreen.tsx` and `RestSheet`.
- `visitPokeCenter(pokemonIds, { healHpAndStatus = true })`:
  - Deduplicates valid IDs in `pokemonTeam`.
  - Computes `cost = validIds.length * 50`.
  - Rejects (returns `null`, mutating nothing) if `trainer` is missing, `validIds.length === 0`, or `trainer.pokedollars < cost`.
  - Atomically deducts `cost`, restores attack `currentPp = maxPp`, and (when `healHpAndStatus` is true) restores `currentHP = maxHP` and clears `status`, `confused`, `flinching`.
  - Returns `{ snapshot, count, cost }` for Undo toast support.
- `takeLongRest()`:
  - Restores Trainer `currentHP = maxHP`.
  - Restores every party Pokémon to `maxHP`, clears all conditions (`status`, `confused`, `flinching`), and restores all attack `currentPp = maxPp`.
  - Leaves Pokédollars unchanged.
  - Returns `RestRecoverySnapshot` for Undo toast support.
- `restoreRecoverySnapshot(snapshot)` reverses either `visitPokeCenter` or `takeLongRest` cleanly (Trainer HP & Pokédollars, each Pokémon's HP, conditions, PP, and `activePokemonId` if still valid and non-fainted).
- `RestSheet` opens from a `Rest` button in the Party header (`SessionScreen.tsx`), with segmented tabs for `Poké Center` (`50 PD / Pokémon`) and `Long Rest` (`Free`), inline affordability validation (`role="alert"`), and Undo toasts.

## Implementation Details

- `src/types/save.ts`: add `activePokemonId?: string` on `SaveData`.
- `src/utils/pokemon.ts`: export `POKE_CENTER_COST_PER_POKEMON = 50`.
- `src/store/migrate.ts`: validate/preserve `activePokemonId` in `normalizeSaveData` (only if Pokémon exists and `!isFainted`).
- `src/store/index.ts`: add `activePokemonId`, `setActivePokemon`, `visitPokeCenter`, `takeLongRest`, `restoreRecoverySnapshot`; update `removePokemon`, `restorePokemon`, `setPokemonHP`, `updatePokemon`, `importSaveData`, `resetAll`, `partialize`.
- `src/lib/backup.ts`: pass `activePokemonId` through `parseSaveText` into `normalizeSaveData`.
- `src/data/sampleSave.ts`: set `activePokemonId` to Sparky.
- `src/features/sheets/components/RestSheet/index.tsx` & `src/features/sheets/index.ts`: implement and export `RestSheet`.
- `src/features/session/components/PokemonCard/index.tsx`: add sibling `Active` / `Send out` button in header + subtle active border/ring.
- `src/features/session/components/TrainerStrip/index.tsx`: highlight active pip in the Team strip.
- `src/features/session/SessionScreen.tsx`: add `Rest` button in Party header (`flex-wrap` for 320px safety) and mount `RestSheet`.
- `src/features/rules/RulesScreen.tsx`: import `POKE_CENTER_COST_PER_POKEMON` from `@/utils/pokemon`.

## Success Criteria / Acceptance Criteria

- [x] `activePokemonId` persists across reloads, exports/imports in `.json` backups, clears when fainted or removed, and prevents fainted Pokémon from being sent out.
- [x] `PokemonCard` and `TrainerStrip` display and toggle the single active Pokémon without nested buttons or horizontal overflow down to 320px.
- [x] `RestSheet` supports selective Poké Center recovery at `50 PD` per Pokémon (blocking overspend with an inline alert) and free Long Rest recovery, both with working **Undo** toasts.
- [x] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` all pass cleanly.
- [x] User confirms behavior on LAN preview before committing and merging to `main`.
