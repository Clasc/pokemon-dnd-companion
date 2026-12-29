# Agent Instructions

Operational guide for AI agents working on **Pokémon D&D Companion — Trainer's Field Guide**.

---

## 1. Project Overview

Player-focused tabletop companion for a homebrew **Pokémon + D&D** campaign: one Trainer, a party of up to **6** Pokémon (max **4** attacks each), HP/PP/XP/AC/status tracking, Pokédollars & bag, and fast table reference lookups. **Google login is required** (user-approved 2026-12-29, overriding the original local-only rule): saves live per-user in Cloud Firestore (`saves/{uid}`) with a per-user localStorage offline mirror cleared on logout. Still no custom backend server, no DM mode, and no multiplayer table sync.

- **Routes (3):**
  - `/` → `src/app/page.tsx` → `SessionScreen` (`src/features/session/SessionScreen.tsx`)
  - `/reference` → `src/app/reference/page.tsx` → `ReferenceScreen` (`src/features/reference/ReferenceScreen.tsx` — fast lookups; supports `#types`, `#statuses`, `#abilities`, `#xp` hash deep-links)
  - `/rules` → `src/app/rules/page.tsx` → `RulesScreen` (`src/features/rules/RulesScreen.tsx` — **pure tabletop house-rulebook** teaching how to apply the Pokémon house rules onto standard D&D 5e at the table — never app-usage/tap instructions)
  - Legacy redirects in `next.config.ts`: `/dashboard`, `/trainer`, `/pokemon`, `/pokemon/:path*` → `/`; `/rulebook` → `/rules`.
- **All play editing happens in `Sheet` overlays** on `/` — never navigate away mid-session to edit. Reference and Rules are read-only lookup/guide pages.
- **App chrome:** sticky `TopBar` (`src/components/layout/TopBar.tsx`) with brand link, `Session | Reference | Rules` segmented links in one `<nav aria-label="Primary">` (two CSS rows on `<640px` — brand+SaveMenu+AccountMenu row then full-width nav — and a slim `h-14` inline row at `≥640px`), and `SaveMenu` + `AccountMenu` (`Account and sync options`: user email, live sync status, `Retry sync now` when offline/error, `Sign out`) on the right. Each link sets `aria-current="page"` only for its own route. **No sidebar, no bottom tab bar.** `src/app/layout.tsx` wraps the app in `<ToastProvider><AuthProvider><AuthGate>` (unauthenticated visitors get `LoginScreen`, never app content).

---

## 2. Tech Stack & Scripts

| Aspect | Pinned Tech |
|---|---|
| Framework | Next.js `15.5.31` (App Router, `next dev --turbopack`) |
| UI | React `19.1.0` / React DOM `19.1.0` |
| Language | TypeScript `5.9.2` (`strict: true`) |
| State | Zustand `5.0.7` (`persist` local mirror) + Firestore cloud sync |
| Auth & cloud | Firebase `13.5.1` (`firebase/auth` Google provider + `firebase/firestore` client SDK, lazy-loaded via dynamic import) |
| Styling | Tailwind CSS `4.1.9` — CSS-first `@theme` in `src/app/globals.css` |
| Testing | Jest `^30.0.5` + `@testing-library/react` + `user-event` + `jest-dom` (SWC via `next/jest`) |
| Lint | ESLint `9.9.1` (`eslint.config.mjs` flat config, `eslint .`) |
| Node | `.nvmrc` = `v24.6.0` (verified to run on Node 26 as well) |

Jest config lives in **`jest.config.js`** (plain JS, `next/jest` SWC transform — no separate TypeScript transform preset; do not import `@jest/globals`). Setup is `jest.setup.ts`.

| Script | Underlying command | Notes |
|---|---|---|
| `npm run dev` | `next dev --turbopack` | Dev server on http://localhost:3000 |
| `npm run build` | `next build` | Production build |
| `npm start` | `next start` | Serve production build |
| `npm run typecheck` | `tsc --noEmit` | Strict TypeScript check |
| `npm run lint` | `eslint .` | Flat config (NOT `next lint`) |
| `npm test` | `jest` | Run Jest suite |
| `npm run test:watch` | `jest --watch` | Watch mode |
| `npm run test:coverage` | `jest --coverage` | Coverage on `src/**/*.{ts,tsx}` |

---

## 3. Repository Structure & Conventions

