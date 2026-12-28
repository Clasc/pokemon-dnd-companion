"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import type { ActionType, Attack, DamageDice } from "@/types/pokemon";
import {
  loadMoveDetails,
  loadPokemonMoves,
  type LearnableMoveResource,
  type NamedResource,
} from "@/lib/pokeapi";
import { useResourceList } from "@/lib/useResourceList";
import { useToast } from "@/components/shared/Toast";
import { toInt } from "@/utils/number";
import { getPokemonDisplayName } from "@/utils/pokemon";
import {
  focusFirstInvalidField,
  validateAttackInput,
  type FieldErrors,
} from "@/utils/validation";
import { cn } from "@/utils/cn";
import { Button } from "@/components/shared/ui/Button";
import { Combobox } from "@/components/shared/ui/Combobox";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";

interface AttackSheetProps {
  open: boolean;
  onClose: () => void;
  pokemonId: string;
  mode: "add" | "edit";
  index?: number;
}

export function AttackSheet({ open, onClose, pokemonId, mode, index }: AttackSheetProps) {
  const pokemon = useAppStore((s) => s.pokemonTeam[pokemonId]);
  const formId = useId();

  const name = pokemon ? getPokemonDisplayName(pokemon) : "Pokémon";
  const isEdit = mode === "edit" && index !== undefined && Boolean(pokemon?.attacks[index]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${pokemon?.attacks[index ?? -1]?.name ?? "attack"}` : `New attack for ${name}`}
      subtitle="Your homebrew fields — edits never refill PP."
      size="lg"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="flex-[1.5]" type="submit" form={formId}>
            {isEdit ? "Save attack" : "Add attack"}
          </Button>
        </div>
      }
    >
      {pokemon ? (
        <AttackFormInner
          key={isEdit ? `${pokemonId}-edit-${index}` : `${pokemonId}-add`}
          pokemonId={pokemonId}
          formId={formId}
          mode={isEdit ? "edit" : "add"}
          index={index}
          onClose={onClose}
        />
      ) : (
        <p className="text-sm text-ink-muted">This Pokémon is no longer in your party.</p>
      )}
    </Sheet>
  );
}

interface InnerProps {
  pokemonId: string;
  formId: string;
  mode: "add" | "edit";
  index?: number;
  onClose: () => void;
}

/**
 * Best-effort PokeAPI identifier for a party member's species. Never blocks the form:
 * unknown/homebrew slugs simply return no learnable list and fall back to all moves.
 */
export function resolveLearnableKey(species: string, spriteUrl?: string): string | null {
  const fromSprite = spriteUrl?.match(/\/sprites\/pokemon\/(\d+)\.png/);
  if (fromSprite) return fromSprite[1];
  const slug = species.trim().toLowerCase().replace(/[\s_]+/g, "-");
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : null;
}

function AttackFormInner({ pokemonId, formId, mode, index, onClose }: InnerProps) {
  const pokemon = useAppStore((s) => s.pokemonTeam[pokemonId]);
  const addAttack = useAppStore((s) => s.addAttack);
  const updateAttack = useAppStore((s) => s.updateAttack);
  const removeAttack = useAppStore((s) => s.removeAttack);
  const restoreAttack = useAppStore((s) => s.restoreAttack);
  const setAttackPP = useAppStore((s) => s.setAttackPP);
  const { showToast } = useToast();

  const isEdit = mode === "edit" && index !== undefined;
  const existing: Attack | undefined = isEdit ? pokemon?.attacks[index] : undefined;

  const [name, setName] = useState(existing?.name ?? "");
  const [maxPp, setMaxPp] = useState(String(existing?.maxPp ?? 10));
  const [currentPp, setCurrentPp] = useState(String(existing?.currentPp ?? existing?.maxPp ?? 10));
  const [actionType, setActionType] = useState<ActionType>(existing?.actionType ?? "action");
  const [moveBonus, setMoveBonus] = useState(String(existing?.moveBonus ?? 0));
  const [damageDice, setDamageDice] = useState<DamageDice | undefined>(existing?.damageDice);
  const [specialEffect, setSpecialEffect] = useState(existing?.specialEffect ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const formRef = useRef<HTMLFormElement | null>(null);
  const ppDirtyRef = useRef(false);
  const selectTokenRef = useRef(0);

  const { options, loading, loadError } = useResourceList("move", true);

  const species = pokemon?.species ?? "";
  const spriteUrl = pokemon?.spriteUrl;
  const learnableKey = useMemo(() => resolveLearnableKey(species, spriteUrl), [species, spriteUrl]);

  const [learnableResult, setLearnableResult] = useState<{
    key: string;
    moves: LearnableMoveResource[];
  } | null>(null);
  const [loadingLearnableKey, setLoadingLearnableKey] = useState<string | null>(null);

  useEffect(() => {
    if (!learnableKey) {
      setLoadingLearnableKey(null);
      return;
    }
    let cancelled = false;
    setLoadingLearnableKey(learnableKey);

    loadPokemonMoves(learnableKey, (fresh) => {
      if (!cancelled) setLearnableResult({ key: learnableKey, moves: fresh });
    })
      .then((moves) => {
        if (cancelled) return;
        setLearnableResult({ key: learnableKey, moves });
        setLoadingLearnableKey((k) => (k === learnableKey ? null : k));
      })
      .catch(() => {
        if (!cancelled) setLoadingLearnableKey((k) => (k === learnableKey ? null : k));
      });

    return () => {
      cancelled = true;
    };
  }, [learnableKey]);

  const learnableMoves = learnableKey && learnableResult?.key === learnableKey ? learnableResult.moves : null;
  const hasLearnable = Boolean(learnableMoves && learnableMoves.length > 0);
  const learnableLoading = Boolean(learnableKey && loadingLearnableKey === learnableKey && !hasLearnable);

  // Learnable moves lead the list; all other moves stay searchable after them.
  const suggestionOptions = useMemo(() => {
    if (!learnableMoves || learnableMoves.length === 0) return options;
    const ids = new Set(learnableMoves.map((m) => m.id));
    const slugs = new Set(learnableMoves.map((m) => m.slug));
    const rest = options.filter((o) => !ids.has(o.id) && !slugs.has(o.slug));
    return [...learnableMoves, ...rest];
  }, [learnableMoves, options]);

  const handleSelectMove = (option: NamedResource) => {
    setName(option.label);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.name;
      return next;
    });
    const token = ++selectTokenRef.current;
    loadMoveDetails(option.id)
      .then((details) => {
        if (token !== selectTokenRef.current || ppDirtyRef.current) return;
        setMaxPp(String(details.pp));
        if (!isEdit) setCurrentPp(String(details.pp));
      })
      .catch(() => {
        // Offline: user-entered PP stays untouched; form still saves instantly.
      });
  };

  const adjustDraftPp = (next: number) => {
    ppDirtyRef.current = true;
    const mx = toInt(maxPp, 10, 1, 999);
    const clamped = Math.min(mx, Math.max(0, Math.round(next)));
    setCurrentPp(String(clamped));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const validationErrors = validateAttackInput({
      name,
      maxPp,
      ...(isEdit ? { currentPp } : {}),
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      focusFirstInvalidField(formRef.current, validationErrors);
      return;
    }

    const maxPpNum = toInt(maxPp, 10, 1, 999);
    const bonus = moveBonus.trim() === "" ? 0 : toInt(moveBonus, 0, -99, 99);

    const payload: Omit<Attack, "currentPp"> & { currentPp?: number } = {
      name: name.trim(),
      maxPp: maxPpNum,
      actionType,
      moveBonus: bonus,
      ...(damageDice ? { damageDice } : {}),
      ...(specialEffect.trim() ? { specialEffect: specialEffect.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
    };

    if (isEdit) {
      const currentNum = toInt(currentPp, existing?.currentPp ?? maxPpNum, 0, maxPpNum);
      updateAttack(pokemonId, index, { ...payload, currentPp: currentNum });
    } else {
      addAttack(pokemonId, payload);
    }
    onClose();
  };

  const handleRemove = () => {
    if (!isEdit) return;
    const removed = removeAttack(pokemonId, index);
    onClose();
    if (removed) {
      showToast(`Removed ${removed.name}`, {
        action: {
          label: "Undo",
          onClick: () => restoreAttack(pokemonId, index, removed),
        },
      });
    }
  };

  const outOfPp = isEdit && existing && existing.currentPp === 0;

  return (
    <form ref={formRef} id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
      {outOfPp && isEdit ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f3c4bc] bg-accent-soft p-3.5">
          <div>
            <p className="text-sm font-semibold text-accent-hover">Out of PP</p>
            <p className="text-xs text-ink-muted">This attack can&apos;t be used until PP is restored.</p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setAttackPP(pokemonId, index, toInt(maxPp, existing.maxPp, 1));
              setCurrentPp(String(toInt(maxPp, existing.maxPp, 1)));
              onClose();
            }}
          >
            Restore PP to max
          </Button>
        </div>
      ) : null}

      <Field
        id="name"
        label="Attack name"
        required
        error={errors.name}
        hint={hasLearnable ? "Learnable first" : undefined}
      >
        {(inputProps) => (
          <Combobox
            id={inputProps.id}
            value={name}
            onChange={(v) => {
              setName(v);
              if (errors.name) {
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.name;
                  return next;
                });
              }
            }}
            options={suggestionOptions}
            onSelectOption={handleSelectMove}
            placeholder="Search a move or type your own"
            error={inputProps["aria-invalid"]}
            aria-describedby={inputProps["aria-describedby"]}
            loading={loading || learnableLoading}
            loadError={loadError}
          />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="maxPp" label="Max PP" required error={errors.maxPp}>
          {(inputProps) => (
            <input
              {...inputProps}
              type="number"
              inputMode="numeric"
              min={1}
              value={maxPp}
              onChange={(e) => {
                ppDirtyRef.current = true;
                setMaxPp(e.target.value);
                if (errors.maxPp) setErrors((prev) => { const n = { ...prev }; delete n.maxPp; return n; });
              }}
              className={`${inputClasses(Boolean(errors.maxPp))} tabular`}
            />
          )}
        </Field>

        {isEdit ? (
          <Field id="currentPp" label="Current PP" error={errors.currentPp}>
            {(inputProps) => (
              <input
                {...inputProps}
                type="number"
                inputMode="numeric"
                min={0}
                value={currentPp}
                onChange={(e) => {
                  ppDirtyRef.current = true;
                  setCurrentPp(e.target.value);
                  if (errors.currentPp) setErrors((prev) => { const n = { ...prev }; delete n.currentPp; return n; });
                }}
                className={`${inputClasses(Boolean(errors.currentPp))} tabular`}
              />
            )}
          </Field>
        ) : (
          <div className="flex items-end pb-2.5 text-xs text-ink-subtle">Starts with full PP.</div>
        )}
      </div>

      {isEdit ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Adjust PP draft">
          <Button variant="subtle" size="sm" onClick={() => adjustDraftPp(Number(currentPp || 0) - 1)}>
            −1 PP
          </Button>
          <Button variant="subtle" size="sm" onClick={() => adjustDraftPp(Number(currentPp || 0) + 1)}>
            +1 PP
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => adjustDraftPp(Math.floor(toInt(maxPp, 10, 1) / 2))}
          >
            Half PP
          </Button>
          <Button
            variant="subtle"
            size="sm"
            onClick={() => adjustDraftPp(toInt(maxPp, 10, 1))}
          >
            Max PP
          </Button>
        </div>
      ) : null}

      <div className="space-y-4 border-t border-line pt-4">
        <div className="space-y-1.5">
          <span className="text-sm font-semibold text-ink">Action cost</span>
          <div role="group" aria-label="Action cost" className="flex gap-1 rounded-xl bg-surface-subtle p-1">
            {(
              [
                { value: "action", label: "Action" },
                { value: "bonus action", label: "Bonus Action" },
              ] as const
            ).map((opt) => {
              const active = actionType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActionType(opt.value)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-all",
                    active ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="text-sm font-semibold text-ink">Damage dice</span>
            <div role="group" aria-label="Damage dice" className="flex gap-1 rounded-xl bg-surface-subtle p-1">
              {(
                [
                  { value: undefined, label: "—" },
                  { value: "d4", label: "d4" },
                  { value: "d6", label: "d6" },
                  { value: "d10", label: "d10" },
                ] as const
              ).map((opt, i) => {
                const active = damageDice === opt.value;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={active}
                    aria-label={opt.value ? `Damage ${opt.value}` : "No damage dice"}
                    onClick={() => setDamageDice(opt.value)}
                    className={cn(
                      "flex-1 rounded-lg px-2 py-2 text-xs font-semibold tabular transition-all",
                      active ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Field id="moveBonus" label="Move Bonus" hint="Can be negative">
            {(inputProps) => (
              <input
                {...inputProps}
                type="number"
                inputMode="numeric"
                value={moveBonus}
                onChange={(e) => setMoveBonus(e.target.value)}
                className={`${inputClasses()} tabular`}
              />
            )}
          </Field>
        </div>

        <Field id="attack-special" label="Special effect on d20" hint="Optional">
          {(inputProps) => (
            <input
              {...inputProps}
              type="text"
              placeholder="e.g. Flinch on a natural 19+"
              value={specialEffect}
              onChange={(e) => setSpecialEffect(e.target.value)}
              className={inputClasses()}
            />
          )}
        </Field>

        <Field id="attack-note" label="Short note" hint="Optional">
          {(inputProps) => (
            <textarea
              {...inputProps}
              rows={2}
              placeholder="Anything else you want to remember at the table"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={cn(inputClasses(), "resize-none")}
            />
          )}
        </Field>
      </div>

      {isEdit ? (
        <div className="border-t border-line pt-4">
          {confirmingRemove ? (
            <div className="space-y-3 rounded-2xl border border-[#f3c4bc] bg-accent-soft p-4">
              <p className="text-sm font-semibold text-accent-hover">
                Remove {existing?.name} from this moveset?
              </p>
              <p className="text-xs text-ink-muted">You&apos;ll be able to Undo right after.</p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setConfirmingRemove(false)}>
                  Keep it
                </Button>
                <Button variant="primary" size="sm" onClick={handleRemove}>
                  Remove attack
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="danger" size="sm" onClick={() => setConfirmingRemove(true)}>
              Remove attack
            </Button>
          )}
        </div>
      ) : null}
    </form>
  );
}
