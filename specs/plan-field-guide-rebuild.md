---
title: Trainer's Field Guide — Full Application Rebuild
version: 1.0
date_created: 2026-12-27
owner: Pokemon DnD Companion
status: done
completed: 2026-12-28
tags: [rebuild, design-system, field-guide, architecture, ux]
---

# Trainer's Field Guide — Full Application Rebuild

## 1. Problem Statement

The previous app was a fragmented dark "tactical" interface that mixed route-based pages (`/dashboard`, `/trainer`, `/pokemon/new`, `/pokemon/[uuid]/edit`, `/rulebook`), side/bottom navigation, parallel modal and bottom-sheet components, draggable HP bars, long-press PP editing, status duration timers, and overlapping XP/status data fields.

That produced real tabletop friction and data bugs:
- Multi-field edits navigated away from the party view mid-session; editing actions relied on long-press/right-click or imprecise drag sliders that fail on touchscreens.
- Species autocomplete only fetched `limit=1000` (cutting off the Gen 9 species tail) and risked clobbering player-entered stats; offline/slow networks could leave forms stuck or dependent on broken debounce behavior.
- XP was tracked across multiple legacy fields (`experience`, `experienceToNext`, `xpSinceLevelUp`) that drifted on level-up; `type` doubled as species name; status conditions stored `duration`/`turnsActive` counters; old saves risked breaking after schema changes.
- The type chart had three wrong effectiveness cells (`electric→rock`, `fighting→ghost`, `ghost→normal`), and a 700ms splash screen plus CSS hydration gating delayed play.
- Design docs and agent skills referenced nonexistent files, hardcoded user-specific macOS absolute paths, old token names, and heavy doc-cascade rules that no longer matched the product.

## 2. Goals

1. **One-screen, local-first Session ledger** at `/` where all in-session adjustments happen inline or in a single responsive `Sheet` overlay — zero route navigation during play.
2. **Cohesive "Trainer's Field Guide" design system**: warm paper and ink editorial palette, Fraunces / Outfit / IBM Plex Mono typography, Pokédex vermilion reserved for interactive actions, semantic HP/XP/type/status palettes meeting WCAG AA contrast, custom inline SVG icons.
3. **1-tap primary verbs**: inline `−`/`+` HP steppers on cards, tap-to-spend PP (and 1-tap `Restore PP to max` from the Attack sheet at 0 PP), full-width XP bar button, party pip jump-to-card, party-wide Restore PP and Spend/Add money with Undo.
4. **Homebrew-first data integrity**: store-enforced party cap 6 and attack cap 4, d4/d6/d10-only damage dice, Move Bonus, d20 special effect notes, `level` + `xpIntoLevel` Medium Fast `n³` curve, derived fainting (`currentHP === 0`), 6 primary + 2 secondary boolean statuses without turn timers, and strict `CON-001` species enrichment boundary.
5. **Live PokeAPI with honest offline behavior**: user-approved live PokeAPI lookups through a 7-day SWR cache with request deduplication, non-blocking Save/Cancel, free-text custom names, and pixel sprites with type-emblem fallbacks.
6. **Preserve existing players' saves and homebrew rules**: automatic schema v2 migration on `localStorage` (`app-store`), strict validated JSON backup export/import, and a single consolidated design/campaign rules reference so retiring old docs loses no rules.

## 3. Non-Goals (Explicitly Out of Scope)

- **No dice roller** (d20/damage rolls are made physically at the table; app tracks PP, dice sizes, bonuses, and reminders).
- **No bundled Pokémon datasets or sprite packs** — live PokeAPI via `src/lib/pokeapi.ts` is the approved source (user decision); only tiny hotlinked pixel sprites are loaded, with local SVG type-emblem fallbacks.
- **No item auto-effects / item "Use" action** — cut per user decision; items track quantities and optional reminder notes only.
- **No status turn timers or duration countdowns** — turn durations (1–3 turns sleep, until healed burn, etc.) are tracked verbally at the table.
- **No backend, auth, cloud sync, multiplayer, or DM mode** — player-oriented and local to one browser profile.
- **No framework or state/styling/test-runner switch** — Next.js 15 App Router, React 19, Zustand 5, Tailwind CSS 4 (`@theme`), and Jest 30 remain pinned.
- **No expansion of homebrew damage dice to d8/d12** — `d4`, `d6`, `d10` are an intentional house rule.

