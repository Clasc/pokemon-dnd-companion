"use client";

import { useEffect, useMemo, useState } from "react";
import { POKEMON_TYPES, TYPE_META } from "@/data/pokemonTypes";
import { PRIMARY_CONDITIONS, STATUS_META, type ConditionKey } from "@/data/statuses";
import type { PokemonType } from "@/types/pokemon";
import { ABILITY_KEYS, ABILITY_ROLE, formatModifier, getAttributeModifier } from "@/utils/attributes";
import { toInt } from "@/utils/number";
import {
  formatMultiplier,
  getDefensiveMatchupGroups,
  getOffensiveMatchupGroups,
  type MultiplierGroup,
} from "@/utils/typeEffectiveness";
import { totalXpForLevel, xpForNextLevel } from "@/utils/xp";
import { cn } from "@/utils/cn";
import { TypeBadge, TypeIcon } from "@/components/shared/TypeBadge";
import { Button } from "@/components/shared/ui/Button";

type Section = "types" | "statuses" | "abilities" | "xp";

const SECTIONS: Array<{ key: Section; label: string }> = [
  { key: "types", label: "Type Matchups" },
  { key: "statuses", label: "Statuses" },
  { key: "abilities", label: "Abilities & AC" },
  { key: "xp", label: "Level & XP" },
];

function isSectionKey(value: string): value is Section {
  return SECTIONS.some((s) => s.key === value);
}

