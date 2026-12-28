"use client";

import type { ReactNode } from "react";
import { PRIMARY_CONDITIONS, STATUS_META, type ConditionKey } from "@/data/statuses";
import { Icon } from "@/components/shared/Icon";
import { TypeBadge } from "@/components/shared/TypeBadge";
import { cn } from "@/utils/cn";
import {
  ABILITY_KEYS,
  ABILITY_LABEL,
  ABILITY_ROLE,
  ABILITY_SHORT,
  formatModifier,
} from "@/utils/attributes";
import { totalXpForLevel, xpForNextLevel } from "@/utils/xp";
import { MAX_ATTACKS, MAX_PARTY_SIZE } from "@/utils/pokemon";

const CHAPTERS = [
  { id: "overview", short: "At a glance" },
  { id: "party", short: "Party & stats" },
  { id: "attacks", short: "Moves & PP" },
  { id: "types", short: "Types" },
  { id: "statuses", short: "Conditions" },
  { id: "progression", short: "Levels & XP" },
  { id: "economy", short: "Money & items" },
] as const;

/** Tabletop durations from campaign status notes (counted by players/DM at the table). */
const TABLE_DURATION: Record<ConditionKey, string> = {
  burned: "Until healed",
  poisoned: "Until healed",
  "badly-poisoned": "Until healed",
  paralyzed: "Until healed",
  frozen: "Until healed",
  asleep: "1–3 turns",
  confused: "1–4 turns",
  flinching: "End of turn",
};

const PROF_TIERS = [
  { range: "1–4", bonus: "+2" },
  { range: "5–8", bonus: "+3" },
  { range: "9–12", bonus: "+4" },
  { range: "13–16", bonus: "+5" },
  { range: "17–20", bonus: "+6" },
];

const POKEDOLLAR_PER_POKEMON_CENTER = 50;

