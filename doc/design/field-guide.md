# Trainer's Field Guide — Design Specification

- **Status:** Canonical (source of truth for visual design and interaction rules)
- **Approved:** 2026-12-27 (user-approved full rebuild)
- **Applies to:** Routes `/` (Session) and `/reference` (Reference) and all shared overlays and primitives
- **Live tokens:** [`src/app/globals.css`](../../src/app/globals.css) (`@theme` block) · **Visual preview:** [`mockup.html`](./mockup.html) (self-contained, works offline)
- **Related rules:** [`AGENTS.md` Section 4](../../AGENTS.md) · enforced by [`design-guardian`](../../.opencode/skills/design-guardian/SKILL.md)

---

## 1. Philosophy

**Trainer's Field Guide** is a warm light editorial interface modeled on a well-kept naturalist's or trainer's field journal — designed for fast, calm use in the middle of a live tabletop session, on a phone held in one hand or on a laptop at the table.

Core principles:

1. **Paper and ink, not neon HUD.** Warm off-white paper (`#F5F1E8`) with a faint dot-grid notebook texture, crisp near-white card surfaces (`#FFFDF9`), warm ink typography (`#1D1A16`), and hairline warm borders (`#DDD4C4`). Shadows are soft, warm-brown ambient elevations — never colored neon glows.
2. **Editorial hierarchy.** Serif display type (`Fraunces`) gives names and headings personality; clean geometric sans (`Outfit`) keeps forms and chips legible; tabular monospace (`IBM Plex Mono`) locks numbers into place so combat math never causes layout jitter.
3. **Pokédex vermilion means "interactive here."** The single interactive accent is a warm Pokédex red (`#D92D20`). Semantic colors stay strictly semantic: green/amber/crimson for HP tiers, blue for XP, soft tints with dark text for Pokémon types and status conditions.
4. **One-tap verbs on the surface, full forms in sheets.** Anything done every turn (±1 HP, spending PP, jumping to a party card, opening HP/XP/Status) is reachable in one tap without navigation. Anything multi-field lives inside one consistent `Sheet` overlay with a sticky footer action.
5. **Homebrew-first, never paternalistic.** Species, move, and item suggestions come from live PokeAPI, but custom free-text names are always welcome. Suggestions never overwrite player-entered stats, network calls never block Save, and durations/stats follow house rules decided at the table.

### Explicitly retired (never reintroduce)

- Dark zinc/black surfaces (`#1a1a1a` / `#222222`), orange `#EE5D20` interactive tokens, `bg-interactive` / `text-primary` legacy classes.
- Glassmorphism, backdrop-blur frosted panels, neon glows, or dark HUD chrome.
- `'Courier New', monospace` on cards or anywhere else, or hardcoded `"Inter"` font-family strings disconnected from loaded fonts.
- Emoji as type, status, currency, or UI icons (use custom inline SVG `Icon`, `TypeIcon`, or `TypeBadge`).
- Draggable HP/XP progress sliders (`InteractiveProgress`) — imprecise on touch and inaccessible compared to buttons and numeric fields.
- Route-based editing for play actions (opening `/pokemon/...` pages or `/trainer` during combat).

---

## 2. Design Tokens

All theme tokens are declared in `@theme` inside `src/app/globals.css`. Because Tailwind 4 reads `@theme` natively, every token generates standard utilities (`bg-*`, `text-*`, `border-*`, `ring-*`, `shadow-*`, `font-*`) **including opacity modifiers** (`bg-accent/10`, `border-hp-low/45`, `bg-surface-subtle/60`).

There is **no `tailwind.config.*`** and **no `@utility` redefinition of built-in Tailwind spacing/sizing utilities**. Do not override core spacing scales.

### 2.1 Paper, surface & ink tokens

| CSS variable | Hex | Example utilities | Role |
|---|---|---|---|
| `--color-paper` | `#F5F1E8` | `bg-paper` | Page canvas (also `themeColor` in `layout.tsx` and TopBar background) |
| `--color-surface` | `#FFFDF9` | `bg-surface` | Cards, inputs, sheets, dropdown panels, active segmented pills |
| `--color-surface-subtle` | `#EDE7DA` | `bg-surface-subtle`, `bg-surface-subtle/60` | Inset stat cells, tracks of bars, subtle hover fills |
| `--color-surface-pressed` | `#E5DECF` | `bg-surface-pressed`, `active:bg-surface-pressed` | Pressed/active inset fills |
| `--color-ink` | `#1D1A16` | `text-ink`, `bg-ink`, `bg-ink/40` | Primary text; solid `bg-ink` for toast pills and `0×` immunity badges; `bg-ink/40` sheet backdrop |
| `--color-ink-muted` | `#5F574C` | `text-ink-muted` | Secondary text, subtitles, inactive nav links, fainted names |
| `--color-ink-subtle` | `#6E655A` | `text-ink-subtle` | Micro labels (`HP`, `STR`), helper hints, percentages |
| `--color-line` | `#DDD4C4` | `border-line` | Default 1px card, input, and divider border |
| `--color-line-strong` | `#C9BFA9` | `border-line-strong` | Dashed `+ Add attack` / `+ Status` borders, grab handle pill, hover borders |

### 2.2 Interactive accent (Pokédex vermilion)

| CSS variable | Hex | Example utilities | Role |
|---|---|---|---|
| `--color-accent` | `#D92D20` | `bg-accent text-white`, `text-accent`, `border-accent`, `focus:ring-accent` | Primary buttons, active nav/section pills, focus outline, coin icon |
| `--color-accent-hover` | `#B42318` | `bg-accent-hover`, `text-accent-hover` | Primary button hover; dark text on soft accent backgrounds |
| `--color-accent-soft` | `#FCE9E6` | `bg-accent-soft` | Monogram tile, selected option tint, low-accent badge backgrounds, 0-PP tint base |

**Accent discipline:** `accent` means *interactive action* (tap me / primary submit / selected filter), **never** health. HP bar fills always use `hpBarClass(tier)` and HP numbers use `hpTextClass(tier)` from `src/utils/hp.ts`.

### 2.3 Semantic HP tiers and XP tokens (separate from accent)

| CSS variable | Hex | Utility / helper | Role |
|---|---|---|---|
| `--color-hp-high` | `#22704A` | `text-hp-high` | Positive heal numbers (`+5`, `+10`); high HP text helper uses `text-ink` for neutral calmness |
| `--color-hp-high-bar` | `#2B7A4B` | `bg-hp-high-bar` (`hpBarClass("high")`) | HP bar fill when HP > 50% |
| `--color-hp-mid` | `#9A5B07` | `text-hp-mid` (`hpTextClass("mid")`) | HP readout text at 25–50% HP (dark enough for AA text contrast — do not use raw yellow fill for text) |
| `--color-hp-mid-bar` | `#C47B12` | `bg-hp-mid-bar` (`hpBarClass("mid")`) | HP bar fill at 25–50% HP |
| `--color-hp-low` | `#B42318` | `text-hp-low` (`hpTextClass("low")`) | HP readout text < 25% HP, validation error text, `0` PP readout |
| `--color-hp-low-bar` | `#C62828` | `bg-hp-low-bar` (`hpBarClass("low")`) | HP bar fill below 25% HP; `border-hp-low/45` on low-HP card border |
| `--color-hp-fainted` | `#9C9488` | `bg-hp-fainted` (`hpBarClass("fainted")`) | Stone fainted bar fill (0% width at 0 HP) and `Fainted` status dot |
| `--color-xp` | `#1D5F99` | `text-xp` | Level pill text, XP summary labels |
| `--color-xp-bar` | `#2F6F9F` | `bg-xp-bar` | XP progress bar fill (Pokémon blue) |
| `--color-xp-soft` | `#E3F0FC` | `bg-xp-soft` | Level pill background, resistance multiplier badge background |

Portrait pip rings on `TrainerStrip` use `hpRingHex(tier)` from `src/utils/hp.ts` as an inline `style={{ border: ... }}` value (`#22704A` high, `#C47B12` mid, `#C62828` low, `#B5ADA0` fainted).

### 2.4 Elevation (shadow tokens)

| Token / utility | Value (`@theme`) | Usage |
|---|---|---|
| `--shadow-card` → `shadow-card` | `0 1px 2px rgb(29 26 22 / 0.05), 0 4px 14px rgb(29 26 22 / 0.04)` | `PokemonCard`, `TrainerStrip`, Reference cards, onboarding card |
| `--shadow-pop` → `shadow-pop` | `0 10px 30px rgb(29 26 22 / 0.14), 0 2px 8px rgb(29 26 22 / 0.06)` | Dropdown menus (`SaveMenu`), `Combobox` suggestion list, toasts |
| `--shadow-sheet` → `shadow-sheet` | `0 -10px 40px rgb(29 26 22 / 0.16), 0 2px 10px rgb(29 26 22 / 0.06)` | `Sheet` panel |

### 2.5 Base layer, custom utilities & hardcoded-hex policy

Base rules in `@layer base` (`src/app/globals.css`):

- `html`: `background-color: var(--color-paper)`, `color-scheme: light`, `-webkit-tap-highlight-color: transparent`.
- `body`: paper background + `text-ink` + `var(--font-sans)`, plus a pure-CSS notebook dot grid (`radial-gradient(rgb(29 26 22 / 0.05) 0.75px, transparent 0.75px)`, `20px 20px` size — zero network assets).
- `:focus-visible`: `2px solid var(--color-accent)` outline with `2px` offset. Do not remove without an equally visible replacement.
- `input, select, textarea`: `font-size: 16px` below `640px` (prevents iOS Safari auto-zoom on focus), `15px` at `≥640px`. Do not shrink mobile inputs below 16px.

Custom classes in `@layer utilities` (additive classes, never overriding Tailwind built-ins):

- `.tabular` — `font-family: var(--font-mono)` + `font-variant-numeric: tabular-nums`. Use `tabular` (not just `font-mono`) on numbers so digits align.
- `.pixelated` — `image-rendering: pixelated` for hotlinked pixel sprites.

**Hardcoded hex policy:** never add `bg-[#...]`, `text-[#...]`, or `border-[#...]` arbitrary hex classes, or hex strings in `className`. The only sanctioned color literals in component code are dynamic semantic style objects from `TYPE_META`, `STATUS_META`, `hpRingHex`, or `Sprite`'s `TYPE_META` tint fallback. (If a new tint is needed repeatedly — e.g. a soft danger border — add a token to `@theme` in `globals.css` rather than sprinkling literal hex values.)

### 2.6 Verified WCAG AA contrast pairs (≥4.5:1 for text)

Computed with the WCAG relative-luminance formula against exact `@theme` hex values:

| Foreground | Background | Contrast |
|---|---|---|
| `#1D1A16` `text-ink` | `#FFFDF9` `bg-surface` | **17.06:1** |
| `#1D1A16` `text-ink` | `#F5F1E8` `bg-paper` | **15.38:1** |
| `#5F574C` `text-ink-muted` | `#FFFDF9` `bg-surface` / `#F5F1E8` `bg-paper` | **7.00:1 / 6.31:1** |
| `#6E655A` `text-ink-subtle` | `#FFFDF9` `bg-surface` / `#F5F1E8` `bg-paper` | **5.63:1 / 5.07:1** |
| `#FFFFFF` `text-white` | `#D92D20` `bg-accent` | **4.83:1** (AA) |
| `#FFFFFF` `text-white` | `#B42318` `bg-accent-hover` | **6.57:1** |
| `#D92D20` `text-accent` | `#FFFDF9` `bg-surface` | **4.76:1** |
| `#B42318` `text-accent-hover` | `#FCE9E6` `bg-accent-soft` | **5.62:1** |
| `#22704A` `text-hp-high` | `#FFFDF9` `bg-surface` | **5.93:1** |
| `#9A5B07` `text-hp-mid` | `#FFFDF9` `bg-surface` | **5.34:1** |
| `#B42318` `text-hp-low` | `#FFFDF9` `bg-surface` | **6.47:1** |
| `#1D5F99` `text-xp` | `#E3F0FC` `bg-xp-soft` | **5.76:1** |
| `#FFFFFF` `text-white` | `#1D5F99` `bg-xp` | **6.67:1** |
| `#FFFDF9` `text-surface` | `#1D1A16` `bg-ink` | **17.06:1** |

