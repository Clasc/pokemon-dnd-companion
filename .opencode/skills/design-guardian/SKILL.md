---
name: design-guardian
description: |
  Use this skill whenever making UI changes, editing components, adding new visual
  elements, choosing colors, styling cards, creating sheets/overlays, or modifying
  files under src/features/, src/components/, or src/app/. Also use when the user
  mentions design, styling, CSS, colors, layout, typography, mockup, or asks to
  review UI. Enforces the "Trainer's Field Guide" design system.
---

# Design Guardian — Trainer's Field Guide

Protects the warm light editorial **Trainer's Field Guide** design system.

## 1. Where to Look

- **Canonical spec (read first for UI work):** `doc/design/field-guide.md`
- **Offline visual preview:** `doc/design/mockup.html` (self-contained; open directly in a browser — never add CDN scripts or external font links to it)
- **Live token source:** `src/app/globals.css` (`@theme` block)
- **Operational summary:** `AGENTS.md` Section 4

## 2. Hard Rules

### Tokens & CSS
- **Tokens only from `@theme`** in `src/app/globals.css` — e.g. `bg-paper`, `bg-surface`, `bg-surface-subtle`, `bg-surface-pressed`, `text-ink`, `text-ink-muted`, `text-ink-subtle`, `border-line`, `border-line-strong`, `bg-accent`, `bg-accent-hover`, `bg-accent-soft`, `text-accent`, `text-accent-hover`, `text-hp-mid`, `text-hp-low`, `bg-hp-high-bar`, `bg-hp-mid-bar`, `bg-hp-low-bar`, `bg-hp-fainted`, `text-xp`, `bg-xp-bar`, `bg-xp-soft`, and `shadow-card` / `shadow-pop` / `shadow-sheet`.
- **No hardcoded hex** in `className` (`bg-[#...]`, `text-[#...]`, `border-[#...]`) or inline style color strings.
  - **Only exception:** dynamic semantic map values applied via inline `style` objects — `TYPE_META` (`meta.bg`, `meta.text`), `STATUS_META` (`meta.bg`, `meta.text`, `meta.dot`), and `hpRingHex(tier)` from `src/utils/hp.ts`.
- **Opacity modifiers are native:** `bg-accent/10`, `bg-surface-subtle/60`, `border-hp-low/45` work out of the box because tokens live in `@theme`. Prefer these over ad-hoc hex.
- **Never redefine core Tailwind spacing/sizing utilities**, never add `@utility` overrides of built-in utilities, and never add a `tailwind.config.*` file.
- Need a new reusable tint? Add a `--color-*` entry to `@theme` and document it in `field-guide.md` instead of repeating literal hex.

### Typography
- `font-display` (Fraunces) for headings, Pokémon names, trainer name, and monograms; `font-sans` (Outfit, body default) for body/UI.
- `tabular` for numbers that change (HP, PP, XP, money, modifiers, percentages) — adds IBM Plex Mono + `tabular-nums` so digits don't jitter.
- **Never** `Courier New`, never literal `"Inter"`, and never shrink inputs below `16px` on mobile (iOS focus zoom guard in `globals.css`).
- **Minimum type sizes:** no `text-[9px]` or `text-[10px]` for meaningful information — minimum **11px** for micro labels/badges and **12–14px** for values/copy.

### Accent vs Semantic Color
- `accent` (`#D92D20` Pokédex vermilion) is **interactive emphasis only** (primary buttons, active nav/section pills, focus rings, 0-PP `Restore` hint). Never use `bg-accent` for HP bars.
- **HP tiers come from one function only:** `getHpTier(currentHP, maxHP)` in `src/utils/hp.ts`, paired with `hpBarClass(tier)` and `hpTextClass(tier)`:
  - `>50%` → high (green) · `25–50%` → mid (amber — **25% is mid**) · `>0` and `<25%` → low (red + `border-hp-low/45` card border) · `0` → fainted.
  - Never introduce 60/30 or other thresholds, and never show a "Critical" status chip for low HP.
- XP uses the blue tokens (`text-xp`, `bg-xp-bar`, `bg-xp-soft`).

### Types, Statuses & Fainted
- **Type badges:** `<TypeBadge>` / `<TypeIcon>` from `@/components/shared/TypeBadge` backed by `TYPE_META` — custom inline SVG icons. **No emoji type icons** and no icon-mapper modules.
- **Status chips:** `STATUS_META` in `src/data/statuses.ts` — colored dot + tinted `bg` + dark `text`. Only these conditions exist:
  - Primary `status` (mutually exclusive): `burned`, `poisoned`, `badly-poisoned`, `paralyzed`, `frozen`, `asleep`.
  - Secondary booleans (independent toggles): `confused` and `flinching`.
