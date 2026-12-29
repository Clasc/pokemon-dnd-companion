"use client";

import { memo } from "react";
import { useAppStore } from "@/store";
import { STATUS_META } from "@/data/statuses";
import { ABILITY_KEYS, ABILITY_SHORT, formatModifier } from "@/utils/attributes";
import { getHpTier, getHpPercent, hpBarClass, hpTextClass } from "@/utils/hp";
import { MAX_ATTACKS, getPokemonDisplayName, isFainted } from "@/utils/pokemon";
import { MAX_LEVEL, xpForNextLevel } from "@/utils/xp";
import { cn } from "@/utils/cn";
import { Icon } from "@/components/shared/Icon";
import { TypeBadge } from "@/components/shared/TypeBadge";
import { Bar } from "@/components/shared/ui/Bar";
import { IconButton } from "@/components/shared/ui/IconButton";
import { Sprite } from "@/components/shared/ui/Sprite";

export interface PokemonCardProps {
  id: string;
  highlighted?: boolean;
  onOpenDetails: (id: string) => void;
  onOpenHp: (id: string) => void;
  onOpenXp: (id: string) => void;
  onOpenStatus: (id: string) => void;
  onOpenAttackAdd: (id: string) => void;
  onOpenAttackEdit: (id: string, index: number) => void;
}

