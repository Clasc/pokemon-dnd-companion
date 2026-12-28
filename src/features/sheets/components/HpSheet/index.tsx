"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { getHpPercent, getHpTier, hpBarClass } from "@/utils/hp";
import { getPokemonDisplayName, isFainted } from "@/utils/pokemon";
import { Bar } from "@/components/shared/ui/Bar";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Sprite } from "@/components/shared/ui/Sprite";

export type HpTarget = { type: "trainer" } | { type: "pokemon"; id: string };

interface HpSheetProps {
  open: boolean;
  onClose: () => void;
  target: HpTarget;
}

export function HpSheet({ open, onClose, target }: HpSheetProps) {
  const trainer = useAppStore((s) => (target.type === "trainer" ? s.trainer : null));
  const pokemon = useAppStore((s) =>
    target.type === "pokemon" ? s.pokemonTeam[target.id] : undefined,
  );

  const modifyTrainerHP = useAppStore((s) => s.modifyTrainerHP);
  const setTrainerHP = useAppStore((s) => s.setTrainerHP);
  const modifyPokemonHP = useAppStore((s) => s.modifyPokemonHP);
  const setPokemonHP = useAppStore((s) => s.setPokemonHP);

  const isTrainer = target.type === "trainer";
  const currentHP = isTrainer ? trainer?.currentHP ?? 0 : pokemon?.currentHP ?? 0;
  const maxHP = isTrainer ? trainer?.maxHP ?? 1 : pokemon?.maxHP ?? 1;
  const title = isTrainer
    ? trainer?.name || "Trainer"
    : pokemon
      ? getPokemonDisplayName(pokemon)
      : "Pokémon";

  const [exactInput, setExactInput] = useState(String(currentHP));
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    setExactInput(String(currentHP));
  }, [currentHP]);

  const tier = getHpTier(currentHP, maxHP);
  const percent = Math.round(getHpPercent(currentHP, maxHP));
  const fainted = !isTrainer && pokemon ? isFainted(pokemon) : currentHP === 0;

  const applyDelta = (delta: number) => {
    if (isTrainer) modifyTrainerHP(delta);
    else if (target.type === "pokemon") modifyPokemonHP(target.id, delta);
  };

  const applySet = (value: number) => {
    if (isTrainer) setTrainerHP(value);
    else if (target.type === "pokemon") setPokemonHP(target.id, value);
  };

  const handleExactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(exactInput);
    if (exactInput.trim() === "" || !Number.isFinite(n) || n < 0) {
      setError("Enter a number of 0 or more.");
      return;
    }
    setError(undefined);
    applySet(n);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${title} · HP`}
      subtitle="Changes apply immediately."
      footer={
        <Button variant="primary" className="w-full" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-5">
        {/* HP readout card */}
        <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4">
          <div className="mb-3 flex items-center gap-3">
            {pokemon ? (
              <Sprite
                src={pokemon.spriteUrl}
                alt=""
                decorative
                type={pokemon.type1}
                size={44}
                shape="rounded"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">HP</span>
                <span className={`tabular text-2xl font-bold ${fainted ? "text-hp-low" : "text-ink"}`}>
                  {currentHP} <span className="text-base font-medium text-ink-muted">/ {maxHP}</span>
                </span>
              </div>
              <Bar
                value={currentHP}
                max={maxHP}
                colorClass={hpBarClass(tier)}
                size="md"
                label={`${title} HP`}
                className="mt-2"
              />
            </div>
          </div>
          {fainted ? (
            <p className="text-xs font-medium text-hp-low">
              {percent === 0 ? "At 0 HP — heal to revive." : ""}
            </p>
          ) : (
            <p className="text-right text-xs text-ink-subtle tabular">{percent}% remaining</p>
          )}
        </div>

        {fainted && target.type === "pokemon" ? (
          <div className="flex flex-wrap gap-2 rounded-2xl border border-[#f3c4bc] bg-accent-soft p-3.5">
            <Button variant="primary" size="md" onClick={() => applySet(Math.max(1, Math.ceil(maxHP * 0.5)))}>
              Revive at 50% HP
            </Button>
            <Button variant="secondary" size="md" onClick={() => applySet(maxHP)}>
              Full revive
            </Button>
          </div>
        ) : null}

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">Take damage</h3>
          <div className="grid grid-cols-4 gap-2">
            {[25, 10, 5, 1].map((amount) => (
              <Button
                key={`dmg-${amount}`}
                variant="subtle"
                size="md"
                onClick={() => applyDelta(-amount)}
                disabled={currentHP === 0}
                className="tabular text-base"
                aria-label={`Take ${amount} damage`}
              >
                −{amount}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">Heal</h3>
          <div className="grid grid-cols-4 gap-2">
            {[1, 5, 10, 25].map((amount) => (
              <Button
                key={`heal-${amount}`}
                variant="subtle"
                size="md"
                onClick={() => applyDelta(amount)}
                disabled={currentHP >= maxHP}
                aria-label={`Heal ${amount} HP`}
                className="text-base"
              >
                <span className="tabular text-hp-high">+{amount}</span>
              </Button>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => applySet(maxHP)}
              disabled={currentHP >= maxHP}
              className="flex-1"
            >
              Full heal
            </Button>
          </div>
        </div>

        <form onSubmit={handleExactSubmit} noValidate className="space-y-3 border-t border-line pt-4">
          <Field id="hp-exact" label="Set exact HP" error={error} hint={`0 to ${maxHP}`}>
            {(inputProps) => (
              <div className="flex gap-2">
                <input
                  {...inputProps}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={maxHP}
                  value={exactInput}
                  onChange={(e) => {
                    setExactInput(e.target.value);
                    setError(undefined);
                  }}
                  className={`${inputClasses(Boolean(error))} tabular flex-1`}
                />
                <Button variant="primary" size="md" type="submit">
                  Set HP
                </Button>
              </div>
            )}
          </Field>
        </form>
      </div>
    </Sheet>
  );
}
