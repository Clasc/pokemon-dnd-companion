# Bug: Adding Pokémon fails over LAN HTTP (crypto.randomUUID unavailable)

**Status:** Fixed
**Created:** 2026-12-27
**Fixed:** 2026-12-27
**Severity:** High

## Description

When opening the app over plain HTTP on a LAN address (e.g. `http://192.168.178.39:3100`) from another device on the same network, `window.isSecureContext` is `false` and `crypto.randomUUID` is `undefined`. Several actions call `crypto.randomUUID()` unguarded and throw `TypeError: crypto.randomUUID is not a function`:

- `addPokemon` (`src/store/index.ts`) — dialog stays open and nothing is added.
- `addInventoryItem` (`src/store/index.ts`) — adding bag items fails.
- `createSampleSave` (`src/data/sampleSave.ts`) — "Explore with a sample party" fails.

Over `https://` (Cloudflare Tunnel) or `http://localhost:3100` this does not happen because those are secure contexts.

## Steps to Reproduce

1. On a second device on the same network, open `http://192.168.178.39:3100`.
2. Create a trainer with "Start tracking" (or try "Explore with a sample party" — also fails).
3. Tap **Add Pokémon**, type/select a species (e.g. Bulbasaur), tap **Add Pokémon**.

## Expected Behavior

Pokémon (and bag items, and sample party) are added regardless of whether the page is served from a secure context, localhost, or a LAN `http://<ip>` address.

## Actual Behavior

Nothing is added; dialog stays open; console/page error `TypeError: crypto.randomUUID is not a function`.

## Notes

- Reproduced with headless Chromium against `http://192.168.178.39:3100` (`isSecureContext: false`, `typeof crypto.randomUUID === "undefined"`).
- Fix: central `createId()` helper (`src/utils/id.ts`) that uses `crypto.randomUUID()` when available and falls back to `crypto.getRandomValues()` (available in non-secure contexts) to generate an RFC 4122 v4 UUID.
- User confirmed on remote device 2026-12-27 ("Yes now it works").