## 4. Approved Design Direction & Keep/Cut Decisions

Approved visual direction: **warm light editorial field journal** (paper `#F5F1E8` with subtle CSS dot grid, surface `#FFFDF9`, ink `#1D1A16`, line `#DDD4C4`, vermilion accent `#D92D20`). Retired: dark zinc/orange tactical theme, `Courier New`, glassmorphism, emoji type icons, drag HP sliders, long-press actions, and route-based play editing.

| Area | Keep / Adopt | Cut / Retire |
|---|---|---|
| Routes & chrome | `/` (`SessionScreen`) and `/reference` (`ReferenceScreen`); slim sticky `TopBar` with `Session \| Reference` segmented links and `SaveMenu`; legacy redirects in `next.config.ts` | Sidebar, bottom tab bar, old `Navigation` component, `/dashboard`, `/trainer`, `/pokemon`, `/pokemon/new`, `/pokemon/[uuid]/edit`, `/rulebook` as pages |
| Typography | `Fraunces` (`font-display`), `Outfit` (`font-sans`), `IBM_Plex_Mono` (`tabular` utility = font + `tabular-nums`) via `next/font/google` | `Courier New`, hardcoded `"Inter"`, font-CDN links in mockups |
| Colors | `@theme` tokens in `src/app/globals.css` (`paper`, `surface*`, `ink*`, `line*`, `accent*`, `hp-*`, `xp*`); `TYPE_META` and `STATUS_META` inline tint objects | `bg-interactive`, `text-primary`, `text-secondary`, `#EE5D20` orange, `#1a1a1a` charcoal, ad-hoc `bg-[#...]` in new code |
| Editing overlays | One shared `<Sheet>` (`ui/Sheet`) — bottom sheet `<640px` with drag handle, centered modal `≥640px` (pure CSS), stack manager for top-only Escape, ref-counted scroll lock, focus trap/restore, sticky header/footer, single scroll body | Separate `BaseModal` and `BottomSheet`, custom per-modal Escape/scroll-lock code, `useMediaQuery` for layout |
| HP & XP interaction | Inline card `−`/`+` (±1 HP in 1 tap), read-only `Bar` (`role="progressbar"`), `HpSheet` chunk buttons + exact input + 50%/full revive, `XpSheet` quick/custom deltas with `Adjust stats` toast shortcut | Draggable `InteractiveProgress` sliders, legacy `ProgressBar` wrappers, 700ms splash timer, `ContentBlocker`, `body` class gating |
| Attacks & PP | Homebrew fields (`name`, `currentPp`/`maxPp`, `actionType`, `moveBonus`, `damageDice` d4/d6/d10, `specialEffect`, `description`); 2×2 occupied tiles + max one `+ Add attack`; tap spends PP; 0 PP tap opens `AttackSheet` with 1-tap **Restore PP to max**; explicit edit sliders button; move reorder in `PokemonSheet`; party `Restore PP` with Undo | Long-press PP editing, dead disabled 0-PP buttons on touch (fainted main buttons still disabled), editing fields refilling PP, grids of empty dashed attack boxes, d8/d12 dice |
| Statuses | 6 mutually exclusive `status` conditions + `confused` and `flinching` booleans; `STATUS_META` dot + tint bg + dark text; dashed `+ Status` idle affordance; `isFainted` derived from HP = 0 | `duration`/`turnsActive` counters, `primaryStatus`/`confusion`/`temporaryEffects` objects, fake "Ready"/"Healthy"/"Critical" labels, fainted stored as a status condition, white-on-yellow badges |
| Species & stats | `species` + optional `nickname` display, `type1`/`type2`, `CON-001` boundary (species lookup sets species name, types, sprite only), `typesDirtyRef` and race token guards; ability scores 1–30 shown as modifiers; `AC = 10 + DEX mod` with `acDirty` auto-sync and `Auto: 10 + DEX` chip | `type` field for species name, species lookup overwriting HP/abilities/level/AC/attacks, unguarded network overwrites of user-edited fields |
| PokeAPI & caching | Live PokeAPI via `src/lib/pokeapi.ts` (`loadCachedResource` SWR: memory + `localStorage` `pokeapi-cache:v1:*`, 7-day TTL, in-flight dedup, background revalidate, offline stale fallback); lists at `limit=2000`; local ranked `filterNamedResources` in `Combobox` (no debounce) | Ad-hoc component `fetch` to PokeAPI bypassing cache, `limit=1000` truncation, network-disabled Save/Cancel, blocking onboarding on external requests, bundled offline datasets |
| Sprites & icons | Hotlinked ~3 KB pixel sprites via `getPixelSpriteUrl` rendered in shared `<Sprite>` with plain `<img className="pixelated">` (`referrerPolicy="no-referrer"`, `onError` fallback to `<TypeIcon>` on type tint); `<Icon>` and `<TypeIcon>` inline SVGs | `next/image` optimizer for tiny sprites, emoji type/status icons, `IconMapper.ts` |
| Bag & money | `trainer.pokedollars` int ≥ 0 with **Spend** / **Add money** delta buttons and Undo; inventory stacks by case-insensitive name with `−`/`+` steppers and remove-with-Undo; optional `description` note | Golden gradient money emoji banner, absolute-value-only money editing mental math, fake item "Use" effects |
| Save lifecycle | Zustand `persist` `"app-store"` `version: 2` + `migratePersistedState` (`normalizeSaveData`), `useHasHydrated` skeleton on first frame, `SaveMenu` export/import JSON with strict `parseSaveText` + preview confirm, sample party on explicit click only | Auto-seeding Ash/fixtures in dev or store startup, importing unvalidated JSON directly into state, wiping existing user saves |
| Testing & tooling | Jest 30 via `next/jest` SWC in `jest.config.js`, real `useAppStore` and real jsdom `localStorage`, fixtures from `src/fixtures`, `ToastProvider` wrappers, `clearPokeapiCache()` + `fetch` mocks for autocomplete tests, `npm run typecheck` and `eslint .` | Legacy TypeScript Jest transform packages (removed from `package.json`), `@jest/globals` direct dependency, store mocks, fake `jest.fn()` `localStorage`, snapshot tests |