**Forbidden contrast traps:**
- **Never white text on yellow or pale type/status backgrounds** — especially Electric (`#FBF3D0`), Paralyzed (`#FBF3D0`), Confused (`#FBF0DC`), or any `TYPE_META.bg` / `STATUS_META.bg` tint. Always pair with the map's `text` color.
- Do not use `bg-hp-fainted` (`#9C9488`) or `bg-hp-high-bar` (`#2B7A4B`) as small text colors; they are graphic fills/dots. Text uses `hpTextClass(tier)` (`text-ink` / `text-hp-mid` / `text-hp-low` / `text-ink-muted`).

---

## 3. Typography

Fonts are loaded via `next/font/google` in `src/app/layout.tsx` with CSS variables and wired into `@theme`:

| Next/font variable | `@theme` token | Font family | Tailwind class | Role |
|---|---|---|---|---|
| `--font-fraunces` | `--font-display` | Fraunces (serif, fallback `Georgia, "Times New Roman", serif`) | `font-display` | Page titles, sheet titles, `PokemonCard` names, trainer name & monogram, empty-state headings |
| `--font-outfit` | `--font-sans` | Outfit (sans, fallback `ui-sans-serif, system-ui...`) | `font-sans` (applied on `<body>`) | All body copy, labels, buttons, chips, inputs, descriptions |
| `--font-plex-mono` | `--font-mono` | IBM Plex Mono (weights **500, 600, 700**, fallback `ui-monospace...`) | `font-mono` / `tabular` | Numeric readouts paired with `.tabular` |

All three use `display: "swap"`. Never reference `"Inter"`, `"Roboto"`, or `"Courier New"` literally in CSS or inline styles — always inherit `font-sans` or use `font-display` / `tabular`.

### Scale & hierarchy conventions

| Element | Classes | Notes |
|---|---|---|
| Screen H1 (`Party`, `Reference`) | `font-display text-2xl font-semibold text-ink sm:text-3xl` | Session H1 sits next to the `n / 6` count pill |
| Sheet H2 title | `font-display text-xl font-semibold leading-tight text-ink sm:text-2xl` | Inside `Sheet` sticky header |
| Card Pokémon name / strip trainer name | `font-display text-lg font-semibold leading-snug` (`text-ink`, or `text-ink-muted` when fainted) | `TrainerStrip` name `sm:text-xl` |
| Section / card sub-heading | `font-display text-lg font-semibold text-ink` or `text-sm font-semibold text-ink` | Sans-semibold for compact UI sub-sections |
| Micro section label | `text-[11px] font-semibold tracking-wider text-ink-subtle uppercase` | `HP`, `POKÉDOLLARS`, `BAG`, `AC`, `STR`–`CHA`, sheet group labels |
| Body copy | `text-sm text-ink-muted leading-relaxed` (14px) | Helper text and summaries |
| Small helper / meta | `text-xs text-ink-subtle` or `text-xs text-ink-muted` | 12px; pills use `text-xs font-semibold` or `text-[11px]` |
| Changing numbers | `tabular text-sm font-bold` / `text-xs font-bold` / `text-2xl font-bold` | Always signed via `formatModifier` for modifiers (`+2`, `+0`, `-1` — note negative uses `-`, zero formats as `+0`) |

**Minimum type sizes:** avoid `text-[9px]` or `text-[10px]` for meaningful information. Minimum **11px** (`text-[11px]`) for micro labels/badges and **12–14px** (`text-xs`–`text-sm`) for numeric values and readable copy. Inputs stay `16px` on mobile via base CSS.

---

## 4. Type & Status Palettes, HP Tiers, and Fainting

### 4.1 Pokémon types (`TYPE_META`)

Source: `src/data/pokemonTypes.ts`. Rendered via `<TypeBadge type={...} size="xs" | "sm" />` and `<TypeIcon type={...} size={...} />` in `src/components/shared/TypeBadge.tsx`.

- **Visual style:** soft tinted background (`meta.bg`), dark colored text (`meta.text`), and a small custom SVG `TypeIcon` beside the label (`meta.dot` is used for selected chip borders/rings, pips, and accents). Every text-on-background pair is verified **≥5.0:1** WCAG AA contrast.
- **Sizes:** `xs` = `px-1.5 py-0.5 text-[11px]` with 11px icon (card headers, matchup result chips); `sm` = `px-2 py-0.5 text-xs` with 12px icon.
- **Icons:** `TypeIcon` draws bespoke inline SVGs (filled or stroke paths per type) with `aria-hidden="true"`. Never substitute emoji (`🔥`, `⚡`, `🌿`) and never use a runtime string-to-icon mapper utility.

Full `TYPE_META` values:

| Type key | Label | `bg` | `text` | `dot` |
|---|---|---|---|---|
| `normal` | Normal | `#EFECE6` | `#575046` | `#8A8175` |
| `fire` | Fire | `#FCE8E2` | `#B33419` | `#E04A2B` |
| `water` | Water | `#E3F0FC` | `#1D5DA8` | `#3B82D6` |
| `electric` | Electric | `#FBF3D0` | `#7A5B00` | `#D4A300` |
| `grass` | Grass | `#E5F4E6` | `#23703B` | `#3E9B57` |
| `ice` | Ice | `#E3F5F7` | `#1A6673` | `#38A3B5` |
| `fighting` | Fighting | `#FBE5E3` | `#A8231A` | `#C03028` |
| `poison` | Poison | `#F4E6F7` | `#7B2C8F` | `#9B47B0` |
| `ground` | Ground | `#F6ECDC` | `#855316` | `#B8792B` |
| `flying` | Flying | `#EAEEFB` | `#46539C` | `#7583D6` |
| `psychic` | Psychic | `#FCE5EF` | `#AD2458` | `#E04386` |
| `bug` | Bug | `#EFF4D9` | `#5A6E10` | `#8BA624` |
| `rock` | Rock | `#F1EDE1` | `#6B5B23` | `#9C863E` |
| `ghost` | Ghost | `#EBE6F8` | `#553B8F` | `#8263C4` |
| `dragon` | Dragon | `#E9E6FC` | `#4B32B8` | `#6C53E0` |
| `dark` | Dark | `#EBE8E6` | `#4D443D` | `#6E6259` |
| `steel` | Steel | `#EAEEF2` | `#3F566B` | `#6E889E` |
| `fairy` | Fairy | `#FBE7EE` | `#A3305B` | `#D45A86` |

Data rules: a Pokémon has `type1?: PokemonType` and `type2?: PokemonType` (never `type` for species, and never both equal — `normalizePokemon` drops duplicate `type2`). Species display name is `getPokemonDisplayName` → `nickname?.trim() || species.trim()`. When a nickname is set, `PokemonCard` shows `species` as a muted subtitle under the name; otherwise no redundant subtitle.

### 4.2 Status conditions (`STATUS_META`)

Source: `src/data/statuses.ts`. Model in `src/types/pokemon.ts`:
- `status?: PrimaryCondition` — **at most one** of `burned | poisoned | badly-poisoned | paralyzed | frozen | asleep`.
- `confused?: boolean` — independent secondary flag.
- `flinching?: boolean` — independent secondary flag.

| `ConditionKey` | Chip `label` | `bg` | `text` | `dot` | `summary` (homebrew reminder) |
|---|---|---|---|---|---|
| `burned` | Burned | `#FDE8DF` | `#AD3512` | `#E85D2A` | Takes damage at end of turn; physical attack is reduced. |
| `poisoned` | Poisoned | `#F4E6F7` | `#7B2C8F` | `#8E44AD` | Takes damage at end of turn. |
| `badly-poisoned` | Badly Poisoned | `#EFE2F5` | `#5E217A` | `#6C3483` | Takes increasing damage each turn. |
| `paralyzed` | Paralyzed | `#FBF3D0` | `#7A5B00` | `#D4A700` | Reduced speed; chance to be unable to act. |
| `frozen` | Frozen | `#E3F5F7` | `#1A6673` | `#2FA7B8` | Cannot take actions; chance to thaw each turn. |
| `asleep` | Asleep | `#E3F0FC` | `#1D5DA8` | `#4A94D4` | Cannot take actions; chance to wake up. |
| `confused` | Confused | `#FBF0DC` | `#8C5300` | `#D98A0B` | May hurt itself instead of attacking. Coexists with a primary condition. |
| `flinching` | Flinch (chip) / Flinching (row label) | `#ECEAE6` | `#57524A` | `#7E786F` | Cannot act this turn. Clears when resolved or when fainted. |

Visual anatomy of a status pill on cards (`StatusPill` inside `PokemonCard`): rounded-full pill with inline `backgroundColor: meta.bg` and `color: meta.text`, a `6px` (`h-1.5 w-1.5 rounded-full`) dot in `meta.dot` with `aria-hidden="true"`, and the label at `text-xs font-semibold`. **Dot + label text means status is never conveyed by color alone.** Never use solid status colors with white text.

### 4.3 Status behavioral rules

1. **Primary mutual exclusion:** setting `status` replaces any previous primary condition; `StatusSheet` renders primary options as `aria-pressed` buttons in a 2-column grid — tapping an active one clears `status` back to `undefined`. Changing primary status never touches `confused` or `flinching`.
2. **Secondary independence:** `confused` and `flinching` render as `role="switch"` rows (`aria-checked`) in `StatusSheet` and stack independently of `status` and each other. On the card they appear side by side after the primary chip: `[Primary] [Confused] [Flinch]`.
3. **Idle state:** when not fainted and no conditions are active, the card's status button shows a single dashed placeholder chip: `+ Status` (`rounded-full border border-dashed border-line-strong text-xs font-medium text-ink-subtle`). It is an affordance to open Status controls, **not** a condition.
4. **No fake condition labels:** never show `"Ready"`, `"Healthy"`, `"OK"`, `"Critical"`, or `"Slowed"` as conditions. HP state is communicated by the HP bar and numbers; low HP never adds a "Critical" status badge.
5. **No turn/duration counters:** `duration`, `turnsActive`, and legacy `temporaryEffects` arrays are removed from the model and stripped on migration. Turn durations (e.g. "1–3 turns" for sleep) belong in the players' verbal tracking at the table — the Reference Statuses section states this explicitly.
6. **Fainted is derived solely from HP (`isFainted`):**
   - `isFainted(pokemon)` in `src/utils/pokemon.ts` is `pokemon.currentHP <= 0` — **fainted is never a stored status condition**.
   - `normalizePokemon` strips `status`, `confused`, and `flinching` whenever `currentHP <= 0`. Reaching 0 HP therefore clears stored conditions cleanly (legacy saves are normalized on load too).
   - While fainted, the card's status button shows only the stone **`Fainted`** pill (`bg-surface-subtle text-ink-muted` with a `bg-hp-fainted` dot).
   - Healing above 0 HP revives (`currentHP > 0` → `isFainted` false), with no lingering confusion/flinch/primary statuses. `HpSheet` offers 1-tap **Revive at 50% HP** and **Full revive** buttons at 0 HP, and `StatusSheet` offers **Revive (50% HP)** and **Full revive** on fainted Pokémon.

### 4.4 HP tiers (`getHpTier`)

Single source of truth in `src/utils/hp.ts` — shared by cards, `TrainerStrip`, `HpSheet`, and party pips:

| Tier | Ratio rule | Card border | HP bar fill (`hpBarClass`) | HP text (`hpTextClass`) |
|---|---|---|---|---|
| `high` | `ratio > 0.50` | `border-line` | `bg-hp-high-bar` (`#2B7A4B`) | `text-ink` |
| `mid` | `0.25 <= ratio <= 0.50` (**25% is mid**) | `border-line` | `bg-hp-mid-bar` (`#C47B12`) | `text-hp-mid` |
| `low` | `0 < ratio < 0.25` | `border-hp-low/45` | `bg-hp-low-bar` (`#C62828`) | `text-hp-low` |
| `fainted` | `currentHP <= 0` or `maxHP <= 0` | `border-line` (or `border-accent` if highlighted) | `bg-hp-fainted` (width `0%`) | `text-ink-muted` |

Never introduce a second threshold set (such as 60/30). `getHpPercent` clamps to `0..100` for width; displayed percentage rounds with `Math.round`.

---

## 5. Component Anatomy Specifications

### 5.1 App Chrome — `TopBar` and `SaveMenu`

