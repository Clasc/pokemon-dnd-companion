"use client";

import { useAppStore } from "@/store";
import { STATUS_META } from "@/data/statuses";
import { formatCompactNumber } from "@/utils/format";
import { getHpTier, hpBarClass, hpRingHex } from "@/utils/hp";
import { formatModifier } from "@/utils/attributes";
import { MAX_PARTY_SIZE, getPokemonDisplayName, isFainted } from "@/utils/pokemon";
import { Icon } from "@/components/shared/Icon";
import { Bar } from "@/components/shared/ui/Bar";
import { Sprite } from "@/components/shared/ui/Sprite";
import { cn } from "@/utils/cn";

interface TrainerStripProps {
  onOpenProfile: () => void;
  onOpenHp: () => void;
  onOpenMoney: () => void;
  onOpenBag: () => void;
  onSelectPartyMember: (id: string) => void;
  onAddPokemon: () => void;
}

function getInitial(name: string): string {
  const first = name.trim().split(/\s+/).filter(Boolean)[0];
  return first ? first[0].toUpperCase() : "T";
}

export function TrainerStrip({
  onOpenProfile,
  onOpenHp,
  onOpenMoney,
  onOpenBag,
  onSelectPartyMember,
  onAddPokemon,
}: TrainerStripProps) {
  const trainer = useAppStore((s) => s.trainer);
  const pokemonTeam = useAppStore((s) => s.pokemonTeam);
  const activePokemonId = useAppStore((s) => s.activePokemonId);

  if (!trainer) return null;

  const partyEntries = Object.entries(pokemonTeam);
  const tier = getHpTier(trainer.currentHP, trainer.maxHP);
  const totalItems = trainer.inventory.reduce((sum, i) => sum + i.quantity, 0);
  const partyCount = partyEntries.length;

  return (
    <section
      aria-label="Trainer summary"
      className="rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5"
    >
      {/* Identity row — full width so class & level never truncate */}
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label={`Edit trainer profile for ${trainer.name}`}
        className="flex w-full items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-85"
      >
        <span className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-xl font-semibold text-accent-hover">
          {getInitial(trainer.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block truncate text-xl font-semibold text-ink">
            {trainer.name || "Trainer"}
          </span>
          <span className="block truncate text-xs text-ink-muted">
            {trainer.class} · <span className="tabular">Lv {trainer.level}</span>
          </span>
        </span>
        <Icon name="chevron-right" size={18} className="shrink-0 text-ink-subtle" />
      </button>

      {/* Party portrait pips strip */}
      <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface-subtle/45 px-3 py-1.5">
        <span className="text-xs font-semibold text-ink-muted">
          Team{" "}
          <span className="tabular font-normal text-ink-subtle">
            {partyCount}/{MAX_PARTY_SIZE}
          </span>
        </span>
        <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Party ${partyCount} of 6`}>
          {Array.from({ length: MAX_PARTY_SIZE }, (_, i) => {
            const entry = partyEntries[i];
            if (!entry) {
              return (
                <button
                  key={`empty-${i}`}
                  type="button"
                  onClick={onAddPokemon}
                  aria-label={`Add Pokémon — slot ${i + 1} empty`}
                  title="Add Pokémon"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-surface hover:text-accent"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-line-strong">
                    <Icon name="plus" size={11} />
                  </span>
                </button>
              );
            }
            const [id, p] = entry;
            const pTier = getHpTier(p.currentHP, p.maxHP);
            const fainted = isFainted(p);
            const isActive = activePokemonId === id;
            const dotColor = p.status
              ? STATUS_META[p.status].dot
              : p.confused
                ? STATUS_META.confused.dot
                : undefined;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPartyMember(id)}
                aria-label={`${getPokemonDisplayName(p)} — HP ${p.currentHP} of ${p.maxHP}${fainted ? ", fainted" : p.status ? `, ${STATUS_META[p.status].label}` : ""}${isActive ? ", active" : ""}. Jump to card`}
                title={getPokemonDisplayName(p)}
                className={cn(
                  "relative flex h-8 w-8 items-center justify-center rounded-full bg-surface",
                  isActive ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : "",
                )}
                style={{ boxShadow: `inset 0 0 0 2px ${hpRingHex(pTier)}` }}
              >
                <Sprite
                  src={p.spriteUrl}
                  alt=""
                  decorative
                  type={p.type1}
                  size={24}
                  shape="circle"
                  className={fainted ? "grayscale opacity-50" : ""}
                />
                {dotColor ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-surface"
                    style={{ backgroundColor: dotColor }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Three quick stat cells */}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onOpenHp}
          aria-label={`Trainer HP ${trainer.currentHP} of ${trainer.maxHP} — open HP controls`}
          className="flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle/55 p-2.5 text-left transition-colors hover:bg-surface-subtle sm:p-3"
        >
          <span className="block text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">HP</span>
          <span className={`tabular mt-0.5 block text-lg font-bold sm:text-xl ${tier === "low" || tier === "fainted" ? "text-hp-low" : "text-ink"}`}>
            {trainer.currentHP}
            <span className="text-xs font-medium text-ink-subtle sm:text-sm">/{trainer.maxHP}</span>
          </span>
          <Bar value={trainer.currentHP} max={trainer.maxHP} colorClass={hpBarClass(tier)} size="xs" label="Trainer HP" className="mt-2" />
        </button>

        <button
          type="button"
          onClick={onOpenMoney}
          aria-label={`Pokédollars ${formatCompactNumber(trainer.pokedollars)} — open money controls`}
          className="flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle/55 p-2.5 text-left transition-colors hover:bg-surface-subtle sm:p-3"
        >
          <span className="block text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">Pokédollars</span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1 text-lg font-bold text-ink sm:text-xl">
            <Icon name="coin" size={17} className="shrink-0 text-accent" />
            <span className="tabular min-w-0 truncate">{formatCompactNumber(trainer.pokedollars)}</span>
          </span>
          <span className="mt-2 block text-[11px] text-ink-subtle">Spend or add</span>
        </button>

        <button
          type="button"
          onClick={onOpenBag}
          aria-label={`Bag with ${totalItems} items — open bag`}
          className="flex flex-col justify-between rounded-2xl border border-line bg-surface-subtle/55 p-2.5 text-left transition-colors hover:bg-surface-subtle sm:p-3"
        >
          <span className="block text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">Bag</span>
          <span className="mt-0.5 flex items-center gap-1 text-lg font-bold text-ink sm:text-xl">
            <Icon name="bag" size={16} className="shrink-0 text-ink-muted" />
            <span className="tabular">{totalItems}</span>
          </span>
          <span className="mt-2 block text-[11px] text-ink-subtle">
            {trainer.inventory.length} {trainer.inventory.length === 1 ? "stack" : "stacks"}
          </span>
        </button>
      </div>

      {/* Ability modifiers band — character-sheet dividers */}
      <button
        type="button"
        onClick={onOpenProfile}
        aria-label="Edit trainer ability scores"
        className="mt-3 grid w-full grid-cols-6 divide-x divide-line rounded-2xl border border-line py-2 text-center transition-colors hover:bg-surface-subtle/60"
      >
        {(
          [
            ["STR", trainer.attributes.strength],
            ["DEX", trainer.attributes.dexterity],
            ["CON", trainer.attributes.constitution],
            ["INT", trainer.attributes.intelligence],
            ["WIS", trainer.attributes.wisdom],
            ["CHA", trainer.attributes.charisma],
          ] as const
        ).map(([short, score]) => (
          <span key={short} className="flex flex-col items-center">
            <span className="text-[11px] font-semibold text-ink-subtle">{short}</span>
            <span className="tabular text-sm font-bold text-ink">{formatModifier(score)}</span>
          </span>
        ))}
      </button>
    </section>
  );
}