export default function RulesScreen() {
  return (
    <div className="mx-auto max-w-5xl px-3 pt-5 pb-14 sm:px-6 sm:pt-7">
      {/* Hero */}
      <div className="mb-6">
        <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-hover">
          <Icon name="compass" size={14} /> Homebrew table rules
        </span>
        <h1 className="font-display mt-3 text-2xl font-semibold text-ink sm:text-3xl">
          Pokémon + D&amp;D House Rules
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base">
          These house rules bolt onto <span className="font-semibold text-ink">standard D&amp;D</span> to run Pokémon
          battles, moves, and progression at your table. <span className="font-semibold text-ink">Anything not changed below
          follows normal D&amp;D rules</span> — and your DM&apos;s call overrides everything here.
        </p>
      </div>

      {/* Pillar chips */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: "Base system", value: "D&D 5e + house rules" },
          { label: "Party & field", value: "6 team · 1 active" },
          { label: "Moveset", value: "4 moves · PP-limited" },
          { label: "Level curve", value: "1–100 · L³ Medium Fast" },
        ].map((p) => (
          <div key={p.label} className="rounded-2xl border border-line bg-surface px-3.5 py-3 shadow-card">
            <p className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">{p.label}</p>
            <p className="mt-1 text-sm font-semibold text-ink">{p.value}</p>
          </div>
        ))}
      </div>

      {/* Chapter jump links */}
      <nav aria-label="Rules chapters" className="mb-7 flex flex-wrap gap-2">
        {CHAPTERS.map((c) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            className="rounded-full border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            {c.short}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        <OverviewChapter />
        <PartyStatsChapter />
        <AttacksChapter />
        <TypesChapter />
        <StatusChapter />
        <ProgressionChapter />
        <EconomyChapter />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared building blocks                                                      */
/* -------------------------------------------------------------------------- */

function Chapter({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-32 rounded-3xl border border-line bg-surface p-4 shadow-card sm:scroll-mt-20 sm:p-6"
    >
      <p className="text-xs font-semibold tracking-wider text-accent uppercase">{eyebrow}</p>
      <h2 id={`${id}-title`} className="font-display mt-1 text-xl font-semibold text-ink sm:text-2xl">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{intro}</p>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

function Callout({
  tone = "soft",
  title,
  children,
}: {
  tone?: "soft" | "plain";
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border px-4 py-3.5 text-sm leading-relaxed text-ink-muted",
        tone === "soft" ? "border-accent/20 bg-accent-soft/60" : "border-line bg-surface-subtle/50",
      )}
    >
      <p className="font-semibold text-ink">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function MiniCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-subtle/50 p-3.5">
      <p className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">{title}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function StatusPill({ metaKey }: { metaKey: ConditionKey }) {
  const meta = STATUS_META[metaKey];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: meta.bg, color: meta.text }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.dot }} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function MoveExampleCard({
  name,
  subtitle,
  dice,
  moveBonus,
  action,
  pp,
  trigger,
}: {
  name: string;
  subtitle: string;
  dice?: string;
  moveBonus: number;
  action: string;
  pp: number;
  trigger: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="font-display text-lg font-semibold text-ink">{name}</p>
      <p className="text-xs text-ink-muted">{subtitle}</p>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-lg bg-surface-subtle px-2.5 py-1 font-semibold text-ink">{dice ? `${dice} damage` : "No damage die"}</span>
        <span className="tabular rounded-lg bg-surface-subtle px-2.5 py-1 font-semibold text-ink">
          Move Bonus {moveBonus >= 0 ? `+${moveBonus}` : moveBonus}
        </span>
        <span className="rounded-lg bg-surface-subtle px-2.5 py-1 font-semibold text-ink">{action}</span>
        <span className="tabular rounded-lg bg-surface-subtle px-2.5 py-1 font-semibold text-ink">{pp} PP</span>
      </div>
      <p className="mt-3 rounded-xl bg-accent-soft/70 px-3 py-2 text-xs leading-relaxed text-ink">
        <span className="font-semibold text-accent-hover">d20 trigger:</span> <em>{trigger}</em>
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Overview: D&D baseline vs House override                                 */
/* -------------------------------------------------------------------------- */

function OverviewChapter() {
  const rows = [
    ["Party & field", "One adventuring party in initiative", `${MAX_PARTY_SIZE} Pokémon per Trainer; 1 active at a time, others benched. Switching costs an Action.`],
    ["Ability scores", "Typical cap of 20 for most creatures", "Scores run 1–30 with normal modifier math (floor((score−10)/2))."],
    ["Armor Class", "Armor + DEX formula", `Default natural AC = max(0, 10 + DEX modifier); DM may set custom AC per species.`],
    ["Attacks", "Weapons, cantrips & spells", `Max ${MAX_ATTACKS} moves per Pokémon with PP. Action or Bonus Action; d20 + ability + proficiency + Move Bonus to hit AC.`],
    ["Damage dice", "d4, d6, d8, d10, d12", "House set is d4, d6, or d10 only — plus optional non-damaging support moves."],
    ["Damage types", "D&D fire, cold, poison damage types", "18 Pokémon types and the official type chart (4×, 2×, ½×, ¼×, 0× multipliers)."],
    ["Rest & healing", "Hit dice on a short rest", "Long rest restores PP — or visit a Poké Center for 50 PD per Pokémon to restore PP on the go."],
    ["Conditions", "D&D condition list (prone, stunned…)", "6 Pokémon primary statuses + Confused & Flinch. Durations tracked by the table."],
    ["Fainting at 0 HP", "Unconscious & death saves (for PCs)", "Pokémon faint cleanly at 0 HP, lose all conditions, and can be healed back above 0 to return."],
    ["Leveling", "Class levels 1–20 with fixed level-up gains", "Levels 1–100 on Medium Fast L³ XP. Level-ups never auto-scale stats — DM sets new HP & abilities."],
  ];

  return (
    <Chapter
      id="overview"
      eyebrow="1 · Starting point"
      title="What changes from D&D?"
      intro="Read this chapter first. These are the swaps to make when running a session — everything else in standard D&D continues as normal."
    >
      <div className="space-y-2">
        {rows.map(([topic, base, house]) => (
          <div
            key={topic}
            className="grid grid-cols-1 gap-1.5 rounded-2xl border border-line bg-surface-subtle/40 px-3.5 py-3 sm:grid-cols-[130px_1fr_1.35fr] sm:items-baseline sm:gap-3"
          >
            <p className="text-sm font-semibold text-ink">{topic}</p>
            <p className="text-xs text-ink-subtle sm:text-sm">
              <span className="font-medium sm:hidden">D&D: </span>
              {base}
            </p>
            <p className="text-xs font-medium leading-relaxed text-ink sm:text-sm">
              <span className="font-bold text-accent-hover sm:hidden">House rule: </span>
              {house}
            </p>
          </div>
        ))}
      </div>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Party, proficiency, ability scores & AC                                  */
/* -------------------------------------------------------------------------- */

function PartyStatsChapter() {
  return (
    <Chapter
      id="party"
      eyebrow="2 · Creatures & numbers"
      title="Trainers, teams, ability scores & AC"
      intro="Each player runs a Trainer (their D&D character) backed by a Pokémon team. In battle, one partner fights on the field while the rest support from the bench."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Callout tone="plain" title={`Party of ${MAX_PARTY_SIZE}, 1 active on the field`}>
          Each Trainer can bring up to <span className="font-semibold text-ink">{MAX_PARTY_SIZE} Pokémon</span> in their
          party, but only <span className="font-semibold text-ink">1 active Pokémon per Trainer</span> fights on the
          battlefield at a time. The others stay on the bench and are not targeted while benched unless your DM rules otherwise.
        </Callout>
        <Callout tone="plain" title="Switching & initiative">
          Swapping your active Pokémon for a benched one on your turn costs your{" "}
          <span className="font-semibold text-ink">Action</span>. Combat runs in initiative order; standard D&D Actions,
          Bonus Actions, Movement, and Reactions apply unless your DM rules otherwise. When an active Pokémon faints, you
          can send out a benched replacement from your party.
        </Callout>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MiniCard title="Ability modifier (1–30 scale)">
          <p className="tabular text-lg font-bold text-ink">floor((score − 10) / 2)</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Scores span <span className="tabular font-semibold text-ink">1–30</span> (wider than standard D&amp;D&apos;s usual 1–20 cap).{" "}
            <span className="tabular">1 → {formatModifier(1)}</span>,{" "}
            <span className="tabular">10 → {formatModifier(10)}</span>,{" "}
            <span className="tabular">16 → {formatModifier(16)}</span>,{" "}
            <span className="tabular">20 → {formatModifier(20)}</span>,{" "}
            <span className="tabular">30 → {formatModifier(30)}</span>.
          </p>
        </MiniCard>
        <MiniCard title="Armor Class">
          <p className="tabular text-lg font-bold text-ink">AC = max(0, 10 + DEX modifier)</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            Default natural/unarmored AC from Dexterity (floored at 0 — e.g. DEX 16 gives{" "}
            <span className="tabular font-semibold text-ink">{10 + 3}</span> AC, DEX 30 gives{" "}
            <span className="tabular font-semibold text-ink">{10 + 10}</span> AC). Your DM may override AC for specific species or armor.
          </p>
        </MiniCard>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-ink-subtle uppercase">House ability roles</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ABILITY_KEYS.map((key) => (
            <div key={key} className="rounded-xl border border-line bg-surface px-3 py-2.5">
              <p className="text-sm font-semibold text-ink">
                {ABILITY_LABEL[key]} <span className="font-normal text-ink-subtle">({ABILITY_SHORT[key]})</span>
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{ABILITY_ROLE[key]}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold tracking-wider text-ink-subtle uppercase">
          Proficiency bonus — standard D&amp;D tiers (levels 1–20)
        </p>
        <div className="flex flex-wrap gap-2">
          {PROF_TIERS.map((t) => (
            <span key={t.range} className="inline-flex items-center gap-2 rounded-xl bg-surface-subtle px-3 py-1.5 text-xs text-ink-muted">
              Level <span className="tabular font-semibold text-ink">{t.range}</span> →{" "}
              <span className="tabular font-bold text-ink">{t.bonus}</span>
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          Formula: <span className="tabular font-semibold text-ink">2 + floor((level − 1) / 4)</span>. Levels above 20 can
          exist for Pokémon (up to level 100); how proficiency scales past level 20 is up to your DM.
        </p>
      </div>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Moves, PP, Move Bonus & d20 triggers                                     */
/* -------------------------------------------------------------------------- */

function AttacksChapter() {
  return (
    <Chapter
      id="attacks"
      eyebrow="3 · The combat engine"
      title="Moves, PP, Move Bonus & d20 triggers"
      intro={`Pokémon attacks are built from house moves rather than spell slots: up to ${MAX_ATTACKS} moves per Pokémon, each with limited PP, an action cost, a Move Bonus to hit, homebrew damage dice, and a special d20 trigger.`}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Callout title="Hitting with a move">
          <p className="tabular font-bold text-ink">d20 + ability mod + proficiency + Move Bonus vs AC</p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            Every attack is a D&amp;D-style attack roll against the target&apos;s Armor Class. Use the ability modifier your DM
            assigns to the move (physical moves often STR/DEX; special attacks draw on INT per house roles) plus proficiency
            and that move&apos;s <span className="font-semibold text-ink">Move Bonus</span>.
          </p>
        </Callout>
        <Callout tone="plain" title="Move Bonus = to-hit bonus (can be negative)">
          <p>
            <span className="font-semibold text-ink">Move Bonus is not extra damage</span> — it is added to the d20 roll to hit.
            It can be positive or negative (harder-to-aim moves may carry a negative Move Bonus). Your card&apos;s shorthand{" "}
            <span className="tabular font-semibold text-ink">d10+5</span> pairs the <span className="tabular font-semibold text-ink">d10</span>{" "}
            damage die with its <span className="tabular font-semibold text-ink">+5</span> Move Bonus side by side.
          </p>
        </Callout>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "PP (uses per rest)", body: `Each move tracks its own PP (uses). Every attempt costs 1 PP — whether it hits or misses. PP can never go below 0; a 0-PP move cannot be used until restored.` },
          { title: "Action economy", body: "Each move is an Action or a Bonus Action. Normal D&D limits apply — e.g. only one Bonus Action per turn." },
          { title: "Damage dice (d4 / d6 / d10)", body: "Damaging house moves deal their damage using only a d4, d6, or d10 die. Support moves (like Sleep Powder) have no damage die and rely on their effect note." },
          { title: "Natural d20 vs modified total", body: "To-hit checks against AC use the modified total — but special trigger brackets like '19+' or 'on 20' read the unmodified natural number on the d20 face. Modifiers never push a roll into or out of a trigger." },
        ].map((c) => (
          <MiniCard key={c.title} title={c.title}>
            <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">{c.body}</p>
          </MiniCard>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MoveExampleCard
          name="Thunderbolt"
          subtitle="Example damaging Electric move"
          dice="d10"
          moveBonus={5}
          action="Action"
          pp={15}
          trigger="Paralyze on 20"
        />
        <MoveExampleCard
          name="Sleep Powder"
          subtitle="Example non-damaging support move"
          moveBonus={3}
          action="Action"
          pp={15}
          trigger="Asleep on 16+ Con save fail"
        />
      </div>

      <Callout title="d20 special-effect triggers (and short notes)">
        <p>
          <span className="font-semibold text-ink">Special effect</span> is text your table adjudicates — not automated code. Some triggers read the
          physical d20 directly (<em>&ldquo;Paralyze on 20&rdquo;</em>, <em>&ldquo;Flinch on a natural 19+&rdquo;</em>), while others describe a save or effect
          (<em>&ldquo;Asleep on 16+ Con save fail&rdquo;</em>). Read the trigger literally at the table and let your DM call edge cases. A move&apos;s optional
          <span className="font-semibold text-ink"> note</span> (like <em>&ldquo;Strikes first&rdquo;</em>) is a reminder for initiative/order or flavor resolved by the DM.
        </p>
      </Callout>

      <Callout tone="plain" title="A complete tabletop exchange, start to finish">
        <ol className="mt-2 list-decimal space-y-2 pl-5">
          <li>
            <span className="font-semibold text-ink">Declare &amp; spend resources:</span> On Sparky&apos;s turn, declare{" "}
            <em>Thunderbolt</em> (an <strong>Action</strong>) against a target in range. Mark Sparky down by{" "}
            <span className="tabular font-semibold text-ink">1 PP</span> (from 15/15 to 14/15) — you spend it whether you hit or miss.
          </li>
          <li>
            <span className="font-semibold text-ink">Roll to hit:</span> Roll your physical d20 and add the relevant ability modifier +
            proficiency bonus + Move Bonus (<span className="tabular font-semibold text-ink">+5</span>) to the total. Compare the{" "}
            <span className="font-semibold text-ink">modified total</span> against the target&apos;s AC. If it&apos;s below AC, the move misses — turn ends unless you have other actions.
          </li>
          <li>
            <span className="font-semibold text-ink">Check the natural d20 face for triggers:</span> If the face-up number on the die itself was{" "}
            <span className="tabular font-semibold text-ink">20</span>, Thunderbolt&apos;s <em>&ldquo;Paralyze on 20&rdquo;</em> trigger applies (resolve Paralyzed
            using the status rules below). Otherwise ignore the trigger text.
          </li>
          <li>
            <span className="font-semibold text-ink">Roll damage &amp; apply type effectiveness:</span> On a hit, roll the move&apos;s homebrew die (
            <span className="tabular font-semibold text-ink">d10</span> for Thunderbolt — the +5 Move Bonus is <em>not</em> added to damage) and multiply
            by the target&apos;s type multiplier (e.g. <span className="tabular font-semibold text-ink">2×</span> vs a Water/Flying Pokémon). Subtract the result
            from the target&apos;s HP (floored at 0).
          </li>
        </ol>
      </Callout>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Types & multipliers                                                      */
/* -------------------------------------------------------------------------- */

function TypesChapter() {
  return (
    <Chapter
      id="types"
      eyebrow="4 · Elemental matchups"
      title="Pokémon types & damage multipliers"
      intro="Instead of only standard D&D fire/cold/poison damage types, Pokémon moves and creatures use the 18-type Pokémon chart. Every Pokémon has 1 or 2 types."
    >
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { mult: "4×", label: "Double weak", badge: "bg-accent text-white" },
          { mult: "2×", label: "Weak (2×)", badge: "bg-accent-soft text-accent-hover" },
          { mult: "1×", label: "Neutral", badge: "bg-surface-subtle text-ink-muted" },
          { mult: "½×", label: "Resists (½×)", badge: "bg-xp-soft text-xp" },
          { mult: "¼×", label: "Double resist", badge: "bg-xp text-white" },
          { mult: "0×", label: "Immune", badge: "bg-ink text-surface" },
        ].map((m) => (
          <div key={m.mult} className="rounded-2xl border border-line bg-surface-subtle/40 p-3 text-center">
            <span className={cn("tabular inline-block rounded-lg px-2.5 py-1 text-sm font-bold", m.badge)}>{m.mult}</span>
            <p className="mt-2 text-xs font-semibold text-ink">{m.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Callout title="Dual types multiply together">
          Multiply the target&apos;s two defensive multipliers for the move&apos;s type:
          <span className="tabular font-semibold text-ink"> m1 × m2</span>. Because the chart combines multipliers, values beyond
          2× and ½× happen naturally — <span className="tabular font-semibold text-ink">2× × 2× = 4×</span> and{" "}
          <span className="tabular font-semibold text-ink">½× × ½× = ¼×</span>. Any{" "}
          <span className="tabular font-semibold text-ink">0×</span> immunity wins over everything else
          (<span className="tabular font-semibold text-ink">0× × 2× = 0×</span>). Fractional damage rounding follows your DM&apos;s standard rule.
        </Callout>
        <Callout tone="plain" title="Quick verified examples">
          <ul className="space-y-2 text-xs sm:text-sm">
            <li className="flex flex-wrap items-center gap-1.5">
              <TypeBadge type="electric" size="xs" /> move vs <TypeBadge type="water" size="xs" /> target →{" "}
              <span className="tabular font-bold text-ink">2×</span> damage
            </li>
            <li className="flex flex-wrap items-center gap-1.5">
              <TypeBadge type="electric" size="xs" /> move vs <TypeBadge type="ground" size="xs" /> target →{" "}
              <span className="tabular font-bold text-ink">0×</span> damage (immune)
            </li>
            <li className="flex flex-wrap items-center gap-1.5">
              <TypeBadge type="rock" size="xs" /> move vs <TypeBadge type="fire" size="xs" /> + <TypeBadge type="flying" size="xs" /> target →{" "}
              <span className="tabular font-bold text-ink">4×</span> damage
            </li>
            <li className="flex flex-wrap items-center gap-1.5">
              <TypeBadge type="electric" size="xs" /> move vs <TypeBadge type="water" size="xs" /> + <TypeBadge type="ground" size="xs" /> target →{" "}
              <span className="tabular font-bold text-ink">0×</span> damage (Ground immunity wins despite Water weakness!)
            </li>
          </ul>
        </Callout>
      </div>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Conditions & fainting                                                    */
/* -------------------------------------------------------------------------- */

function StatusChapter() {
  const order: ConditionKey[] = [...PRIMARY_CONDITIONS, "confused", "flinching"];
  return (
    <Chapter
      id="statuses"
      eyebrow="5 · Conditions & fainting"
      title="House status conditions, stacking & fainting"
      intro="Pokémon status conditions use these house definitions rather than standard D&D condition names. Track their durations at the table with your DM."
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {order.map((key) => {
          const meta = STATUS_META[key];
          const isPrimary = (PRIMARY_CONDITIONS as readonly string[]).includes(key);
          return (
            <div key={key} className="rounded-2xl border border-line bg-surface p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusPill metaKey={key} />
                <span className="text-xs text-ink-subtle">
                  <span className="font-semibold text-ink-muted">{isPrimary ? "Primary" : "Secondary"}</span> · Duration:{" "}
                  <span className="font-semibold text-ink">{TABLE_DURATION[key]}</span>
                </span>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{meta.summary}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Callout title="Stacking rules">
          A Pokémon can have only <span className="font-semibold text-ink">one primary condition</span> at a time — inflicting a new
          primary replaces the old one (e.g. Freezing a Burned Pokémon replaces Burned with Frozen).{" "}
          <span className="font-semibold text-ink">Confused</span> and <span className="font-semibold text-ink">Flinch</span> are independent:
          they can stack on top of any primary condition and on each other. Apply &ldquo;chance to&rdquo; rolls at your table on each turn as your DM adjudicates.
        </Callout>
        <Callout tone="plain" title="Fainting at 0 HP & reviving">
          Damage subtracts HP down to a minimum of <span className="tabular font-semibold text-ink">0</span>. At{" "}
          <span className="tabular font-semibold text-ink">0 HP</span> a Pokémon <span className="font-semibold text-ink">faints</span>:
          it cannot take actions or use moves, and <span className="font-semibold text-ink">all of its conditions end immediately</span> (no
          lingering Burned/Confused on a fainted Pokémon). Healing it back above 0 HP revives it cleanly with no leftover statuses —
          DM may allow reviving at <span className="tabular font-semibold text-ink">50% HP</span> or full HP via healing/resting rules.
        </Callout>
      </div>
      <p className="text-xs text-ink-muted">
        Your Trainer&apos;s own HP at 0 follows standard D&amp;D (or your DM&apos;s house rules for Trainers) — the fainting rule above applies to Pokémon partners.
      </p>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Levels & XP                                                              */
/* -------------------------------------------------------------------------- */

function ProgressionChapter() {
  const levels = [1, 2, 3, 5, 10, 20];
  return (
    <Chapter
      id="progression"
      eyebrow="6 · Progression"
      title="Levels, Medium Fast XP & DM-set growth"
      intro="Pokémon grow from level 1 up to level 100 using Pokémon's Medium Fast XP curve — which changes when levels happen compared to standard D&D."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MiniCard title="Medium Fast XP curve">
          <p className="text-sm leading-relaxed text-ink-muted">
            Total XP to reach level <span className="tabular font-semibold text-ink">L</span> from 0 is{" "}
            <span className="tabular font-semibold text-ink">L³</span>. XP needed to advance from L to L+1 is{" "}
            <span className="tabular font-semibold text-ink">3L² + 3L + 1</span>. Reaching a big milestone of XP can jump multiple levels at once.
          </p>
        </MiniCard>
        <MiniCard title="XP awards & who tracks them">
          <p className="text-sm leading-relaxed text-ink-muted">
            Your DM awards XP for battles, captures, and milestones just like a D&amp;D campaign awards experience. Record XP earned against each Pokémon and level it up when its total crosses the next threshold.
          </p>
        </MiniCard>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-subtle text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-3.5 py-2 font-semibold">Level</th>
              <th scope="col" className="px-3.5 py-2 font-semibold">XP to reach next level</th>
              <th scope="col" className="px-3.5 py-2 font-semibold">Total XP from level 0</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {levels.map((l) => (
              <tr key={l}>
                <td className="tabular px-3.5 py-2 font-semibold text-ink">{l}</td>
                <td className="tabular px-3.5 py-2 text-ink-muted">{xpForNextLevel(l)}</td>
                <td className="tabular px-3.5 py-2 text-ink-muted">{totalXpForLevel(l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout title="On level-up: the DM sets new stats (never auto-scaled)">
        Standard D&amp;D class level-up tables do <span className="font-semibold text-ink">not</span> apply automatically, and leveling up does
        not by itself raise Max HP, AC, or ability scores. When a Pokémon levels up,{" "}
        <span className="font-semibold text-ink">ask your DM (or check your campaign&apos;s growth table outside the app)</span> for its new Max HP
        and any ability score increases, then write those new values onto the Pokémon&apos;s stats. Record the new{" "}
        <span className="font-semibold text-ink">level</span> and reset progress into that new level to <span className="tabular font-semibold text-ink">0</span> XP.
      </Callout>
    </Chapter>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Economy, Poké Centers & items                                            */
/* -------------------------------------------------------------------------- */

function EconomyChapter() {
  return (
    <Chapter
      id="economy"
      eyebrow="7 · Economy & logistics"
      title="Pokédollars, Poké Centers & bag items"
      intro="Pokédollars and Poké Centers tie resting, healing, and shopping into one loop — paying money buys you recovery between long rests."
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Callout title="How PP recovery works">
          <p>
            You have two ways to get spent PP back:
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            <li>
              • <span className="font-semibold text-ink">Long rest:</span> recovers all spent PP (and HP per your table&apos;s long-rest rules) — free, but requires finding a place and time to camp.
            </li>
            <li>
              • <span className="font-semibold text-ink">Poké Center (paid):</span> restores PP immediately at a Poké Center for{" "}
              <span className="tabular font-semibold text-ink">50 Pokédollars (PD) per Pokémon</span> — without needing to take a long rest!
            </li>
          </ul>
        </Callout>
        <MiniCard title="Poké Center service cost">
          <div className="space-y-1.5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="flex items-center justify-between rounded-lg bg-surface px-3 py-1 text-xs">
                <span className="text-ink-muted">
                  {n} {n === 1 ? "Pokémon" : "Pokémon"}
                </span>
                <span className="tabular font-bold text-ink">
                  {n * POKEDOLLAR_PER_POKEMON_CENTER} PD
                </span>
              </div>
            ))}
          </div>
        </MiniCard>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <MiniCard title="Pokédollars (PD)">
          <p className="text-sm leading-relaxed text-ink-muted">
            The campaign currency earned from battles, quests, and trainers per your DM. Keep a balance per Trainer that never drops
            below <span className="tabular font-semibold text-ink">0</span> — if you can&apos;t afford a Poké Center visit for the whole team, heal only what you can pay for (at 50 PD each) or rest.
          </p>
        </MiniCard>
        <MiniCard title="Bag items & stacks">
          <p className="text-sm leading-relaxed text-ink-muted">
            Track quantities of consumables and gear (Potions, Poké Balls, etc.). Identical items stack together in one pile. Using an item
            consumes quantity from that stack, and your DM decides its effect and action cost at the table — item notes like{" "}
            <em>&ldquo;Restores HP&rdquo;</em> or <em>&ldquo;Restores 20 HP&rdquo;</em> are reminders, not automatic effects.
          </p>
        </MiniCard>
      </div>
    </Chapter>
  );
}