Source: `src/components/layout/TopBar.tsx` and `SaveMenu.tsx` (mounted in `src/app/layout.tsx` inside `ToastProvider`).

- **Header:** `sticky top-0 z-30 border-b border-line bg-paper`. Inner container is responsive pure CSS (no `useMediaQuery`, **one** `<nav>`): CSS grid `grid-cols-[1fr_auto]` two rows on `<640px` (brand + SaveMenu row 1, full-width `<nav>` row 2) switching to `sm:flex sm:h-14 sm:items-center sm:gap-1.5 sm:px-6` slim (`h-14` = 56px) single row at `≥640px`. Flat paper background, no blur or shadow.
- **Left:** brand `<Link href="/">` (`aria-label="Field Guide — Session home"`) with a 28×28 inline SVG Pokéball mark (`surface` body, `ink` strokes, `accent` top hemisphere — uses `var(--color-*)` SVG paint values) and `Field Guide` wordmark (`font-display text-lg font-semibold tracking-tight`, hidden below `400px` width).
- **Center-right:** single `<nav aria-label="Primary">` segmented pill control (`rounded-full border border-line bg-surface p-1`, `sm:ml-auto` on desktop so brand sits far left and nav+SaveMenu sit right). Three `<Link>` items:
  - `Session` → `/` (with `Icon name="pokeball"`), active only when `pathname === "/"`
  - `Reference` → `/reference` (with `Icon name="book"`), active on `/reference*` (`pathname.startsWith("/reference")`)
  - `Rules` → `/rules` (with `Icon name="compass"`), active on `/rules*`
  - Active link: `bg-accent text-white` + `aria-current="page"`; inactive link: `text-ink-muted hover:text-ink`. On mobile links share width (`flex-1`, `min-h-11` = 44px touch height) centered inside the full-width row; on `sm:` compact `px-3.5 py-1.5 text-sm`. Zero horizontal overflow down to 320px.
- **Far right:** `SaveMenu` — `IconButton label="Save and data options" variant="ghost" size="md"` with `dots` icon (`aria-haspopup="menu"`, `aria-expanded`). Menu panel is a `role="menu"` popover (`bg-surface border border-line rounded-2xl shadow-pop`, keyboard ArrowUp/ArrowDown cycling and Escape/outside-click close) containing:
  - `Export save (.json)` (`download` icon)
  - `Import save…` (`upload` icon; opens hidden file input → `parseSaveText` → preview confirm `Sheet`)
  - `Load sample party` (`sparkles` icon → confirm `Sheet` with incoming save summary)
  - Divider + `Reset all data` (`text-accent-hover hover:bg-accent-soft`, `trash` icon → irreversible reset confirm `Sheet` explicitly stating Reset cannot be undone and suggesting export first)
  - Footer micro-note (`text-[11px] text-ink-subtle`): *Unofficial fan tool · Everything is stored locally in this browser.*

There is **no sidebar and no bottom navigation bar**.

- **`AccountMenu` (right of `SaveMenu`, added 2026-12-29 for Google cloud saves):** `<button>` `h-11 w-11 rounded-xl` containing an 8×8 monogram circle (`font-display bg-accent-soft text-accent-hover`, initial of display name or email prefix), `aria-label="Account and sync options"`, `aria-haspopup="menu"`, `aria-expanded`. Popover `role="menu"` (`w-72`, `absolute right-0 top-full z-40 mt-2 rounded-2xl border-line bg-surface shadow-pop`) shows user name/email, live sync status line (`aria-live="polite"` with dot tokens `bg-hp-high` saved / `bg-xp` syncing / `bg-hp-mid` offline / `bg-hp-low` error), optional `Retry sync now` menuitem on offline/error, and `Sign out` (`text-accent-hover hover:bg-accent-soft`). Same keyboard pattern as `SaveMenu` (ArrowUp/Down cycling, Escape closes and focuses trigger, outside `pointerdown` closes).

### Auth Screens & First-Login Import (`src/features/auth/`, added 2026-12-29)

- **`LoginScreen` (unauthenticated gate):** centered `bg-paper` page with `max-w-md` `bg-surface` `shadow-card rounded-3xl` card. Accent-soft tile with Pokéball SVG + `Field Guide` wordmark, `font-display` h1 (`Your party, saved to your Google account.`), short cloud privacy intro, full-width `h-12 rounded-xl border-line bg-surface hover:bg-surface-subtle` button with 4-color inline SVG Google **"G"** mark and label `Continue with Google` (busy state shows `Syncing`-style spinner + `Signing in…` and disables only the sign-in button). Errors render inline `<p role="alert">` on `bg-accent-soft text-accent-hover` (5.62:1 AA) — never `window.alert`.
- **`LoadingScreen`:** calm centered `role="status"` pill on `bg-paper` with accent spinner (`Checking your session…` or `Loading your cloud save…` — no artificial timers).
- **`SetupScreen` (missing Firebase env outside test):** `bg-surface` card naming the four required `NEXT_PUBLIC_FIREBASE_*` variables and linking conceptually to `README.md` + `.env.local.example` — never falls back to anonymous local storage.
- **`ImportLocalSaveSheet`:** standard `<Sheet>` (`max-w-md`) with incoming local save summary card (trainer name · level, Pokémon count, Pokédollars) and sticky footer `Start fresh` (secondary) + `Import local save` (primary). Shown only when cloud doc absent, non-empty legacy local save present, and user not yet prompted for that account on that browser.

### 5.2 `TrainerStrip` (Trainer cover card)

Source: `src/features/session/components/TrainerStrip/index.tsx`. Container: `<section aria-label="Trainer summary" className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">`.

**Row 1 — Full-width identity button** (`Edit trainer profile for ${name}` → `TrainerSheet`): left monogram square `h-11 w-11 rounded-2xl bg-accent-soft text-accent-hover font-display text-xl font-semibold` showing a single initial (`getInitial`: first letter of first word — e.g. `Ash` → `A`). Beside it (flex-1 `min-w-0`, never squeezed by pips): trainer name (`font-display text-xl font-semibold text-ink`, fallback `"Trainer"`) and subtitle `{class} · Lv {level}` (`text-xs text-ink-muted`, level in `tabular`). Right chevron `chevron-right` (`text-ink-subtle`).

**Row 2 — Dedicated Team pip strip** (`mt-3 flex items-center justify-between rounded-2xl border border-line bg-surface-subtle/45 px-3 py-1.5`): left label `Team` with `{N}/{6}` count; right six pips (`aria-label="Party N of 6"`) rendered for slots `1..6` in exact insertion order of `pokemonTeam`:
  - Occupied slot: circular `button` `h-8 w-8 rounded-full` with `boxShadow: inset 0 0 0 2px ${hpRingHex(tier)}`, containing a 24px circular `<Sprite>` (grayscale + `opacity-50` when fainted) and, if the Pokémon has a primary status (dot `STATUS_META[status].dot`) or else `confused` (dot `STATUS_META.confused.dot`), a `10px` dot at bottom-right with `ring-2 ring-surface`. When the slot matches `activePokemonId`, it also gets `ring-2 ring-accent ring-offset-1 ring-offset-surface` and `", active"` in its accessible label.
  - Tap behavior: smooth-scrolls (`scrollIntoView({ behavior: "smooth", block: "center" })`) to `#pokemon-card-${id}` and pulses the card (`border-accent` + `anim-highlight` ring pulse for 1,000 ms). Accessible name states name, HP, status/fainted state, and `"Jump to card"`.
  - Empty slot: `button` (`h-8 w-8`) with inner dashed circle (`h-6 w-6 rounded-full border border-dashed border-line-strong` and `+` icon) that opens Add Pokémon (guarded when party is full).

**Row 3 — Three stat cells** (`mt-3 grid grid-cols-3 gap-2 sm:gap-3`):
Each cell is a `<button>` with `flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle/55 p-2.5 sm:p-3 text-left hover:bg-surface-subtle` so all three cells align to equal height:

| Cell | Label | Main value | Supporting line | Opens |
|---|---|---|---|---|
| HP | `HP` (`11px` uppercase `text-ink-subtle`) | `{currentHP}/{maxHP}` in `tabular text-lg sm:text-xl font-bold` (`text-hp-low` if `low` or `fainted`, else `text-ink`; `/max` muted) | `Bar` `size="xs"` (`mt-2`) in `hpBarClass(tier)` | `HpSheet` with `target={{ type: "trainer" }}` |
| Pokédollars | `Pokédollars` | `coin` icon (`text-accent`) + `formatCompactNumber(pokedollars)` (`tabular min-w-0 truncate` — e.g. `6,400`) | `Spend or add` (`11px text-ink-subtle`) | `MoneySheet` |
| Bag | `Bag` | `bag` icon (`text-ink-muted`) + **total item quantity** (`sum(quantity)`, `tabular` — e.g. `21`) | `{N} stack(s)` (`11px text-ink-subtle`) | `BagSheet` |

**Row 4 — Six ability modifiers band:** one full-width button (`Edit trainer ability scores`) opening `TrainerSheet`: `mt-3 grid w-full grid-cols-6 divide-x divide-line rounded-2xl border border-line py-2 text-center hover:bg-surface-subtle/60`. Each column shows `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` (`text-[11px] font-semibold text-ink-subtle`) above its modifier (`tabular text-sm font-bold text-ink`, `formatModifier`).

### 5.3 `PokemonCard`

Source: `src/features/session/components/PokemonCard/index.tsx`. `React.memo` component subscribed only to `useAppStore((s) => s.pokemonTeam[id])` plus the two store actions it calls (`modifyPokemonHP`, `adjustAttackPP`).

Container: `<article id="pokemon-card-${id}" aria-label={displayName} className="flex flex-col rounded-3xl border bg-surface p-3.5 shadow-card transition-colors sm:p-4">`. Border is `border-accent` when `highlighted` (pip jump pulse), otherwise `border-hp-low/45` when `tier === "low"`, otherwise `border-line`.

Exact vertical anatomy (top → bottom, six non-overlapping sections):

1. **Header row** (flex container holding two **sibling** `<button>` elements — never nested):
   - Left details button (`Open ${name} details` → `onOpenDetails(id)` opens `PokemonSheet` in Edit mode):
     - Flex row `gap-3`: 56px `<Sprite shape="rounded">` (`grayscale opacity-60` when fainted), then flexible text block.
     - Name `<h3>`: `font-display truncate text-lg font-semibold leading-snug` (`text-ink` or `text-ink-muted` if fainted).
     - If `nickname` is set: species name line (`truncate text-xs text-ink-subtle`).
     - If `type1` or `type2` present: row (`mt-1.5 flex flex-wrap gap-1`) of `<TypeBadge size="xs">`.
     - Contains only non-interactive `div`/`span`/`h3`/`p` children — **no nested buttons**.
   - Right active battle toggle (`Send out` / `Active`, `aria-pressed={isActive}`):
     - Active (`activePokemonId === id`): `bg-accent text-white` pill with white dot (`Active`); card also adds `border-accent/55 ring-2 ring-accent/15` (when not low HP or pip-highlighted). Tapping benches (`setActivePokemon(undefined)`).
     - Benched & healthy: calm secondary `Send out` pill (`setActivePokemon(id)`).
     - Fainted (`currentHP <= 0`): `disabled` (`activePokemonId` clears automatically on faint).
2. **HP row** (`mt-3 flex items-center gap-2`):
   - Left flexible block: label row `HP` (uppercase `text-[11px] font-semibold text-ink-subtle tracking-wider`) and rounded percent `{pct}%` (`tabular`), above `<Bar size="md">` (`h-2.5`, `label="${name} HP bar"`, `colorClass={hpBarClass(tier)}`).
   - `IconButton variant="subtle" size="md"` `−` (`label="Deal 1 damage to ${name}"`, `disabled={fainted}`) → `modifyPokemonHP(id, -1)`. One tap, no sheet.
   - Tappable HP readout `<button>` (`h-11 min-w-[64px] tabular text-center text-sm font-bold`, `hpTextClass(tier)` for current HP + `text-xs font-medium text-ink-subtle` for `/{maxHP}`): opens `HpSheet` via `onOpenHp(id)`. `aria-label` = `Adjust HP for ${name}, currently ${currentHP} of ${maxHP}`.
   - `IconButton variant="subtle" size="md"` `+` (`label="Heal 1 HP for ${name}"`, `disabled={currentHP >= maxHP}`) → `modifyPokemonHP(id, 1)`. **Enabled at 0 HP** so players can revive directly.
