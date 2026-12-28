---
name: pokemon-dnd-workflow
description: >-
  Use this skill when making changes to the Pokémon D&D Companion — Trainer's Field Guide project
  (Next.js 15 App Router, React 19, TypeScript 5.9 strict, Zustand 5, Tailwind CSS 4 @theme).
  It captures the project's conventions — Field Guide tokens, shared Sheet/primitives patterns,
  narrow store selectors, PokeAPI SWR rules, testing with the real store, and verification gates.
  Always activate when the working directory is `pokemon-dnd-companion` (or a worktree of it) or the
  user mentions working on this project.
---

# Pokémon D&D Companion — Development Workflow (Trainer's Field Guide)

## 1. Stack & Directory Layout

| Aspect | Detail |
|---|---|
| Framework | Next.js `15.4.10` (App Router; `npm run dev` uses `--turbopack`) |
| UI / Language | React `19.1.0`, TypeScript `5.9.2` (`strict: true`) |
| State | Zustand `5.0.7` (`persist` middleware — real store in tests, never mock) |
| Styling | Tailwind CSS `4.1.9` — CSS-first `@theme` in `src/app/globals.css` (no `tailwind.config.*`, no `@utility` overrides of core utilities) |
| Testing | Jest `30` via `next/jest` (SWC — plain globals from the Jest environment, no `@jest/globals` imports) + `@testing-library/react` + `user-event` + `jest-dom` |
| Lint / Typecheck | `npm run lint` → `eslint .` (`eslint.config.mjs` flat config), `npm run typecheck` → `tsc --noEmit` |
| Node | `.nvmrc` `v24.6.0` |
| Path alias | `@/` → `src/` (configured in `tsconfig.json` and `jest.config.js` — always import via `@/...`, never `../../../` chains) |

### Directory layout (current)

```
src/
  app/                          # layout.tsx (next/font, ToastProvider, TopBar), globals.css (@theme),
                                # page.tsx ("/"), reference/page.tsx ("/reference")
  components/
    layout/                     # TopBar.tsx, SaveMenu.tsx (export/import/sample/reset)
    shared/
      Icon.tsx                  # <Icon name={IconName} /> — stroke SVG, aria-hidden
      TypeBadge.tsx             # <TypeBadge>, <TypeIcon> (custom SVG type icons + TYPE_META)
      Toast/index.tsx           # <ToastProvider>, useToast()
      ui/
        Sheet/                  # index.tsx (<Sheet>) + manager.ts (stack, Escape, scroll lock, focus)
        Combobox/index.tsx      # <Combobox> accessible autocomplete
        Button/index.tsx        # <Button>
        IconButton/index.tsx    # <IconButton> (requires `label`)
        Field/index.tsx         # <Field> render-prop + inputClasses()
        Bar/index.tsx           # <Bar> pure read-only progressbar
        Sprite/index.tsx        # <Sprite> pixel <img> + TypeIcon fallback
  features/
    session/
      SessionScreen.tsx         # default export — Session screen, ActiveSheet union, session grid
      components/
        PokemonCard/index.tsx   # memoized card
        TrainerStrip/index.tsx  # trainer cover strip + party pips
        Onboarding/index.tsx    # first-run trainer form + sample party button
    sheets/
      index.ts                  # barrel — import all sheets from "@/features/sheets"
      components/               # HpSheet, XpSheet, StatusSheet, AttackSheet, PokemonSheet,
                                # TrainerSheet, MoneySheet, BagSheet (each <Name>/index.tsx) + AbilityGrid.tsx
    reference/
      ReferenceScreen.tsx       # default export — 4 reference sections
  store/                        # index.ts (useAppStore), migrate.ts, useHasHydrated.ts
  lib/                          # pokeapi.ts (SWR cache), useResourceList.ts, backup.ts
  data/                         # pokemonTypes.ts, statuses.ts, typeChart.ts, sampleSave.ts
  types/                        # pokemon.ts, trainer.ts, ability.ts, save.ts
  utils/                        # hp.ts, xp.ts, pokemon.ts, trainer.ts, attributes.ts, typeEffectiveness.ts,
                                # validation.ts, number.ts, format.ts, cn.ts
  fixtures/                     # makePokemon, makeAttack, makeTrainer — tests ONLY
```

### Routes & navigation rules