## 5. Data Model & Migration Summary

### Canonical v2 domain types (`src/types/`)

- **`Trainer` (`trainer.ts`)**: `{ name, class, level (1–100), currentHP, maxHP, attributes: AbilityScores, inventory: InventoryItem[], pokedollars }`
  - `InventoryItem`: `{ id, name, quantity (≥1), description? }` — merged case-insensitively via `mergeInventoryStacks` (`src/utils/trainer.ts`).
  - `pokedollars`: integer `0..999,999,999` (can be 0; never removed; `adjustPokedollars` / `setPokedollars`).
- **`Pokemon` (`pokemon.ts`)**:
  - Identity: `species: string`, `nickname?: string` (display `nickname || species`), `type1?: PokemonType`, `type2?: PokemonType` (distinct), `spriteUrl?: string`.
  - Vitals: `level` (1–100), `currentHP` (0..maxHP), `maxHP` (≥1), `xpIntoLevel` (`0` to `xpForNextLevel(level) - 1`, forced `0` at Lv 100), `attributes: AbilityScores` (1–30 each), `armorClass` (≥0), `attacks: Attack[]` (compact, `0..4`).
  - Status: `status?: PrimaryCondition` (`burned | poisoned | badly-poisoned | paralyzed | frozen | asleep`), `confused?: boolean`, `flinching?: boolean`. At `currentHP <= 0` `normalizePokemon` omits all three.
- **`Attack` (`pokemon.ts`)**: `{ name, currentPp, maxPp, actionType: "action" | "bonus action", moveBonus, damageDice?: "d4" | "d6" | "d10", specialEffect?, description? }` — `0 <= currentPp <= maxPp`, `moveBonus` clamped `-99..99`.
- **`AbilityScores` (`ability.ts`)**: `{ strength, dexterity, constitution, intelligence, wisdom, charisma }` (each 1–30, modifier `floor((score - 10) / 2)` in `src/utils/attributes.ts`).
- **`SaveData` (`save.ts`)**: `{ trainer: Trainer | null, pokemonTeam: Record<string, Pokemon> }` (keyed by `createId()` UUID insertion-ordered keys — `src/utils/id.ts` uses `crypto.randomUUID()` with `crypto.getRandomValues` fallback for non-secure LAN `http://` contexts). Backup envelope `SaveFileEnvelope`: `{ app: "pokemon-dnd-companion", schemaVersion: 2, exportedAt: string, data: SaveData }`.