```
src/
  app/                      # layout.tsx (ToastProvider + AuthProvider + AuthGate, TopBar), globals.css, page.tsx (/), reference/page.tsx, rules/page.tsx
  components/
    layout/                 # TopBar, SaveMenu (export/import/sample/reset), AccountMenu (sync status, sign out)
    shared/                 # Icon.tsx, TypeBadge.tsx, Toast/, ui/{Sheet,Combobox,Button,IconButton,Field,Bar,Sprite}
  features/
    auth/                   # AuthContext, AuthGate, LoginScreen, SetupScreen, LoadingScreen, ImportLocalSaveSheet
    session/                # SessionScreen + components/{PokemonCard,TrainerStrip,Onboarding}
    sheets/                 # HpSheet, XpSheet, StatusSheet, AttackSheet, PokemonSheet, TrainerSheet, MoneySheet, BagSheet, RestSheet
                            # (each in components/<Name>/index.tsx, re-exported from sheets/index.ts barrel)
    reference/              # ReferenceScreen (type matchups, statuses, abilities & AC, level & XP)
    rules/                  # RulesScreen (guided homebrew rulebook at /rules)
  store/                    # index.ts (useAppStore), migrate.ts (v2 migration), useHasHydrated.ts
  lib/                      # pokeapi.ts (SWR cache + PokeAPI), useResourceList.ts, backup.ts (JSON export/import),
                            # auth/types.ts, cloud/{types,firestoreGateway,syncController,localMirror}.ts, firebase/{config,client,authAdapter}.ts
  data/                     # pokemonTypes.ts (TYPE_META), statuses.ts (STATUS_META), typeChart.ts, sampleSave.ts
  types/                    # pokemon.ts, trainer.ts, ability.ts, save.ts
  utils/                    # hp.ts, xp.ts, pokemon.ts, trainer.ts, attributes.ts, typeEffectiveness.ts,
                            # validation.ts, number.ts, format.ts, cn.ts
  fixtures/                 # makePokemon, makeAttack, makeTrainer — test fixtures ONLY (never imported by app code)
specs/                      # Feature specs: plan-<name>.md
bugs/                       # Bug reports: bug-<number>-<title>.md
doc/design/                 # field-guide.md (canonical design spec), mockup.html (offline preview), README.md (index)
```

- **Imports:** always use the `@/` → `src/` alias (`tsconfig.json` + `jest.config.js`), never `../../../` chains.
- **Components:** feature folders use `ComponentName/index.tsx` with co-located `index.test.tsx` (or feature-level `*.test.tsx`). Named exports for shared primitives/sheets; `SessionScreen` and `ReferenceScreen` are default exports. Add `"use client"` to interactive components using hooks/store.
- **Skills:** `.opencode/skills/` holds `design-guardian` (UI/token rules), `pokemon-dnd-workflow` (code patterns & testing), `spec-manager`, `bug-tracking`, and `commit-helper`. Project-relative paths in skills keep worktrees working.

---

## 4. Design System

**Canonical spec:** `doc/design/field-guide.md` · **Offline visual preview:** `doc/design/mockup.html` · **Enforcer:** `.opencode/skills/design-guardian/SKILL.md`.
Aesthetic is **Trainer's Field Guide**: warm paper, ink text, editorial typography, calm density, vermilion Pokédex accent. The old dark zinc/orange tactical theme, `Courier New`, and glassmorphism are retired — never reintroduce them.

### Tokens (`@theme` in `src/app/globals.css`)

All colors live in `@theme`, so Tailwind utilities and opacity modifiers (`bg-accent/10`, `border-hp-low/45`) work natively. **Do NOT add `tailwind.config.*` or `@utility` overrides of built-in utilities.**

| Role | CSS variable | Hex | Tailwind utility examples |
|---|---|---|---|
| Page background | `--color-paper` | `#F5F1E8` | `bg-paper` |
| Card / input / sheet surface | `--color-surface` | `#FFFDF9` | `bg-surface` |
| Subtle inset surface | `--color-surface-subtle` | `#EDE7DA` | `bg-surface-subtle` |
| Pressed inset surface | `--color-surface-pressed` | `#E5DECF` | `bg-surface-pressed` |
| Primary text | `--color-ink` | `#1D1A16` | `text-ink`, `bg-ink` (toasts/badges) |
| Muted text | `--color-ink-muted` | `#5F574C` | `text-ink-muted` |
| Subtle labels | `--color-ink-subtle` | `#6E655A` | `text-ink-subtle` |
| Borders | `--color-line` / `--color-line-strong` | `#DDD4C4` / `#C9BFA9` | `border-line`, `border-line-strong` |
| Interactive accent (Pokédex vermilion) | `--color-accent` | `#D92D20` | `bg-accent text-white`, `text-accent`, `border-accent` |
| Accent hover / soft tint | `--color-accent-hover` / `--color-accent-soft` | `#B42318` / `#FCE9E6` | `bg-accent-hover`, `bg-accent-soft text-accent-hover` |
| HP semantic text | `--color-hp-high` / `-mid` / `-low` | `#22704A` / `#9A5B07` / `#B42318` | `text-hp-mid`, `text-hp-low` (always via `hpTextClass(tier)`, which returns `text-ink` at high HP and `text-ink-muted` when fainted) |
| HP semantic bar & stone dot | `--color-hp-high-bar` / `-mid-bar` / `-low-bar` / `-fainted` | `#2B7A4B` / `#C47B12` / `#C62828` / `#9C9488` | `bg-hp-high-bar` (use `hpBarClass(tier)`), `bg-hp-fainted` |
| XP blue | `--color-xp` / `--color-xp-bar` / `--color-xp-soft` | `#1D5F99` / `#2F6F9F` / `#E3F0FC` | `text-xp`, `bg-xp-bar`, `bg-xp-soft` |