export const PokemonCard = memo(function PokemonCard({
  id,
  highlighted = false,
  onOpenDetails,
  onOpenHp,
  onOpenXp,
  onOpenStatus,
  onOpenAttackAdd,
  onOpenAttackEdit,
}: PokemonCardProps) {
  const pokemon = useAppStore((s) => s.pokemonTeam[id]);
  const isActive = useAppStore((s) => s.activePokemonId === id);
  const modifyPokemonHP = useAppStore((s) => s.modifyPokemonHP);
  const adjustAttackPP = useAppStore((s) => s.adjustAttackPP);
  const setActivePokemon = useAppStore((s) => s.setActivePokemon);

  if (!pokemon) return null;

  const name = getPokemonDisplayName(pokemon);
  const fainted = isFainted(pokemon);
  const tier = getHpTier(pokemon.currentHP, pokemon.maxHP);
  const maxed = pokemon.level >= MAX_LEVEL;
  const xpNext = xpForNextLevel(pokemon.level);
  const attacks = pokemon.attacks;

  const statusSpoken = fainted
    ? "Fainted"
    : [
        pokemon.status ? STATUS_META[pokemon.status].label : null,
        pokemon.confused ? "Confused" : null,
        pokemon.flinching ? "Flinching" : null,
      ]
        .filter(Boolean)
        .join(", ") || "No conditions";

  return (
    <article
      id={`pokemon-card-${id}`}
      aria-label={name}
      className={cn(
        "flex flex-col rounded-3xl border bg-surface p-3.5 shadow-card transition-colors sm:p-4",
        highlighted
          ? "anim-highlight border-accent"
          : fainted
            ? "border-line"
            : tier === "low"
              ? "border-hp-low/45"
              : isActive
                ? "border-accent/55 ring-2 ring-accent/15"
                : "border-line",
      )}
    >
      {/* 1. Header — details button + sibling active toggle */}
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={() => onOpenDetails(id)}
          aria-label={`Open ${name} details`}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-xl text-left transition-opacity hover:opacity-85"
        >
          <Sprite
            src={pokemon.spriteUrl}
            alt=""
            decorative
            type={pokemon.type1}
            size={56}
            className={fainted ? "opacity-60 grayscale" : ""}
          />
          <div className="min-w-0 flex-1">
            <h3 className={cn("font-display truncate text-lg font-semibold leading-snug", fainted ? "text-ink-muted" : "text-ink")}>
              {name}
            </h3>
            {pokemon.nickname ? (
              <p className="truncate text-xs text-ink-subtle">{pokemon.species}</p>
            ) : null}
            {pokemon.type1 || pokemon.type2 ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                {pokemon.type1 ? <TypeBadge type={pokemon.type1} size="xs" /> : null}
                {pokemon.type2 ? <TypeBadge type={pokemon.type2} size="xs" /> : null}
              </div>
            ) : null}
          </div>
        </button>

        <button
          type="button"
          disabled={fainted}
          aria-pressed={isActive}
          onClick={() => setActivePokemon(isActive ? undefined : id)}
          aria-label={
            fainted
              ? `${name} is fainted and cannot be sent out`
              : isActive
                ? `${name} is active in battle. Tap to bench`
                : `Send out ${name} as active Pokémon`
          }
          className={cn(
            "mt-0.5 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors",
            fainted
              ? "cursor-not-allowed border border-line bg-surface-subtle/50 text-ink-subtle opacity-60"
              : isActive
                ? "bg-accent text-white shadow-sm hover:bg-accent-hover"
                : "border border-line bg-surface-subtle/70 text-ink-muted hover:border-accent/50 hover:bg-accent-soft/50 hover:text-accent-hover",
          )}
        >
          {isActive ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
              Active
            </>
          ) : (
            "Send out"
          )}
        </button>
      </div>

      {/* 2. HP — inline 1-tap steppers + tappable readout for exact/chunk sheet */}
      <div className="mt-3 flex items-center gap-2">
        <div className="min-w-0 flex-1 pr-1">
          <div className="flex items-center justify-between text-[11px] font-semibold text-ink-subtle">
            <span className="tracking-wider uppercase">HP</span>
            <span className="tabular">{Math.round(getHpPercent(pokemon.currentHP, pokemon.maxHP))}%</span>
          </div>
          <Bar
            value={pokemon.currentHP}
            max={pokemon.maxHP}
            colorClass={hpBarClass(tier)}
            size="md"
            label={`${name} HP bar`}
            className="mt-1"
          />
        </div>
        <IconButton
          label={`Deal 1 damage to ${name}`}
          variant="subtle"
          size="md"
          disabled={fainted}
          onClick={() => modifyPokemonHP(id, -1)}
        >
          <Icon name="minus" size={16} />
        </IconButton>
        <button
          type="button"
          onClick={() => onOpenHp(id)}
          aria-label={`Adjust HP for ${name}, currently ${pokemon.currentHP} of ${pokemon.maxHP}`}
          className={cn(
            "tabular h-11 min-w-[64px] rounded-xl px-1.5 text-center text-sm font-bold transition-colors hover:bg-surface-subtle",
            hpTextClass(tier),
          )}
        >
          {pokemon.currentHP}
          <span className="text-xs font-medium text-ink-subtle">/{pokemon.maxHP}</span>
        </button>
        <IconButton
          label={`Heal 1 HP for ${name}`}
          variant="subtle"
          size="md"
          disabled={pokemon.currentHP >= pokemon.maxHP}
          onClick={() => modifyPokemonHP(id, 1)}
        >
          <Icon name="plus" size={16} />
        </IconButton>
      </div>

      {/* 3. XP — full-width row button, opens directly on XP */}
      <button
        type="button"
        onClick={() => onOpenXp(id)}
        aria-label={`Adjust XP for ${name}, level ${pokemon.level}, ${pokemon.xpIntoLevel} of ${xpNext} XP`}
        className="mt-2 flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition-colors hover:bg-surface-subtle"
      >
        <span className="tabular shrink-0 rounded-md bg-xp-soft px-1.5 py-0.5 text-[11px] font-bold text-xp">
          Lv {pokemon.level}
        </span>
        <Bar
          value={maxed ? 1 : pokemon.xpIntoLevel}
          max={maxed ? 1 : xpNext}
          colorClass="bg-xp-bar"
          size="xs"
          label={`${name} XP`}
          className="flex-1"
        />
        <span className="tabular shrink-0 text-[11px] font-medium text-ink-muted">
          {maxed ? "MAX" : `${pokemon.xpIntoLevel}/${xpNext}`}
        </span>
      </button>

      {/* 4. Status — one generous button with condition chips */}
      <button
        type="button"
        onClick={() => onOpenStatus(id)}
        aria-label={`Status for ${name}: ${statusSpoken}. Tap to change`}
        className="mt-0.5 flex min-h-[38px] w-full flex-wrap items-center gap-1.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-surface-subtle"
      >
        {fainted ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-hp-fainted" aria-hidden="true" />
            Fainted
          </span>
        ) : (
          <>
            {pokemon.status ? (
              <StatusPill metaKey={pokemon.status} />
            ) : (
              <span className="inline-flex items-center rounded-full border border-dashed border-line-strong px-2.5 py-0.5 text-xs font-medium text-ink-subtle">
                + Status
              </span>
            )}
            {pokemon.confused ? <StatusPill metaKey="confused" /> : null}
            {pokemon.flinching ? <StatusPill metaKey="flinching" /> : null}
          </>
        )}
      </button>

      {/* 5. AC + ability modifiers — read-only, clean grid */}
      <div className="mt-2.5 grid grid-cols-7 items-center gap-0.5 border-t border-line pt-2.5 text-center">
        <div className="flex flex-col items-center">
          <span className="flex items-center gap-0.5 text-[11px] font-semibold text-ink-subtle">
            <Icon name="shield" size={11} />AC
          </span>
          <span className="tabular text-xs font-bold text-ink">{pokemon.armorClass}</span>
        </div>
        {ABILITY_KEYS.map((k) => (
          <div key={k} className="flex flex-col items-center">
            <span className="text-[11px] font-semibold text-ink-subtle">{ABILITY_SHORT[k]}</span>
            <span className="tabular text-xs font-bold text-ink">{formatModifier(pokemon.attributes[k])}</span>
          </div>
        ))}
      </div>

      {/* 6. Attacks — compact 2x2 of occupied moves + single Add slot */}
      <div className="mt-3">
        {attacks.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {attacks.map((move, index) => {
              const outOfPp = move.currentPp <= 0;
              const bonusShort = move.moveBonus !== 0 ? (move.moveBonus > 0 ? `+${move.moveBonus}` : move.moveBonus) : "";
              return (
                <div
                  key={`${move.name}-${index}`}
                  className={cn(
                    "flex overflow-hidden rounded-xl border transition-colors",
                    fainted
                      ? "border-line bg-surface-subtle/40"
                      : outOfPp
                        ? "border-[#f0d3cc] bg-accent-soft/40"
                        : "border-line bg-surface-subtle/50 hover:border-line-strong",
                  )}
                >
                  <button
                    type="button"
                    disabled={fainted}
                    onClick={() => {
                      if (outOfPp) {
                        onOpenAttackEdit(id, index);
                      } else {
                        adjustAttackPP(id, index, -1);
                      }
                    }}
                    aria-label={
                      fainted
                        ? `${move.name}, disabled while ${name} is fainted`
                        : outOfPp
                          ? `${move.name} is out of PP — restore PP`
                          : `Use ${move.name}, ${move.currentPp} of ${move.maxPp} PP remaining`
                    }
                    className={cn(
                      "flex min-w-0 flex-1 flex-col justify-between gap-1 px-2.5 py-2 text-left transition-colors duration-150",
                      fainted
                        ? "cursor-not-allowed opacity-55"
                        : "hover:bg-surface-subtle active:bg-accent-soft",
                    )}
                  >
                    <span className="truncate text-xs font-semibold leading-snug text-ink">
                      {move.name}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-1 text-[11px] leading-none text-ink-muted">
                      {move.damageDice || bonusShort ? (
                        <span className="tabular">
                          {move.damageDice ?? ""}
                          {bonusShort}
                        </span>
                      ) : null}
                      {move.damageDice || bonusShort ? <span aria-hidden="true">·</span> : null}
                      <span>{move.actionType === "bonus action" ? "Bonus" : "Action"}</span>
                    </span>
                    <span className="flex items-baseline justify-between gap-1">
                      <span className={cn("tabular text-xs font-bold", outOfPp ? "text-hp-low" : "text-ink")}>
                        {move.currentPp}
                        <span className="font-medium text-ink-subtle">/{move.maxPp}</span>
                      </span>
                      {outOfPp && !fainted ? (
                        <span className="text-[11px] font-semibold text-accent">Restore</span>
                      ) : null}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAttackEdit(id, index)}
                    aria-label={`Edit ${move.name}`}
                    title={`Edit ${move.name}`}
                    className="flex w-9 shrink-0 items-center justify-center border-l border-line text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
                  >
                    <Icon name="sliders" size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {attacks.length < MAX_ATTACKS ? (
          <button
            type="button"
            onClick={() => onOpenAttackAdd(id)}
            aria-label={`Add attack to ${name}`}
            className={cn(
              "flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong text-xs font-semibold text-ink-muted transition-colors hover:border-accent hover:bg-accent-soft/40 hover:text-accent-hover",
              attacks.length > 0 ? "mt-2" : "",
            )}
          >
            <Icon name="plus" size={14} />
            Add attack
            <span className="tabular font-normal text-ink-subtle">({attacks.length}/{MAX_ATTACKS})</span>
          </button>
        ) : null}
      </div>
    </article>
  );
});

function StatusPill({ metaKey }: { metaKey: keyof typeof STATUS_META }) {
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