3. **XP row — full-width button** (`mt-2 flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left hover:bg-surface-subtle`, opens `XpSheet`):
   - `Lv {level}` pill: `tabular rounded-md bg-xp-soft px-1.5 py-0.5 text-[11px] font-bold text-xp`.
   - `<Bar size="xs" colorClass="bg-xp-bar" label="${name} XP">` (`value={xpIntoLevel} max={xpNext}`, or `1/1` at max level 100).
   - Right label (`tabular text-[11px] font-medium text-ink-muted`): `{xpIntoLevel}/{xpNext}`, or `MAX` at level 100.
4. **Status row — one generous button** (`mt-0.5 flex min-h-[38px] w-full flex-wrap items-center gap-1.5 rounded-xl px-1.5 py-1 text-left hover:bg-surface-subtle`, opens `StatusSheet`):
   - `aria-label` = `Status for ${name}: ${spokenSummary}. Tap to change` where spoken summary is `"Fainted"` when fainted, comma-joined active condition labels, or `"No conditions"`.
   - Visual children: `Fainted` pill if fainted; otherwise optional primary `StatusPill` (or dashed `+ Status` chip) + `Confused` `StatusPill` if `confused` + `Flinch` `StatusPill` if `flinching`.
5. **Read-only AC + ability modifiers** (`mt-2.5 grid grid-cols-7 items-center gap-0.5 border-t border-line pt-2.5 text-center`):
   - Column 1: `shield` icon + `AC` (`text-[11px] font-semibold text-ink-subtle`) over `{armorClass}` (`tabular text-xs font-bold text-ink`).
   - Columns 2–7: `STR`, `DEX`, `CON`, `INT`, `WIS`, `CHA` labels with formatted modifiers (`tabular text-xs font-bold text-ink`). Read-only display — clicking opens the card via header/details to edit.
6. **Attacks block** (`mt-3`):
   - Occupied attacks render in `grid grid-cols-2 gap-2` (compact 2×2 of 1–4 moves).
   - Each tile is a flex wrapper `<div>` `flex overflow-hidden rounded-xl border` with **two sibling `<button>` elements**:
     - **Main PP button** (`flex min-w-0 flex-1 flex-col justify-between gap-1 px-2.5 py-2 text-left`):
       - Move name (`truncate text-xs font-semibold leading-snug text-ink`).
       - Meta line (`flex flex-wrap items-center gap-x-1 text-[11px] leading-none text-ink-muted`): `{damageDice}{signedBonus}` if either exists (e.g. `d10+5`, `d4+5`, or just `+3` when no dice) + `·` separator + `Action` or `Bonus` (short label for `bonus action`).
       - Bottom line: `{currentPp}/{maxPp}` (`tabular text-xs font-bold`, `currentPp` in `text-hp-low` when 0 PP, `/max` in `text-ink-subtle`) plus `Restore` (`text-[11px] font-semibold text-accent`) on the right when out of PP and not fainted.
       - Behavior:
         - Fainted: `disabled`, `opacity-55`, `cursor-not-allowed`, `aria-label="${move.name}, disabled while ${name} is fainted"`, no action on click.
         - Not fainted, `currentPp > 0`: `onClick` calls `adjustAttackPP(id, index, -1)` (spends 1 PP); `aria-label` = `Use ${move.name}, ${currentPp} of ${maxPp} PP remaining`.
         - Not fainted, `currentPp === 0`: **not disabled** — `onClick` calls `onOpenAttackEdit(id, index)` (opens `AttackSheet` which presents 1-tap **Restore PP to max**); `aria-label` = `${move.name} is out of PP — restore PP`.
     - **Edit button** (`w-9 shrink-0 border-l border-line` centering `sliders` icon in `text-ink-muted`): always enabled (even when fainted or 0 PP), `aria-label="Edit ${move.name}"`, opens `AttackSheet` in edit mode.
     - Tile surface: default `border-line bg-surface-subtle/50`; out-of-PP (not fainted) warm soft accent tint (`bg-accent-soft/40` with warm accent border); fainted muted `border-line bg-surface-subtle/40`.
   - **Add slot:** rendered only when `attacks.length < MAX_ATTACKS` (`< 4`) — at most **one** full-width dashed ghost button (`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong text-xs font-semibold text-ink-muted`, `mt-2` when attacks exist): `+ Add attack (n/4)` with `tabular` count. Opens `AttackSheet` in `mode="add"`. At 4 attacks this button is completely absent. **Never render placeholder dashed tiles for each empty attack slot.**

### 5.4 Card & Party State Matrix

| State | Visual treatment | Interaction details |
|---|---|---|
| **Healthy** (>50% HP, no status, PP > 0) | `border-line`, green `bg-hp-high-bar`, HP text `text-ink`, dashed `+ Status` chip | `+` HP stepper disabled at full HP; everything else live |
| **Mid HP** (25–50%, including exactly 25%) | Amber `bg-hp-mid-bar`, HP readout `text-hp-mid`, card border remains `border-line` (no red border) | Both `−` and `+` enabled (unless at max) |
| **Low HP** (>0 and <25%) | `border-hp-low/45` card border, crimson `bg-hp-low-bar`, `text-hp-low` HP numbers | No "Critical" badge; HP bar communicates severity; `+` heal enabled |
| **Statused / Confused / Flinching** | Condition pills stacked in the status row (`STATUS_META` tints + dots); primary + secondary coexist | Status row spoken label lists active conditions; tapping opens `StatusSheet` |
| **Fainted** (`currentHP === 0`) | Sprite `grayscale opacity-60`; name `text-ink-muted` (no strikethrough); HP bar at 0% (`text-ink-muted` `0/max`); status row replaced by single stone **`Fainted`** pill; main attack buttons `opacity-55` | Fainted derived from HP, never a stored status. `−` HP and attack main buttons `disabled`. `+` HP stepper and `Edit` sliders buttons stay enabled. Conditions stripped by `normalizePokemon` so healing above 0 revives cleanly. `HpSheet` and `StatusSheet` offer 50% / full revive shortcuts. |
| **0-PP attack** (not fainted) | Warm `bg-accent-soft/40` tile tint, PP `currentPp` (`0`) in `text-hp-low`, red `Restore` label on bottom-right of move | Main button stays enabled for touch: tapping opens `AttackSheet` with a 1-tap **Restore PP to max** banner button. (Deliberately avoids a dead disabled button on touch devices where right-click/long-press is awkward.) |
| **Party full (6 / 6)** | Party header count pill reads `6/6`; primary header button disabled and relabeled `Full (6/6)` | `TrainerStrip` renders 6 occupied pips and 0 dashed empty slots. `PokemonSheet` Add entry points (`onAddPokemon` guard + store `addPokemon` returning `null`) prevent a 7th Pokémon. `restorePokemon` (Undo of removal) also respects the 6 cap. |

### 5.5 Other Session Surfaces

- **Onboarding** (`src/features/session/components/Onboarding/index.tsx`): when `trainer === null` after hydration, `SessionScreen` renders a centered `max-w-xl` journal card (`rounded-3xl border border-line bg-surface shadow-card`) with an `accent-soft` `Field Guide` eyebrow chip, `font-display` heading *"Your trainer's field journal."*, trainer name/class/level/max HP form (ability scores in a collapsed `Ability scores` disclosure, all default 10), primary **Start tracking** button, an `or` hairline divider, and **Explore with a sample party** (`createSampleSave` loaded only on click).
- **Empty party:** dashed border card (`border-dashed border-line-strong bg-surface/80 rounded-3xl py-12 text-center`) with `accent-soft` Pokéball emblem, *"No Pokémon in your party yet"*, helper text, and **Add your first Pokémon** primary button.
- **Hydration skeleton:** `SessionScreen` renders `SessionSkeleton` (`SessionSkeleton` blocks matching trainer strip and card shapes with `motion-safe:animate-pulse`, container `aria-label="Loading your session"`) only for the brief hydration frame until `useHasHydrated()` flips true. No timed splash screen, no `ContentBlocker`, no hiding `body` via CSS class, no direct DOM removal.

---

## 6. Sheet Interaction Specification

Source: `src/components/shared/ui/Sheet/index.tsx` and `src/components/shared/ui/Sheet/manager.ts`. **`Sheet` is the ONLY overlay primitive** — there is no separate `BaseModal` or `BottomSheet` component.

### 6.1 Responsive presentation (pure CSS, zero JS breakpoint flash)

- **Container/backdrop:** portaled to `document.body` via `createPortal`, `fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4` with `anim-fade-in`.
- **Below `640px` (mobile):** bottom sheet docked to viewport bottom (`items-end`, `rounded-t-3xl`), with a mobile-only grab handle bar (`flex h-7 shrink-0 cursor-grab touch-none items-center justify-center sm:hidden`) holding a `h-1.5 w-11 rounded-full bg-line-strong` pill.
  - `touch-none` appears **only** on the grab handle — never on the panel or scroll body.
  - Dragging down `>= 90px` (`DISMISS_DRAG_PX`) dismisses (`onClose`); shorter drags spring back (`transform 160ms ease-out`).
  - Panel itself sets `style={{ touchAction: "pan-y" }}` so vertical touch scrolling inside the body always works reliably.
- **At `640px` and above (tablet/desktop):** centered modal (`sm:items-center sm:p-4`, `sm:rounded-3xl`), width `sm:max-w-lg` (`size="md"`, default) or `sm:max-w-2xl` (`size="lg"`, used by `AttackSheet`, `PokemonSheet`, `TrainerSheet`, `BagSheet`).
- **Animation:** `anim-sheet-responsive` plays `sheet-up` (180ms `cubic-bezier(0.22, 1, 0.36, 1)`) on mobile and switches to `modal-pop` (170ms) inside `@media (min-width: 640px)`. No `useMediaQuery` hook, so there is no hydration/layout flash between sheet and modal.

### 6.2 Layout inside the panel

Panel classes: `flex max-h-[88dvh] w-full flex-col rounded-t-3xl border border-line bg-surface text-ink shadow-sheet outline-none sm:rounded-3xl` (max height `88dvh` uses dynamic viewport units so mobile browser chrome never hides the footer).

1. **Sticky header (`shrink-0`, never scrolls):** `flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 pt-3 pb-4 sm:pt-4`.
   - `<h2>` `font-display text-xl sm:text-2xl font-semibold leading-tight text-ink` (`id={titleId}`, `tabIndex={-1}` for programmatic focus).
   - Optional `subtitle` `<p>` (`text-sm leading-snug text-ink-muted`, linked via `aria-describedby`).
   - Close `IconButton` with **`label={`Close ${title}`}`** (`aria-label` and `title` enforced), `variant="ghost" size="sm"`, `x` icon.
2. **Single scrollable body (`overflow-y-auto`):** `<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4" style={{ touchAction: "pan-y", overscrollBehavior: "contain" }}>`.
   - Exactly **one** vertical scroll container per `Sheet` — never nest scrollable divs inside forms (no inner `max-h-* overflow-y-auto` lists inside a `Sheet`).
3. **Sticky optional footer (`shrink-0`):** rendered only when `footer` prop is passed: `shrink-0 border-t border-line bg-surface px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]`.
   - Safe-area inset padding keeps buttons above the iPhone home indicator.
   - Typical two-button footer: `flex gap-2.5` with Cancel `flex-1` and primary submit `flex-[1.5]` (`flex-[1.6]` on `PokemonSheet`). Live-adjust sheets (`HpSheet`, `XpSheet`, `StatusSheet`, `MoneySheet`) use a full-width `Done` button in the footer.

### 6.3 Stack, Escape, scroll lock, and focus (`manager.ts`)

`manager.ts` holds module-level state: a `stack: SheetEntry[]`, a `lockCount`, and a single `listenersAttached` flag.