Shadows: `shadow-card` (cards), `shadow-pop` (menus/combobox lists), `shadow-sheet` (sheets/modals).

- **Accent ≠ HP:** `accent` is interactive red — never use `bg-accent` as an HP fill. HP always uses `getHpTier` / `hpBarClass` / `hpTextClass` from `src/utils/hp.ts`.
- **HP tiers (one canonical rule — `getHpTier` in `src/utils/hp.ts`):** `>50%` high (green), `25–50%` mid (amber — **25% is mid**), `>0` to `<25%` low (red), `0` fainted (stone). Never introduce 60/30 or other thresholds.
- **No ad-hoc hex in className:** use tokens above. Only dynamic semantic maps (`TYPE_META`, `STATUS_META`, `hpRingHex`) may set colors via inline `style={{ backgroundColor, color }}`. Never override core Tailwind spacing utilities.

### Typography

Loaded in `src/app/layout.tsx` → mapped in `@theme`:
- `font-display` (`Fraunces` serif, `--font-fraunces`): headings, Pokémon names, trainer name, monograms.
- `font-sans` (`Outfit`, `--font-outfit`): default body and UI text.
- `tabular` (custom utility in `@layer utilities`: IBM Plex Mono `--font-plex-mono` + `tabular-nums`): apply to every numeric readout that changes (HP, PP, XP, money, modifiers, percentages) so digits never jitter. `font-mono` alone does not include `tabular-nums`.
- Never use `Courier New` or reference literal `"Inter"`. Inputs stay `16px` below `640px` (prevents iOS focus zoom).

### Types, Statuses, and Card Rules

- **Type badges:** `TYPE_META` in `src/data/pokemonTypes.ts` (soft bg + dark text, all pairs ≥5.0:1 contrast), rendered by `<TypeBadge>` / `<TypeIcon>` (`src/components/shared/TypeBadge.tsx`) — custom inline SVG icons, **no emoji type icons**, no icon-mapper module.
- **Status palette:** `STATUS_META` in `src/data/statuses.ts` — dot + tinted bg + dark text (`style={{ backgroundColor: meta.bg, color: meta.text }}` with dot `meta.dot`). **Never white text on bright yellow** (Electric, Paralyzed, Confused).
- **Status vocabulary:** `status?: PrimaryCondition` — mutually exclusive `burned | poisoned | badly-poisoned | paralyzed | frozen | asleep`; `confused?: boolean` and `flinching?: boolean` independent secondary toggles. **No `duration` or `turnsActive` counters** (durations are tracked verbally at the table). Never label conditions `"Ready"`, `"Healthy"`, `"Critical"`, or `"OK"`; idle card placeholder is the dashed `+ Status` chip.
- **Fainted is derived, never stored:** `isFainted(pokemon)` (`src/utils/pokemon.ts`) is `currentHP <= 0`. `normalizePokemon` strips `status`, `confused`, and `flinching` when HP hits 0 — so reaching HP=0 clears stored conditions cleanly and healing above 0 revives with no stale statuses. Fainted is not a `PrimaryCondition`.
- **Icons:** use `<Icon name="..." />` from `src/components/shared/Icon.tsx` (`IconName` union) — stroke SVG, `aria-hidden="true"`.

### Interaction & Overlay Rules