### Persistence & migration (`src/store/migrate.ts`, `src/store/index.ts`)

- Zustand `persist` middleware config: `name: "app-store"`, `version: SAVE_SCHEMA_VERSION` (`2`), storage `createJSONStorage(() => window.localStorage)` (noop storage during SSR), `partialize` keeping only `{ trainer, pokemonTeam }`, `migrate: (state) => migratePersistedState(state)`.
- `migratePersistedState` delegates all historical versions (unversioned 0/1 through 2) to pure idempotent `normalizeSaveData(input)`:
  - Legacy trainer: empty name + `maxHP <= 0` treated as `null`; missing `pokedollars` defaults to `0`; inventory normalized/stacked; string numeric values coerced via `toInt`.
  - Legacy Pokémon `type` string → `species` when `species` absent; legacy `name` → `nickname` only when it differs from species (avoids duplicating species as nickname).
  - Legacy XP migration → `xpIntoLevel`: prefers explicit `xpIntoLevel`, else runs `applyExperience(level, 0, xpSinceLevelUp)`, else converts legacy total `experience` when within the level's `n³` band (`totalXpForLevel(level)` floor and `xpForNextLevel` span) — legacy triple XP fields never persisted forward.
  - Legacy `primaryStatus.condition` → `status`, `confusion.condition === "confused"` → `confused: true`, `temporaryEffects` containing `"flinching"` → `flinching: true`; then `normalizePokemon` validates enums and strips statuses when HP = 0.
  - Attacks: `normalizeAttacks` skips `null`/invalid entries (compacts sparse arrays) and truncates at `MAX_ATTACKS = 4`; invalid `damageDice` dropped; species-less entries dropped.
- Store never auto-hydrates fixture/sample data (`INITIAL_DATA = { trainer: null, pokemonTeam: {} }`); `createSampleSave()` only runs on explicit user click in `Onboarding` or `SaveMenu`.

## 6. Architecture Summary

- **Routes:** `src/app/layout.tsx` (loads `Fraunces`, `Outfit`, `IBM_Plex_Mono` via `next/font/google`, wraps `children` in `ToastProvider` with `TopBar`), `src/app/page.tsx` → `SessionScreen`, `src/app/reference/page.tsx` → `ReferenceScreen`. `next.config.ts` redirects `/dashboard`, `/trainer`, `/pokemon`, `/pokemon/:path*` → `/` and `/rulebook` → `/reference`.
- **Session (`src/features/session/`)**:
  - `SessionScreen.tsx`: subscribes narrowly (`trainer`, `useShallow` for `Object.keys(s.pokemonTeam)`, `anyPpSpent`), gates on `useHasHydrated()` (`src/store/useHasHydrated.ts` using `useSyncExternalStore` over `persist.hasHydrated` — renders `SessionSkeleton`), renders `Onboarding` when `trainer === null`, otherwise `TrainerStrip` + Party section + grid `grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3` inside `max-w-6xl`. Manages active overlay via discriminated union `ActiveSheet` (only active sheet mounted). Handles party pip scroll-and-highlight (`#pokemon-card-${id}` + `anim-highlight`).
  - `TrainerStrip`: monogram (`getInitials`), 6 pips with HP ring (`hpRingHex`) and status/confusion dot, 3 stat cells (HP, Pokédollars formatted with `formatCompactNumber`, Bag total item count + stack count), 6 ability modifiers.
  - `PokemonCard` (`React.memo`, subscribes to `s.pokemonTeam[id]`): 6 fixed vertical sections — header button (Sprite, name, species subtitle if nickname, TypeBadges) → HP bar + `−`/readout/`+` → full-width XP button → status button (pills or `+ Status` or `Fainted`) → read-only AC + 6 modifiers row → 2×2 attack tiles (sibling main PP button + edit sliders button) + at most one `+ Add attack` button. At 6 party members `SessionScreen` disables header Add button and labels it `Party full`.