- **Return value when closed:** `if (!open || typeof document === "undefined") return null;` — closed sheets render no DOM.
- **Opening effect (runs only when `open` becomes true):**
  1. Captures `document.activeElement` as `previousFocus`.
  2. `registerSheet({ id, onClose, panelRef })` pushes onto `stack` and attaches one document-level `keydown` listener.
  3. `lockBodyScroll()` increments `lockCount`; on the `0 → 1` transition it saves `document.body.style.overflow` and sets `overflow = "hidden"`. Unlock is ref-counted and idempotent per call — **closing an inner sheet never unlocks scrolling while an outer sheet is still open**.
  4. Focus moves to `initialFocusRef.current` if provided, else `headingRef.current` (`h2`), else `panelRef` — with `{ preventScroll: true }`.
- **Global keydown (always acts on `stack[stack.length - 1]` — top sheet only):**
  - `Escape`: `e.preventDefault()` and calls `top.onClose()`. Inner widgets (specifically `Combobox` when its listbox is open) call `e.stopPropagation()` so Escape consumed by the combobox never reaches `document` and never closes the parent `Sheet`.
  - `Tab` / `Shift+Tab`: queries focusable elements inside the top panel (`a[href]`, enabled `button`/`input`/`select`/`textarea`, `[tabindex]:not([tabindex="-1"])` excluding hidden/`aria-hidden` subtrees) and cycles focus within them (wraps last → first and first → last; falls back to focusing `panel` if none).
- **Cleanup on close/unmount:** unregisters from stack, releases its scroll-lock token (restoring saved `overflow` only when `lockCount` reaches 0), and calls `restoreFocusAfterClose(previousFocus)`:
  - If no sheets remain open and `previousFocus` is still connected to the DOM → restores focus to `previousFocus`.
  - If other sheets are still open → restores focus to `previousFocus` only if it lives inside a still-open sheet; otherwise focuses the current top sheet's panel. Never steals focus to a background page element behind an open sheet.

### 6.4 How feature sheets use `Sheet`

| Sheet (`src/features/sheets/components/...`) | `size` | Mode of mutation | Footer & body contract |
|---|---|---|---|
| `HpSheet` | `md` | Immediate (`setPokemonHP`/`modifyPokemonHP` or trainer equivalents) | Subtitle *"Changes apply immediately — close whenever you're ready."* Full-width `Done`. Preset damage/heal buttons, `Full heal`, `Revive at 50%`/`Full revive` at 0 HP, and `Set exact HP` inline form (`type="submit"` inside body — not a second sticky form). |
| `XpSheet` | `md` | Immediate (`adjustExperience`) | Full-width `Done`. Quick `+10/+25/+50/+100` buttons, custom amount with `+ Add XP` / `− Subtract XP`, level-up toast with `Adjust stats` action (closes XP sheet and opens `PokemonSheet` via `onOpenDetails`). |
| `StatusSheet` | `md` | Immediate (`setStatus`, `setConfused`, `setFlinching`, `clearConditions`, `setPokemonHP` revive) | Full-width `Done`. `aria-pressed` primary grid, `role="switch"` secondary rows, `Clear all conditions`, or fainted revive view. |
| `AttackSheet` | `lg` | Draft form (`addAttack` / `updateAttack`) with learnable-first move suggestions, plus immediate 1-tap **Restore PP to max** when editing a `0` PP move | Sticky footer `Cancel` + `Save attack` / `Add attack` (`type="submit" form={formId}`). Body is `<form id={formId} noValidate>`. Inline remove confirm → `removeAttack` → Undo toast via `restoreAttack`. |
| `PokemonSheet` | `lg` | Draft profile form (`addPokemon` / `updatePokemon`) + **live store** moves manager in Edit mode | Sticky footer `Cancel` + `Add Pokémon` / `Save changes`. Add mode collapses `Abilities & Armor Class` by default and starts new Pokémon at full HP (`currentHP = maxHP`); Edit mode expands it, shows live moves list with up/down `moveAttack` reorder and `AttackSheet` launchers, and `Remove from party` with Undo. Child `AttackSheet` renders as a **sibling** of `<form>` and key-remounts (`key={`edit-${pokemonId}`}`) per target. |
| `TrainerSheet` | `lg` | Draft form (`updateTrainer`) | Sticky footer `Cancel` + `Save trainer` (`form={formId}`). |
| `MoneySheet` | `md` | Immediate on action (`adjustPokedollars` + `setPokedollars` snapshot Undo) | Footer `Done`. Amount field + quick amount chips (`100`, `500`, `1,000`, `5,000`) + `Spend` / `Add money` buttons inside the form. |
| `BagSheet` | `lg` | Immediate quantity steppers/removals; `addInventoryItem` on Add view submit | Single `Sheet` switching internal view `"list" ↔ "add"` (title switches `Trainer's Bag` ↔ `Add to Bag`) without opening a second overlay — no stacked sheet needed. Footer switches between `Done / Add item` and `Back to Bag / Add to Bag` (`type="submit" form={formId}`). |
| `RestSheet` | `md` | Confirmed action (`visitPokeCenter` at `50 PD` per Pokémon, or `takeLongRest` for free) with Undo snapshot | Opened from `Rest` in Party header. Segmented toggle `Poké Center` \| `Long Rest`. Poké Center pre-selects Pokémon needing care, toggles optional HP+condition healing, blocks overspend with inline `role="alert"`, and both modes restore via `restoreRecoverySnapshot` Undo toast. |

Mounting discipline:
- `SessionScreen` tracks a single discriminated union `ActiveSheet` (`{ kind: "none" } | { kind: "trainer" } | ...`) so **only the active play sheet is mounted** on the page (with `<Sheet open onClose={closeSheet} ... />`). Local form state initializes cleanly per open; `PokemonSheet` and `AttackSheet` additionally key their inner form body by target/mode so switching targets never leaks stale draft values.
- Nested `Sheet`s (such as `AttackSheet` launched from `PokemonSheet` or an `AttackSheet` stacked above another context) stack correctly thanks to `manager.ts` z-stack order, Escape top-only handling, and ref-counted scroll lock. (Both share `z-50`; later-mounted portals paint above earlier ones in DOM order.)
- Backdrop clicks close only when `e.target === e.currentTarget` on the backdrop wrapper (clicking inside the panel never bubbles into a close).
- Inline remove confirmations (inside `AttackSheet` and `PokemonSheet`) are **inline in-body panels** (`bg-accent-soft` border box with "Keep it / Remove attack" or "Keep in party / Remove from party" buttons) — not a third stacked modal.

---

## 7. Forms, Validation, Combobox, and External Data UX

### 7.1 Fields and validation (`src/utils/validation.ts`, `src/utils/number.ts`, `Field`)

- **`Field` component** (`src/components/shared/ui/Field/index.tsx`) takes `id`, `label`, `error?`, `hint?`, `required?`, `className?` and a **render-prop child** `(inputProps) => ReactNode` receiving `{ id, name, "aria-invalid": Boolean(error), "aria-describedby": ... }`.
  - Renders `<label htmlFor={id} className="text-sm font-semibold text-ink">` with an `accent` `*` (aria-hidden) when `required`.
  - `inputClasses(hasError)` supplies shared input styling: `w-full rounded-xl border bg-surface px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:outline-none focus:ring-2` with `border-line hover:border-line-strong focus:border-accent focus:ring-accent/20` (or `border-accent focus:border-accent focus:ring-accent/20` on error).
  - Error renders `<p id={describedById} role="alert" className="text-xs font-medium text-hp-low">{error}</p>` and `aria-describedby` points at it. When only `hint` is set, the hint shows inline next to the label and is also exposed via screen-reader text.
  - For `Combobox` inside `Field`, pass `error={inputProps["aria-invalid"]}` and `aria-describedby={inputProps["aria-describedby"]}` explicitly (`Combobox` manages its own input element).
- **Draft strings, validated commits:** numeric inputs keep local string state (`useState(String(initial))`) with `type="number" inputMode="numeric"` and `tabular` class. Convert on commit with `toInt(value, fallback, min, max)` from `src/utils/number.ts` — empty strings `""` or `NaN` never enter the store.
- **Validation helpers (`src/utils/validation.ts`):** `validateTrainerBasics`, `validatePokemonBasics`, `validateAttackInput`, `validateAbilityStrings` return a `FieldErrors` map (`Record<string, string>`). Rules:
  - Trainer/Pokémon `name`/`species` non-empty after trim; `level` 1–100; `maxHP >= 1`; `currentHP` (when editable) `0..maxHP`; `armorClass >= 0`; attack `name` non-empty and `maxPp >= 1` (`currentPp` `0..maxPp` on edit); ability scores `1–30` (blank allowed during draft and coerced to 10 on save via `toInt`).
- **Inline errors + focus first invalid — never `alert()`:** on invalid submit, set `errors`, never call `window.alert`, and focus the first invalid control with `focusFirstInvalidField(container, errors)` (queries `[name="${key}"]` or `#${CSS.escape(key)}`). `noValidate` on `<form>` keeps browser-native popups from bypassing our styled inline messages.
  - In `PokemonSheet`, if validation fails (including inside the collapsible `Abilities & Armor Class` section), `setAdvancedOpen(true)` expands the section and a `useEffect` on `errors` triggers `focusFirstInvalidField` once the field is visible. Mirror that pattern for any validated field hidden inside a disclosure.