- **One overlay primitive:** `<Sheet open onClose title subtitle? footer? size?>` from `src/components/shared/ui/Sheet` (exported via `@/components/shared/ui/Sheet`). Replaces any old modal/bottom-sheet split: bottom sheet `<640px` (grab handle only has `touch-none`; panel is `pan-y`), centered modal `≥640px` (pure CSS media query — no `useMediaQuery`).
- **Sheet anatomy:** `manager.ts` handles stack-aware Escape (only top closes), ref-counted body scroll lock, focus trap and focus restore. One scrollable body (`overflow-y-auto`), sticky header (`Close ${title}` button), sticky optional `footer` — keep `footer` free of scroll so primary actions stay visible.
- **Forms in sheets:** `<form id={formId} noValidate onSubmit={...}>` inside the body + `<Button type="submit" form={formId}>` in `footer`. Render nested child sheets (e.g. `AttackSheet` inside `PokemonSheet`) as **siblings** of `<form>` and call `e.stopPropagation()` in submit handlers.
- **Fields & inputs:** `Field` (`src/components/shared/ui/Field`) render-prop auto-wires `id`/`name`/`aria-invalid`/`aria-describedby` and `inputClasses(error)`. Use `<Combobox>` (`src/components/shared/ui/Combobox`) inside `Field` for species/move/item suggestion inputs — supports keyboard nav, Escape-list-only close, `onPointerDown` preventDefault, local `filterNamedResources`, and free-text custom names.
- **Bars & HP changes:** `Bar` (`ui/Bar`) is a pure read-only `role="progressbar"` — never make bars draggable. HP changes use `−`/`+` steppers, preset chunk buttons, and numeric inputs (`HpSheet`). Inline card `−`/`+` adjust HP by 1 in one tap without opening a sheet.
- **Attacks on cards:** 2×2 grid of occupied attacks + at most ONE `+ Add attack` ghost button (hidden at 4/4 — no rows of empty dashed boxes). Each attack tile has two **sibling** buttons (main PP button + `Edit` sliders button — never nest buttons). Tap main button: spends 1 PP if `currentPp > 0` and not fainted; at 0 PP opens `AttackSheet` (with 1-tap **Restore PP to max**) instead of sitting disabled; when fainted, main PP button is disabled while edit remains available. Editing attack fields **never refills PP**. Party-wide `Restore PP` in Party header restores all PP with Undo.
- **Toasts & Undo:** `useToast()` from `@/components/shared/Toast` (`role="status"` / `role="alert"`). Destructive or bulk actions (remove Pokémon, remove attack, remove bag item, Spend/Add money, Restore party PP, Poké Center & Long Rest recovery) offer an **Undo** toast action via store snapshot/restore actions. Whole-save replacement (`Import save…`, `Load sample party`, `Reset all data`) uses a confirm `Sheet`.

---

## 5. Store, State & Domain Rules

- **Store:** `useAppStore` in `src/store/index.ts`.
  - **Narrow selectors only:** `useAppStore((s) => s.pokemonTeam[id])`, `useAppStore((s) => s.trainer)`. For derived arrays/objects use `useShallow` from `zustand/react/shallow` (e.g. `useAppStore(useShallow((s) => Object.keys(s.pokemonTeam)))`). Never `useAppStore()` full-store spread, never `useAppStore.use.*`, no selector factory helper (`createSelectors` was removed).
  - Call actions via selected action refs (`const modifyPokemonHP = useAppStore((s) => s.modifyPokemonHP)`) or `useAppStore.getState().action(...)` inside one-shot handlers (export/save handlers).
  - `PokemonCard` is `React.memo` and subscribes to its own `id` slice (`s.pokemonTeam[id]`).
- **Store-enforced invariants:** `MAX_PARTY_SIZE = 6`, `MAX_ATTACKS = 4` (`src/utils/pokemon.ts`) — `addPokemon` returns `null` when full; `addAttack` returns `false` at cap.
- **No dev auto-seeding:** store never imports `@/fixtures` or `@/data/sampleSave`. Sample party (`createSampleSave`) loads only on explicit user click (`Onboarding` or `SaveMenu`).
- **Persistence & migration:** `persist` key `"app-store"`, `version: SAVE_SCHEMA_VERSION` (`2`), `partialize` to `{ trainer, pokemonTeam }` (plus optional `activePokemonId` when set). `src/store/migrate.ts` (`migratePersistedState` → `normalizeSaveData`) migrates legacy saves on load (string `level` → number, legacy `type` species → `species` and legacy `name` → `nickname`, missing `pokedollars` → 0, sparse `null` attack arrays compacted to max 4, `primaryStatus`/`confusion`/`temporaryEffects` → `status`/`confused`/`flinching`, `experience`/`xpSinceLevelUp` → `xpIntoLevel`, and validates `activePokemonId` against non-fainted party members). Never break this normalization path — cloud reads/writes and JSON backups also run through `normalizeSaveData`.
- **Cloud sync & local mirror (`src/lib/cloud/`, `src/features/auth/`):**
  - One Firestore document per user at `saves/{uid}` (`{ userId, data, schemaVersion, revision, clientId, updatedAt }`). Protected by `firestore.rules` (owner-only `request.auth.uid == userId`, default-deny all other paths). Deploy rules via Firebase Console or `npx firebase-tools deploy --only firestore:rules`.
  - `CloudSyncController` (`src/lib/cloud/syncController.ts`) drives real-time `onSnapshot` pull + debounced (600ms) push, suppresses self-echoes via `clientId`/`lastKnownJson`/`lastAckedJson` baselines, never clobbers unacknowledged local edits (dirty = `sliceJson() !== lastAckedJson`), applies external device changes via `importSaveData`, and tracks `CloudSyncStatus` (`loading | syncing | synced | offline | error`). **Firestore `setDoc` promises hang offline** — never await/block UI on them; rely on the local mirror for instant offline play.
  - Per-user mirror key `cloud-mirror:{uid}` (and active `"app-store"`) is written directly from store state via `mirrorActiveStoreToUser`. Explicit `signOut` calls `clearUserLocalData(uid)` + `resetAll()` + removes `"app-store"` — never skip this cleanup. Firestore uses `memoryLocalCache()` (no cross-user IndexedDB writes).
  - First-login import: only when cloud doc is missing AND non-empty legacy local save exists AND user not yet prompted on that browser (`cloud-import-prompted:{uid}`), show `ImportLocalSaveSheet` (`Sheet` confirm: `Import local save` vs `Start fresh`). Never silently overwrite cloud saves.
  - Never statically import `firebase/auth` or `firebase/firestore` in modules imported by `layout.tsx` unconditionally at top level if Jest runs them (`firebase/*` resolves to Node CJS builds requiring Node `fetch` in jsdom) — `AuthContext` lazy-imports them via `import()` only in browser/non-test runs. `AuthContext` default context in `NODE_ENV === "test"` is an inert signed-in user so bare component tests pass without Firebase env vars or store mocks. Tests for auth/sync use injected fake `AuthAdapter`/`CloudSaveGateway` with the real `useAppStore`.