- **Sheets (`src/features/sheets/`, barrel `index.ts`):**
  - Shared primitives: `HpSheet` (`target: { type: "trainer" } | { type: "pokemon", id }`, immediate presets/exact/revive), `XpSheet` (quick/custom XP deltas + level-up toast `Adjust stats`), `StatusSheet` (primary `aria-pressed` grid, secondary `role="switch"` rows, revive view at 0 HP), `AttackSheet` (draft `form` + immediate 1-tap `Restore PP to max` when editing 0 PP + inline remove confirm with Undo), `PokemonSheet` (unified Add/Edit; progressive disclosure on `Abilities & Armor Class` in Add, expanded in Edit; full HP on Add; live Moves manager with `moveAttack` reorder and nested `AttackSheet` rendered as sibling of `<form>`; remove from party with Undo), `TrainerSheet`, `MoneySheet` (`Spend` / `Add money` deltas with Undo), `BagSheet` (internal list↔add view switch inside one `Sheet`).
  - Draft forms use `<form id={formId} noValidate>` in body + `<Button type="submit" form={formId}>` in `Sheet` sticky footer; `e.preventDefault(); e.stopPropagation()` in submit handlers.
- **Shared primitives (`src/components/shared/`):**
  - `ui/Sheet` + `manager.ts`: portal to `document.body`, `<640px` grab handle (`touch-none` only on handle, panel/body `touch-action: pan-y`, ≥90px drag dismiss), `≥640px` modal via pure CSS media query (`anim-sheet-responsive` switches `sheet-up` → `modal-pop` in `globals.css`), one `overflow-y-auto` body, sticky header (`Close ${title}` `IconButton`) and footer. `manager.ts` singleton stack handles top-only Escape/Tab trap, ref-counted `lockBodyScroll`, and stack-aware `restoreFocusAfterClose`.
  - `ui/Combobox`: `role="combobox"`/`listbox`/`option` ARIA wiring, Arrow/Home/End/Enter (unhighlighted Enter submits form) and Escape `stopPropagation`, `onPointerDown` `preventDefault()` for iOS blur safety, local `filterNamedResources` (exact > prefix > substring) and free-text footer.
  - `ui/Button` (variants `primary`/`secondary`/`subtle`/`ghost`/`danger`, sizes `sm`/`md`/`lg`, default `type="button"`), `ui/IconButton` (required `label`), `ui/Field` (`Field` render-prop + `inputClasses`), `ui/Bar` (read-only `role="progressbar"`), `ui/Sprite`, `Toast` (`ToastProvider`/`useToast` with pause-on-hover/focus and Undo action support), `Icon`, `TypeBadge`/`TypeIcon`.
- **Reference (`src/features/reference/ReferenceScreen.tsx`):** four sections (`types`, `statuses`, `abilities`, `xp`) via `aria-pressed` pill group. Type matchups use `getDefensiveMatchupGroups` / `getOffensiveMatchupGroups` over verified `TYPE_CHART` (`src/data/typeChart.ts` generated from `CHART_SPEC`); `1×` hidden by default behind `Show 1× neutral types` checkbox. Statuses render `STATUS_META.summary` verbatim. Abilities & AC has calculator + 1–30 table; Level & XP shows D&D proficiency tiers (`2 + floor((level − 1) / 4)`) and Medium Fast `n³` table.
- **External data & backup (`src/lib/`, `src/data/`, `src/utils/`)**:
  - `pokeapi.ts`: SWR `loadCachedResource` (7-day TTL, memory + `localStorage` `pokeapi-cache:v1:*`, in-flight dedup, background `onRevalidated`, offline fallback), `limit=2000` lists, `loadSpeciesDetails` (types by slot + sprite URL), `loadMoveDetails` (PP), `clearPokeapiCache`, `getPixelSpriteUrl`, `filterNamedResources`, `findBestResourceMatch`. `useResourceList.ts` wraps list loading with unmount guards. Never called with blocking UI gates.
  - `typeChart.ts`: corrected against PokeAPI `damage_relations` — fixes exactly three historical wrong cells: `electric→rock` `0.5 → 1`, `fighting→ghost` `1 → 0`, `ghost→normal` `1 → 0` (`fairy→poison` verified already `0.5`).
  - `backup.ts`: `serializeSave` / `buildSaveEnvelope` / `defaultSaveFilename` (`pokemon-field-guide-YYYY-MM-DD.json`) and strict `parseSaveText` (accepts envelope, raw Zustand `{ state, version }` envelope, or bare `SaveData`; rejects malformed structures with friendly errors and normalizes via `normalizeSaveData`). Used by `SaveMenu` (`src/components/layout/SaveMenu.tsx`).
