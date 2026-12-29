# Bug: npm audit reports remaining vulnerabilities after dependency cleanup

**Status:** Open
**Created:** 2026-12-27
**Fixed:**
**Severity:** High

## Description

> **Update 2026-12-29 (Next security bump for public Vercel + Google login):** `next` and `eslint-config-next` were upgraded from `15.4.10` to exact `15.5.31` (with user approval for cloud auth) and `sharp` resolved to patched `0.35.x`. Measured with read-only `npm audit --json`:
> - **`npm audit --omit=dev` (production):** now **2 vulnerabilities** — **0 critical, 1 high, 1 moderate** (down from 3 / 1 critical, 2 high). Remaining production flags: `postcss@8.4.31` nested inside `node_modules/next/node_modules/postcss` (high — build-time CSS sourceMapping advisories, not shipped to browser runtime) and `next` aggregate (moderate) marked by npm as resolvable only via Next `16.x` (`isSemVerMajor: true`). `sharp` production high advisories are resolved. All 225 pre-auth tests and production build verified green on `15.5.31`.
> - **`npm audit` (all deps including dev):** now **17 vulnerabilities** — **0 critical, 6 high, 11 moderate** (down from 26 / 1 critical, 7 high, 18 moderate).
>
> Status stays `Open` for the remaining Next-16-only nested `postcss` advisory and dev-only `jest`/`parse5`/`glob`/`tar` advisories below. The original 2026-12-27 figures are kept in **Notes** for history.

Original 2026-12-27 baseline (before the 15.5.31 bump):
- **`npm audit` (all dependencies):** **26 vulnerabilities** — **1 critical, 7 high, 18 moderate, 0 low, 0 info**.
- **`npm audit --omit=dev` (production only):** **3 vulnerabilities** — **1 critical, 2 high**.

All figures below were measured by running read-only `npm audit --json` and `npm audit --omit=dev --json` in the `feature-field-guide-rebuild` worktree on **2026-12-27** (with installed `node_modules` present). Numbers will change as npm's advisory database or lockfile changes.

### Production dependency advisories (`npm audit --omit=dev` → 3 total)

