# Design System — Trainer's Field Guide

Design documentation for **Pokémon D&D Companion — Trainer's Field Guide**, the warm light editorial design system that replaced the retired dark tactical theme.

## Start Here

| Resource | Path | What it covers |
|---|---|---|
| **Canonical design spec (source of truth)** | [field-guide.md](./field-guide.md) | Philosophy, `@theme` tokens, typography, type & status palettes, `TrainerStrip` and `PokemonCard` anatomy and every card state, `Sheet` interaction contract, forms/validation/`CON-001` rules, preserved homebrew campaign rules appendix, and decision log |
| **Offline visual preview** | [mockup.html](./mockup.html) | Self-contained HTML file (zero network dependencies, inline CSS and SVG) — open directly in any browser. Shows the top bar, trainer cover card, and four Pokémon cards side by side covering healthy, low HP + 0 PP, Poisoned + Confused, and Fainted states, plus an interactive preview of the Attack sheet |
| **CSS tokens & base styles** | [../../src/app/globals.css](../../src/app/globals.css) | `@theme` color/font/shadow tokens, base layer rules, `.tabular` & `.pixelated` utilities, animations, and `prefers-reduced-motion` overrides |
| **Type & status palettes** | [../../src/data/pokemonTypes.ts](../../src/data/pokemonTypes.ts) · [../../src/data/statuses.ts](../../src/data/statuses.ts) | `TYPE_META` (18 types) and `STATUS_META` (6 primary + 2 secondary conditions) with contrast-verified hex pairs and homebrew summaries |

## Related Project Docs & Rules

- **Agent operational guide (Section 4 = Design System):** [../../AGENTS.md](../../AGENTS.md)
- **Rebuild specification & scope:** [../../specs/plan-field-guide-rebuild.md](../../specs/plan-field-guide-rebuild.md)
- **Design enforcer skill:** [../../.opencode/skills/design-guardian/SKILL.md](../../.opencode/skills/design-guardian/SKILL.md)
- **Development workflow skill:** [../../.opencode/skills/pokemon-dnd-workflow/SKILL.md](../../.opencode/skills/pokemon-dnd-workflow/SKILL.md)

## Consolidation Note

Design rules are intentionally consolidated into **`field-guide.md` + `AGENTS.md` Section 4** rather than spread across many small domain files. The previous split design docs (separate token, Pokémon card, trainer strip, interaction-model, and attack-edit notes, plus a separate design spec and color-migration guide) were retired with the dark tactical redesign. If tokens, card anatomy, or interaction rules change, update `field-guide.md` and `AGENTS.md` Section 4 together.