- **Store (`src/store/index.ts`):** single `useAppStore` hook with all domain actions performing `normalize*` / clamping; selectors consumed narrowly (`useAppStore((s) => s.pokemonTeam[id])`, `useShallow` for key lists, `useAppStore.getState()` in one-shot handlers like export). Store never imports `@/fixtures` or `@/data/sampleSave`.
- **Tooling:** `jest.config.js` (`next/jest` SWC, jsdom, `@/` mapper, `.worktrees/` ignored), `jest.setup.ts` (`jest-dom`, real `localStorage.clear()`, deterministic `crypto.randomUUID` counter, `matchMedia`/`scrollIntoView`/`URL.createObjectURL` stubs, `window.alert` spy, store reset in `beforeEach`), `eslint.config.mjs` flat config ignoring `.worktrees/`, scripts `typecheck` (`tsc --noEmit`) and `lint` (`eslint .`).

## 7. Acceptance Criteria

### Implemented (verified via read-only code inspection in `feature-field-guide-rebuild`)

- [x] **AC-01 Routes & redirects:** only `/` and `/reference` pages exist under `src/app/`; legacy `/dashboard`, `/trainer`, `/pokemon`, `/pokemon/:path*`, and `/rulebook` redirect via `next.config.ts`.
- [x] **AC-02 App chrome:** `TopBar` is a slim sticky bar with brand link, `Session | Reference` segmented links (`aria-current="page"`), and `SaveMenu`; no sidebar or bottom tab bar is rendered in `layout.tsx`.
- [x] **AC-03 Field Guide tokens:** `src/app/globals.css` defines all paper/surface/ink/line/accent/HP/XP tokens, fonts, and shadows in `@theme` with native opacity modifiers, `.tabular` and `.pixelated` utilities, and `prefers-reduced-motion` handling; no `tailwind.config.*` exists.
- [x] **AC-04 Typography:** `src/app/layout.tsx` loads `Fraunces` (`--font-fraunces`), `Outfit` (`--font-outfit`), and `IBM_Plex_Mono` weights 500/600/700 (`--font-plex-mono`) via `next/font/google` wired into `font-display`, `font-sans`, and `tabular` — no `Courier New`.
- [x] **AC-05 Type & status palettes:** `TYPE_META` (18 types, min text/bg contrast verified ~5.07:1) with `TypeBadge`/`TypeIcon` SVGs, and `STATUS_META` (6 primary + `confused`/`flinching`, contrast 5.40–8.54:1) exist with no emoji icons or white-on-yellow text.
- [x] **AC-06 Canonical HP tiers & fainting:** single `getHpTier` in `src/utils/hp.ts` uses >50% high, 25–50% mid (25% included), >0–<25% low, 0 fainted; `isFainted` derives solely from `currentHP <= 0` and `normalizePokemon` clears stored statuses at 0 HP so healing above 0 revives cleanly.
- [x] **AC-07 Shared `Sheet` primitive:** one responsive `Sheet` (`<640px` bottom sheet with `touch-none` grab handle only and `pan-y` panel/body; `≥640px` modal via CSS) with sticky header (`Close ${title}`), sticky footer, single scroll body, and `manager.ts` top-only Escape, ref-counted scroll lock, and focus trap/restore.
- [x] **AC-08 Accessible `Combobox`:** implements combobox/listbox/option ARIA, full ArrowUp/Down/Home/End/Enter/Escape keyboard handling (Escape stops propagation to parent Sheet), `onPointerDown` preventDefault, local `filterNamedResources` ranking, and `freeText` support.
- [x] **AC-09 Shared primitives present:** `Button`, `IconButton` (required `label`), `Field` (`role="alert"` errors + `aria-*` wiring), `Bar` (pure `role="progressbar"`), `Sprite` (`<img className="pixelated">` + type-emblem `onError` fallback), `Toast` (`ToastProvider` + `useToast`), `Icon` exist under `src/components/shared/`.
- [x] **AC-10 Trainer strip:** monogram avatar, 6 party pips with HP ring + status dot + tap-to-scroll-and-highlight, HP / Pokédollars / Bag cells (Bag shows total item quantity + stack count), and 6 ability modifiers.
- [x] **AC-11 Party layout & card anatomy:** grid `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` in `max-w-6xl`; `PokemonCard` (`React.memo` on `id` slice) follows the exact 6-row order with 1-tap HP `−`/`+`, tappable HP readout, full-width XP button, status button, read-only AC/modifiers, 2×2 occupied attacks (sibling main + edit buttons), and at most one `+ Add attack` button; at 6/6 Add disables as `Party full`.
- [x] **AC-12 Homebrew attacks & PP rules:** `MAX_ATTACKS = 4` and `MAX_PARTY_SIZE = 6` enforced in store; `damageDice` limited to `d4`/`d6`/`d10`; tap spends 1 PP; 0 PP tap opens `AttackSheet` with 1-tap `Restore PP to max`; editing fields never refills PP; reorder (`moveAttack` up/down buttons) and remove-with-Undo exist; party `Restore PP` has Undo.
- [x] **AC-13 Status UX rules:** 6 primary mutually exclusive + `confused`/`flinching` booleans, no duration/turn counters, no fake condition labels ("Ready"/"Healthy"/"Critical"), inline remove confirms with Undo toasts, and revive options in `HpSheet`/`StatusSheet`.
- [x] **AC-14 XP curve & modifiers:** Medium Fast `n³` curve (`totalXpForLevel = n³`, `xpForNextLevel = 3l² + 3l + 1` ≥ 7) storing only `level` (1–100) and `xpIntoLevel` via `applyExperience`; auto level-up to 100, subtract-within-level correction, `Adjust stats` toast shortcut without stat auto-scaling; ability scores 1–30 with `floor((score-10)/2)` modifiers; default `AC = 10 + DEX mod` with `acDirty` sync and `Auto: 10 + DEX` chip.
- [x] **AC-15 `CON-001` & non-blocking enrichment:** species autocomplete only fills `species`, `type1`/`type2`, `spriteUrl` (`CON-001`); `typesDirtyRef`, `speciesTokenRef`, `ppDirtyRef`, and `selectTokenRef` guard late writes; Save/Cancel never disabled by network/loading; custom free-text names allowed; validation uses inline `role="alert"` + `focusFirstInvalidField` (no `alert()`).
- [x] **AC-16 Money & Bag rules:** `pokedollars` int ≥ 0 with `Spend`/`Add money` deltas + Undo (never below 0); inventory merges case-insensitively by name, uses `−`/`+` steppers and remove-with-Undo, drops at quantity 0; no fake item `Use` effect (`description` is a note).
- [x] **AC-17 SWR PokeAPI cache:** `loadCachedResource` caches in memory + `localStorage` (`pokeapi-cache:v1:*`) with 7-day TTL, in-flight deduplication, stale-while-revalidate, and offline cache fallback; lists use `limit=2000`; `clearPokeapiCache()` clears both layers; components use `useResourceList` and the loader helpers in `@/lib/pokeapi` rather than ad-hoc `fetch` calls to PokeAPI.
- [x] **AC-18 Save persistence, migration & backup:** `persist` `"app-store"` `version: 2` with `partialize` and `migratePersistedState`/`normalizeSaveData` migrating legacy fields; `useHasHydrated` skeleton without timed splash; `SaveMenu` offers `Export save (.json)`, `Import save…` (strict `parseSaveText` + preview confirm), `Load sample party` (confirm), and `Reset all data` (confirm); store never auto-seeds sample data.
- [x] **AC-19 Reference screen & verified type chart:** `/reference` provides Type Matchups (defending 1–2 types grouped `4×`/`2×`/`½×`/`¼×`/`0×`/`1×`, attacking 1 type grouped `2×`/`½×`/`0×`/`1×`, `1×` hidden behind `Show 1× neutral types`), Statuses (`STATUS_META.summary`), Abilities & AC (calculator + 1–30 table), and Level & XP (proficiency + `n³` table); `typeChart.ts` fixes `electric→rock` (1), `fighting→ghost` (0), and `ghost→normal` (0) while `fairy→poison` remains `0.5`.
- [x] **AC-20 Tooling & cleanup:** `package.json` scripts include `typecheck` (`tsc --noEmit`) and `lint` (`eslint .`); `jest.config.js` uses `next/jest` SWC; legacy TypeScript Jest transform devDependencies and direct `@jest/globals` removed; stale legacy specs and closed bug files deleted.
- [x] **AC-21 Documentation & skills refresh:** `AGENTS.md`, `README.md`, `doc/design/{README.md,field-guide.md,mockup.html}`, updated agent skills (Field Guide `design-guardian` & `pokemon-dnd-workflow`, project-relative `spec-manager` & `bug-tracking` with lowercase `open`/`in_progress`/`done` spec statuses), removed skill benchmark `workspace/` artifacts, and recorded current audit state in `bugs/bug-004-npm-vulnerabilities.md`.