| Package | Installed version & location | Audit severity | Why flagged | npm `fixAvailable` |
|---|---|---|---|---|
| `next` (direct dependency, exact pin `"15.4.10"` in `package.json`) | `15.4.10` (`node_modules/next`) | **critical** (aggregate) | Aggregate range `<=16.3.0-preview.10` spans many Next.js advisories published after 15.4.10, including critical-severity entries in the current feed (unauthenticated RCE on Windows-hosted servers, Image Optimization RCE with AVIF/SVG in specific conditions), plus numerous high/moderate DoS (Server Components, image optimizer, Server Actions), SSRF, middleware/proxy bypass, and cache-poisoning advisories — and depends on vulnerable `postcss` and `sharp` | `{ name: "next", version: "15.5.31", isSemVerMajor: false }` — requires bumping `next` **beyond the pinned `15.4.10`** |
| `postcss` (transitive under `next`) | `8.4.31` at `node_modules/next/node_modules/postcss` | **high** | Range `<=8.5.22`: PostCSS XSS via unescaped `</style>` in CSS stringify output (moderate), plus `sourceMappingURL` arbitrary file / `.map` disclosure and path traversal advisories (high) | Same: tied to upgrading `next` to `15.5.31` per audit output. (Root-level `postcss@8.5.35` is **not** flagged — only Next's nested `8.4.31`.) |
| `sharp` (transitive / optional dep of `next`) | `0.34.5` (`node_modules/sharp`) | **high** | Range `<=0.35.5-rc.1`: inherited libvips vulnerabilities (`CVE-2026-33327`, `CVE-2026-33328`, `CVE-2026-35590`, `CVE-2026-35591`), libheif advisories (`GHSA-g89c-p67h-r497`, `GHSA-2jg2-4ch7-h545`), and librsvg vulnerability (`CVE-2026-96889`) | Same: `fixAvailable` points to `next@15.5.31` (bundled `sharp` bump) |

### Development / test-only advisories (26 − 3 = 23 packages — 18 moderate, 5 high)

None of these packages ship in the browser bundle or run for end users at play time:

1. **Jest 30 tree (`jest@30.5.2` and `jest-environment-jsdom` — direct devDependencies) — 18 moderate packages:**
   - Flagged packages: `@jest/core`, `@jest/expect`, `@jest/globals` (transitive only), `@jest/reporters`, `@jest/transform`, `babel-jest`, `babel-plugin-istanbul`, `glob`, `jest`, `jest-circus`, `jest-cli`, `jest-config`, `jest-resolve-dependencies`, `jest-runner`, `jest-runtime`, `jest-snapshot`, `minimatch`, `test-exclude`.
   - Root causes in the audit:
     - `glob` (advisory range `9.0.0 - 14.0.5`, installed `13.0.7` — moderate): AbortSignal cancellation bypass allowing post-timeout filesystem traversal and `ignore` patterns lacking the `braceExpandMax` limit; plus depends on vulnerable `minimatch`.
     - `minimatch` (advisory range `7.0.0 - 11.0.7` — moderate): denial of service via globparts amplification and `minimatch.escape()` output mismatch.
     - The remaining `@jest/*`, `jest-*`, `babel-jest`, `babel-plugin-istanbul`, and `test-exclude` entries are moderate because npm marks packages that depend on vulnerable versions of `glob` / `minimatch` / `@jest/transform` as affected.
2. **jsdom HTML parser / environment chain — 4 high entries:**
   - `jest-environment-jsdom` (direct devDependency, high aggregate via `jsdom`/`parse5` and `@types/jsdom`).
   - `jsdom` (installed `26.1.0`, vulnerable advisory range `20.0.0 - 27.0.0`, high because it depends on vulnerable `parse5`).
   - `parse5` (range `7.0.0 - 8.1.0` — high: denial of service through incorrect low-surrogate pairing).
   - `@types/jsdom` (range `20.0.0 - 28.0.1` — high because it depends on vulnerable `parse5`).
   - Note: `ws` (`8.23.4`) is also present in the dev tree via `jsdom`, but `ws` is **not** currently flagged by `npm audit` (already patched). Earlier notes suggesting `ws` was among active advisories did not match this audit run.
3. **`tar` build-tool dependency — 1 high package:**
   - `tar` installed version `7.5.24` (advisory range `<=8.0.1`, **high** — numerous node-tar path/symlink containment bypass, PAX header parsing, and archive-extraction DoS advisories).
   - Dependency chain (from `npm explain tar`): `tar@7.5.24` ← `@tailwindcss/oxide@4.1.9` ← `@tailwindcss/postcss@4.1.9` ← root `devDependencies`. It is part of Tailwind CSS v4's local build/install tooling, not Next.js runtime code or client bundles.

## Steps to Reproduce (read-only)

With dependencies installed in the repository/worktree root:

```bash
# Full audit (dev + prod)
npm audit --json

# Production-only audit
npm audit --omit=dev --json

# Human-readable summary (prints exact total and fix hints)
npm audit
```

To print just the counts from JSON without touching files:

```bash
npm audit --json > /tmp/audit-all.json 2>/dev/null; \
npm audit --omit=dev --json > /tmp/audit-prod.json 2>/dev/null; \
node -e 'const a=require("/tmp/audit-all.json"), p=require("/tmp/audit-prod.json"); console.log("all:", a.metadata.vulnerabilities, "prod:", p.metadata.vulnerabilities)'
```

## Expected Behavior

Ideally `npm audit` (and `npm audit --omit=dev`) reports **0 vulnerabilities**, or any remaining advisories are explicitly reviewed, risk-accepted, and documented without destabilizing pinned dependencies.

## Actual Behavior

- `npm audit` reports **26 vulnerabilities (18 moderate, 7 high, 1 critical)**.
- `npm audit --omit=dev` reports **3 vulnerabilities (2 high, 1 critical)** rooted in pinned `next@15.4.10` (`next`, nested `postcss@8.4.31`, `sharp@0.34.5`).
- Running `npm audit` prints the generic recommendation `To address all issues, run: npm audit fix --force`, which is **unsafe to run blindly here** (see Warnings below).

## Context: Rebuild Cleanup Already Performed

- Removed **`ts-jest`** and **`ts-node`** from `package.json` (`dependencies`/`devDependencies`), along with the direct `@jest/globals` devDependency, and switched Jest to the `next/jest` (SWC) transform in `jest.config.js`. `handlebars` no longer appears in `package-lock.json` (`0` matches), eliminating the old `ts-jest`/handlebars/`glob@7` chain. (`ts-node` remains only as an optional peer-dependency metadata entry of `@jest/core` in `package-lock.json`, not as an installed root dependency.)
- Non-breaking **`npm audit fix`** was run during the rebuild dependency cleanup to refresh transitive lockfile versions within declared semver ranges (reducing the old advisory set to the current counts above).

## Warnings — Do NOT Run These Blindly

- **Never run `npm audit fix --force` without explicit user approval.**
  - For the production tree, npm only offers `next@15.5.31` (`isSemVerMajor: false`), which does **not** satisfy the exact pinned version `"next": "15.4.10"` in `package.json`. `npm audit fix --force` bypasses that pin, rewriting `package.json` (and potentially other packages) to a Next version that has not been tested against this app's App Router, redirect, `next/font`, and SWC/Jest setup.
- **Review `package-lock.json` diffs before running even non-force `npm audit fix`.**
  - Audit JSON marks the Jest/`glob`/`minimatch`/`tar` entries with `fixAvailable: true` (`fix available via npm audit fix`).
  - However, a read-only `npm audit fix --dry-run` on 2026-12-27 produced a proposed package plan that **downgraded** `test-exclude` (`7.0.2 → 6.0.0`) and `glob` (`10.5.0 → 7.2.3`) in nested Jest coverage paths — reintroducing deprecated `inflight@1.0.6` and old `glob@7`! Dry-run metadata alone did not reduce the advisory count (`total: 26` remained in the dry-run summary).
  - Always run `npm audit fix --dry-run` first and inspect the proposed `add`/`change`/`remove` lines before applying anything.

## Exposure & Mitigations (Current Risk Assessment)

Why `Severity` is recorded as High in tracking (active critical/high advisories exist) while **acceptable-risk for current local-only play** until the user decides on a Next bump:

1. **Local-first, single-user app — most Next server surfaces are not exposed in normal play:**
   - No API route handlers (`src/app` contains only `page.tsx`, `reference/page.tsx`, `layout.tsx`, and `globals.css`), no Server Actions, no middleware/proxy files, no auth/cookie sessions, and no custom server.
   - State is stored in the player's own browser `localStorage` (`app-store`); there is no multi-user database or shared server state to poison across users when running locally (`npm run dev` or local `npm start`).
   - Still, do not expose a dev/production server publicly to untrusted networks while `next@15.4.10` has unpatched RSC/HTTP advisories — treat it as a localhost table tool.
2. **Sprites never invoke Next's image optimizer or `sharp` at runtime:**
   - `src/components/shared/ui/Sprite/index.tsx` intentionally uses a plain `<img>` hotlinking tiny pixel PNGs directly from `https://raw.githubusercontent.com/PokeAPI/sprites/...` (with `// eslint-disable-next-line @next/next/no-img-element`), with client-side `onError` fallback to an inline SVG `TypeIcon`.
   - No `next/image` component is used and `next.config.ts` configures no `images.remotePatterns`. Consequently, `/image` optimization and `sharp` (libvips/libheif/librsvg) are not invoked when rendering Pokémon sprites in normal app usage.
3. **Imported JSON is validated before touching state:**
   - Backup import (`src/lib/backup.ts` `parseSaveText`) strictly validates structure and normalizes through `normalizeSaveData` — JSON data is never evaluated as code or passed to native image parsers.
4. **Dev-only advisories never reach players' browsers:**
   - `jsdom` / `parse5` / `jest` / `glob` / `minimatch` execute only in local developer/CI test processes on local test files.
   - `tar` (`@tailwindcss/oxide` chain) runs only during local package installation / Tailwind CSS tooling operations on dependencies resolved from `package-lock.json`.

## Options to Resolve (Pending User Decision)

1. **Accept documented risk for pinned `next@15.4.10` in local-only tabletop use (keep Status: Open or close as Accepted Risk per user preference):** keep localhost-only usage; re-check `npm audit` periodically.
2. **User-approved Next.js upgrade in a dedicated change:** bump `next` and `eslint-config-next` **together** to the same approved version (npm's non-major `fixAvailable` target is `15.5.31`, which resolves all three production-tree flags per audit metadata; a newer supported line could also be evaluated). Then run `npm install`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, manual QA on `/` and `/reference`, and `npm audit --omit=dev`. Do **not** perform this via `npm audit fix --force`.
3. **Separate, reviewed lockfile cleanup for dev-only advisories:** evaluate Jest / `jest-environment-jsdom` patch updates (e.g. newer 30.x satisfying `^30.0.5`) or a targeted `overrides`/lockfile refresh for `parse5` / `glob` / `minimatch` / `tar` that **stays within Jest 30 compatibility** and does **not** reintroduce `glob@7` or `inflight`. Verify with full `npm test` and `npm run build`.

## Notes

- **History:** this file replaces the earlier `bug-004-npm-vulnerabilities.md` record (originally opened 2026-04-19, which tracked 11 advisories — 1 low, 3 moderate, 6 high, 1 critical — including `inflight@1.0.6` and `glob@7.2.3` deprecation warnings from the old `ts-jest`/Jest chain). Old `bug-001` through `bug-003` and stale bug files were retired during the rebuild cleanup; `bug-004` was kept as the tracking ID for the npm vulnerability topic with fresh 2026-12-27 audit numbers. Because earlier bugs were deleted, note the `bug-tracking` convention of checking git history before assigning new bug numbers.