- **Hydration:** use `useHasHydrated` (`src/store/useHasHydrated.ts`, `useSyncExternalStore` over `persist.hasHydrated`) to show the lightweight `SessionSkeleton` on first frame. Never add splash timers, full-screen blockers, `body` class gating, or direct DOM removal.
- **Naming model:** `species` = species name (never call it `type`), `nickname` = optional nickname; display via `getPokemonDisplayName` (`nickname || species`). Elemental types are `type1` / `type2` (`PokemonType`, `type2 !== type1`).
- **XP:** Medium Fast `n³` curve in `src/utils/xp.ts`: `totalXpForLevel(n) = n³`, `xpForNextLevel(l) = 3l² + 3l + 1` (≥ 7 below cap — loop cannot spin). Store only `level` (1–100) and `xpIntoLevel` (0 to next-level cost) — legacy triple XP fields are gone. `applyExperience` handles auto level-ups (capped at 100, `xpIntoLevel` resets to 0 at 100) and subtracting XP within the current level (clamped at 0, never drops level on subtract). Level-up shows a toast with **Adjust stats** shortcut (`XpSheet`); stats never auto-scale.
- **Abilities & AC:** ability scores 1–30, modifier `floor((score - 10) / 2)` (`getAttributeModifier` / `formatModifier` in `src/utils/attributes.ts`). UI shows modifiers prominently (`STR +2`), raw scores in edit forms. Default `AC = max(0, 10 + DEX modifier)` (`calculateDefaultAC`) with `acDirty` auto-sync on DEX until user overrides AC, plus the `Auto: 10 + DEX` chip (`PokemonSheet`).
- **`CON-001` (PokeAPI species enrichment boundary):** species autocomplete fills **only** `species`, `type1`/`type2`, and `spriteUrl` — **never** HP, ability scores, level, XP, AC, or attacks. Respect dirty-field and race guards: `typesDirtyRef` (never overwrite user-edited types on late response) and `speciesTokenRef` (ignore stale responses when user selected again).
- **Homebrew attack fields (`Attack` in `src/types/pokemon.ts`):** `name`, `currentPp`/`maxPp` (`maxPp ≥ 1`, `0 ≤ currentPp ≤ maxPp`), `actionType` (`"action" | "bonus action"`), `moveBonus` (integer, may be negative, store range −99..99), `damageDice?: "d4" | "d6" | "d10"` (**intentionally only these three homebrew dice — do NOT add d8/d12**), `specialEffect?` (d20 trigger note, e.g. `"Flinch on 19+"`), `description?` (short optional note). Full add, edit-in-place, reorder (`moveAttack` + up/down buttons in `PokemonSheet`), and delete (`removeAttack` + Undo via `restoreAttack`) exist.
- **Money & Bag:**
  - `trainer.pokedollars` is an integer ≥ 0 (clamped 0..999,999,999 in store) — can reach 0, never auto-removed. `MoneySheet` uses **Spend** / **Add money** delta buttons (`adjustPokedollars`) with Undo — no mental math, not absolute-only editing.
  - Inventory (`InventoryItem { id, name, quantity, description? }`) stacks merge case-insensitively by name (`mergeInventoryStacks`). `adjustInventoryQuantity` clamps and drops rows at 0; `removeInventoryItem`/`restoreInventoryItem` power remove-with-Undo. **No fake item `"Use"` auto-effect** (cut by user decision) — `description` is an optional reminder note only.

---

## 6. External Data (PokeAPI) & Save Backup