### Pending final verification (owned by lead agent / user)

- [x] **AC-22 Full quality gates green:** clean runs of `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` after concurrent test work completes (re-verified 2026-12-27: 193 Jest tests across 15 suites passing, lint/typecheck clean, production build clean).
- [x] **AC-23 Manual browser verification (user sign-off):** verify on mobile (~390px) and desktop (`/` and `/reference`) that touch scrolling inside sheets, drag-to-dismiss, Escape top-only closing, Combobox keyboard/touch selection, pip jump highlighting, 0-PP restore flow, import/export round-trip, and sample party loading behave as intended.

## 8. Notes

- **Completion note (2026-12-28):** implementation items AC-01 through AC-21 were originally checked by read-only inspection in worktree `feature-field-guide-rebuild`; full quality gates (`lint`, `typecheck`, `test`, `build`), automated Chromium E2E, and user manual sign-off on LAN `http://` have since passed and `status` is now `done`.
- **Security advisories:** open `npm audit` findings for pinned `next@15.4.10` / `sharp` / nested `postcss` and dev test tooling are tracked separately in `bugs/bug-004-npm-vulnerabilities.md` — `npm audit fix --force` is explicitly not part of this rebuild.
- **E2E & UX hardening pass (2026-12-27):**
  - Fixed `bug-005` (`crypto.randomUUID` undefined on LAN `http://<ip>` broke Add Pokémon, Add Item, and Sample Party) via `createId()` in `src/utils/id.ts`, with regression tests in `src/utils/__tests__/id.test.ts` and `src/store/__tests__/insecure-context-ids.test.ts`; user confirmed on remote device.
  - Fixed `useResourceList` never setting `loading` true — slow PokeAPI fetches previously showed misleading "No suggestions available." instead of spinner + "Loading suggestions…".
  - `TrainerSheet` lowering Max HP below Current HP now auto-clamps the Current HP draft instead of blocking Save with a manual-math error.
  - `Sheet` handle drag hardened: `select-none` + `preventDefault` on drag start (no heading text selection on mouse drag), ref-based drag tracking (no stale closure misses), `maxDragY` distance tracking for coalesced fast flicks, and `pointercancel` resets without dismissing.
  - `MoneySheet` quick-amount chips now show selected state (`aria-pressed` + tint); `SaveMenu` Escape closes menu and restores focus to its trigger.
  - Automated real-Chromium E2E suites verified on LAN `http://192.168.178.39:3100` (mobile 390px touch emulation + desktop 1440px): 27/27 baseline checks and 23/23 extended checks pass (onboarding, slow-network loading, add Pokémon keyboard & custom, fainting/revive, statuses, XP level-up shortcut, touch & mouse drag-to-dismiss, body scroll lock, attack CRUD/reorder/PP rules/cap 4, party cap 6 + Undo, pip highlight, bag stacking/Undo, money Undo, trainer Max HP clamp, offline free-text flow, Reference type-chart fixes, export/import/reset, legacy redirects, persistence). User confirmed on remote device and approved merge on 2026-12-28 (`status: done`, AC-23 checked); Jest coverage added for the 5 UX polish behaviors.
