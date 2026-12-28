"use client";

import { useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { createSampleSave } from "@/data/sampleSave";
import type { AbilityKey } from "@/types/ability";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { ABILITY_KEYS, defaultAbilities } from "@/utils/attributes";
import { toInt } from "@/utils/number";
import {
  focusFirstInvalidField,
  validateAbilityStrings,
  validateTrainerBasics,
  type FieldErrors,
} from "@/utils/validation";
import { AbilityGrid } from "@/features/sheets/components/AbilityGrid";

const CLASS_SUGGESTIONS = ["Ace Trainer", "Researcher", "Ranger", "Breeder", "Mystic"];

export function Onboarding() {
  const createTrainer = useAppStore((s) => s.createTrainer);
  const importSaveData = useAppStore((s) => s.importSaveData);
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [trainerClass, setTrainerClass] = useState("Ace Trainer");
  const [level, setLevel] = useState("1");
  const [maxHP, setMaxHP] = useState("30");
  const [attrs, setAttrs] = useState<Record<AbilityKey, string>>(() => {
    const base = defaultAbilities(10);
    const out = {} as Record<AbilityKey, string>;
    for (const k of ABILITY_KEYS) out[k] = String(base[k]);
    return out;
  });
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const basics = validateTrainerBasics({ name, level, maxHP });
    const abilityErrors = validateAbilityStrings(attrs);
    const all = { ...basics, ...abilityErrors };
    if (Object.keys(all).length > 0) {
      setErrors(all);
      focusFirstInvalidField(e.currentTarget, all);
      return;
    }
    createTrainer({
      name: name.trim(),
      class: trainerClass.trim() || "Trainer",
      level: toInt(level, 1, 1, 100),
      maxHP: toInt(maxHP, 30, 1),
      attributes: {
        strength: toInt(attrs.strength, 10, 1, 30),
        dexterity: toInt(attrs.dexterity, 10, 1, 30),
        constitution: toInt(attrs.constitution, 10, 1, 30),
        intelligence: toInt(attrs.intelligence, 10, 1, 30),
        wisdom: toInt(attrs.wisdom, 10, 1, 30),
        charisma: toInt(attrs.charisma, 10, 1, 30),
      },
    });
  };

  const handleSample = () => {
    importSaveData(createSampleSave());
    showToast("Sample party loaded — reset anytime from the top-right menu", { variant: "info" });
  };

  return (
    <div className="mx-auto max-w-xl px-3 py-4 sm:px-6 sm:py-10">
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-8">
        <div className="mb-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-hover">
            <Icon name="book" size={14} /> Field Guide
          </span>
          <h1 className="font-display mt-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Your trainer&apos;s field journal.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            A calm ledger for your Pokémon + D&amp;D table. Track HP, PP, XP, and status conditions on one page — saved automatically on this device, no account needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field id="name" label="Trainer name" required error={errors.name}>
            {(inputProps) => (
              <input
                {...inputProps}
                type="text"
                autoComplete="off"
                placeholder="e.g. Red"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) {
                    setErrors((prev) => {
                      const n = { ...prev };
                      delete n.name;
                      return n;
                    });
                  }
                }}
                className={inputClasses(Boolean(errors.name))}
              />
            )}
          </Field>

          <Field id="class" label="Class">
            {(inputProps) => (
              <input
                {...inputProps}
                type="text"
                value={trainerClass}
                onChange={(e) => setTrainerClass(e.target.value)}
                placeholder="Ace Trainer"
                className={inputClasses()}
              />
            )}
          </Field>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {CLASS_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTrainerClass(s)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  trainerClass === s
                    ? "border-accent bg-accent-soft text-accent-hover"
                    : "border-line bg-surface-subtle text-ink-muted hover:text-ink"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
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
            <Field id="maxHP" label="Max HP" required error={errors.maxHP} hint="Full HP">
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
          </div>

          <div className="rounded-2xl border border-line bg-surface-subtle/40">
            <button
              type="button"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpen((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-ink"
            >
              <span>Ability scores</span>
              <span className="text-xs font-normal text-ink-subtle">Optional — all start at 10</span>
            </button>
            {advancedOpen ? (
              <div className="border-t border-line p-4">
                <AbilityGrid
                  values={attrs}
                  onChange={(k, v) => setAttrs((p) => ({ ...p, [k]: v }))}
                  errors={errors}
                />
              </div>
            ) : null}
          </div>

          <Button variant="primary" size="lg" type="submit" className="w-full">
            Start tracking
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs font-medium text-ink-subtle">
          <span className="h-px flex-1 bg-line" />
          or
          <span className="h-px flex-1 bg-line" />
        </div>

        <div className="text-center">
          <Button variant="secondary" size="lg" className="w-full" onClick={handleSample}>
            <Icon name="sparkles" size={18} /> Explore with a sample party
          </Button>
          <p className="mt-2 text-xs text-ink-subtle">
            Loads 1 trainer and 4 Pokémon in different states so you can try every flow.
          </p>
        </div>
      </div>
    </div>
  );
}