export default function ReferenceScreen() {
  const [section, setSection] = useState<Section>("types");

  // Support deep-links from Rules (e.g. /reference#statuses) without changing SSR default tab.
  useEffect(() => {
    const applyHash = () => {
      const key = window.location.hash.replace(/^#/, "");
      if (isSectionKey(key)) setSection(key);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-3 pt-5 pb-12 sm:px-6 sm:pt-7">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Reference</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Fast table lookups for matchups, homebrew status reminders, and ability modifiers.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Reference sections">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={section === s.key}
            onClick={() => setSection(s.key)}
            className={cn(
              "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
              section === s.key
                ? "border-accent bg-accent text-white"
                : "border-line bg-surface text-ink-muted hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div id={section} className="scroll-mt-32 sm:scroll-mt-20">
        {section === "types" ? <TypeMatchupsTool /> : null}
        {section === "statuses" ? <StatusesSection /> : null}
        {section === "abilities" ? <AbilitiesSection /> : null}
        {section === "xp" ? <XpReferenceSection /> : null}
      </div>
    </div>
  );
}

function TypeMatchupsTool() {
  const [mode, setMode] = useState<"defending" | "attacking">("defending");
  const [defTypes, setDefTypes] = useState<PokemonType[]>(["grass", "poison"]);
  const [attackType, setAttackType] = useState<PokemonType>("fire");
  const [showNeutral, setShowNeutral] = useState(false);

  const toggleDefType = (t: PokemonType) => {
    setDefTypes((prev) => {
      if (prev.includes(t)) return prev.filter((x) => x !== t);
      if (prev.length >= 2) return [prev[1], t];
      return [...prev, t];
    });
  };

  const defGroups = useMemo(
    () => (defTypes.length > 0 ? getDefensiveMatchupGroups(defTypes) : []),
    [defTypes],
  );
  const atkGroups = useMemo(() => getOffensiveMatchupGroups(attackType), [attackType]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Matchup direction" className="flex rounded-xl bg-surface-subtle p-1">
            <button
              type="button"
              aria-pressed={mode === "defending"}
              onClick={() => setMode("defending")}
              className={cn(
                "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                mode === "defending" ? "bg-surface text-ink shadow-sm" : "text-ink-muted",
              )}
            >
              Defending (1–2 types)
            </button>
            <button
              type="button"
              aria-pressed={mode === "attacking"}
              onClick={() => setMode("attacking")}
              className={cn(
                "rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm",
                mode === "attacking" ? "bg-surface text-ink shadow-sm" : "text-ink-muted",
              )}
            >
              Attacking (1 type)
            </button>
          </div>

          {mode === "defending" && defTypes.length > 0 ? (
            <Button variant="ghost" size="sm" onClick={() => setDefTypes([])}>
              Clear types
            </Button>
          ) : null}
        </div>

        <p className="mt-3 text-xs text-ink-subtle">
          {mode === "defending"
            ? "Tap up to 2 types to preview dual-type multipliers (e.g. 4× and ¼×). Picking a 3rd replaces the oldest."
            : "Tap a type to see what it hits super effectively, resists it, or is immune to it."}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {POKEMON_TYPES.map((t) => {
            const selected = mode === "defending" ? defTypes.includes(t) : attackType === t;
            const meta = TYPE_META[t];
            return (
              <button
                key={t}
                type="button"
                aria-pressed={selected}
                onClick={() => (mode === "defending" ? toggleDefType(t) : setAttackType(t))}
                style={
                  selected
                    ? { backgroundColor: meta.bg, color: meta.text, borderColor: meta.dot }
                    : undefined
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold transition-all",
                  selected
                    ? "ring-1 ring-current"
                    : "border-line bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink",
                )}
              >
                <TypeIcon type={t} size={12} />
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "defending" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">
                {defTypes.length === 0
                  ? "Select defending types"
                  : defTypes.length === 1
                    ? "Defending as single type"
                    : "Defending as dual type"}
              </h2>
              {defTypes.length > 0 ? (
                <span className="flex items-center gap-1">
                  {defTypes.map((t) => (
                    <TypeBadge key={t} type={t} size="xs" />
                  ))}
                </span>
              ) : null}
            </div>
            {defTypes.length > 0 ? (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-muted">
                <input
                  type="checkbox"
                  checked={showNeutral}
                  onChange={(e) => setShowNeutral(e.target.checked)}
                  className="h-4 w-4 rounded accent-accent"
                />
                Show 1× neutral types
              </label>
            ) : null}
          </div>

          {defTypes.length === 0 ? (
            <EmptyMatchupsHint />
          ) : (
            <MatchupGroupCards groups={defGroups} showNeutral={showNeutral} kind="defense" />
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Attacking with</h2>
              <TypeBadge type={attackType} size="sm" />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-muted">
              <input
                type="checkbox"
                checked={showNeutral}
                onChange={(e) => setShowNeutral(e.target.checked)}
                className="h-4 w-4 rounded accent-accent"
              />
              Show 1× neutral types
            </label>
          </div>
          <MatchupGroupCards groups={atkGroups} showNeutral={showNeutral} kind="offense" />
        </div>
      )}
    </div>
  );
}

function EmptyMatchupsHint() {
  return (
    <div className="rounded-3xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center text-sm text-ink-muted">
      Pick one or two types above to see grouped multipliers — 1× neutral clutter stays hidden unless you ask for it.
    </div>
  );
}

function groupMeta(multiplier: number, kind: "defense" | "offense"): { title: string; badgeClass: string } {
  if (kind === "defense") {
    switch (multiplier) {
      case 4:
        return { title: "Double weak — takes 4× damage", badgeClass: "bg-accent text-white" };
      case 2:
        return { title: "Weak to — takes 2× damage", badgeClass: "bg-accent-soft text-accent-hover" };
      case 0.5:
        return { title: "Resists — takes ½ damage", badgeClass: "bg-xp-soft text-xp" };
      case 0.25:
        return { title: "Double resists — takes ¼ damage", badgeClass: "bg-xp text-white" };
      case 0:
        return { title: "Immune — takes 0 damage", badgeClass: "bg-ink text-surface" };
      default:
        return { title: "Neutral — normal 1× damage", badgeClass: "bg-surface-subtle text-ink-muted" };
    }
  }
  switch (multiplier) {
    case 2:
      return { title: "Super effective (2×)", badgeClass: "bg-accent-soft text-accent-hover" };
    case 0.5:
      return { title: "Not very effective (½×)", badgeClass: "bg-xp-soft text-xp" };
    case 0:
      return { title: "No effect (0×)", badgeClass: "bg-ink text-surface" };
    default:
      return { title: "Neutral (1×)", badgeClass: "bg-surface-subtle text-ink-muted" };
  }
}

function MatchupGroupCards({
  groups,
  showNeutral,
  kind,
}: {
  groups: MultiplierGroup[];
  showNeutral: boolean;
  kind: "defense" | "offense";
}) {
  const visible = groups.filter((g) => showNeutral || g.multiplier !== 1);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {visible.map((g) => {
        const meta = groupMeta(g.multiplier, kind);
        const highlight = g.multiplier === 4 || (g.multiplier === 0 && kind === "defense");
        return (
          <section
            key={g.multiplier}
            aria-label={formatMultiplier(g.multiplier)}
            className={cn(
              "rounded-2xl border p-4 shadow-card",
              highlight ? "border-accent/30 bg-surface ring-1 ring-accent/15" : "border-line bg-surface",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={cn("tabular rounded-lg px-2.5 py-1 text-sm font-bold", meta.badgeClass)}>
                {formatMultiplier(g.multiplier)}
              </span>
              <span className="text-xs font-medium text-ink-subtle tabular">
                {g.types.length} {g.types.length === 1 ? "type" : "types"}
              </span>
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-ink">{meta.title}</h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {g.types.map((t) => (
                <TypeBadge key={t} type={t} size="xs" />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function StatusesSection() {
  const order: ConditionKey[] = [...PRIMARY_CONDITIONS, "confused", "flinching"];
  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
        Homebrew reminders from your campaign notes. Primary conditions replace each other;{" "}
        <span className="font-semibold text-ink">Confused</span> and{" "}
        <span className="font-semibold text-ink">Flinch</span> can stack alongside them. Turn durations are tracked at your table, not auto-timed here.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {order.map((key) => {
          const meta = STATUS_META[key];
          const isPrimary = (PRIMARY_CONDITIONS as readonly string[]).includes(key);
          return (
            <article key={key} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: meta.dot }}
                    aria-hidden="true"
                  />
                  <span
                    className="rounded-full px-2 py-0.5"
                    style={{ backgroundColor: meta.bg, color: meta.text }}
                  >
                    {meta.label}
                  </span>
                </span>
                <span className="text-[11px] font-medium text-ink-subtle">
                  {isPrimary ? "Primary" : "Secondary"}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{meta.summary}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function AbilitiesSection() {
  const [score, setScore] = useState("14");
  const num = toInt(score, 10, 1, 30);
  const mod = getAttributeModifier(num);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-card">
        <h2 className="font-display text-xl font-semibold text-ink">Ability modifier calculator</h2>
        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Ability score (1–30)</span>
            <input
              type="number"
              min={1}
              max={30}
              value={score}
              aria-label="Ability score"
              onChange={(e) => setScore(e.target.value)}
              className="tabular mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-lg text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <div className="rounded-2xl bg-accent-soft px-4 py-4 text-center text-accent-hover">
            <span className="text-xs font-semibold tracking-wider uppercase">Modifier</span>
            <p className="tabular text-4xl font-bold">{mod >= 0 ? `+${mod}` : mod}</p>
          </div>
          <div className="rounded-2xl bg-xp-soft px-4 py-4 text-center text-xp">
            <span className="text-xs font-semibold tracking-wider uppercase">AC if DEX</span>
            <p className="tabular text-4xl font-bold">{Math.max(0, 10 + mod)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ABILITY_KEYS.map((key) => (
          <div key={key} className="rounded-2xl border border-line bg-surface p-4">
            <p className="font-semibold text-ink">{key.charAt(0).toUpperCase() + key.slice(1)}</p>
            <p className="mt-1 text-xs text-ink-muted">{ABILITY_ROLE[key]}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <h3 className="text-sm font-semibold text-ink">Score to modifier table</h3>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((s) => (
            <div
              key={s}
              className="flex items-center justify-between rounded-lg bg-surface-subtle px-2.5 py-1.5 text-xs"
            >
              <span className="tabular text-ink-muted">{s}</span>
              <span className="tabular font-bold text-ink">{formatModifier(s)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function XpReferenceSection() {
  const profTiers = [
    { range: "1–4", bonus: "+2" },
    { range: "5–8", bonus: "+3" },
    { range: "9–12", bonus: "+4" },
    { range: "13–16", bonus: "+5" },
    { range: "17–20", bonus: "+6" },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
        <h2 className="font-display text-xl font-semibold text-ink">Proficiency bonus</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Standard D&amp;D bonus: 2 + floor((level − 1) / 4).
        </p>
        <ul className="mt-4 space-y-2">
          {profTiers.map((t) => (
            <li
              key={t.range}
              className="flex items-center justify-between rounded-xl bg-surface-subtle px-3.5 py-2.5 text-sm"
            >
              <span className="font-medium text-ink">Levels {t.range}</span>
              <span className="tabular font-bold text-ink">{t.bonus}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl border border-line bg-surface p-5 shadow-card">
        <h2 className="font-display text-xl font-semibold text-ink">Pokémon XP (Medium Fast n³)</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Reaching level L from 0 costs <span className="tabular font-semibold">L³</span> total XP. XP needed to go from level L to L+1 is{" "}
          <span className="tabular font-semibold">3L² + 3L + 1</span> (always at least 7).
        </p>
        <div className="mt-4 max-h-96 overflow-y-auto rounded-2xl border border-line">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-surface-subtle text-ink-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Level</th>
                <th scope="col" className="px-3 py-2 font-semibold">XP to next</th>
                <th scope="col" className="px-3 py-2 font-semibold">Total XP</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((l) => (
                <tr key={l} className="border-t border-line">
                  <td className="tabular px-3 py-2 font-semibold text-ink">{l}</td>
                  <td className="tabular px-3 py-2 text-ink-muted">{xpForNextLevel(l)}</td>
                  <td className="tabular px-3 py-2 text-ink-muted">{totalXpForLevel(l)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
