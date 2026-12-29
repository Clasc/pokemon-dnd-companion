"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import type { AbilityKey } from "@/types/ability";
import type { Attack, Pokemon, PokemonType } from "@/types/pokemon";
import { POKEMON_TYPES, TYPE_META, isPokemonType } from "@/data/pokemonTypes";
import { getPixelSpriteUrl, loadSpeciesDetails, type NamedResource } from "@/lib/pokeapi";
import { useResourceList } from "@/lib/useResourceList";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { IconButton } from "@/components/shared/ui/IconButton";
import { Button } from "@/components/shared/ui/Button";
import { Combobox } from "@/components/shared/ui/Combobox";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";
import { Sprite } from "@/components/shared/ui/Sprite";
import { ABILITY_KEYS, calculateDefaultAC } from "@/utils/attributes";
import { toInt } from "@/utils/number";
import { MAX_ATTACKS, createDefaultPokemon, getPokemonDisplayName } from "@/utils/pokemon";
import {
  focusFirstInvalidField,
  validateAbilityStrings,
  validatePokemonBasics,
  type FieldErrors,
} from "@/utils/validation";
import { AbilityGrid } from "../AbilityGrid";
import { AttackSheet } from "../AttackSheet";

interface PokemonSheetProps {
  open: boolean;
  onClose: () => void;
  /** Omit for Add mode. */
  pokemonId?: string;
}

export function PokemonSheet({ open, onClose, pokemonId }: PokemonSheetProps) {
  const pokemon = useAppStore((s) => (pokemonId ? s.pokemonTeam[pokemonId] : undefined));
  const formId = useId();
  const isEdit = Boolean(pokemonId && pokemon);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEdit && pokemon ? getPokemonDisplayName(pokemon) : "Add to your party"}
      subtitle={
        isEdit && pokemon
          ? `${pokemon.species} · Profile, stats & moves`
          : "Species and HP is all you need — everything else has smart defaults."
      }
      size="lg"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="flex-[1.6]" type="submit" form={formId}>
            {isEdit ? "Save changes" : "Add Pokémon"}
          </Button>
        </div>
      }
    >
      {isEdit && pokemonId && pokemon ? (
        <PokemonFormInner
          key={`edit-${pokemonId}`}
          mode="edit"
          pokemonId={pokemonId}
          initial={pokemon}
          formId={formId}
          onClose={onClose}
        />
      ) : !pokemonId ? (
        <PokemonFormInner
          key="add-pokemon"
          mode="add"
          initial={createDefaultPokemon({ species: "" })}
          formId={formId}
          onClose={onClose}
        />
      ) : (
        <p className="text-sm text-ink-muted">This Pokémon is no longer in your party.</p>
      )}
    </Sheet>
  );
}

interface InnerProps {
  mode: "add" | "edit";
  pokemonId?: string;
  initial: Pokemon;
  formId: string;
  onClose: () => void;
}