- **Error clearing:** typing into a field with an error clears that field's key from `errors` so error styling recovers immediately.
- **Buttons never disabled for validation/network reasons on submit:** invalid submissions run through validation and show inline messages (rather than leaving users guessing why a disabled button won't click). Disable buttons only for genuine domain impossibilities (`+` HP at full HP, `−` HP at 0 HP or fainted, quick `+XP` at Lv 100 max, attack limit reached, party full).

### 7.2 `Combobox` (`src/components/shared/ui/Combobox/index.tsx`)

Single accessible autocomplete for species, moves, and items. Props: `id`, `value`, `onChange`, `options` (`NamedResource[]` = `{ id, slug, label }`), `onSelectOption?`, `placeholder?`, `error?`, `hint?`, `"aria-describedby"?`, `"aria-label"?`, `freeText` (default `true`), `loading?`, `loadError?`, `maxResults` (default `40`).

- **ARIA contract:**
  - Input has `type="text"`, `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded={open}`, `aria-controls={listboxId}`, `aria-activedescendant={activeDescendant}` (only when an option is highlighted), `aria-invalid={error}`, `autoComplete="off"`.
  - Dropdown list is `<ul role="listbox" id={listboxId}>` (in `bg-surface rounded-2xl border border-line shadow-pop`); each option is `<li role="option" id={optionId(index)} aria-selected={active}>`. Active option uses `bg-accent-soft font-semibold text-accent-hover` + check icon; inactive uses `text-ink hover:bg-surface-subtle`.
- **Keyboard behavior (`handleKeyDown`):**
  - `ArrowDown` / `ArrowUp`: opens list if closed (highlighting first/last option respectively), otherwise wraps highlight cyclically.
  - `Home` / `End` (while open): jump to first / last option.
  - `Enter`: if open and an option is highlighted (`highlight >= 0`), `preventDefault()` and select that option; **otherwise let the event bubble so `Enter` naturally submits the enclosing `<form>`**.
  - `Escape` (while open): `preventDefault()` + `e.stopPropagation()` to close only the suggestion list and clear highlight — parent `Sheet` stays open.
- **Touch & focus safety:**
  - Option items use `onPointerDown={(e) => e.preventDefault()}` — keeps focus on the input so iOS Safari `blur` never fires before `click` and swallow the selection.
  - Document `pointerdown` outside `containerRef` closes the list.
  - Focusing input opens the list; if current text is already an exact match to an option, it shows broader unfiltered suggestions (`query = ""`) rather than a lonely 1-item list.
- **Local filtering (`filterNamedResources` in `src/lib/pokeapi.ts`):** synchronous `useMemo` over already-loaded options (up to 2,000 rows — sub-millisecond). Normalizes case and collapses hyphens/underscores/spaces (`normalizeLookup`), ranks **exact > prefix > substring**, and caps at `maxResults` (40). **No debounce timers** — local filtering is instant and deterministic.
- **Footer affordances inside dropdown:**
  - With `freeText` and non-empty `value`: bottom strip reads *Or use custom name “{value}”* — reinforcing that typing your own homebrew name and pressing Enter is valid.
  - When `loadError` and no options match: *"Offline — you can still type a name manually."*
  - Empty states distinguish loading (`Loading suggestions…`), empty option list (`No suggestions available.`), and zero matches (`No matching suggestions.`). Loading spinner is decorative (`aria-hidden="true"`, `data-testid="combobox-spinner"` only for tests that need to assert loading indicator).

### 7.3 Non-blocking PokeAPI enrichment and `CON-001`

- **Data access (`src/lib/pokeapi.ts`, `src/lib/useResourceList.ts`):**
  - Lists via `useResourceList(kind)` (`"species"` | `"move"` | `"item"`): returns `{ options, loading, loadError }`, sets options asynchronously (promise microtask even on cache hit), and subscribes to `onRevalidated` for stale-while-revalidate updates with an unmount `cancelled` guard.
  - Lists call `pokemon-species?limit=2000`, `move?limit=2000`, `item?limit=2000` (note `pokemon-species` list for names + `pokemon/{id}` detail for types/sprites).
- **SWR cache (`loadCachedResource`)** — memory `Map` + `localStorage` (`pokeapi-cache:v1:<key>`, envelope `{ t: timestamp, v: value }`), default TTL **7 days**:
  - **Fresh hit** (`now - t < ttl`): `Promise.resolve(cached.v)` — **zero network requests**.
  - **Stale hit:** returns cached value immediately AND triggers a background `doFetch()` (deduped by `inFlight` map). If background refresh succeeds, updates cache and calls `onRevalidated(fresh)`; if offline, silently keeps stale cached data.
  - **Cache miss:** single fetch deduped per key through `inFlight` promise map; result written to memory and `localStorage` (`try/catch` around `localStorage` writes so quota/private-mode errors never break forms).
  - **`clearPokeapiCache()`** clears both the in-memory `Map` and all `localStorage` keys starting with `pokeapi-cache:v1:`.
- **`CON-001` boundary (hard domain rule):** selecting a species from autocomplete (`PokemonSheet.handleSelectSpecies`) may populate **only**:
  1. `species` (`option.label`)
  2. `type1` and `type2` (from `loadSpeciesDetails` sorted by type slot — and only if `!typesDirtyRef.current`)
  3. `spriteUrl` (`getPixelSpriteUrl(option.id)` immediately for instant preview, then `details.spriteUrl` if provided)

  It must **never** touch `level`, `currentHP`, `maxHP`, `attributes` (ability scores), `xpIntoLevel`, `armorClass`, or `attacks`. Players' stats are theirs and their DM's — PokeAPI never knows your homebrew HP/AC.
- **Dirty-field & race-token guards:**
  - `typesDirtyRef` (`useRef(isEdit)`): initialized to `true` on Edit mode (saved types are already intentional) and `false` on Add; flips to `true` as soon as the user manually changes either type `<select>`. Late network type responses are ignored once true.
  - `speciesTokenRef` (`++speciesTokenRef.current` per selection): each async `loadSpeciesDetails` captures its token and discards the result if `token !== speciesTokenRef.current` (user picked another species meanwhile). Same `selectTokenRef` + `ppDirtyRef` pattern in `AttackSheet` for move PP: after selecting a move, `maxPp` updates from `details.pp` only when `!ppDirtyRef.current` (user hasn't manually edited Max PP in this draft) and the response matches the latest selection token; `currentPp` is auto-filled from `details.pp` only when `!isEdit` (Add mode), never overwriting a player's Current PP on Edit.
  - Network `.catch()` handlers are intentionally silent on form fields (leave user's typed values untouched); forms remain 100% submittable offline. `loadError` surfaces the friendly offline hint in `Combobox`.
- **Learnable-first move suggestions (`AttackSheet`):** suggestions load via cached `loadPokemonMoves` (`pokemon-moves:{idOrSlug}` SWR key, mapped by `mapLearnableMoves`: level-up moves first sorted by level desc, then machine, then other). `options` passed to `Combobox` is `[...learnableMoves, ...dedupedGlobalMoves]` so the initial empty-query list is the Pokémon's learnable moves (`hint="Learnable first"`), while typing still searches all moves and custom free text. Loading suggestions never writes to the `name` or PP drafts; unknown/homebrew species slugs (404) and offline failures fall back silently to the global A–Z move list.
- **Save/Cancel availability:** `disabled` is **never** tied to `loading` or `loadError` on Save or Cancel buttons anywhere in sheets.

### 7.4 Sprites (`src/components/shared/ui/Sprite/index.tsx`)

- Hotlinked URLs: `getPixelSpriteUrl(id)` → `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png` (~3 KB tiny pixel PNGs). `loadSpeciesDetails` falls back to `getPixelSpriteUrl` when `front_default` is null.
- Rendered with **plain `<img>`** — explicitly `// eslint-disable-next-line @next/next/no-img-element` because `next/image` would route tiny pixel sprites through server image optimization (breaking pure client/offline usage and invoking `sharp` unnecessarily). Props: `width={size} height={size} loading="lazy" decoding="async" referrerPolicy="no-referrer"` and `className="pixelated h-full w-full object-contain"`.
- Wrapper `div` sized `size × size` (`rounded-2xl` for `shape="rounded"`, `rounded-full` for `shape="circle"`), background `TYPE_META[type].bg` (default normal `#EFECE6`).
- **Failure / missing-`src` fallback:** tracks `failedSrc` in state (`onError={() => setFailedSrc(src)}`); renders a `<TypeIcon type={type ?? "normal"}>` SVG emblem centered in the `meta.text` color (sized ~52% of tile). Fainted grayscale styling comes from `className` passed by parent (`grayscale opacity-60`), applied to the outer wrapper or img consistently.

### 7.5 Toasts and Undo (`src/components/shared/Toast/index.tsx`)

- Context API: `ToastProvider` in root `layout.tsx`, consumed via `useToast()` returning `{ showToast, dismissToast }` (`useToast` throws if no provider — tests must wrap in `<ToastProvider>`).
- Visual: single stacked toast at a time portaled below the top bar (`fixed inset-x-0 top-[68px] z-[80] flex justify-center px-4`), dark ink pill (`bg-ink text-surface rounded-2xl px-4 py-3 shadow-pop`), optional status icon (`sparkles` info, `check` success, `alert` error in soft coral `#FFB4AA`), message (`text-sm font-medium`), optional action button (`text-[#FFB4AA]` on dark ink — high contrast), and dismiss button (`aria-label="Dismiss notification"`).
- Accessibility: `role="status"` + `aria-live="polite"` for info/success/neutral; `role="alert"` + `aria-live="assertive"` when `variant === "error"`.
- Timing: default `3500ms`, or `6500ms` when an `action` is provided or explicitly passed via `durationMs`; hovering or focusing the toast **pauses** the timer (resumes remaining time on leave/blur — minimum 500ms remaining on resume so users can actually click).
- **Undo action pattern:** action callbacks call `showToast` with `action: { label: "Undo", onClick: ... }` and capture a pre-mutation snapshot:
  - Remove Pokémon: `removePokemon(id)` returns `{ pokemon, index }` → Undo calls `restorePokemon(id, pokemon, index)` (inserts at original index, capped at 6).
  - Remove attack: `removeAttack(id, index)` returns removed `Attack` → Undo calls `restoreAttack(id, index, attack)` (capped at 4).
  - Remove bag stack: `removeInventoryItem(itemId)` returns `{ item, index }` → Undo calls `restoreInventoryItem(item, index)` (re-merges into same-name stack if one now exists).
  - Party PP restore: `restoreAllPartyPP()` returns `snapshot: Record<string, number[]>` → Undo calls `restorePartyPPSnapshot(snapshot)`.
  - Spend / Add money: capture previous `balance` → Undo calls `setPokedollars(balance)` (Spend also clamps the toast's reported amount to `Math.min(balance, amount)` when spending more than the balance, since `setPokedollars` floors at 0).

---

## 8. Reference Screen (`/reference`)

Source: `src/features/reference/ReferenceScreen.tsx`, helpers in `src/utils/typeEffectiveness.ts` and `src/data/typeChart.ts`.

- Container: `mx-auto max-w-5xl px-3 pt-5 pb-12 sm:px-6 sm:pt-7`. Heading `font-display text-2xl sm:text-3xl font-semibold text-ink` (*Reference*) + `text-sm text-ink-muted` description.
- Section switcher: `role="group" aria-label="Reference sections"` flex-wrap pill row with `aria-pressed={section === s.key}` buttons. Active: `border-accent bg-accent text-white`; inactive: `border-line bg-surface text-ink-muted hover:text-ink`. Four sections (`Section` union + `SECTIONS` array):
  1. **`types` — Type Matchups**
     - Direction segmented control (`aria-label="Matchup direction"`): `Defending (1–2 types)` | `Attacking (1 type)` (`aria-pressed`, active `bg-surface text-ink shadow-sm` on `bg-surface-subtle` track).
     - Defending mode: toggle up to 2 defending types (`type1`, `type2` independent of duplicates); selecting a 3rd replaces the oldest (`[prev[1], t]`); `Clear types` ghost button. Attacking mode: single `attackType` (default `fire`). Defending defaults to `grass` + `poison` so dual-type `4×`/`¼×` groups are visible immediately.
     - Type selector chips: `aria-pressed`, custom `TypeIcon` + label; selected chips use inline `TYPE_META` `backgroundColor`/`color`/`borderColor: meta.dot` + `ring-1 ring-current`.
     - Result groups:
       - Defending order: **`4`, `2`, `0.5`, `0.25`, `0`, `1`** (combined multiplier `m1 * m2` across all 18 attacking types), formatted by `formatMultiplier` (`4×`, `2×`, `½×`, `¼×`, `0×`, `1×`).
       - Attacking order: **`2`, `0.5`, `0`, `1`**.
       - **Neutral `1×` is hidden by default** behind the `Show 1× neutral types` checkbox (`accent-accent` native checkbox with `<label>`).
       - Group cards in `grid-cols-1 sm:grid-cols-2` (`rounded-2xl border p-4 shadow-card`); `4×` (defense) and `0×` (defense) get highlighted border (`border-accent/30` + `ring-1 ring-accent/15`). Each card has a `tabular` multiplier badge, count of types, plain-language title, and a wrap of `<TypeBadge size="xs">`:
         - Defense: `4×` → `bg-accent text-white` ("Double weak — takes 4× damage"); `2×` → `bg-accent-soft text-accent-hover`; `½×` → `bg-xp-soft text-xp`; `¼×` → `bg-xp text-white` (6.67:1); `0×` → `bg-ink text-surface`; `1×` → `bg-surface-subtle text-ink-muted`.
         - Offense: `2×` → `bg-accent-soft text-accent-hover` ("Super effective (2×)"); `½×` → `bg-xp-soft text-xp`; `0×` → `bg-ink text-surface`; `1×` → `bg-surface-subtle text-ink-muted`.
     - **Type chart accuracy (`src/data/typeChart.ts`):** `TYPE_CHART` is built from a sparse `CHART_SPEC` (only `two`, `half`, `zero` entries listed; everything else defaults to `1`) verified against live PokeAPI `damage_relations` (official Gen VI+ 18-type chart including Fairy). Three historical repo errors were corrected (`electric→rock` `0.5 → 1`, `fighting→ghost` `1 → 0`, `ghost→normal` `1 → 0`; `fairy→poison` was already correctly `0.5`). Derive the chart from this single verified spec — never hand-edit 324-column matrices.
  2. **`statuses` — Statuses**
     - Info banner explaining primary mutual exclusion, Confused/Flinch stacking, and *"Turn durations are tracked at your table, not auto-timed here."*
     - 2-column responsive grid of cards for `PRIMARY_CONDITIONS` then `confused`, `flinching`: status pill + dot (from `STATUS_META`), `Primary` or `Secondary` micro-tag (`text-[11px] text-ink-subtle`), and **verbatim `STATUS_META.summary`** from campaign notes. No invented D&D 5e condition names.
  3. **`abilities` — Abilities & AC**
     - Calculator card: labeled numeric input `Ability score (1–30)` (`aria-label="Ability score"`), large `Modifier` display (`bg-accent-soft text-accent-hover` tile, `tabular text-4xl font-bold`), and `AC if DEX` display (`bg-xp-soft text-xp` tile, `10 + modifier` floored at 0).
     - Six ability role cards (`ABILITY_LABEL` / `ABILITY_ROLE` from `src/utils/attributes.ts` — e.g. Strength *"Physical power & melee attack"*, Dexterity *"Agility, reflexes & AC"*).
     - Full **Score to modifier table** for scores 1–30 (`grid-cols-3 sm:grid-cols-5` tiles, `tabular` scores and signed modifiers).
  4. **`xp` — Level & XP**
     - Left card **Proficiency bonus**: formula `2 + floor((level − 1) / 4)` and tiers `1–4: +2`, `5–8: +3`, `9–12: +4`, `13–16: +5`, `17–20: +6` (standard D&D proficiency tiers; table lists levels 1–20).
     - Right card **Pokémon XP (Medium Fast n³)**: explains `L³` total XP to reach level `L` and `3L² + 3L + 1` XP to advance from `L` to `L+1` (always ≥ 7, L1 needs 7 XP). Table (`Level`, `XP to next`, `Total XP` with `scope="col"` headers, sticky `thead`) renders levels 1–20 inside a bordered container (`max-h-96 overflow-y-auto` — acceptable here on the Reference page outside sheets, never inside `Sheet` forms).

---

## Rules Screen (/rules)

Added 2026-12-28 (user-requested tabletop house rulebook; revised per user feedback to be a **pure tabletop rules guide**, not an app tutorial). Source: `src/app/rules/page.tsx` → `src/features/rules/RulesScreen.tsx`.

- **Purpose vs `/reference`:** `/reference` provides numeric lookup calculators; `/rules` is a **rulebook for applying Pokémon house rules onto standard D&D 5e**. It must contain **no app-operation instructions** ("tap X", "button opens sheet", "toast") — rules are written for play at the table with physical dice and the DM. Content is grounded in §10 (Appendix A including §10.5 user-confirmed rulings), `STATUS_META.summary`, `ABILITY_ROLE`, `src/utils/xp.ts`, and verbatim sample move data (`Thunderbolt`, `Sleep Powder`).
- **Structure:** eyebrow badge + h1 (`Pokémon + D&D House Rules`) + 4 pillar chips + `<nav aria-label="Rules chapters">` anchor pills to 7 `<section>` chapters (`overview`, `party`, `attacks`, `types`, `statuses`, `progression`, `economy`) with `scroll-mt-32 sm:scroll-mt-20` so headings clear the sticky TopBar. Chapter 1 opens with a **D&D baseline vs house override** comparison table. Each chapter uses an uppercase accent micro-eyebrow, `font-display` h2, `Callout`/`MiniCard` blocks, and token chips.
- **Reference hash deep-links:** `ReferenceScreen` keeps SSR initial tab `"types"` and applies valid `window.location.hash` (`#types`, `#statuses`, `#abilities`, `#xp`) on mount and on `hashchange`, wrapping the active panel in `<div id={section} className="scroll-mt-32 sm:scroll-mt-20">` (supported for shared links).
- **Tokens & styling:** `@theme` surface/paper/ink/line tokens only; `STATUS_META` pills pair `meta.bg` with `meta.text` via inline `style`; numbers use `tabular`. Legacy `/rulebook` redirects to `/rules`.

---

## 9. Motion and Reduced Motion

Defined in `src/app/globals.css`:

| Class | Keyframe | Duration / easing | Where |
|---|---|---|---|
| `.anim-fade-in` | `fade-in` (opacity 0 → 1) | 150ms ease-out | Sheet backdrop |
| `.anim-sheet-up` | `sheet-up` (translateY 24px + fade) | 180ms cubic-bezier(0.22, 1, 0.36, 1) | Mobile sheet entry (base of responsive class) |
| `.anim-modal-pop` | `modal-pop` (translateY 8px scale 0.985 + fade) | 170ms cubic-bezier(0.22, 1, 0.36, 1) | Desktop modal entry, dropdown menus |
| `.anim-sheet-responsive` | Switches `sheet-up` → `modal-pop` at `@media (min-width: 640px)` | Same timings | `Sheet` panel |
| `.anim-toast` | `toast-down` (translateY −10px scale 0.98 + fade) | 180ms cubic-bezier(0.22, 1, 0.36, 1) | Toast pill |
| `.anim-highlight` | `card-ring-pulse` (accent ring 0.45 alpha expanding to 12px transparent) | 900ms ease-out once | Card highlight when jumping from a `TrainerStrip` party pip |

Buttons and interactive chips use short `transition-colors` / `transition-all duration-150` and subtle `active:scale-[0.985]` press feedback (disabled in `Button` when `disabled:active:scale-100`). `Bar` animates width with `transition-[width] duration-200 ease-out`.

**`prefers-reduced-motion: reduce`:** `globals.css` already disables all `.anim-*` animations (`animation: none !important`) and collapses all `*` transition durations to `0.01ms` and `scroll-behavior` to `auto`. Any new animation class must be added to that media-query block (or gated with Tailwind `motion-safe:`).

---

## 10. Appendix A — Preserved Homebrew Campaign Rules

This appendix preserves the domain rules from the original campaign docs so retiring old markdown files loses **zero** house-rule knowledge. Where the rebuild intentionally refined UX mechanics with user approval, the original rule and the approved implementation are both stated explicitly.

### 10.1 Attack rules (from original campaign attack notes)

Original campaign rules (preserved intent):

> Add attacks for each pokemon.
> Up to 4 attacks per pokemon.
> Attack has:
> - pp (amount of times it can be used)
> - actionType (bonus action or action)
> - MOVE Bonus
> - Special effect on d20 roll (e.g. cause flinch on enemy at 19+)
> - damage dice (d4, d6 or d10)
>
> Add a button for performing an attack -> decreases pp by 1.
> When attack has 0 pp -> cannot use / spend PP (originally noted as "disable button").
> Note : special description.

How each rule maps in the current implementation:

| House rule | Field in `Attack` (`src/types/pokemon.ts`) | Current UI & store behavior |
|---|---|---|
| Up to 4 attacks per Pokémon | `pokemon.attacks: Attack[]` (`MAX_ATTACKS = 4`, compact array `0..4`, never sparse) | `addAttack` and `restoreAttack` enforce cap in store; card renders 2×2 occupied grid + at most one `+ Add attack` button; order managed via `moveAttack` up/down buttons in `PokemonSheet`. |
| PP (amount of times it can be used) | `maxPp` (integer ≥ 1, default 10, max 999) and `currentPp` (0..maxPp) | New attacks start at full PP (`currentPp = maxPp`). Card shows `currentPp/maxPp` (`tabular`). `AttackSheet` edit mode also exposes draft `−1 PP`, `+1 PP`, `Half PP`, `Max PP` chips plus numeric input. |
| Action type (action or bonus action) | `actionType: "action" \| "bonus action"` | Segmented `aria-pressed` control (`Action` / `Bonus Action`) in `AttackSheet`; card meta line abbreviates `bonus action` as `Bonus` and `action` as `Action`. |
| Move Bonus | `moveBonus: number` (integer; **can be negative**; clamped −99..99) | Labeled `Move Bonus` with hint `Can be negative`; card shows signed bonus (`+5`, `-2`, or omitted when `0` and no dice). |
| Damage dice (d4, d6, or d10) | `damageDice?: "d4" \| "d6" \| "d10"` | Segmented buttons `—` (none), `d4`, `d6`, `d10`. **Intentionally restricted to d4/d6/d10 by homebrew design — never expand to d8/d12** without explicit user request. |
| Special effect on d20 roll | `specialEffect?: string` | Optional text input labeled `Special effect on d20` with placeholder *"e.g. Flinch on a natural 19+"*. Stored as free-text reminder (resolved by players/DM at the table — no automated dice or save logic). |
| Special note / description | `description?: string` | Optional `Short note` textarea for anything else to remember at the table. |
| Attack button decreases PP by 1 | `adjustAttackPP(id, index, -1)` | Main area of each card attack tile spends 1 PP in one tap (clamped `0..maxPp`; negative deltas blocked when fainted). |
| At 0 PP, cannot spend PP | `currentPp === 0` | **Approved UX refinement of "disable button":** at 0 PP the attack cannot spend PP (PP never goes negative), but rather than a dead disabled button on touchscreens, tapping the tile opens `AttackSheet` with a highlighted **Out of PP** banner and 1-tap **Restore PP to max** button. Party-wide rest is one tap on **Restore PP** in Party header (`restoreAllPartyPP` with Undo snapshot). **When fainted (`isFainted`), attack main buttons ARE hard-disabled** (`disabled`) and PP cannot be spent. |
| Editing never refills PP | `updateAttack` merge logic | Editing name, dice, bonus, action type, or notes never resets `currentPp` — `currentPp` only changes if explicitly supplied (and clamped to `maxPp`), or if `maxPp` shrinks below `currentPp`. |

### 10.2 Ability scores and Armor Class (from original Ability Score notes)

Homebrew scores span **1–30** (wider than standard D&D's 1–20 creature cap) with modifier `floor((score - 10) / 2)`:

| Score | Modifier | Score | Modifier | Score | Modifier |
|---|---|---|---|---|---|
| 1 | −5 | 11 | +0 | 21 | +5 |
| 2 | −4 | 12 | +1 | 22 | +6 |
| 3 | −4 | 13 | +1 | 23 | +6 |
| 4 | −3 | 14 | +2 | 24 | +7 |
| 5 | −3 | 15 | +2 | 25 | +7 |
| 6 | −2 | 16 | +3 | 26 | +8 |
| 7 | −2 | 17 | +3 | 27 | +8 |
| 8 | −1 | 18 | +4 | 28 | +9 |
| 9 | −1 | 19 | +4 | 29 | +9 |
| 10 | +0 | 20 | +5 | 30 | +10 |

UI rules:
- Display **modifiers** prominently (`STR +2`, `formatModifier` with explicit `+` on non-negatives including `+0`); raw scores (1–30) are edited in `AbilityGrid` inside sheets/onboarding.
- Default Armor Class: `calculateDefaultAC(dexterity) = max(0, 10 + getAttributeModifier(dexterity))` (e.g. DEX 1 → mod −5 → AC `max(0, 5) = 5` per `calculateDefaultAC` code which floors result at 0; DEX 10 → AC 10; DEX 16 → AC 13; DEX 30 → AC 20).
- **Smart auto-sync:** changing DEX updates AC automatically only while `acDirtyRef` is `false` (`PokemonSheet`: on Add `false` until user touches AC; on Edit `true` only if saved AC already differed from `10 + DEX`). Manually editing AC sets `acDirtyRef = true`. Clicking the **`Auto: 10 + DEX (n)`** chip resets `acDirtyRef` to `false` and snaps AC back to the formula. AC may be any integer ≥ 0 on save.

### 10.3 Status effects (from original campaign `Status Effects` notes)

The campaign's original effect descriptions are preserved verbatim in `STATUS_META.summary` and on the Reference Statuses cards:

| Condition | Kind | Original campaign duration flavor (table-tracked) | Campaign effect description (preserved) |
|---|---|---|---|
| **Burned** | Primary | Until healed | Takes damage at end of turn, reduced physical attack (rendered as *"Takes damage at end of turn; physical attack is reduced."*) |
| **Poisoned** | Primary | Until healed | Takes damage at end of turn. |
| **Badly Poisoned** | Primary | Until healed | Increasing damage each turn (rendered as *"Takes increasing damage each turn."*) |
| **Paralyzed** | Primary | Until healed | Reduced speed, chance to be unable to act. |
| **Frozen** | Primary | Until healed | Cannot take actions, chance to thaw each turn. |
| **Asleep** | Primary | 1–3 turns | Cannot take actions, chance to wake up. |
| **Confused** | Secondary | 1–4 turns | May hurt itself instead of attacking. Can coexist with primary conditions and Flinching. |
| **Flinching** | Secondary | End of turn | Cannot act this turn. Can coexist with primary conditions and Confused. |

Rules preserved and adapted cleanly:
- **Mutual exclusion & coexistence (preserved):** only one primary status at a time (choosing a new primary replaces the old one — invalid combinations like Burned + Frozen cannot occur); Confused and Flinching coexist with each other and with any primary condition. Clearing is explicit (tap active primary to toggle off, toggle switches off, or **Clear all conditions**).
- **Turn durations (deliberately simplified with user approval):** original turn ranges (1–3 turns, 1–4 turns, end of turn, until healed) are **tracked by the table at the table** — the app no longer stores `duration`/`turnsActive` or auto-decrements counters. This removes turn-counting bookkeeping friction while keeping the exact combat effect text visible on demand.
- **Fainting and reviving (refined to one derived source of truth):** original notes said fainting clears confusion and healing interaction was manual. In v2, fainting is purely `currentHP === 0` (`isFainted`): at 0 HP the Pokémon shows the `Fainted` badge (never `Fainted` plus `Burned` simultaneously), `normalizePokemon` clears stored primary/confusion/flinch flags at 0 HP, attacks are disabled, and healing HP above 0 revives it cleanly with a fresh condition state. At `currentHP === 0` players can revive in one tap at 50% or 100% HP from `HpSheet` or `StatusSheet`.

### 10.4 Progression, currency, and party limits (preserved homebrew parameters)

- **Party size:** maximum **6** Pokémon (`MAX_PARTY_SIZE = 6`), enforced in `addPokemon` and `restorePokemon`.
- **Level and XP:** level range **1–100** (`MIN_LEVEL` / `MAX_LEVEL` in `src/utils/xp.ts`). Medium Fast curve: total XP to reach level `L` is `L³` (`totalXpForLevel`), XP from `L` to `L+1` is `3L² + 3L + 1` (`xpForNextLevel`: L1 = 7, L2 = 19, L3 = 37 — always ≥ 7 below 100 so the level-up loop is guaranteed to terminate). Single source of truth per Pokémon is `(level, xpIntoLevel)` with `0 <= xpIntoLevel < xpForNextLevel(level)` (and `0` at level 100).
  - Gaining XP auto-levels (including multi-level gains) and emits a toast with an **Adjust stats** shortcut to open `PokemonSheet`.
  - Subtracting XP corrects mistakes **within the current level** (`xpIntoLevel` clamps to `0`; `applyExperience` does not drop levels on negative corrections).
  - Changing `level` directly in `PokemonSheet` resets `xpIntoLevel` to `0` (and warns the user in helper text).
  - **Stats do not auto-scale on level-up** — HP, AC, and ability scores change only through player/DM edits in the sheet (homebrew DM rules).
- **Pokédollars (`trainer.pokedollars`):** primary currency stored as a dedicated integer field on `Trainer` (not an inventory item, never deleted by item operations).
  - Clamped to integer `0..999,999,999` (`setPokedollars` / `normalizeTrainer`): **can reach 0** (stays `0`, never negative, never removed from trainer), no artificial low ceiling.
  - Displayed with locale thousands separators (`formatCompactNumber` — e.g. `6,400`).
  - Updated via **Spend** and **Add money** delta buttons (`MoneySheet` takes a positive whole amount ≥ 1; invalid/zero/empty amounts show inline error `"Enter an amount of at least 1."` without mutating state) — refined from the old absolute-value-only edit field so players never do mental arithmetic during shopping.

### 10.5 User-confirmed tabletop combat & economy rulings (2026-12-28)

Confirmed directly by the user when writing the `/rules` tabletop rulebook (previously unwritten table rulings):

1. **Move Bonus is a to-hit bonus:** `Move Bonus` is added to the **d20 attack roll to hit** (not extra damage). It can be negative.
2. **Attack roll & natural triggers:** Pokémon attacks roll `d20 + ability modifier + proficiency bonus + Move Bonus` against target **AC**. **Natural-roll trigger brackets** (e.g. `"Paralyze on 20"`, `"Flinch on a natural 19+"`) read the **unmodified natural d20 face**, never the modified total. Support moves may omit a damage die and use a save/effect trigger string (e.g. sample `"Sleep Powder"`: no die, Move Bonus `+3`, `"Asleep on 16+ Con save fail"`). Each use costs 1 PP hit or miss.
3. **PP recovery & Poké Centers:** PP recovers in full on a **long rest**, and additionally at a **Poké Center** — Poké Center PP restoration costs **50 Pokédollars (PD) per Pokémon** (`50 × party size`: 50 PD for 1, 200 PD for 4, 300 PD for 6).
4. **Active party size:** each Trainer has **1 active Pokémon on the battlefield** at a time (max party size 6); others are benched. Switching active Pokémon on your turn costs an **Action**; when one faints, a benched replacement can be sent out.
5. **Level-up growth:** level-ups never auto-scale HP/AC/abilities — **the DM (or campaign growth table outside the app) sets new Max HP and ability scores** per level and players record them manually.

---

## 11. Decision Log — Retirement of the Tactical Dark Theme

**Date:** 2026-12-27
**Status:** Accepted — approved by user for the Field Guide rebuild
**Supersedes:** the 2026 tactical dashboard redesign decision (dark monospace card theme and split domain docs)

### Context

The previous design was a dark "tactical" dashboard: charcoal/zinc backgrounds, bright orange (`#EE5D20`) interactive tokens, `Courier New` monospace text on cards, glassmorphic remnants, route-based editing pages plus modal/bottom-sheet duplicates, a heavy custom draggable HP bar slider, long-press gestures for attack editing, and per-Pokémon status duration counters. Over time this created concrete problems:

1. **Input friction on real tabletops:** long-press and right-click to edit PP or HP do not work reliably on touchscreens, and drag sliders make exact numeric adjustments error-prone.
2. **Structural duplication:** parallel modal (`BaseModal`) and bottom-sheet (`BottomSheet`) components, duplicate Add Pokémon modal vs sheet vs multi-route pages (`/pokemon/new`, `/pokemon/[uuid]/edit`, `/trainer`, `/dashboard`), and multiple status widgets drifted out of sync.
3. **Broken or misleading data rules:** species list fetched `limit=1000` (cutting off ~25 Gen 9 species), species autocomplete risked overwriting player stats, type chart contained three wrong matchup cells, `type` meant species name on Pokémon, XP had three overlapping fields that drifted on level-up, and a 700ms timed splash plus CSS `body` gating obscured hydration.
4. **Governance overhead:** the old `design-guardian` skill enforced a banned-words grep across docs, a mandatory 7-file documentation cascade on tiny UI tweaks, self-modifying instructions ("if you find the same doc issue twice, edit this skill"), and hardcoded user-specific macOS absolute paths in skills that broke in worktrees and on other machines. Benchmark run artifacts were also committed inside `.opencode/skills/`.

### Decision

Rebuild the application around **Trainer's Field Guide** with user approval, retiring the tactical theme and its governance model:

1. **Visual system:** warm paper/ink/surface palette, Pokédex vermilion accent reserved for interactive elements, separate semantic HP and XP color scales, Fraunces + Outfit + IBM Plex Mono via `next/font/google`, `shadow-card`/`shadow-pop`/`shadow-sheet` warm elevation, custom SVG icons and type badges. Retire dark zinc/orange tokens, `Courier New`, glassmorphism, and emoji icons.
2. **Interaction model:** two routes only (`/` Session and `/reference` Reference) with legacy URL redirects; slim sticky `TopBar` (`Session | Reference` segmented links + `SaveMenu`); all play editing in **one** responsive `Sheet` primitive with stack-aware focus/Escape/scroll-lock management and sticky header/footer around one scroll body. Replace long-press and drag sliders with explicit buttons, `−`/`+` steppers, numeric fields, and a read-only `Bar`. Make 0-PP attacks tappable into a 1-tap Restore PP sheet; keep Undo toasts for destructive/bulk mutations.
3. **Domain integrity:** `species` + `nickname` naming, `level` + `xpIntoLevel` single-source XP, 6 primary + 2 boolean secondary statuses with **no** duration timers, `isFainted` derived strictly from HP = 0 (clearing conditions at 0 HP and reviving cleanly above 0), store-enforced caps of 6 party / 4 attacks, `CON-001` species-enrichment boundary with race/dirty guards, d4/d6/d10-only homebrew dice, non-blocking PokeAPI with 7-day SWR cache (`limit=2000`), `version: 2` automatic save migration so **existing saved parties survive the rebuild**, and explicit user-triggered sample party (never auto-seeded). Item auto-"Use" effects are cut by user decision.
4. **Lightweight documentation governance:**
   - Consolidate design documentation into **`doc/design/field-guide.md`** (this file) plus **`AGENTS.md` Section 4**, with **`doc/design/mockup.html`** as a self-contained offline preview (no CDN scripts or font links) and **`doc/design/README.md`** as a short index. Delete the retired split token/card/trainer-strip/interaction/attack-edit docs, old `design_spec.md`, color-migration guide, and old tactical mockups rather than leaving stale parallel sources of truth.
   - Retire the old `design-guardian` rules: **no** banned-word grep policing across docs/specs, **no** self-modifying skill clause, and **no** 7-file doc cascade. Replace with a single two-line sync rule: *if tokens, card anatomy, or interaction rules change, update `doc/design/field-guide.md` and `AGENTS.md` Section 4.*
   - Remove committed skill benchmark `workspace/` artifacts, update `pokemon-dnd-workflow` eval prompts to current Field Guide rules, and make all skill paths repository-relative (`specs/`, `bugs/`) with consistent lowercase spec statuses (`open` | `in_progress` | `done`).

### Consequences

- **Breaking code references intentionally removed:** `BaseModal`, `BottomSheet`, `InteractiveProgress`, `ProgressBar`, old `AddPokemonModal`/`AddPokemonBottomSheet`, `StatusSelector`/`QuickStatusDropdown`/`StatusIndicator`, old `PokemonForm`, `TrainerOverview`, old `Navigation`, `ContentBlocker`, `useMediaQuery`, icon-mapper utilities, selector factory `createSelectors`, and the extra routes (`/dashboard`, `/trainer`, `/pokemon*`, `/rulebook` — redirected). New code must never import or reintroduce these names; only new paths (`src/features/session/components/PokemonCard`, shared `ui/Sheet`, etc.) exist.
- **Data fields renamed/retired:** `type` (species) → `species`, `name` (species/nickname) → `nickname` (optional), `primaryStatus`/`confusion`/`temporaryEffects` objects → `status` string + `confused`/`flinching` booleans, `experience`/`experienceToNext`/`xpSinceLevelUp` → `level` + `xpIntoLevel`. All handled in `src/store/migrate.ts` (`normalizeSaveData` / `migratePersistedState`) under `persist` key `"app-store"`, `version: 2`, so users keep their existing saves.
- **External API policy updated in `AGENTS.md` guardrails:** live PokeAPI lookups are explicitly allowed and intended (cached via `src/lib/pokeapi.ts`), replacing the earlier blanket "no external APIs" rule; vendoring offline datasets/sprite packs remains disallowed.
- **Dependency & audit posture:** legacy TypeScript Jest transform packages were removed in favor of `next/jest` SWC. Remaining `npm audit` advisories and the pinned `next@15.4.10` upgrade decision are tracked separately in [`bugs/bug-004-npm-vulnerabilities.md`](../../bugs/bug-004-npm-vulnerabilities.md).

---

## 12. Accessibility & Keyboard Checklist (Design Review)

Before shipping any UI surface, verify:

- [ ] Semantic native controls only (`<button type="button">`, `<Link>`, `<input>`/`<select>`/`<textarea>` with `<label htmlFor>` via `Field` or explicit pairing) — no `<div role="button">`, no nested `<button>` inside `<button>`.
- [ ] Every icon-only button uses `IconButton` with a non-empty `label`; decorative icons are `aria-hidden="true"` (built into `Icon` and `TypeIcon`).
- [ ] Touch targets meet table-play comfort (`h-11` = 44px for primary steppers/buttons; `h-10` = 40px minimum on full-width ghost add buttons; compact `h-9` buttons only for secondary header/footer utility actions alongside ≥40px primary actions). Meaningful text is ≥11px labels and ≥12px values with ≥4.5:1 contrast.
- [ ] Status and type chips pair `meta.bg` with `meta.text` and include a text label + dot/icon — never white-on-yellow and never color-only meaning.
- [ ] Sheets provide sticky header (`Close ${title}` accessible name) and sticky footer action, single `overflow-y-auto` body, working `Escape` (respecting `Combobox` list consumption), `Tab` focus trap, and focus restoration to the invoking control.
- [ ] Forms use inline `role="alert"` errors and move focus to the first invalid field (expanding disclosures first if needed); Save/Cancel remain enabled during network loading; no `window.alert`.
- [ ] Animations go through `.anim-*` classes covered by `prefers-reduced-motion` (or `motion-safe:` variants).
