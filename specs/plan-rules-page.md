---
title: Homebrew Tabletop Rulebook Page
version: 1.1
date_created: 2026-12-28
owner: Pokemon DnD Companion
status: done
started: 2026-12-28
completed: 2026-12-28
tags: [feature, rules, homebrew, tabletop]
---

# Homebrew Tabletop Rulebook Page

## Problem Statement

Players need a **tabletop rulebook** explaining the extra house rules that bolt onto **D&D 5e** so a Pokémon hybrid campaign works — not a tutorial for operating the companion app. `/reference` provides numeric lookup tables (`/reference` tabs for type matchups, statuses, ability calculator, XP tables), while `/rules` should teach the house rules themselves so a player can understand how combat, PP, types, statuses, leveling, and currency work at the table.

Revision note (v1.1): an earlier draft focused on app tap instructions; user explicitly clarified **"a guide not for using the app but for applying extra homebrew rules to DND to make this work"**.

## User-Confirmed Tabletop Rulings (2026-12-28)

These core mechanics were confirmed directly by the user and are recorded here (and in `doc/design/field-guide.md` Appendix A) so they are never guessed:

1. **Move Bonus → to-hit roll:** `Move Bonus` is added to the **d20 attack roll to hit** (alongside relevant ability modifier and proficiency bonus vs target AC). **Natural-roll trigger brackets** (like `"Paralyze on 20"` or `"Flinch on 19+"`) read the **unmodified natural d20 face**, not the modified total.
2. **Hit resolution:** Pokémon attacks use a **D&D-style attack roll vs target Armor Class** (`d20 + ability modifier + proficiency + Move Bonus` vs AC). Each use costs **1 PP** (hit or miss).
3. **PP recovery & Poké Center economy:** spent PP recovers on a **long rest**, **and additionally at a Poké Center** — Poké Center healing/PP restoration costs **50 Pokédollars (PD) per Pokémon** (e.g. 50 PD for 1 Pokémon, 200 PD for 4, 300 PD for 6).
4. **Active party in combat:** **1 active Pokémon per Trainer** on the battlefield at a time; remaining party members (max **6** total) are **benched**. Switching active Pokémon costs an **Action** (with replacement when one faints).
5. **Level-up stat growth:** levels run 1–100 on Medium Fast `L³` XP and never auto-scale HP/abilities by formula — on level-up, **DM (or the campaign growth table outside the app) sets new Max HP and ability scores**, and players record them manually.

## Goals & Non-Goals

**Goals**
- Pure **tabletop house-rulebook** at `/rules`: frames rules as **standard D&D 5e + house overrides**, with a top "D&D baseline vs House rule" comparison table and 7 sequential rule chapters.
- Ground exact numbers/status text in code (`STATUS_META.summary`, `ABILITY_ROLE`, `xpForNextLevel`, `totalXpForLevel`, `formatModifier`, `MAX_PARTY_SIZE`, `MAX_ATTACKS`, verified type chart examples) and the user-confirmed rulings above — **zero app-operation instructions** ("tap X", "button opens Y", "toast") in chapter content.
- Keep `/rules` in `TopBar` (`Session | Reference | Rules`) with exact `aria-current="page"` per route and **zero horizontal overflow down to 320px** (single `<nav>`, CSS-only responsive two-row mobile / `h-14` desktop layout).
- Keep `ReferenceScreen` hash deep-links (`#types`, `#statuses`, `#abilities`, `#xp`) and legacy `/rulebook` → `/rules` redirect (both already built and verified).

**Non-Goals**
- No dice roller, automated combat resolution, DM mode, or edits to player state from `/rules`.
- No invented D&D hit-DC formulas, crit overrides, or trainer death-save house rules — DM adjudication explicitly governs items, save-based trigger text, and stats growth.

## Chapters on `/rules`

