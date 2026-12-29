# Field Guide — Pokémon D&D Companion

A warm, local-first tabletop ledger for playing **Pokémon + Dungeons & Dragons** at the same table. Built for players (not DMs): track your Trainer, a party of up to 6 Pokémon, HP, PP, XP, Armor Class, status conditions, Pokédollars, and your Bag — with fast dual-type matchup and rules lookups one tap away.

Your party backs up privately to **your Google account** in the cloud (Firebase Authentication + Cloud Firestore), with an instant local mirror while you're signed in so table Wi-Fi drops never interrupt play. Sign in once and continue on any phone, tablet, or laptop.

---

## Why Trainer's Field Guide?

The interface is designed like a well-made field journal: warm paper, crisp ink text, editorial serif headings, and monospace numbers that never jitter while you tap. Instead of juggling pages during combat, you stay on **Session** and adjust stats in quick sheets — or tap once right on the card.

## Features

- **Trainer cover strip** — Monogram avatar, name, class & level, party **portrait pips** ringed by HP tier color (tap a pip to jump to and highlight that card), three big tap targets for **HP**, **Pokédollars**, and **Bag**, and your six D&D ability modifiers (`STR`–`CHA`) at a glance.
- **Party cards built for 1-tap play** — Cards lay out cleanly at 1 column on phones, 2 on tablets/small laptops, and 3 on wide screens:
  - Inline **`−` / `+` HP steppers** for ±1 HP without opening anything, plus a tappable HP readout for chunk damage/healing or exact values.
  - Full-width **XP bar button** (`n³` Medium Fast curve) with automatic level-ups up to Lv 100 and an **Adjust stats** toast shortcut.
  - One generous **status button** with color-coded condition chips.
  - Read-only **AC + six ability modifiers** row.
  - **2×2 attack grid** of your actual moves — tap an attack to spend 1 PP, or open its sheet from the sliders button. At most one dashed `+ Add attack` slot appears (no grid of empty boxes).
- **Smart homebrew attacks & PP** — Each move tracks PP, Action vs Bonus Action cost, **Move Bonus** (can be negative), homebrew damage dice (**d4, d6, or d10**), a **special effect on d20** reminder (e.g. *Flinch on 19+*), and a short note. Adding an attack shows that species' **learnable moves first** in suggestions (from cached live PokéAPI), while any move or custom name is still searchable. At **0 PP**, tapping the move opens its Attack sheet with a 1-tap **Restore PP to max** button rather than leaving you with a dead button. Editing fields never refills PP. A Party-level **Restore PP** button refills the whole party with **Undo**.
- **Statuses that behave like your table** — Six mutually exclusive primary conditions (*Burned, Poisoned, Badly Poisoned, Paralyzed, Frozen, Asleep*) plus independent **Confused** and **Flinching** toggles. No naggy turn timers. **Fainted** is simply 0 HP: reaching 0 clears conditions, and healing above 0 revives cleanly (with one-tap 50% or full revive buttons in the HP sheet).
- **Homebrew-friendly Pokémon sheets** — Search species, moves, and items from PokéAPI or **type your own custom names** anytime. Species lookup only fills species name, types, and sprite — it never overwrites your HP, abilities, level, AC, or attacks. New Pokémon start at full HP, AC defaults to `10 + DEX` (auto-synced until you override it), and Edit mode includes a live moves manager with reorder and remove-with-Undo.
- **Bag & Pokédollars without mental math** — Items stack automatically by name with `−`/`+` steppers and remove-with-Undo, plus optional reminder notes. Pokédollars uses **Spend** / **Add money** delta buttons with Undo so you never do subtraction in your head.
- **Reference page (`/reference`)**
  - **Type Matchups:** Defending (1–2 types → `4×`, `2×`, `½×`, `¼×`, `0×`, `1×`) and Attacking (1 type → `2×`, `½×`, `0×`, `1×`), grouped with `1×` neutral clutter hidden by default.
  - **Statuses:** Homebrew campaign reminders in plain language.
  - **Abilities & AC:** Score → modifier and AC calculator plus the full 1–30 score table.
  - **Level & XP:** D&D proficiency bonus tiers and the Medium Fast `n³` XP table.