- **Forbidden status labels:** never `"Ready"`, `"Healthy"`, `"Critical"`, or `"OK"`. No `duration`/`turnsActive` counters (turn durations are tracked verbally at the table). Idle card placeholder is the dashed `+ Status` chip — an affordance, not a condition.
- **Fainted is derived, never stored:** `isFainted(pokemon)` (`currentHP === 0` via `src/utils/pokemon.ts`). Never store `fainted` in `status`. At 0 HP `normalizePokemon` clears `status`/`confused`/`flinching`, `PokemonCard` shows only the stone `Fainted` pill with grayscale sprite and dimmed/disabled main attack buttons, and healing above 0 revives cleanly.

### Interaction & Layout
- **Sheet only for play editing:** use `<Sheet open onClose title subtitle? footer? size?>` from `@/components/shared/ui/Sheet`. Never hand-roll portals/Escape/body-scroll locks, never split into separate modal vs bottom-sheet components, never use `useMediaQuery` for sheet-vs-modal layout, and never navigate to another route to edit during a session.
  - One `overflow-y-auto` body, sticky header with `Close ${title}` button, sticky `footer` for primary actions. Forms live in body as `<form id={formId} noValidate>` with `<Button type="submit" form={formId}>` in `footer`. Render stacked child sheets as siblings of `<form>`.
- **Bar is read-only:** `<Bar>` (`ui/Bar`) is a pure `role="progressbar"`. HP changes happen via `−`/`+` buttons and numeric inputs — never drag sliders.
- **Attacks:** 2×2 grid of occupied moves + at most ONE `+ Add attack` ghost button (hidden at 4). Each tile = two **sibling** buttons (main PP button + edit sliders button) inside a wrapper `div`. Tap spends 1 PP when `currentPp > 0` and not fainted; at 0 PP tap opens `AttackSheet` (with **Restore PP to max**); main PP button is disabled when fainted while edit stays available. Editing never refills PP.
- **Combobox for suggestion inputs:** species/move/item search uses `<Combobox>` inside `<Field>` from `@/components/shared/ui/Field` — keyboard accessible (`role="combobox"`/`listbox`/`option`), free-text names allowed, and Save/Cancel **never** disabled by network/loading state. Inline errors use `role="alert"` — never `window.alert`.
- **Chrome:** sticky `TopBar` only (`Session | Reference | Rules` links in one `<nav>` + `SaveMenu`, responsive CSS layout with no horizontal overflow down to 320px) — no sidebar, no bottom tab bar. Cards keep the fixed 6-section vertical anatomy in `field-guide.md` §5.3.

## 3. Accessibility & Contrast (WCAG AA ≥4.5:1)

- Use native `<button type="button">` / `<Link>` — never `<div role="button">` and **never nest `<button>` inside `<button>`**. Every input has a `<label htmlFor>` (via `Field`) or clear `aria-label`. `IconButton` requires `label` (sets `aria-label`).
- Keep touch targets ≥40–44px for primary actions (`Button`/`IconButton` `size="md"` = 44px) and honor `prefers-reduced-motion` (new animations go in the reduced-motion block in `globals.css` or `motion-safe:`).

Verified token pairs on Field Guide surfaces:

| Foreground | Background | Contrast | Verdict |
|---|---|---|---|
| `#FFFFFF` white | `#D92D20` `bg-accent` | **4.83:1** | **OK (AA)** — primary buttons/active pills |
| `#FFFFFF` white | `#B42318` `bg-accent-hover` | **6.57:1** | OK |
| `#B42318` `text-accent-hover` | `#FCE9E6` `bg-accent-soft` | **5.62:1** | OK |
| `#5F574C` `text-ink-muted` | `#FFFDF9` `bg-surface` / `#F5F1E8` `bg-paper` | **7.00:1 / 6.31:1** | OK |
| `#6E655A` `text-ink-subtle` | `#FFFDF9` `bg-surface` / `#F5F1E8` `bg-paper` | **5.63:1 / 5.07:1** | OK |
| `meta.text` from `TYPE_META` / `STATUS_META` | matching `meta.bg` | **≥5.0:1** (types ≥5.0:1, statuses 5.40–8.54:1) | **Always pair this way** |

- **White text on yellow or light type/status backgrounds is FORBIDDEN** — e.g. white on Electric `#FBF3D0`, Paralyzed `#FBF3D0`, Confused `#FBF0DC`, or any pale pill tint. Use the map's `text` color instead.

## 4. Doc Sync

If tokens, card anatomy, or interaction rules change, update `doc/design/field-guide.md` and `AGENTS.md` Section 4.
