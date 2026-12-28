---
title: Learnable Attack Suggestions
version: 1.0
date_created: 2026-12-28
owner: Pokemon DnD Companion
status: done
started: 2026-12-28
completed: 2026-12-28
tags: [feature, pokeapi, attacks, ux]
---

# Learnable Attack Suggestions

## Problem Statement

Opening `+ Add attack` for a Pokémon currently pre-fills the suggestion list from the global A–Z PokeAPI move list (`Absorb`, `Acid`, `Acid Armor`…), which is irrelevant to the Pokémon at hand and forces typing or scrolling to find signature moves.

## Goals & Non-Goals

**Goals**
- When opening the Attack sheet for a known Pokémon species, the **initial suggestion list** (before typing) shows moves that Pokémon can learn — level-up moves first, then TM/machine moves, then other learn methods — instead of alphabetical `Absorb`/`Acid`.
- Typing still searches and prioritizes learnable matches while allowing **all moves** and **custom homebrew names** (`Combobox` free-text behavior unchanged).
- Selecting any suggestion keeps the existing move enrichment (`loadMoveDetails` auto-filling `maxPp` unless `ppDirtyRef`), and Save/Cancel remain instant and never blocked by network/loading.
- Everything routes through `src/lib/pokeapi.ts` SWR cache (`loadCachedResource`, 7-day TTL, in-flight dedup, offline stale fallback).

**Non-Goals**
- Never auto-fill a Pokémon's moveset on species selection or Pokémon creation (`CON-001` and spec non-goals preserved).
- No auto-choosing damage dice / action type from move metadata (homebrew fields stay player-controlled).
- No bundled offline move-learn datasets (live PokeAPI via cache only).

## Requirements

- Fetch `/pokemon/{id-or-slug}/` via a cached `loadPokemonMoves` helper in `src/lib/pokeapi.ts` (cache key `pokemon-moves:{idOrSlug}`) and map/dedupe/rank deterministically via a pure `mapLearnableMoves` helper.
- Resolve species lookup key in `AttackSheet`: numeric ID extracted from PokeAPI `spriteUrl` when present, else a PokeAPI slug derived from `pokemon.species` when well-formed (`[a-z0-9-]`). Custom/homebrew species without a valid slug still open normally.
- Combine `[...learnable, ...otherGlobalMoves]` (deduped by id/slug) so `Combobox` empty-query slice shows learnable moves and query filtering naturally favors learnable items within each match bucket.
- Key cached learnable state by species lookup key so switching target Pokémon never briefly shows another species' learnable moves; late responses for old keys are ignored (`cancelled` flag + key match). Support SWR `onRevalidated` updates.
- Only surface `learnableLoading` on `Combobox` when useful without erasing usable fallback options; never write to `name` or PP fields as a result of loading suggestions.

## Implementation Details

- `src/lib/pokeapi.ts`:
  - `LearnableMoveResource extends NamedResource { methodRank: number; levelLearnedAt: number }` (`methodRank` 0 = level-up, 1 = machine, 2 = other; `levelLearnedAt` representative level-up level).
  - `mapLearnableMoves(data: unknown): LearnableMoveResource[]` — validates raw `moves[]`, extracts move id from URL, ranks `methodRank` asc, then `levelLearnedAt` desc, then `label` alphabetical.
  - `loadPokemonMoves(idOrSlug, onRevalidated?)` — SWR cached via `loadCachedResource`.
- `src/features/sheets/components/AttackSheet/index.tsx`:
  - `resolveLearnableKey(pokemon)` helper + effect loading learnable moves for current key, `EMPTY_LEARNABLE` stable fallback, `optionsForCombobox` memo, `hint="Learnable first"` on the `Attack name` `Field` only when learnable suggestions for this key are active.
- Docs sync: update `doc/design/field-guide.md` / `AGENTS.md` attack UX mention if interaction rules documented there.

## Success Criteria / Acceptance Criteria

- [x] Opening Add Attack on sample Sparky (Pikachu) shows Pikachu learnable moves first (not `Absorb`/`Acid`) once suggestions load.
- [x] Typing a move name still finds learnable and non-learnable moves and allows custom free text.
- [x] Custom/homebrew species (non-PokeAPI name) and offline PokeAPI errors fall back gracefully to global suggestions / manual entry with zero page errors and instant Save.
- [x] Selecting a learnable suggestion still auto-fills `maxPp` via `loadMoveDetails` respecting `ppDirtyRef`.
- [x] All four quality gates pass (`lint`, `typecheck`, `test`, `build`); manual/E2E verification on mobile + desktop; user confirms manual behavior before new Jest tests are added. *(User confirmed on LAN preview 2026-12-28; Jest unit & component tests added.)*