- **Live PokeAPI is explicitly approved** (user decision): Pokémon species/move/item suggestions and sprite/type lookup come from live `https://pokeapi.co/api/v2`. Offline datasets and sprite bundles are **not** vendored into the repo.
- **Always go through `src/lib/pokeapi.ts`:** use `useResourceList("species" | "move" | "item")` for lists and `loadSpeciesDetails` / `loadMoveDetails` / `loadPokemonMoves` for detail and species-moves lookups. **Never write ad-hoc `fetch("https://pokeapi.co/...")` inside components** — that bypasses the shared cache and request deduplication.
- **Learnable-first attack suggestions:** `AttackSheet` loads the target species' learnable moves via `loadPokemonMoves` (`pokemon-moves:*` SWR cache key; level-up moves first by level desc, then machine, then other) and orders `options` as `[...learnable, ...otherMoves]` so `Combobox` shows learnable moves first before typing while keeping all moves and free-text names searchable. Gate learnable results by species key so switching Pokémon never leaks another species' suggestions; fall back silently to global moves on 404/offline. Suggestions never write to the form draft on load.
- **SWR caching (`loadCachedResource`):** in-memory `Map` + `localStorage` keys `pokeapi-cache:v1:*` with 7-day TTL. Fresh cache → 0 network; stale cache → immediate cached value + background revalidate (`onRevalidated` callback); miss → single in-flight-deduped fetch; network failure with cache present → stale cached data still resolves. `clearPokeapiCache()` clears both layers.
- **List limits:** species, move, and item lists fetch `limit=2000` (covers all ~1,025 species — old `limit=1000` dropped the Gen 9 tail). Do not lower to 1000.
- **Non-blocking enrichment UX:**
  - **Save and Cancel are NEVER disabled by network/loading state.** Forms save instantly with manual values.
  - Custom free-text names are always allowed (`Combobox` `freeText` defaults true) — homebrew species, moves, and items are first-class.
  - Async detail fetches use race tokens and dirty-field guards (`typesDirtyRef`, `ppDirtyRef` on PP edits, `AttackSheet` move PP only auto-fills when `ppDirtyRef` is false).
  - **`window.alert` is never used.** Show inline field errors with `role="alert"` (via `Field` `error`) and focus the first invalid control with `focusFirstInvalidField` (`src/utils/validation.ts`).
- **Sprites:** hotlinked tiny pixel PNGs from `raw.githubusercontent.com/PokeAPI/sprites` (~3 KB, `getPixelSpriteUrl(id)`), rendered only via shared `<Sprite>` (`ui/Sprite`) — plain `<img className="pixelated">` (deliberately **not** `next/image`, so offline works without optimizer roundtrips), `referrerPolicy="no-referrer"`, lazy decoding, `onError` fallback to type-emblem `<TypeIcon>` on `TYPE_META` tint.
- **What syncs vs stays local:** only `SaveData` (`trainer`, `pokemonTeam`, optional `activePokemonId`) syncs to Firestore. PokéAPI SWR cache (`pokeapi-cache:v1:*`), `cloud-import-prompted:*` UI flags, and session flags stay in localStorage and never sync to Firestore.
- **Backup & restore (`src/lib/backup.ts` + `src/components/layout/SaveMenu.tsx`):** JSON export/import still works for signed-in users (manual backup / moving a save file to another account); `serializeSave` writes envelope `{ app: "pokemon-dnd-companion", schemaVersion: 2, exportedAt, data }` to `pokemon-field-guide-YYYY-MM-DD.json`. `parseSaveText` strictly validates before state is touched (also accepts raw Zustand `{ state, version }` persist envelopes and bare `SaveData`) and throws friendly error messages (shown in error toasts). Import shows a preview confirm `Sheet` before `importSaveData`.

---

## 7. Testing Standards

Principles: test behavior through real components and the **real Zustand store**; never test implementation internals.

- **Real store — never mock `useAppStore`.** Seed with `useAppStore.setState({ trainer, pokemonTeam })` using fixtures from `@/fixtures` (`makeTrainer`, `makePokemon`, `makeAttack`). Assert via `useAppStore.getState()` and visible DOM.
- **Real `localStorage` — never replace with `jest.fn()` mocks.** `jest.setup.ts` already provides real jsdom storage, clears `localStorage` in `beforeEach`, resets store to `{ trainer: null, pokemonTeam: {} }`, resets a deterministic counter-based `crypto.randomUUID`, stubs `matchMedia`/`scrollIntoView`/`URL.createObjectURL`, and spies `window.alert` (use `expect(window.alert).not.toHaveBeenCalled()` to guard against regressions). Do not duplicate or silently override these globals in tests.
- **`ToastProvider` wrapper:** components calling `useToast()` throw outside a provider. Wrap renders in `<ToastProvider>` (`@/components/shared/Toast`) when testing sheets, cards/screens, or `SaveMenu` that trigger toasts.
- **PokeAPI / autocomplete tests:** call `clearPokeapiCache()` (`@/lib/pokeapi`) in `beforeEach` — in-memory cache survives `localStorage.clear()`. Mock `fetch` with `jest.spyOn(global, "fetch")` returning `{ ok: true, json: async () => payload }` (or `Response`) matching real PokeAPI JSON shapes:
  - Lists: `{ results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }] }`
  - Species detail: `{ id: 25, name: "pikachu", types: [{ slot: 1, type: { name: "electric" } }], sprites: { front_default: "..." } }`
  - Move detail: `{ id: 85, name: "thunderbolt", pp: 15 }`
  Restore mocks in `afterEach` (`jest.restoreAllMocks()`). Assert that Save works without waiting on network.