function PokemonFormInner({ mode, pokemonId, initial, formId, onClose }: InnerProps) {
  const isEdit = mode === "edit" && Boolean(pokemonId);

  const addPokemon = useAppStore((s) => s.addPokemon);
  const updatePokemon = useAppStore((s) => s.updatePokemon);
  const removePokemon = useAppStore((s) => s.removePokemon);
  const restorePokemon = useAppStore((s) => s.restorePokemon);
  const moveAttack = useAppStore((s) => s.moveAttack);
  const { showToast } = useToast();

  const [species, setSpecies] = useState(initial.species);
  const [nickname, setNickname] = useState(initial.nickname ?? "");
  const [type1, setType1] = useState<PokemonType | "">(initial.type1 ?? "");
  const [type2, setType2] = useState<PokemonType | "">(initial.type2 ?? "");
  const [level, setLevel] = useState(String(initial.level));
  const [maxHP, setMaxHP] = useState(String(initial.maxHP));
  const [currentHP, setCurrentHP] = useState(String(initial.currentHP));
  const [armorClass, setArmorClass] = useState(String(initial.armorClass));
  const [spriteUrl, setSpriteUrl] = useState<string | undefined>(initial.spriteUrl);
  const [attrs, setAttrs] = useState<Record<AbilityKey, string>>(() => {
    const out = {} as Record<AbilityKey, string>;
    for (const k of ABILITY_KEYS) out[k] = String(initial.attributes[k]);
    return out;
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(isEdit);
  const [attackEditor, setAttackEditor] = useState<
    { mode: "add" } | { mode: "edit"; index: number } | null
  >(null);

  const formRef = useRef<HTMLFormElement | null>(null);
  const shouldFocusErrorRef = useRef(false);

  useEffect(() => {
    if (shouldFocusErrorRef.current && Object.keys(errors).length > 0) {
      focusFirstInvalidField(formRef.current, errors);
      shouldFocusErrorRef.current = false;
    }
  }, [errors, advancedOpen]);
  // On Edit, saved types/AC are already intentional; on Add they auto-fill until user edits them.
  const typesDirtyRef = useRef(isEdit);
  const acDirtyRef = useRef(
    isEdit ? initial.armorClass !== calculateDefaultAC(initial.attributes.dexterity) : false,
  );
  const speciesTokenRef = useRef(0);

  const { options, loading, loadError } = useResourceList("species", true);

  const liveAttacks: Attack[] =
    useAppStore((s) => (pokemonId ? s.pokemonTeam[pokemonId]?.attacks : undefined)) ??
    initial.attacks;

  const handleSelectSpecies = (option: NamedResource) => {
    setSpecies(option.label);
    setSpriteUrl(getPixelSpriteUrl(option.id));
    if (errors.species) setErrors((prev) => { const n = { ...prev }; delete n.species; return n; });

    const token = ++speciesTokenRef.current;
    loadSpeciesDetails(option.id)
      .then((details) => {
        if (token !== speciesTokenRef.current) return;
        if (!typesDirtyRef.current) {
          setType1(details.type1 ?? "");
          setType2(details.type2 ?? "");
        }
        if (details.spriteUrl) setSpriteUrl(details.spriteUrl);
      })
      .catch(() => {
        // Offline: sprite + typed species already set; type dropdowns stay manually editable.
      });
  };

  const handleAbilityChange = (key: AbilityKey, value: string) => {
    setAttrs((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => { const n = { ...prev }; delete n[key]; return n; });
    if (key === "dexterity" && !acDirtyRef.current) {
      const d = Number(value);
      if (value.trim() !== "" && Number.isFinite(d)) {
        setArmorClass(String(calculateDefaultAC(d)));
      }
    }
  };

  const autoAC = calculateDefaultAC(
    Number(attrs.dexterity) > 0 ? Number(attrs.dexterity) : 10,
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const basics = validatePokemonBasics({
      species,
      level,
      maxHP,
      armorClass,
      ...(isEdit ? { currentHP } : {}),
    });
    const abilityErrors = validateAbilityStrings(attrs);
    const allErrors = { ...basics, ...abilityErrors };

    if (Object.keys(allErrors).length > 0) {
      shouldFocusErrorRef.current = true;
      setErrors(allErrors);
      setAdvancedOpen(true);
      return;
    }

    const parsedAttrs = {} as Pokemon["attributes"];
    for (const k of ABILITY_KEYS) parsedAttrs[k] = toInt(attrs[k], 10, 1, 30);

    const maxHpNum = toInt(maxHP, 20, 1, 9999);
    const levelNum = toInt(level, 1, 1, 100);

    const commonFields: Partial<Pokemon> = {
      species: species.trim(),
      nickname: nickname.trim() || undefined,
      type1: isPokemonType(type1) ? type1 : undefined,
      type2: isPokemonType(type2) ? type2 : undefined,
      level: levelNum,
      maxHP: maxHpNum,
      currentHP: isEdit ? toInt(currentHP, maxHpNum, 0, maxHpNum) : maxHpNum,
      armorClass: toInt(armorClass, calculateDefaultAC(parsedAttrs.dexterity), 0, 999),
      attributes: parsedAttrs,
      spriteUrl,
    };

    if (isEdit && pokemonId) {
      updatePokemon(pokemonId, commonFields);
      onClose();
    } else {
      const id = addPokemon({ ...commonFields, species: species.trim() } as Partial<Pokemon> & {
        species: string;
      });
      if (id !== null) onClose();
    }
  };

  const handleRemovePokemon = () => {
    if (!pokemonId) return;
    const removed = removePokemon(pokemonId);
    onClose();
    if (removed) {
      const name = getPokemonDisplayName(removed.pokemon);
      showToast(`Removed ${name} from party`, {
        action: {
          label: "Undo",
          onClick: () => restorePokemon(pokemonId, removed.pokemon, removed.index, removed.wasActive),
        },
      });
    }
  };

  return (
    <>
      <form ref={formRef} id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Species + preview */}
        <div className="flex items-start gap-3.5">
          <Sprite
            src={spriteUrl}
            alt=""
            decorative
            type={isPokemonType(type1) ? type1 : undefined}
            size={68}
            className="mt-6"
          />
          <div className="min-w-0 flex-1 space-y-3">
            <Field id="species" label="Species" required error={errors.species}>
              {(inputProps) => (
                <Combobox
                  id={inputProps.id}
                  value={species}
                  onChange={(v) => {
                    setSpecies(v);
                    if (errors.species) setErrors((prev) => { const n = { ...prev }; delete n.species; return n; });
                  }}
                  options={options}
                  onSelectOption={handleSelectSpecies}
                  placeholder="Search species or type custom"
                  error={inputProps["aria-invalid"]}
                  aria-describedby={inputProps["aria-describedby"]}
                  loading={loading}
                  loadError={loadError}
                />
              )}
            </Field>
            <Field id="nickname" label="Nickname" hint="Optional">
              {(inputProps) => (
                <input
                  {...inputProps}
                  type="text"
                  placeholder="Leave blank to use species name"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className={inputClasses()}
                />
              )}
            </Field>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field id="type1" label="Type 1" hint="Optional">
            {(inputProps) => (
              <select
                {...inputProps}
                value={type1}
                onChange={(e) => {
                  typesDirtyRef.current = true;
                  setType1(e.target.value as PokemonType | "");
                }}
                className={inputClasses()}
              >
                <option value="">None selected</option>
                {POKEMON_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_META[t].label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field id="type2" label="Type 2" hint="Optional">
            {(inputProps) => (
              <select
                {...inputProps}
                value={type2}
                onChange={(e) => {
                  typesDirtyRef.current = true;
                  setType2(e.target.value as PokemonType | "");
                }}
                className={inputClasses()}
              >
                <option value="">None</option>
                {POKEMON_TYPES.filter((t) => t !== type1).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_META[t].label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field id="level" label="Level" required error={errors.level}>
            {(inputProps) => (
              <input
                {...inputProps}
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className={`${inputClasses(Boolean(errors.level))} tabular`}
              />
            )}
          </Field>
          <Field id="maxHP" label="Max HP" required error={errors.maxHP}>
            {(inputProps) => (
              <input
                {...inputProps}
                type="number"
                inputMode="numeric"
                min={1}
                value={maxHP}
                onChange={(e) => setMaxHP(e.target.value)}
                className={`${inputClasses(Boolean(errors.maxHP))} tabular`}
              />
            )}
          </Field>
          {isEdit ? (
            <Field id="currentHP" label="Current HP" error={errors.currentHP} className="col-span-2 sm:col-span-1">
              {(inputProps) => (
                <input
                  {...inputProps}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={currentHP}
                  onChange={(e) => setCurrentHP(e.target.value)}
                  className={`${inputClasses(Boolean(errors.currentHP))} tabular`}
                />
              )}
            </Field>
          ) : null}
        </div>
        {isEdit && level !== String(initial.level) ? (
          <p className="text-xs text-ink-muted">Saving a new level resets XP progress toward the next level to 0.</p>
        ) : null}
        {!isEdit ? (
          <p className="-mt-2 text-xs text-ink-muted">New Pokémon always join at full HP.</p>
        ) : null}

        {/* Advanced collapsible on Add — expanded on Edit */}
        <div className="rounded-2xl border border-line bg-surface-subtle/40">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-ink"
          >
            <span>Abilities & Armor Class</span>
            <span className="flex items-center gap-2 text-xs font-medium text-ink-subtle">
              AC {armorClass || autoAC}
              <Icon name={advancedOpen ? "chevron-up" : "chevron-down"} size={16} />
            </span>
          </button>
          {advancedOpen ? (
            <div className="space-y-4 border-t border-line p-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor="armorClass" className="text-sm font-semibold text-ink">
                    Armor Class
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      acDirtyRef.current = false;
                      setArmorClass(String(autoAC));
                    }}
                    className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-hover hover:bg-[#f8d8d2]"
                  >
                    Auto: 10 + DEX ({autoAC})
                  </button>
                </div>
                <input
                  id="armorClass"
                  name="armorClass"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={armorClass}
                  onChange={(e) => {
                    acDirtyRef.current = true;
                    setArmorClass(e.target.value);
                  }}
                  aria-invalid={Boolean(errors.armorClass)}
                  className={`${inputClasses(Boolean(errors.armorClass))} tabular`}
                />
                {errors.armorClass ? (
                  <p role="alert" className="text-xs font-medium text-hp-low">{errors.armorClass}</p>
                ) : null}
              </div>

              <AbilityGrid values={attrs} onChange={handleAbilityChange} errors={errors} />
            </div>
          ) : null}
        </div>

        {/* Moves manager — live store edits, Edit mode only */}
        {isEdit && pokemonId ? (
          <section className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
                Moves ({liveAttacks.length}/{MAX_ATTACKS})
              </h3>
            </div>

            {liveAttacks.length > 0 ? (
              <ul className="space-y-2">
                {liveAttacks.map((move, i) => (
                  <li
                    key={`${move.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{move.name}</p>
                      <p className="tabular text-xs text-ink-muted">
                        PP {move.currentPp}/{move.maxPp}
                        {move.damageDice ? ` · ${move.damageDice}` : ""}
                        {move.moveBonus ? ` ${move.moveBonus > 0 ? "+" : ""}${move.moveBonus}` : ""}
                        {" · "}
                        {move.actionType === "bonus action" ? "Bonus" : "Action"}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <IconButton
                        label={`Move ${move.name} earlier`}
                        size="sm"
                        disabled={i === 0}
                        onClick={() => moveAttack(pokemonId, i, i - 1)}
                      >
                        <Icon name="arrow-up" size={16} />
                      </IconButton>
                      <IconButton
                        label={`Move ${move.name} later`}
                        size="sm"
                        disabled={i === liveAttacks.length - 1}
                        onClick={() => moveAttack(pokemonId, i, i + 1)}
                      >
                        <Icon name="arrow-down" size={16} />
                      </IconButton>
                      <IconButton
                        label={`Edit ${move.name}`}
                        size="sm"
                        onClick={() => setAttackEditor({ mode: "edit", index: i })}
                      >
                        <Icon name="sliders" size={16} />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-ink-muted">No attacks yet.</p>
            )}

            {liveAttacks.length < MAX_ATTACKS ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAttackEditor({ mode: "add" })}
              >
                <Icon name="plus" size={15} /> Add attack
              </Button>
            ) : null}
          </section>
        ) : (
          <p className="rounded-xl bg-surface-subtle/70 px-3.5 py-2.5 text-xs text-ink-muted">
            Save your Pokémon to add its attacks, or use <span className="font-semibold">+ Add attack</span> right on its card.
          </p>
        )}

        {isEdit && pokemonId ? (
          <div className="border-t border-line pt-4">
            {confirmingRemove ? (
              <div className="space-y-3 rounded-2xl border border-[#f3c4bc] bg-accent-soft p-4">
                <p className="text-sm font-semibold text-accent-hover">
                  Remove {getPokemonDisplayName(initial)} from your party?
                </p>
                <p className="text-xs text-ink-muted">
                  Their stats and moves will be removed from this device. You can Undo immediately after.
                </p>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setConfirmingRemove(false)}>
                    Keep in party
                  </Button>
                  <Button variant="primary" size="sm" onClick={handleRemovePokemon}>
                    Remove from party
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setConfirmingRemove(true)}>
                Remove from party
              </Button>
            )}
          </div>
        ) : null}
      </form>

      {/* Rendered as sibling of <form> (and portaled) so form submissions never collide */}
      {isEdit && pokemonId && attackEditor ? (
        <AttackSheet
          open
          onClose={() => setAttackEditor(null)}
          pokemonId={pokemonId}
          mode={attackEditor.mode}
          index={attackEditor.mode === "edit" ? attackEditor.index : undefined}
        />
      ) : null}
    </>
  );
}
