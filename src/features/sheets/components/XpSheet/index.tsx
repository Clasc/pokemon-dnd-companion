"use client";

import { useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { useToast } from "@/components/shared/Toast";
import { Bar } from "@/components/shared/ui/Bar";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Sprite } from "@/components/shared/ui/Sprite";
import { getPokemonDisplayName } from "@/utils/pokemon";
import { MAX_LEVEL, xpForNextLevel } from "@/utils/xp";

interface XpSheetProps {
  open: boolean;
  onClose: () => void;
  pokemonId: string;
  onOpenDetails?: (pokemonId: string) => void;
}

export function XpSheet({ open, onClose, pokemonId, onOpenDetails }: XpSheetProps) {
  const pokemon = useAppStore((s) => s.pokemonTeam[pokemonId]);
  const adjustExperience = useAppStore((s) => s.adjustExperience);
  const { showToast } = useToast();

  const [amount, setAmount] = useState("50");
  const [error, setError] = useState<string | undefined>();

  const title = pokemon ? getPokemonDisplayName(pokemon) : "Pokémon";

  const applyDelta = (delta: number) => {
    const result = adjustExperience(pokemonId, delta);
    if (result && result.levelsGained > 0) {
      showToast(`${title} reached Lv ${result.level}!`, {
        variant: "success",
        action: onOpenDetails
          ? {
              label: "Adjust stats",
              onClick: () => {
                onClose();
                onOpenDetails(pokemonId);
              },
            }
          : undefined,
      });
    }
  };

  const handleCustom = (direction: 1 | -1) => {
    const n = Number(amount);
    if (amount.trim() === "" || !Number.isFinite(n) || n <= 0) {
      setError("Enter an XP amount above 0.");
      return;
    }
    setError(undefined);
    applyDelta(Math.round(n) * direction);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleCustom(1);
  };

  const maxed = pokemon ? pokemon.level >= MAX_LEVEL : false;
  const xpNext = pokemon ? xpForNextLevel(pokemon.level) : 1;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${title} · XP`}
      subtitle="Medium Fast curve (n³) — adjust XP and level up right here."
      footer={
        <Button variant="primary" className="w-full" onClick={onClose}>
          Done
        </Button>
      }
    >
      {pokemon ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4">
            <div className="flex items-center gap-3">
              <Sprite src={pokemon.spriteUrl} alt="" decorative type={pokemon.type1} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="rounded-md bg-xp-soft px-2 py-0.5 text-xs font-bold text-xp tabular">
                    Lv {pokemon.level}
                  </span>
                  <span className="tabular text-sm font-semibold text-ink">
                    {maxed ? "MAX LEVEL" : `${pokemon.xpIntoLevel} / ${xpNext} XP`}
                  </span>
                </div>
                <Bar
                  value={maxed ? 1 : pokemon.xpIntoLevel}
                  max={maxed ? 1 : xpNext}
                  colorClass="bg-xp-bar"
                  size="md"
                  label={`${title} XP to next level`}
                  className="mt-2.5"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">Quick XP</h3>
            <div className="grid grid-cols-4 gap-2">
              {[10, 25, 50, 100].map((n) => (
                <Button
                  key={n}
                  variant="subtle"
                  onClick={() => applyDelta(n)}
                  disabled={maxed}
                  aria-label={`Add ${n} XP`}
                  className="tabular"
                >
                  +{n}
                </Button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <Field id="xp-custom" label="Custom XP amount" error={error} hint="Add or subtract">
              {(inputProps) => (
                <div className="space-y-2.5">
                  <input
                    {...inputProps}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setError(undefined);
                    }}
                    className={`${inputClasses(Boolean(error))} tabular`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      type="button"
                      onClick={() => handleCustom(1)}
                      disabled={maxed}
                    >
                      + Add XP
                    </Button>
                    <Button
                      variant="secondary"
                      type="button"
                      onClick={() => handleCustom(-1)}
                      disabled={pokemon.xpIntoLevel === 0}
                    >
                      − Subtract XP
                    </Button>
                  </div>
                </div>
              )}
            </Field>
          </form>
          <p className="text-xs leading-relaxed text-ink-subtle">
            Next level costs <span className="tabular font-semibold">{xpNext || "—"}</span> XP
            (3L² + 3L + 1). Level 1 starts at 7 XP; stats themselves stay under your DM&apos;s rules.
          </p>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">This Pokémon is no longer in your party.</p>
      )}
    </Sheet>
  );
}
