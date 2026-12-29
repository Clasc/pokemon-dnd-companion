"use client";

import { useState } from "react";
import { useAppStore } from "@/store";
import { STATUS_META } from "@/data/statuses";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Sprite } from "@/components/shared/ui/Sprite";
import { cn } from "@/utils/cn";
import { formatCompactNumber } from "@/utils/format";
import {
  POKE_CENTER_COST_PER_POKEMON,
  getPokemonDisplayName,
  isFainted,
} from "@/utils/pokemon";
import type { Pokemon } from "@/types/pokemon";

type RestTab = "pokecenter" | "longrest";

interface RestSheetProps {
  open: boolean;
  onClose: () => void;
}

function pokemonNeedsRecovery(pokemon: Pokemon): boolean {
  if (pokemon.currentHP < pokemon.maxHP) return true;
  if (pokemon.status || pokemon.confused || pokemon.flinching) return true;
  return pokemon.attacks.some((a) => a.currentPp < a.maxPp);
}

function describeRecoveryNeeds(pokemon: Pokemon): string {
  const parts: string[] = [];
  if (isFainted(pokemon)) {
    parts.push("Fainted (0 HP)");
  } else if (pokemon.currentHP < pokemon.maxHP) {
    parts.push(`HP ${pokemon.currentHP}/${pokemon.maxHP}`);
  }
  const spentMoves = pokemon.attacks.filter((a) => a.currentPp < a.maxPp).length;
  if (spentMoves > 0) {
    parts.push(`${spentMoves} ${spentMoves === 1 ? "move" : "moves"} spent PP`);
  }
  if (pokemon.status) parts.push(STATUS_META[pokemon.status].label);
  if (pokemon.confused) parts.push("Confused");
  if (pokemon.flinching) parts.push("Flinching");
  return parts.length > 0 ? parts.join(" · ") : "Already at full HP & PP";
}