- **User interactions:** prefer `userEvent.setup()` from `@testing-library/user-event` over raw `fireEvent` (use `fireEvent.keyDown(document, { key: "Escape" })` or `user.keyboard("{Escape}")` for document-level sheet Escape). Portaled `Sheet`s are queried through `screen` as usual (`getByRole("dialog")`).
- **DOM query priority:** `getByRole` → `getByText` / `getByLabelText` → `getByTestId` (last resort only when no semantic hook exists; add accessible names instead of test IDs when reasonable).
- **No snapshot tests.** Convert any encountered snapshot proposal into explicit assertions on text, roles, aria states, values, or store state. Keep tests deterministic (no unseeded randomness).
- **Placement:** co-located `ComponentName/index.test.tsx` or feature `src/features/<area>/<name>.test.tsx`. `.worktrees/` is ignored in `jest.config.js`, `eslint.config.mjs`, and `tsconfig.json` — nested worktrees won't cross-contaminate runs.

---

## 8. Accessibility Standards

- **Semantic controls:** real `<button type="button">` (or `type="submit"` for submit) and `<Link>` for navigation — never `<div role="button">` or click-only `<span>`/`<div>`. Every `<button>` inside a form that is not submitting must set `type="button"` (`Button` defaults to `"button"`).
- **No nested buttons:** never render `<button>` inside `<button>`. Card header is one button wrapping non-interactive `div`/`span` children; attack tiles place main button and edit button as siblings inside a wrapper `div`.
- **Labels & ARIA:**
  - Use `Field` (`<label htmlFor>`) or explicit `htmlFor` + `id` for every input; pass `aria-label` when context alone isn't sufficient.
  - `IconButton` (`ui/IconButton`) requires `label` at compile time (sets both `aria-label` and `title`). Never omit it. Decorative `<Icon>`/`<TypeIcon>`/sprites inside labeled buttons are `aria-hidden="true"` or `decorative` with `alt=""`.
  - Toggle chips use `aria-pressed`; switch rows use `role="switch"` + `aria-checked`; segmented groups get `role="group"` + `aria-label`; overlays use `Sheet` (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`).
- **Touch targets & type sizes:** primary controls `≥40–44px` (`Button size="md"` = `h-11` 44px, `IconButton size="md"` = `h-11 w-11`; card HP `−`/`+` are `h-11`; compact `sm` buttons are `h-9` reserved for secondary/compact contexts, minimum 36px only inside dense rows — prefer 40–44px for table play). Keep meaningful labels `≥11px` and values `12–14px+` — avoid `text-[9px]`/`text-[10px]` for real information.
- **WCAG AA contrast ≥4.5:1** — verified token pairs in `@theme`:

| Foreground | Background | Contrast | Use |
|---|---|---|---|
| `text-ink` (`#1D1A16`) | `bg-surface` (`#FFFDF9`) / `bg-paper` (`#F5F1E8`) | 17.06:1 / 15.38:1 | Body & headings |
| `text-ink-muted` (`#5F574C`) | `bg-surface` / `bg-paper` | 7.00:1 / 6.31:1 | Secondary text |
| `text-ink-subtle` (`#6E655A`) | `bg-surface` / `bg-paper` | 5.63:1 / 5.07:1 | Meta labels (≥11px) |
| `text-white` | `bg-accent` (`#D92D20`) | 4.83:1 | Primary buttons / active pills |
| `text-white` | `bg-accent-hover` (`#B42318`) | 6.57:1 | Hover state |
| `text-accent` (`#D92D20`) | `bg-surface` | 4.76:1 | Inline accent text on surface |
| `text-accent-hover` (`#B42318`) | `bg-accent-soft` (`#FCE9E6`) | 5.62:1 | Soft accent pills/banners |
| `text-hp-high` (`#22704A`) / `text-hp-mid` (`#9A5B07`) / `text-hp-low` (`#B42318`) | `bg-surface` | 5.93:1 / 5.34:1 / 6.47:1 | HP tier text |
| `text-xp` (`#1D5F99`) | `bg-xp-soft` (`#E3F0FC`) | 5.76:1 | Level badge / XP label |
| `text-surface` (`#FFFDF9`) | `bg-ink` (`#1D1A16`) | 17.06:1 | Toast body text |

  Never put white text on yellow/light type or status backgrounds; always use the `text` field of `TYPE_META` / `STATUS_META`. Don't rely on color alone (statuses have text labels, HP has numeric readout).
- **Keyboard & motion:** preserve `:focus-visible` accent outline from `globals.css`; never remove outlines without replacement. `Sheet` manages focus trap, Escape stack, and focus restore — do not fight it with local global listeners. `Combobox` consumes Escape when its list is open. `prefers-reduced-motion` is already honored in `globals.css` — keep new animations behind classes it covers (or `motion-safe:`).

---

## 9. Guardrails (Do NOT Without Explicit User Approval)

- No new state managers, styling systems (no CSS-in-JS / styled-components), or test frameworks/runners.
- **Accounts & persistence boundary (updated 2026-12-29 with user approval):** Google login via Firebase Auth + per-user Firestore cloud saves ARE the approved model (replacing the old "no backend/auth" rule). Do NOT add NextAuth, custom backend routes/server persistence, additional auth providers, multi-save slots, or DM/multiplayer sync without explicit user approval. Never loosen `firestore.rules` owner checks (`request.auth.uid == userId`).
- No bundled offline Pokémon datasets or sprite packs (live PokeAPI via `src/lib/pokeapi.ts` is the approved path).
- No auto-seeding fixtures or sample party into the store on startup or in development.
- No `window.alert` / `confirm` / `prompt` for validation or dialogs — use inline errors and `Sheet` confirmations.
- No hardcoded hex arbitrary Tailwind values in className (`bg-[#...]`, `text-[#...]`, `border-[#...]`) — use `@theme` tokens (semantic `style` maps are the only exception). No overriding core Tailwind spacing utilities and no `tailwind.config.*`.
- No `Courier New`, no literal `"Inter"` font references, no emoji type/status icons, no `next/image` for tiny hotlinked pixel sprites, no HP drag sliders, no status duration timers, no d8/d12 homebrew damage dice expansion, no fake `"Use"` item effects.
- No Zustand store mocks, `localStorage` replacement mocks, or snapshot tests.

---

## 10. Development Workflow

1. **Spec first.** Every feature starts with `specs/plan-<short-name>.md` (see `.opencode/skills/spec-manager/SKILL.md`) with YAML frontmatter including `status: open` (`open` → `in_progress` → `done`). Set `status: in_progress` (and `started: YYYY-MM-DD`) when starting. Bugs go in `bugs/bug-<next-number>-<title>.md` (`Status: Open` → `Fixed` when user confirms resolution — see `bug-tracking` skill).
2. **Isolation (optional but recommended for parallel work):** feature branch or git worktree (`git worktree add -b feature/<name> .worktrees/feature-<name>`). `.worktrees/` is already ignored in `.gitignore`, `eslint.config.mjs`, `jest.config.js`, and `tsconfig.json` — never commit worktree gitlinks or edit another checkout.
3. **Implement to spec:** follow Section 4 tokens/anatomy and `design-guardian` / `pokemon-dnd-workflow` skills; extend `src/types` and store actions with pure helpers in `src/utils` and backward-safe normalization/migration when shapes change.
4. **Manual verification before test authoring:** summarize behavior and prompt the user to validate in the browser. Add/update tests once behavior is confirmed (bug fixes with clear reproduction may add regression tests alongside).
5. **Quality gates (run all four before committing):**
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
6. **Docs & commit:** update `README.md` and/or `doc/design/field-guide.md` + Section 4 above when user-facing behavior, tokens, or card anatomy change. Commit with clear, present-tense scoped messages (see `commit-helper`). Mark spec `status: done` with `completed: YYYY-MM-DD` on completion, or bug `Status: Fixed` with `**Fixed:** YYYY-MM-DD` once the user confirms.

---

## 11. Component Acceptance Checklist

- [ ] Uses semantic roles/elements (`button`, `input`+`label`, `dialog` via `Sheet`, `progressbar` via `Bar`) and meaningful accessible names.
- [ ] Styled only with Field Guide `@theme` tokens and `font-display` / `font-sans` / `tabular` — no legacy colors or fonts.
- [ ] Narrow `useAppStore` selectors; store mutations go through store actions (respecting caps and invariants); toasts rendered inside `ToastProvider`.
- [ ] Handles null/missing target, empty list, boundary values (0 HP, full HP, 0 PP, 4 attacks, 6 Pokémon, Lv 100), and offline PokeAPI gracefully.
- [ ] Save/Cancel never blocked by network; inline validation errors (`role="alert"`) focus first invalid field; no `alert()`.
- [ ] Destructive/removable items offer Undo (or explicit confirm `Sheet` for whole-save resets); touch targets and contrast meet Section 8.
- [ ] Tests (post manual confirmation) cover render, one interaction path, and one edge case with the real store and no snapshots.