- **Save safety & Undo** — Automatic local saves, JSON export/import with strict validation and a preview confirm sheet, an optional sample party to explore with, Undo toasts on removals and bulk changes, and automatic migration that keeps older saved parties working.

## Quick Start

**Prerequisites:** Node.js (`.nvmrc` pins `v24.6.0`; Node 26 also works) and npm.

```bash
# Install exact locked dependencies
npm ci

# Start the dev server (Turbopack)
npm run dev
```

Open **http://localhost:3000**:
- `/` — **Session** (create your Trainer, or click *Explore with a sample party* to try every flow immediately)
- `/reference` — **Reference** (type matchups, status summaries, ability/AC calculator, XP & proficiency tables)
- `/rules` — **Rules** (step-by-step homebrew guide explaining how to play the house rules at the table and in the app)

For a production build:

```bash
npm run build
npm start
```

## Google Login & Cloud Saves Setup

Google login is **required** — every player signs in with their Google account and gets **one private cloud save** (their `saves/{uid}` document in Cloud Firestore). Each player's save is protected by Firestore Security Rules and is never readable by other users.

### 1. Create a Firebase project (free Spark plan is plenty)
1. Open [console.firebase.google.com](https://console.firebase.google.com/) → **Add project** (accept Firebase defaults; Analytics optional/not needed).
2. In the left menu open **Build → Authentication → Get started** → **Sign-in method** tab → enable **Google** provider (pick a support email — Google manages the OAuth consent client automatically, no manual OAuth client secret needed) → **Save**.
3. Open **Project Overview → Add app (or ⚙️ → Project settings → Your apps) → Web app (`</>`)**. Register an app nickname (e.g. `field-guide-web`). Copy the four public config values into your local `.env.local` (gitignored):
   ```bash
   cp .env.local.example .env.local
   # Fill in NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
   # NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_APP_ID in .env.local
   ```
   (Firebase web config values are **public identifiers, not secrets** — security is enforced by Authentication and Firestore Security Rules.)

### 2. Enable Cloud Firestore & publish Security Rules
1. In Firebase Console go to **Build → Firestore Database → Create database** → choose a region close to your players (production mode is fine because we deploy our own rules next) → **Enable**.
2. Publish the rules in `firestore.rules` — either:
   - **Easiest (Console):** open **Firestore Database → Rules**, delete existing rules, paste the contents of [`firestore.rules`](./firestore.rules) from this repo, and click **Publish**.
   - **Or via CLI:** run `npx firebase-tools login` once, then `npx firebase-tools use --add` (pick your project ID) and `npx firebase-tools deploy --only firestore:rules`.
3. Confirm **Rules Playground** blocks unauthenticated reads: `saves/{uid}` allows only `request.auth.uid == userId`, and everything else is denied by default.

### 3. Add Authorized Domains (so Google login is allowed)
In Firebase Console → **Authentication → Settings → Authorized domains**:
- `localhost` is enabled by default.
- Add your **Vercel production domain** (e.g. `pokemon-dnd-companion.vercel.app`) — and any custom domain.
- If testing on a phone over LAN (`http://192.168.x.x:3100`), also add that LAN IP (`192.168.178.39`); otherwise test Google sign-in on `http://localhost:3100` or the Vercel URL (Firebase Google popup requires an authorized origin hostname).

### 4. Connect to Vercel
In your Vercel project → **Settings → Environment Variables**, add the **same 4 variables** from `.env.local`:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

Add them to **Production** **and** **Preview** environments. Then **redeploy** your latest commit (Next.js inlines `NEXT_PUBLIC_*` variables at build time, so an existing deployment won't pick them up until redeployed).

> ⚠️ **Do not merge to `main` before Production Firebase env vars are set on Vercel.** Google login is mandatory — a production build without these variables intentionally shows a setup-required screen instead of anonymous local storage.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start Next.js dev server with Turbopack |
| `npm run build` | Build for production |
| `npm start` | Serve the production build |
| `npm run typecheck` | Run `tsc --noEmit` (strict TypeScript check) |
| `npm run lint` | Run ESLint (`eslint .` with flat config) |
| `npm test` | Run the Jest test suite |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run test:coverage` | Run Jest with coverage report |

## Routes

| Route | Entry point | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` → `src/features/session/SessionScreen.tsx` | Session ledger — trainer, party cards, bag, money, and all play sheets |
| `/reference` | `src/app/reference/page.tsx` → `src/features/reference/ReferenceScreen.tsx` | Fast lookup reference (supports `#types`, `#statuses`, `#abilities`, `#xp` hash links) |
| `/rules` | `src/app/rules/page.tsx` → `src/features/rules/RulesScreen.tsx` | Guided homebrew rulebook — teaches how to play the house rules step by step |

Old URLs still work and redirect automatically (configured in `next.config.ts`): `/dashboard`, `/trainer`, `/pokemon`, and `/pokemon/*` redirect to `/`, and `/rulebook` redirects to `/rules`.

## Everyday Table Flows

- **Deal or heal HP quickly:** tap `−` or `+` on a Pokémon card for single points at a time, or tap the `current/max` number to open the HP sheet with `−25 / −10 / −5 / −1` damage and `+1 / +5 / +10 / +25` healing presets, a **Full heal** button, and a **Set exact HP** field. Trainer HP works the same way from the Trainer strip's HP cell.
- **Revive a fainted Pokémon:** when HP reaches `0`, its sprite turns grayscale and it shows a **Fainted** chip. Tap the HP number (or `+`) to open HP controls and choose **Revive at 50% HP**, **Full revive**, or set an exact HP value — it returns to battle immediately with cleared conditions.
- **Run attacks and manage PP:** tap a move's main area to spend 1 PP. Tap the sliders icon on the right of a tile (or its move row in Edit Pokémon) to edit dice, Move Bonus, action cost, or notes without touching PP. Tap a `0/15` move with the red **Restore** label to open its Attack sheet and hit **Restore PP to max**.
- **End-of-session or restock resets:** tap **Restore PP** in the Party header to refill everyone's PP at once (an **Undo** button appears in the confirmation toast if you tapped by mistake).
- **Apply conditions:** tap the `+ Status` or condition chip row on any card. Pick one primary condition (tap again to clear it) and toggle **Confused** or **Flinching** independently. The active primary condition's homebrew reminder appears right below the buttons.
- **Spend XP and level up:** tap a card's XP bar row, pick a quick amount (`+10`, `+25`, `+50`, `+100`) or enter a custom value and choose **+ Add XP** or **− Subtract XP** to correct mistakes within the current level. Crossing a level threshold shows a toast with **Adjust stats** so you can update HP and ability scores according to your DM's rules.
- **Buy gear and track money:** tap the **Bag** cell → **Add item** to add items (duplicates merge by name) and adjust quantities with `−`/`+`. Tap **Pokédollars** to type an amount with quick chips (`100`, `500`, `1,000`, `5,000`) and press **Spend** or **Add money** — balance never drops below 0, and Undo restores your previous total.
- **Edit stats or reorder a moveset:** tap a Pokémon's name/header to open its profile sheet. Use the up/down arrows in the Moves list to reorder attacks, adjust ability scores (AC follows DEX until you override it with the **Auto: 10 + DEX** chip), or remove the Pokémon from your party — removal also comes with an immediate **Undo** toast.

### Keyboard & Touch Friendly

- All overlays use shared accessible `Sheet` dialogs with focus trapping, focus restoration when closed, and a single scrollable body between sticky header and footer.
- Press `Esc` to close the topmost sheet (if a suggestion list is open, `Esc` closes just the suggestion list first). Press `Tab` / `Shift+Tab` to cycle within the sheet.
- Species, move, and item search boxes support `ArrowUp` / `ArrowDown` / `Home` / `End` to highlight options and `Enter` to select — or to submit the form directly if nothing is highlighted.
- Touch targets are generously sized for table play, focus rings stay visible for keyboard users, and all animations respect `prefers-reduced-motion`.

## How Your Data Is Stored & Backed Up

- **Cloud save (source of truth):** after Google sign-in, your `{ trainer, pokemonTeam, activePokemonId? }` save syncs to Cloud Firestore at `saves/{yourUid}` (schema version 2, debounced 600ms on edits, real-time updates from other devices via `onSnapshot`). Normalized via `normalizeSaveData` on every read and write.
- **Local offline mirror (while signed in):** Zustand persists the active session under `app-store` and mirrors it to `cloud-mirror:{uid}` so offline taps work instantly. Signing out deletes both `cloud-mirror:{uid}` and `app-store` and resets store state — a second account on the same browser never sees the first account's data. Firestore itself uses an **in-memory-only cache** (no IndexedDB persistence across users).
- **First-login local import:** if your Google account has no cloud save yet and this browser has an existing non-empty `app-store` save, a confirm sheet offers **Import local save** or **Start fresh** (never silently overwrites either).
- **Automatic migration from older saves:** when you open an older save (unversioned/legacy schema), `src/store/migrate.ts` upgrades it on load — converting string levels to numbers, legacy species/nickname fields to `species` + `nickname`, legacy status objects to clean `status`/`confused`/`flinching` flags, old XP fields to `xpIntoLevel`, compacting attack lists, and defaulting missing Pokédollars to `0`. **Your existing party is preserved.**
- **Browser scope:** saves belong to the specific browser profile and origin on that device. Clearing site data or switching browsers/devices starts fresh unless you export a backup first.
- **Cache vs save:** PokéAPI suggestion caches live under separate `pokeapi-cache:v1:*` keys and can be cleared freely by the browser without affecting your `app-store` save (and vice versa).
- **JSON backups (top-right `⋯` menu — *Save and data options*):**
  - **Export save (.json)** downloads `pokemon-field-guide-YYYY-MM-DD.json` with envelope `{ app: "pokemon-dnd-companion", schemaVersion: 2, exportedAt, data }`. Keep snapshots or move between devices/browsers.
  - **Import save…** validates the file **before** touching your current party, shows a preview summary sheet, and only replaces data when you confirm. (Raw Zustand storage JSON is also accepted.)
  - **Load sample party** loads a ready-made trainer and 4 Pokémon in distinct states (after confirmation) so you can try HP, 0 PP, status, and fainted flows.
  - **Reset all data** clears trainer, party, bag, and money after a confirmation sheet (cannot be undone — export first).

## External Data, Sprites & Offline Notes

- **PokéAPI lookups are cached for 7 days:** species, move, and item name lists and detail lookups go to live [PokéAPI](https://pokeapi.co) and are cached in memory and `localStorage` (`pokeapi-cache:v1:*`) with a 7-day TTL using stale-while-revalidate. After the first fetch, searches are instant and require **zero network**; stale entries show cached results immediately while refreshing in the background; and when you are offline, cached lists and previously cached sprites/details keep working. The species list fetches `limit=2000`, covering all ~1,025 species.
- **You are never blocked by the network:** Save and Cancel buttons are never disabled by loading or network failures, and you can always type custom free-text names for homebrew species, moves, and items — even completely offline. Turn durations are tracked at your table, not fetched or timed by the app.
- **Sprites:** tiny pixel sprites (~3 KB each) load directly from GitHub (`raw.githubusercontent.com/PokeAPI/sprites`) as plain `<img>` elements with crisp pixel rendering (`image-rendering: pixelated`) — not through Next's image optimizer. If a sprite isn't cached or GitHub is unreachable, the card shows a clean **type-emblem SVG badge** on the Pokémon's type color instead.
- **What is intentionally not included:** no dice roller, no bundled offline Pokémon database, no automatic item effects, no status turn timers, no cloud sync.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js `15.5.31` (App Router, Turbopack dev) |
| UI library | React `19.1.0` |
| Language | TypeScript `5.9.2` (`strict`) |
| State & persistence | Zustand `5.0.7` (in-memory state) + Cloud Firestore cloud save & per-user localStorage offline mirror |
| Auth | Firebase Authentication `13.5.1` (Google provider) |
| Styling | Tailwind CSS `4.1.9` (CSS-first `@theme` tokens in `src/app/globals.css`) |
| Fonts | Fraunces (display), Outfit (UI), IBM Plex Mono (tabular numbers) via `next/font/google` |
| Testing | Jest `30` (`next/jest` SWC) + Testing Library + `user-event` + `jest-dom` |
| Linting | ESLint `9` flat config (`eslint.config.mjs`) |

## Project Structure

```
.
├── AGENTS.md                 # Agent operational guide (stack, tokens, store, testing, guardrails)
├── README.md                 # This overview
├── doc/design/               # Field Guide design spec (field-guide.md), offline HTML mockup, index
├── specs/                    # Living feature specs (plan-<name>.md)
├── bugs/                     # Tracked bugs (bug-<number>-<title>.md)
├── next.config.ts            # Legacy route redirects
├── postcss.config.mjs        # @tailwindcss/postcss
├── eslint.config.mjs         # ESLint 9 flat config
├── jest.config.js            # Jest via next/jest (SWC) + jsdom
├── jest.setup.ts             # jest-dom, real localStorage reset, deterministic UUID, store reset
├── tsconfig.json             # TypeScript strict config + "@/*" alias
└── src/
    ├── app/                  # /, /reference, and /rules pages, layout (fonts, TopBar, ToastProvider), globals.css
    ├── components/
    │   ├── layout/           # TopBar, SaveMenu
    │   └── shared/           # Icon, TypeBadge/TypeIcon, Toast, and ui/ primitives:
    │                         #   Sheet, Combobox, Button, IconButton, Field, Bar, Sprite
    ├── features/
    │   ├── session/          # SessionScreen, PokemonCard, TrainerStrip, Onboarding
    │   ├── sheets/           # HpSheet, XpSheet, StatusSheet, AttackSheet, PokemonSheet,
    │   │                     #   TrainerSheet, MoneySheet, BagSheet (+ barrel index.ts)
    │   └── reference/        # ReferenceScreen
    ├── store/                # useAppStore, v2 migration helpers, useHasHydrated
    ├── lib/                  # pokeapi.ts (SWR cache), useResourceList.ts, backup.ts (save import/export)
    ├── data/                 # TYPE_META, STATUS_META, verified type chart, sample save
    ├── types/                # Pokemon, Attack, Trainer, AbilityScores, SaveData types
    ├── utils/                # hp, xp, pokemon, trainer, attributes, typeEffectiveness, validation, number
    └── fixtures/             # Deterministic test factories (makePokemon, makeAttack, makeTrainer)
```

## Testing

```bash
npm test                # full suite
npm run test:coverage   # coverage report
```

Testing philosophy (details in `AGENTS.md` Section 7):
- **Real store, never mocked:** tests seed and assert against the actual `useAppStore` and real jsdom `localStorage`. `jest.setup.ts` resets the store and storage between tests and provides deterministic `crypto.randomUUID` values.
- **User-centric assertions:** query by accessible role and text first (`getByRole`, `getByText`), interact with `user-event`, and assert visible outcomes and store state. No snapshot tests.
- **Deterministic fixtures & isolation:** use `makePokemon` / `makeAttack` / `makeTrainer` from `src/fixtures`, wrap toast-using components in `<ToastProvider>`, and call `clearPokeapiCache()` when mocking `fetch` for autocomplete tests.

For contributor rules and conventions, see [`AGENTS.md`](./AGENTS.md) and the canonical design spec in [`doc/design/field-guide.md`](./doc/design/field-guide.md). To preview the visual design without running the app, open [`doc/design/mockup.html`](./doc/design/mockup.html) directly in your browser — it works completely offline.

---

## Disclaimer & Usage

This is a **non-commercial, unofficial fan tool** made for personal tabletop sessions. **PokéAPI** is a community project. **Pokémon** and all related names, characters, and trademarks are property of **Nintendo, Creatures Inc., and The Pokémon Company**. **Dungeons & Dragons** is a trademark of **Wizards of the Coast**. This project is not affiliated with, endorsed by, or sponsored by Nintendo, Creatures Inc., The Pokémon Company, or Wizards of the Coast.