export function RestSheet({ open, onClose }: RestSheetProps) {
  const trainer = useAppStore((s) => s.trainer);
  const pokemonTeam = useAppStore((s) => s.pokemonTeam);
  const visitPokeCenter = useAppStore((s) => s.visitPokeCenter);
  const takeLongRest = useAppStore((s) => s.takeLongRest);
  const restoreRecoverySnapshot = useAppStore((s) => s.restoreRecoverySnapshot);
  const { showToast } = useToast();

  const partyEntries = Object.entries(pokemonTeam);
  const [tab, setTab] = useState<RestTab>(() =>
    partyEntries.length > 0 ? "pokecenter" : "longrest",
  );
  const [healHpAndStatus, setHealHpAndStatus] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const [id, p] of Object.entries(pokemonTeam)) {
      if (pokemonNeedsRecovery(p)) initial.add(id);
    }
    return initial;
  });

  if (!trainer) return null;

  const validSelectedIds = partyEntries
    .map(([id]) => id)
    .filter((id) => selectedIds.has(id));
  const selectedCount = validSelectedIds.length;
  const pokeCenterCost = selectedCount * POKE_CENTER_COST_PER_POKEMON;
  const canAfford = pokeCenterCost <= trainer.pokedollars;

  const injuredTrainer = trainer.currentHP < trainer.maxHP;
  const partyNeedHpOrStatus = partyEntries.filter(
    ([, p]) => p.currentHP < p.maxHP || Boolean(p.status || p.confused || p.flinching),
  ).length;
  const partyNeedPp = partyEntries.filter(([, p]) =>
    p.attacks.some((a) => a.currentPp < a.maxPp),
  ).length;

  const togglePokemon = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = partyEntries.length > 0 && selectedCount === partyEntries.length;

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(partyEntries.map(([id]) => id)));
    }
  };

  const handlePokeCenterConfirm = () => {
    const res = visitPokeCenter(validSelectedIds, { healHpAndStatus });
    if (!res) return;
    onClose();
    showToast(
      `Restored ${res.count} ${res.count === 1 ? "Pokémon" : "Pokémon"} at Poké Center (−${formatCompactNumber(res.cost)} PD)`,
      {
        variant: "success",
        action: {
          label: "Undo",
          onClick: () => restoreRecoverySnapshot(res.snapshot),
        },
      },
    );
  };

  const handleLongRestConfirm = () => {
    const snapshot = takeLongRest();
    if (!snapshot) return;
    onClose();
    showToast("Completed Long Rest — HP, PP, and conditions restored", {
      variant: "success",
      action: {
        label: "Undo",
        onClick: () => restoreRecoverySnapshot(snapshot),
      },
    });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Rest & Recovery"
      subtitle="Visit a Poké Center on the road or camp for a free Long Rest."
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          {tab === "pokecenter" ? (
            <Button
              variant="primary"
              className="flex-[1.6]"
              disabled={selectedCount === 0 || !canAfford}
              onClick={handlePokeCenterConfirm}
            >
              {selectedCount > 0
                ? `Heal at Poké Center (${formatCompactNumber(pokeCenterCost)} PD)`
                : "Select Pokémon"}
            </Button>
          ) : (
            <Button variant="primary" className="flex-[1.6]" onClick={handleLongRestConfirm}>
              Take Long Rest
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {/* Recovery mode toggle */}
        <div
          role="group"
          aria-label="Recovery option"
          className="grid grid-cols-2 rounded-2xl border border-line bg-surface-subtle p-1"
        >
          <button
            type="button"
            aria-pressed={tab === "pokecenter"}
            onClick={() => setTab("pokecenter")}
            className={cn(
              "rounded-xl px-3 py-2.5 text-center text-sm font-semibold transition-all",
              tab === "pokecenter"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Poké Center
            <span className="tabular ml-1.5 text-xs font-normal text-ink-subtle">
              {POKE_CENTER_COST_PER_POKEMON} PD
            </span>
          </button>
          <button
            type="button"
            aria-pressed={tab === "longrest"}
            onClick={() => setTab("longrest")}
            className={cn(
              "rounded-xl px-3 py-2.5 text-center text-sm font-semibold transition-all",
              tab === "longrest"
                ? "bg-surface text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Long Rest
            <span className="ml-1.5 text-xs font-normal text-ink-subtle">Free</span>
          </button>
        </div>

        {tab === "pokecenter" ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-subtle/60 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  Pokédollars
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-ink">
                  <Icon name="coin" size={18} className="text-accent" />
                  <span className="tabular">{formatCompactNumber(trainer.pokedollars)} PD</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
                  Service cost
                </p>
                <p className="tabular mt-0.5 text-sm font-semibold text-ink">
                  {formatCompactNumber(pokeCenterCost)} PD
                  <span className="ml-1 text-xs font-normal text-ink-muted">
                    ({selectedCount} × {POKE_CENTER_COST_PER_POKEMON})
                  </span>
                </p>
              </div>
            </div>

            {partyEntries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong bg-surface-subtle/35 p-5 text-center text-sm text-ink-muted">
                No Pokémon in your party yet. Take a Long Rest if your Trainer needs HP recovery.
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                      Select Pokémon ({selectedCount}/{partyEntries.length})
                    </h3>
                    <button
                      type="button"
                      onClick={handleToggleAll}
                      className="text-xs font-semibold text-accent hover:text-accent-hover"
                    >
                      {allSelected ? "Clear selection" : "Select all"}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {partyEntries.map(([id, pokemon]) => {
                      const name = getPokemonDisplayName(pokemon);
                      const selected = selectedIds.has(id);
                      const fainted = isFainted(pokemon);
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => togglePokemon(id)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors",
                            selected
                              ? "border-accent/60 bg-accent-soft/45"
                              : "border-line bg-surface hover:bg-surface-subtle/60",
                          )}
                        >
                          <Sprite
                            src={pokemon.spriteUrl}
                            alt=""
                            decorative
                            type={pokemon.type1}
                            size={40}
                            className={fainted ? "opacity-55 grayscale" : ""}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="font-display block truncate text-sm font-semibold text-ink">
                              {name}
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {describeRecoveryNeeds(pokemon)}
                            </span>
                          </span>
                          <span className="tabular shrink-0 text-xs font-semibold text-ink-muted">
                            {POKE_CENTER_COST_PER_POKEMON} PD
                          </span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                              selected
                                ? "border-accent bg-accent text-white"
                                : "border-line-strong bg-surface",
                            )}
                          >
                            {selected ? <Icon name="check" size={14} /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={healHpAndStatus}
                  aria-label="Also restore HP and clear conditions"
                  onClick={() => setHealHpAndStatus((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3.5 py-3 text-left transition-colors hover:bg-surface-subtle/60"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">
                      Also restore HP &amp; clear conditions
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      Turn off to restore only attack PP at the Poké Center.
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
                      healHpAndStatus ? "justify-end bg-accent" : "justify-start bg-line-strong",
                    )}
                  >
                    <span className="h-5 w-5 rounded-full bg-surface shadow-sm" />
                  </span>
                </button>
              </>
            )}

            {!canAfford ? (
              <p
                role="alert"
                className="rounded-xl border border-[#f3c4bc] bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-hp-low"
              >
                Not enough Pokédollars ({formatCompactNumber(trainer.pokedollars)} PD available) — uncheck a Pokémon or take a Long Rest.
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                  Camp recovery summary
                </span>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-hp-high">
                  Free (0 PD)
                </span>
              </div>

              <ul className="space-y-2 text-sm text-ink">
                <li className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2">
                  <span className="text-ink-muted">Trainer HP</span>
                  <span className="tabular font-semibold text-ink">
                    {injuredTrainer
                      ? `${trainer.currentHP}/${trainer.maxHP} → ${trainer.maxHP}/${trainer.maxHP}`
                      : `Full (${trainer.maxHP}/${trainer.maxHP})`}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2">
                  <span className="text-ink-muted">Party HP &amp; conditions</span>
                  <span className="tabular font-semibold text-ink">
                    {partyEntries.length === 0
                      ? "No Pokémon"
                      : partyNeedHpOrStatus > 0
                        ? `Heals ${partyNeedHpOrStatus} Pokémon`
                        : "All full & clear"}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2">
                  <span className="text-ink-muted">Party attack PP</span>
                  <span className="tabular font-semibold text-ink">
                    {partyEntries.length === 0
                      ? "No Pokémon"
                      : partyNeedPp > 0
                        ? `Refills ${partyNeedPp} Pokémon`
                        : "All PP full"}
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-xs leading-relaxed text-ink-muted">
              A Long Rest heals your Trainer and entire party to full HP, clears all conditions, revives fainted Pokémon, and restores all spent PP without spending Pokédollars.
            </p>
          </div>
        )}
      </div>
    </Sheet>
  );
}
