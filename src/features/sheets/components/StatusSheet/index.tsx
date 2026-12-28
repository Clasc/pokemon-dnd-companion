"use client";

import { useAppStore } from "@/store";
import { PRIMARY_CONDITIONS, STATUS_META } from "@/data/statuses";
import { getPokemonDisplayName, isFainted } from "@/utils/pokemon";
import { cn } from "@/utils/cn";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Sprite } from "@/components/shared/ui/Sprite";

interface StatusSheetProps {
  open: boolean;
  onClose: () => void;
  pokemonId: string;
}

export function StatusSheet({ open, onClose, pokemonId }: StatusSheetProps) {
  const pokemon = useAppStore((s) => s.pokemonTeam[pokemonId]);
  const setStatus = useAppStore((s) => s.setStatus);
  const setConfused = useAppStore((s) => s.setConfused);
  const setFlinching = useAppStore((s) => s.setFlinching);
  const clearConditions = useAppStore((s) => s.clearConditions);
  const setPokemonHP = useAppStore((s) => s.setPokemonHP);

  const name = pokemon ? getPokemonDisplayName(pokemon) : "Pokémon";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`${name} · Status`}
      subtitle="One primary condition; Confused and Flinch can stack alongside it."
      footer={
        <Button variant="primary" className="w-full" onClick={onClose}>
          Done
        </Button>
      }
    >
      {pokemon && isFainted(pokemon) ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface-subtle p-4 text-center">
            <Sprite
              src={pokemon.spriteUrl}
              alt=""
              decorative
              type={pokemon.type1}
              size={64}
              className="mx-auto opacity-50 grayscale"
            />
            <h3 className="mt-3 font-display text-lg font-semibold text-ink">Fainted (0 HP)</h3>
            <p className="mt-1 text-sm text-ink-muted">
              Conditions clear while fainted. Heal HP above 0 to bring {name} back into the fight.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="primary" onClick={() => setPokemonHP(pokemonId, Math.max(1, Math.ceil(pokemon.maxHP * 0.5)))}>
              Revive (50% HP)
            </Button>
            <Button variant="secondary" onClick={() => setPokemonHP(pokemonId, pokemon.maxHP)}>
              Full revive
            </Button>
          </div>
        </div>
      ) : pokemon ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-subtle/60 p-3">
            <Sprite src={pokemon.spriteUrl} alt="" decorative type={pokemon.type1} size={40} />
            <p className="text-xs leading-relaxed text-ink-muted">
              Tap an active condition again to clear it. Changes update on the card live.
            </p>
          </div>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
              Primary condition
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {PRIMARY_CONDITIONS.map((cond) => {
                const meta = STATUS_META[cond];
                const active = pokemon.status === cond;
                return (
                  <button
                    key={cond}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatus(pokemonId, active ? undefined : cond)}
                    style={active ? { backgroundColor: meta.bg, color: meta.text, borderColor: meta.dot } : undefined}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition-all",
                      active
                        ? "border-current shadow-sm"
                        : "border-line bg-surface text-ink hover:bg-surface-subtle",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.dot }}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </span>
                    {active ? <Icon name="check" size={16} /> : null}
                  </button>
                );
              })}
            </div>
            {pokemon.status ? (
              <p className="rounded-xl bg-surface-subtle/70 px-3.5 py-2.5 text-xs leading-relaxed text-ink-muted">
                <span className="font-semibold text-ink">{STATUS_META[pokemon.status].label}:</span>{" "}
                {STATUS_META[pokemon.status].summary}
              </p>
            ) : null}
          </section>

          <section className="space-y-2.5 border-t border-line pt-4">
            <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
              Secondary conditions
            </h3>
            <div className="space-y-2">
              {(
                [
                  { key: "confused", label: "Confused", value: Boolean(pokemon.confused), toggle: (v: boolean) => setConfused(pokemonId, v) },
                  { key: "flinching", label: "Flinching", value: Boolean(pokemon.flinching), toggle: (v: boolean) => setFlinching(pokemonId, v) },
                ] as const
              ).map((row) => (
                <button
                  key={row.key}
                  type="button"
                  role="switch"
                  aria-checked={row.value}
                  aria-label={row.label}
                  onClick={() => row.toggle(!row.value)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-left transition-colors hover:bg-surface-subtle"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: STATUS_META[row.key].dot }}
                        aria-hidden="true"
                      />
                      {row.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {STATUS_META[row.key].summary}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors",
                      row.value ? "justify-end bg-accent" : "justify-start bg-line-strong",
                    )}
                  >
                    <span className="h-5 w-5 rounded-full bg-surface shadow-sm" />
                  </span>
                </button>
              ))}
            </div>
          </section>

          {pokemon.status || pokemon.confused || pokemon.flinching ? (
            <Button variant="ghost" className="w-full" onClick={() => clearConditions(pokemonId)}>
              Clear all conditions
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">This Pokémon is no longer in your party.</p>
      )}
    </Sheet>
  );
}