- **3 routes:** `/` (Session), `/reference` (Reference lookups), and `/rules` (guided homebrew rulebook). `next.config.ts` redirects legacy `/dashboard`, `/trainer`, `/pokemon`, `/pokemon/:path*` → `/` and `/rulebook` → `/rules`.
- **Do not add play-editing routes** (`/pokemon/new`, `/pokemon/[id]/edit`, etc.) or sidebars/bottom tab bars. In-session editing always opens a `Sheet`. Global chrome changes belong in `src/components/layout/TopBar.tsx` (`Session | Reference | Rules` segmented `<Link>`s in one `<nav aria-label="Primary">`, `aria-current="page"` on the active route's link, responsive CSS-only two-row mobile / single-row `sm:` layout).
- Client components using hooks/store/portals start with `"use client"`. Prefer named exports for components/primitives (`SessionScreen` and `ReferenceScreen` are default exports via page wrappers).

---

## 2. Field Guide Tokens & Typography

Never use the retired dark tokens (`bg-interactive`, `text-primary`, `text-secondary`, `#EE5D20`, `#222222`, `bg-[#...]` arbitrary hex in new code, `Courier New`). Use `@theme` tokens from `src/app/globals.css`:

| Token | Hex | Tailwind utility | Usage |
|---|---|---|---|
| `--color-paper` | `#F5F1E8` | `bg-paper` | Page background, TopBar background |
| `--color-surface` | `#FFFDF9` | `bg-surface` | Cards, inputs, sheets, menus |
| `--color-surface-subtle` | `#EDE7DA` | `bg-surface-subtle` | Inset stat cells, bar tracks, hover fills |
| `--color-surface-pressed` | `#E5DECF` | `bg-surface-pressed` | Pressed/active inset fill |
| `--color-ink` | `#1D1A16` | `text-ink`, `bg-ink` | Primary text, toast background |
| `--color-ink-muted` | `#5F574C` | `text-ink-muted` | Secondary text, inactive links |
| `--color-ink-subtle` | `#6E655A` | `text-ink-subtle` | Micro labels, helper hints (AA on surface/paper) |
| `--color-line` / `--color-line-strong` | `#DDD4C4` / `#C9BFA9` | `border-line`, `border-line-strong` | Borders, dividers, dashed placeholders |
| `--color-accent` | `#D92D20` | `bg-accent text-white`, `text-accent` | Primary buttons, active pills, focus (`text-white` on `#D92D20` = 4.83:1 AA) |
| `--color-accent-hover` | `#B42318` | `bg-accent-hover`, `text-accent-hover` | Button hover; dark red text on soft tints |
| `--color-accent-soft` | `#FCE9E6` | `bg-accent-soft text-accent-hover` | Selected options, monogram, 0-PP soft banner |
| `--color-hp-high` / `--color-hp-high-bar` | `#22704A` / `#2B7A4B` | `text-hp-high`, `bg-hp-high-bar` | HP > 50% (HP bar via `hpBarClass`) |
| `--color-hp-mid` / `--color-hp-mid-bar` | `#9A5B07` / `#C47B12` | `text-hp-mid`, `bg-hp-mid-bar` | HP 25–50% (25% is mid!) |
| `--color-hp-low` / `--color-hp-low-bar` | `#B42318` / `#C62828` | `text-hp-low`, `bg-hp-low-bar`, `border-hp-low/45` | HP > 0 and < 25%; validation error text |
| `--color-hp-fainted` | `#9C9488` | `bg-hp-fainted` | Fainted bar fill / status dot |
| `--color-xp` / `--color-xp-bar` / `--color-xp-soft` | `#1D5F99` / `#2F6F9F` / `#E3F0FC` | `text-xp`, `bg-xp-bar`, `bg-xp-soft` | XP bar and level badges |

Shadows: `shadow-card` (cards), `shadow-pop` (dropdowns/toasts), `shadow-sheet` (sheets).

- **Fonts:** `font-display` (Fraunces — headings, Pokémon/trainer names), `font-sans` (Outfit — body), and `tabular` (IBM Plex Mono + `tabular-nums` utility — apply on every changing numeric readout).
- **Native opacity modifiers work:** `bg-accent/10`, `bg-surface-subtle/60`, `border-hp-low/45`.
- **Semantic color exceptions:** `TYPE_META` and `STATUS_META` use inline `style={{ backgroundColor: meta.bg, color: meta.text }}` (plus dot `meta.dot` and icon `TypeIcon`). Never pair white text with yellow/light `meta.bg`.
- **HP logic lives in `src/utils/hp.ts`:** `getHpTier`, `getHpPercent`, `hpBarClass(tier)`, `hpTextClass(tier)`, `hpRingHex(tier)`. Never invent local threshold checks. `isFainted(pokemon)` (`@/utils/pokemon`) is `currentHP <= 0` — fainted is derived, never a stored status.

---

## 3. Overlays & Shared Primitives (Use Shared Components — Never Hand-Roll)

### Sheets (`@/components/shared/ui/Sheet`)

`Sheet` is the **single** overlay primitive (responsive bottom sheet `<640px` with drag-handle dismiss, centered modal `≥640px`, pure CSS media query — no `useMediaQuery`, no custom portal/Escape/scroll-lock code, no old `BaseModal`/`BottomSheet`).

Props (`SheetProps`): `open: boolean`, `onClose: () => void`, `title: string`, `subtitle?: string`, `children: ReactNode`, `footer?: ReactNode`, `size?: "md" | "lg"` (`md` = `sm:max-w-lg`, `lg` = `sm:max-w-2xl`), `initialFocusRef?: RefObject<HTMLElement | null>`, `className?: string`.

- Renders `null` when `open` is false (portals itself to `document.body`).
- Stack manager handles **top-only Escape**, Tab focus trap, ref-counted body scroll lock, and focus restore — do not attach your own document Escape listeners or set `body.style.overflow`.
- Layout is already built in: sticky header (with `Close ${title}` button), **one** `overflow-y-auto` body (never nest scroll containers inside it), sticky footer with safe-area padding.
- For forms, put `<form id={formId} noValidate onSubmit={handleSubmit}>` in the body and `<Button type="submit" form={formId}>` in the sticky `footer`. Always call `e.preventDefault()` and `e.stopPropagation()` in form submit handlers (prevents nested-sheet submit collisions). Render stacked child `Sheet`s as **siblings** of `<form>`.

### Canonical form-sheet snippet

```tsx
"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { toInt } from "@/utils/number";
import { focusFirstInvalidField, validateAttackInput, type FieldErrors } from "@/utils/validation";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";

interface MaxPpSheetProps {
  open: boolean;
  onClose: () => void;
  pokemonId: string;
  attackIndex: number;
}

export function MaxPpSheet({ open, onClose, pokemonId, attackIndex }: MaxPpSheetProps) {
  const formId = useId();
  const pokemon = useAppStore((s) => s.pokemonTeam[pokemonId]); // narrow selector
  const updateAttack = useAppStore((s) => s.updateAttack);

  const [maxPp, setMaxPp] = useState(String(pokemon?.attacks[attackIndex]?.maxPp ?? 10));
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement | null>(null);
  const existing = pokemon?.attacks[attackIndex];

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const nextErrors = validateAttackInput({ name: existing?.name ?? "", maxPp });
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstInvalidField(formRef.current, nextErrors);
      return;
    }
    if (existing) {
      updateAttack(pokemonId, attackIndex, { maxPp: toInt(maxPp, 10, 1, 999) }); // never refills PP
    }
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Edit Max PP"
      subtitle="Changes apply when you save."
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="flex-[1.5]" type="submit" form={formId}>
            Save
          </Button>
        </div>
      }
    >
      {existing ? (
        <form ref={formRef} id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field id="maxPp" label="Max PP" required error={errors.maxPp}>
            {(inputProps) => (
              <input
                {...inputProps}
                type="number"
                inputMode="numeric"
                min={1}
                value={maxPp}
                onChange={(e) => {
                  setMaxPp(e.target.value);
                  setErrors((prev) => ({ ...prev, maxPp: undefined }));
                }}
                className={`${inputClasses(Boolean(errors.maxPp))} tabular`}
              />
            )}
          </Field>
        </form>
      ) : (
        <p className="text-sm text-ink-muted">This attack is no longer available.</p>
      )}
    </Sheet>
  );
}
```

Note: if a form is mounted only while open (the `SessionScreen` pattern `{sheet.kind === "edit-max-pp" ? <MaxPpSheet open ... /> : null}`), local `useState` initializers run fresh on every open — the cleanest way to avoid stale draft state. Otherwise pass a `key` to remount the inner form per target.

### Primitive cheat sheet (`src/components/shared/`)

| Primitive | Import | Key props & notes |
|---|---|---|
| `Button` | `@/components/shared/ui/Button` | `variant`: `"primary"` (`bg-accent text-white`) \| `"secondary"` \| `"subtle"` \| `"ghost"` \| `"danger"` (soft accent); `size`: `"sm"` (36px) \| `"md"` (44px, default) \| `"lg"` (48px); defaults `type="button"` |
| `IconButton` | `@/components/shared/ui/IconButton` | **`label` is required** (sets `aria-label` + `title`); `variant`: `"ghost"` \| `"outline"` \| `"subtle"`; `size`: `"sm"` (36px) \| `"md"` (44px) |
| `Field` + `inputClasses` | `@/components/shared/ui/Field` | `<Field id label error? hint? required?>{(inputProps) => <input {...inputProps} ... />}</Field>` — auto-wires `id`, `name`, `aria-invalid`, `aria-describedby`, `role="alert"` errors |
| `Combobox` | `@/components/shared/ui/Combobox` | `id`, `value`, `onChange`, `options: NamedResource[]`, `onSelectOption?`, `loading?`, `loadError?`, `error?` (boolean), `freeText` (default `true`), `aria-describedby` — full Arrow/Home/End/Enter/Escape support (Escape closes list only), `onPointerDown` preventDefault, local `filterNamedResources` |
| `Bar` | `@/components/shared/ui/Bar` | `value`, `max`, `colorClass` (e.g. `hpBarClass(tier)` or `"bg-xp-bar"`), `size?: "xs" \| "sm" \| "md"`, `label` — pure `role="progressbar"`; **never make it draggable** |
| `Sprite` | `@/components/shared/ui/Sprite` | `src?`, `alt` (or `decorative` + `alt=""`), `type?` (for fallback emblem + tint), `size?` (default 56), `shape?: "rounded" \| "circle"` — plain `<img className="pixelated">`, **never `next/image`** |
| `Icon` | `@/components/shared/Icon` | `name` (`IconName` union — check file for valid names), `size?`, `className?` — custom stroke SVG, `aria-hidden="true"` |
| `TypeBadge` / `TypeIcon` | `@/components/shared/TypeBadge` | `<TypeBadge type={t} size="xs" \| "sm" />` — soft `TYPE_META` tint + custom SVG type icon (no emoji) |
| `Toast` | `@/components/shared/Toast` | `useToast()` → `showToast(message, { variant?: "info" \| "success" \| "error", durationMs?, action?: { label, onClick } })` — use `action: { label: "Undo", onClick: ... }` for Undo |

---

## 4. State Management (Zustand `useAppStore`)

Store lives at `src/store/index.ts` (`import { useAppStore } from "@/store"`). Persist config: `name: "app-store"`, `version: SAVE_SCHEMA_VERSION` (2), `partialize` to `{ trainer, pokemonTeam }`, `migrate` via `migratePersistedState` in `src/store/migrate.ts`.

```tsx
// Reading — narrow selectors only (re-renders only when that slice changes)
const pokemon = useAppStore((s) => s.pokemonTeam[id]);
const trainer = useAppStore((s) => s.trainer);
const modifyPokemonHP = useAppStore((s) => s.modifyPokemonHP);

// Reading derived arrays/objects — wrap selector in useShallow from zustand/react/shallow
import { useShallow } from "zustand/react/shallow";
const pokemonIds = useAppStore(useShallow((s) => Object.keys(s.pokemonTeam)));

// One-shot actions in event handlers — either selected action refs above, or getState()
const handleExport = () => {
  const { trainer, pokemonTeam } = useAppStore.getState();
  // ...
};
```

**Never do:**
- `useAppStore()` (full-store subscription re-renders on every keystroke/edit), `useAppStore.use.*` or `createSelectors` (removed), or `s => s` selectors.
- Mock the store in tests, import `@/fixtures` or `createSampleSave` into store/app startup code, or auto-seed a trainer in dev. Sample data loads **only** on explicit user click via `createSampleSave()` (`@/data/sampleSave`) + `importSaveData`.

**Invariants & model rules enforced by store/utils:**
- Caps: `MAX_PARTY_SIZE = 6`, `MAX_ATTACKS = 4` (`@/utils/pokemon`) — `addPokemon` returns `string | null`, `addAttack` returns `boolean`.
- Naming: `species` (required species name) + optional `nickname`; display via `getPokemonDisplayName` (`nickname || species`); elemental types are `type1`/`type2`.
- XP: `level` (1–100) + `xpIntoLevel` only (`applyExperience` in `@/utils/xp` via `adjustExperience(id, delta)`). Medium Fast `xpForNextLevel(l) = 3l² + 3l + 1`, cap Lv 100; stats never auto-scale.
- Status: `status?: PrimaryCondition` (6 mutually exclusive) + `confused?: boolean` + `flinching?: boolean`. No durations. `normalizePokemon` strips all three at `currentHP <= 0`.
- Attacks: `damageDice` only `"d4" | "d6" | "d10"` (do NOT add d8/d12), `actionType` `"action" | "bonus action"`, `moveBonus` int (can be negative). `updateAttack` never refills PP unless explicitly patching `currentPp` or shrinking `maxPp`. Reorder with `moveAttack(id, from, to)`.
- Undo snapshots: use store return values (`removePokemon` → `{ pokemon, index }` for `restorePokemon`, `removeAttack` → `Attack` for `restoreAttack`, `restoreAllPartyPP` → snapshot for `restorePartyPPSnapshot`).
- Migration safety: changing persisted fields requires updating `src/store/migrate.ts` (`normalizeSaveData` / `migrateLegacyPokemon` / `migrateLegacyTrainer`) and `src/utils/*` normalizers so old `"app-store"` saves and imported `.json` backups still load cleanly.

---

## 5. PokeAPI, `CON-001` & Autocomplete

Live PokeAPI is **explicitly approved** (user decision); offline datasets/sprites are **not** bundled.

- **Never call `fetch("https://pokeapi.co/...")` inside components.** Use `useResourceList("species" | "move" | "item")` from `@/lib/useResourceList` for `Combobox` options and `loadSpeciesDetails` / `loadMoveDetails` from `@/lib/pokeapi` for detail enrichment. That routes everything through the shared SWR cache (memory + `localStorage` `pokeapi-cache:v1:*`, 7-day TTL, in-flight deduplication, offline fallback to stale cache) and list `limit=2000`.
- **`CON-001`:** species selection fills **only** `species`, `type1`/`type2`, `spriteUrl` — never HP, abilities, level, XP, AC, or attacks.
- **Guards pattern (copy from `PokemonSheet` / `AttackSheet`):**
  - `useRef` token per selection (`const token = ++speciesTokenRef.current; ... .then(d => { if (token !== speciesTokenRef.current) return; ... })`) to discard out-of-order network responses.
  - Dirty-field refs (`typesDirtyRef` on manual type select change; `ppDirtyRef` on manual PP edit) so late responses never overwrite user-edited fields.
  - Silent `.catch()` for enrichment fetches (keep user's typed values); surface offline availability via `Combobox` `loadError` prop.

---

## 6. Adding a Reference Section or Session Feature

### Adding a Reference section (`src/features/reference/ReferenceScreen.tsx`)

1. Extend the `Section` union type (e.g. `"types" | "statuses" | "abilities" | "xp" | "your-key"`) and the `SECTIONS` array (`{ key: "your-key", label: "Your Label" }`). Pills automatically render with `aria-pressed` and active `border-accent bg-accent text-white` styling.
2. Render your section component conditionally (`{section === "your-key" ? <YourSection /> : null}`) inside `ReferenceScreen`.
3. Style cards with `rounded-3xl border border-line bg-surface p-5 shadow-card` (outer) and `rounded-2xl border border-line bg-surface p-4` (inner). Use `font-display` headings, `tabular` numbers, `TypeBadge`/`Icon`/`Bar` primitives, and pure helpers in `src/utils/` or data tables in `src/data/` with `useMemo` for derived groups. Use native `<label>` + inputs (do not nest labels around non-labelable divs — use `htmlFor` + `id`).

### Adding play functionality on Session (`src/features/session/SessionScreen.tsx`)

1. Put pure business rules in `src/utils/<domain>.ts` and state mutations in `src/store/index.ts` (normalized/clamped, caps enforced, Undo snapshots returned where helpful).
2. Create a sheet under `src/features/sheets/components/<Name>/index.tsx` using `<Sheet>` and export it from the barrel `src/features/sheets/index.ts` (import in screens via `@/features/sheets`).
3. Add a variant to the `ActiveSheet` discriminated union in `SessionScreen` and mount only when active (`{sheet.kind === "your-kind" ? <YourSheet open onClose={closeSheet} ... /> : null}`).
4. If triggered from a card, pass a narrow callback prop (`onOpenYourThing: (id: string) => void` style — keep `PokemonCard` `React.memo`-friendly with `useCallback` handlers in `SessionScreen` and non-nested sibling `<button>`s) or trigger from `TrainerStrip` callbacks / Party header `<Button>`s.
5. Grid stays `grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3` inside `max-w-6xl`; cards stay `rounded-3xl border border-line bg-surface p-3.5 shadow-card sm:p-4`.

---

## 7. Testing Conventions

### Core rules

- **Real Zustand store — never mock `useAppStore`.** Seed with `useAppStore.setState({ trainer, pokemonTeam })` using `makeTrainer`, `makePokemon`, `makeAttack` from `@/fixtures` (`src/fixtures/index.ts`), and assert both visible DOM and `useAppStore.getState()`.
- **Real jsdom `localStorage` — never mock storage with `jest.fn()`.** `jest.setup.ts` already runs `window.localStorage.clear()`, resets store to `{ trainer: null, pokemonTeam: {} }`, resets deterministic `crypto.randomUUID` counter (`00000000-0000-4000-8000-...`), stubs `matchMedia` / `scrollIntoView` / `URL.createObjectURL`, and sets `window.alert = jest.fn()` (assert `expect(window.alert).not.toHaveBeenCalled()` — never use `alert()` in code).
- **Wrap toast consumers in `<ToastProvider>`:** any component calling `useToast()` throws without it. Wrap `<Sheet>`s that show toasts, `SaveMenu`, `SessionScreen`, etc.:
  ```tsx
  render(
    <ToastProvider>
      <AttackSheet open onClose={onClose} pokemonId={id} mode="edit" index={0} />
    </ToastProvider>,
  );
  ```
- **Prefer `userEvent.setup()`** (`@testing-library/user-event`) over raw `fireEvent` for clicks/typing. For document-level Escape on a `Sheet`, `await user.keyboard("{Escape}")` or `fireEvent.keyDown(document, { key: "Escape" })` works because `Sheet/manager.ts` listens on `document`. `Sheet` renders into `document.body` via portal — `screen.getByRole("dialog")` finds it.
- **Query priority:** `getByRole` → `getByText` / `getByLabelText` → `getByTestId` (last resort). **No snapshot tests.** Test behavior (roles, names, `aria-checked`/`aria-pressed`/`aria-expanded`, values, store state), not internal state.

### Testing components with autocomplete / PokeAPI calls

`jest.setup.ts` clears `localStorage`, **but `loadCachedResource` also keeps an in-memory `Map` cache** — without clearing it, test 2 reuses test 1's cached PokeAPI data and your `fetch` mock never runs!

1. Call **`clearPokeapiCache()`** from `@/lib/pokeapi` in `beforeEach` (and clean mocks in `afterEach` with `jest.restoreAllMocks()`).
2. Mock `global.fetch` with `jest.spyOn(global, "fetch")` returning PokeAPI-shaped JSON envelopes matching `src/lib/pokeapi.ts`:
   - **Lists** (`/pokemon-species?limit=2000`, `/move?limit=2000`, `/item?limit=2000`): `{ results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }] }`
   - **Species detail** (`/pokemon/25/`): `{ id: 25, name: "pikachu", types: [{ slot: 1, type: { name: "electric" } }], sprites: { front_default: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png" } }` (`loadSpeciesDetails` fetches `/pokemon/${id}/`, not `/pokemon-species/${id}/`!)
   - **Move detail** (`/move/85/`): `{ id: 85, name: "thunderbolt", pp: 15 }`

Example pattern:

```tsx
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAppStore } from "@/store";
import { makeTrainer } from "@/fixtures";
import { clearPokeapiCache } from "@/lib/pokeapi";
import { ToastProvider } from "@/components/shared/Toast";
import { PokemonSheet } from "@/features/sheets";

describe("PokemonSheet species autocomplete", () => {
  beforeEach(() => {
    clearPokeapiCache(); // clears memory Map + pokeapi-cache:v1:* localStorage keys
    useAppStore.setState({ trainer: makeTrainer(), pokemonTeam: {} });
    jest.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      let payload: unknown = { results: [] };
      if (url.includes("/pokemon-species?")) {
        payload = { results: [{ name: "pikachu", url: "https://pokeapi.co/api/v2/pokemon-species/25/" }] };
      } else if (url.includes("/pokemon/25/")) {
        payload = {
          id: 25,
          name: "pikachu",
          types: [{ slot: 1, type: { name: "electric" } }],
          sprites: { front_default: "https://example.test/25.png" },
        };
      }
      return { ok: true, json: async () => payload } as Response;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    clearPokeapiCache();
  });

  it("enriches draft types via PokeAPI and saves without overwriting stats (CON-001)", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <ToastProvider>
        <PokemonSheet open onClose={onClose} />
      </ToastProvider>,
    );

    const combobox = screen.getByRole("combobox");
    await user.click(combobox);
    const option = await screen.findByRole("option", { name: /Pikachu/i });
    await user.click(option);

    // Type enrichment writes local draft state (type <select>), not the store yet
    await waitFor(() => expect(screen.getByLabelText("Type 1")).toHaveValue("electric"));

    await user.click(screen.getByRole("button", { name: "Add Pokémon" }));
    expect(onClose).toHaveBeenCalled();
    const party = Object.values(useAppStore.getState().pokemonTeam);
    expect(party).toHaveLength(1);
    expect(party[0].species).toBe("Pikachu");
    expect(party[0].type1).toBe("electric");
    expect(party[0].maxHP).toBe(20); // draft default — CON-001: PokeAPI never fills HP/level/AC/attacks
    expect(window.alert).not.toHaveBeenCalled();
  });
});
```

Notes on test reliability:
- `PokemonSheet` validates `maxHP` default `20`, `level` `1`, `species` from selection — saving right after selecting works **without** waiting for `loadSpeciesDetails` (proves non-blocking Save!). Only assert enriched `type1`/`spriteUrl` after `findBy`/`waitFor` if your test specifically covers enrichment.
- Tests run in jsdom (`jest-environment-jsdom`); `setPointerCapture`/`releasePointerCapture` in `Sheet` drag handlers already guard with `try/catch` for jsdom. If a component uses `scrollIntoView` (`TrainerStrip` pip jump), `jest.setup.ts` stubs it.
- Coverage target per component: render (default + empty/null target), one primary interaction path (submit/save or immediate mutation), one edge case (invalid input shows `role="alert"` & focuses field, Escape closes, 0 HP / max HP / 4 attacks / 6 party bounds).

---

## 8. Verification Checklist (Before Finishing / Committing)

Run all four in the project/worktree root:

- [ ] `npm run lint` — ESLint flat config passes (`eslint .`)
- [ ] `npm run typecheck` — `tsc --noEmit` passes
- [ ] `npm test` — Jest suite passes (use `npm test -- path/to/file.test.tsx` during development, full run before finishing)
- [ ] `npm run build` — production build compiles cleanly (also catches `next/font` / server-client boundary issues)

Manual & code review checks:
- [ ] Manual browser check on mobile (~375–390px) and desktop (`npm run dev`), including touch scroll inside a `Sheet`, Escape stack behavior, and light surface contrast.
- [ ] All imports use `@/` alias; client components have `"use client"` when using hooks/store.
- [ ] Colors/typography use Field Guide `@theme` tokens and `font-display` / `font-sans` / `tabular` (no legacy dark tokens, no `bg-[#...]` for theme colors, no `Courier New`).
- [ ] Narrow `useAppStore((s) => ...)` selectors (or `useShallow` for arrays/objects); mutations via store actions; `useAppStore.getState()` only in one-shot handlers.
- [ ] Overlays use shared `<Sheet>` (no custom portals/scroll locks), forms use `<form id>` + `type="submit" form={formId}`, validation errors are inline `role="alert"` (no `window.alert`), Save/Cancel not disabled by network state.
- [ ] Spec (`specs/plan-<name>.md`) updated (`open` → `in_progress` → `done`); if tokens/card anatomy/interaction rules changed, update `doc/design/field-guide.md` and `AGENTS.md` Section 4.