1. `overview` — **What changes from D&D 5e?** Comparison table (Stats 1–30 vs standard cap, natural AC 10+DEX mod, 6-mon party with 1 active + bench switch Action, PP + 4 moves + d4/d6/d10 + Move Bonus + d20 triggers, 18-type multipliers `4×`–`0×`, house conditions & 0-HP faint clear, Medium Fast `L³` levels 1–100 + DM growth, long rest / 50-PD Poké Center PP recovery).
2. `party` — **Trainers, teams & combat order** — Trainer as D&D character; party max 6; 1 active per Trainer + bench; Action-cost switching; replacement when fainted; proficiency tiers (`2 + floor((level−1)/4)` for Lv 1–20, higher levels per DM); ability scores 1–30, modifier formula `floor((score−10)/2)`, `ABILITY_ROLE` house roles, default `AC = max(0, 10 + DEX mod)` (DM custom AC allowed).
3. `attacks` — **Moves, PP & hitting** — max 4 moves; Action vs Bonus Action; **PP**: full on long rest or **Poké Center at 50 PD per Pokémon**; to-hit formula `d20 + ability modifier + proficiency bonus + Move Bonus` vs AC; Move Bonus can be negative; **unmodified natural d20** for trigger brackets vs modified total for AC; damage dice only `d4`/`d6`/`d10` (non-damaging support moves omit dice); free-text d20 trigger & note adjudicated by DM; real verbatim campaign move examples (`Thunderbolt`: d10 die, +5 Move Bonus, Action, "Paralyze on 20", 15 PP; `Sleep Powder`: no damage die, +3 Move Bonus, Action, "Asleep on 16+ Con save fail", 15 PP); worked tabletop turn walkthrough (no app references).
4. `types` — **Elemental types & damage multipliers** — 1–2 types per Pokémon (18 official types incl. Fairy); multiplier badges `4×/2×/½×/¼×/0×` (+ `1×` neutral); dual-type multiplication (`m1 × m2`, immunity `0×` wins); examples Electric→Water `2×`, Electric→Ground `0×` (immune), Rock vs Fire+Flying `4×`; rounding on fractions per DM.
5. `statuses` — **Status conditions & fainting** — house condition vocabulary (6 mutually exclusive primaries + Confused & Flinch stacking); verbatim `STATUS_META.summary` + tabletop flavor durations (`Until healed`, `1–3 turns`, `1–4 turns`, `End of turn`) tracked at the table; replacing a primary replaces old status; 0 HP = Fainted → cannot attack/use moves, **all conditions clear immediately**; healing above 0 revives cleanly (50% HP or full HP revive as DM allows); HP never drops below 0.
6. `progression` — **XP & growth (levels 1–100)** — Medium Fast `L³` total / `3L² + 3L + 1` step XP (computed via `xp.ts`); DM-awarded XP; level-up grants **DM-assigned Max HP & ability scores** (from campaign growth table, never auto-scaled); DM sets proficiency tiers beyond Lv 20.
7. `economy` — **Pokédollars, Poké Centers & items** — Pokédollars currency (min 0); Poké Center cost table for 1–6 Pokémon (`50 × n` PD) contrasting paid center visits vs free long-rest camping; bag items as tracked quantities + DM-adjudicated effects/reminder notes (no automatic item effects assumed by rules).

## Success Criteria / Acceptance Criteria

- [x] `/rules` contains **no app-operation instructions** — purely tabletop house rules, including all 5 user-confirmed rulings and real move examples.
- [x] TopBar `Session | Reference | Rules` with exact `aria-current="page"` and no overflow at 320–1440px; `/rulebook` → `/rules`; Reference hash deep-links still work.
- [x] Quality gates (`lint`, `typecheck`, `test` for existing tests, `build`) pass; browser E2E on mobile & desktop passes with zero uncaught errors.
- [x] User reviews tabletop rulebook wording on LAN preview and confirms it matches their campaign (and any remaining flavor duration/switching phrasing); then add Jest tests, set `status: done` (`completed: 2026-12-28`), and merge into `main`.
