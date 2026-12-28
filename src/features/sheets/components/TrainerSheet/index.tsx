"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import type { AbilityKey, AbilityScores } from "@/types/ability";
import { ABILITY_KEYS } from "@/utils/attributes";
import { toInt } from "@/utils/number";
import { focusFirstInvalidField, validateAbilityStrings, validateTrainerBasics, type FieldErrors } from "@/utils/validation";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";
import { AbilityGrid } from "../AbilityGrid";

const CLASS_SUGGESTIONS = ["Ace Trainer", "Researcher", "Ranger", "Breeder", "Mystic"];

interface TrainerSheetProps {
  open: boolean;
  onClose: () => void;
}

export function TrainerSheet({ open, onClose }: TrainerSheetProps) {
  const trainer = useAppStore((s) => s.trainer);
  const formId = useId();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Trainer profile"
      subtitle="Update your D&D character details and ability scores."
      size="lg"
      footer={
        <div className="flex gap-2.5">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" className="flex-[1.5]" type="submit" form={formId}>
            Save trainer
          </Button>
        </div>
      }
    >
      {trainer ? (
        <TrainerFormInner key="trainer-form" trainer={trainer} formId={formId} onClose={onClose} />
      ) : (
        <p className="text-sm text-ink-muted">Create a trainer first from the Session screen.</p>
      )}
    </Sheet>
  );
}

function TrainerFormInner({
  trainer,
  formId,
  onClose,
}: {
  trainer: NonNullable<ReturnType<typeof useAppStore.getState>["trainer"]>;
  formId: string;
  onClose: () => void;
}) {
  const updateTrainer = useAppStore((s) => s.updateTrainer);

  const [name, setName] = useState(trainer.name);
  const [trainerClass, setTrainerClass] = useState(trainer.class);
  const [level, setLevel] = useState(String(trainer.level));
  const [maxHP, setMaxHP] = useState(String(trainer.maxHP));
  const [currentHP, setCurrentHP] = useState(String(trainer.currentHP));
  const [attrs, setAttrs] = useState<Record<AbilityKey, string>>(() => {
    const out = {} as Record<AbilityKey, string>;
    for (const k of ABILITY_KEYS) out[k] = String(trainer.attributes[k]);
    return out;
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement | null>(null);

  const handleAbilityChange = (key: AbilityKey, value: string) => {
    setAttrs((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => { const n = { ...prev }; delete n[key]; return n; });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const basics = validateTrainerBasics({ name, level, maxHP });
    const current = Number(currentHP);
    // Current HP above Max HP (e.g. after lowering Max HP) is clamped on save instead of blocking.
    if (currentHP.trim() !== "" && (!Number.isFinite(current) || current < 0)) {
      basics.currentHP = "Current HP cannot be negative.";
    }
    const abilityErrors = validateAbilityStrings(attrs);
    const allErrors = { ...basics, ...abilityErrors };

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      focusFirstInvalidField(formRef.current, allErrors);
      return;
    }

    const nextAttrs = {} as AbilityScores;
    for (const k of ABILITY_KEYS) nextAttrs[k] = toInt(attrs[k], 10, 1, 30);

    const maxHpNum = toInt(maxHP, trainer.maxHP, 1, 9999);
    updateTrainer({
      name: name.trim(),
      class: trainerClass.trim() || "Trainer",
      level: toInt(level, trainer.level, 1, 100),
      maxHP: maxHpNum,
      currentHP: toInt(currentHP, maxHpNum, 0, maxHpNum),
      attributes: nextAttrs,
    });
    onClose();
  };

  return (
    <form ref={formRef} id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field id="name" label="Trainer name" required error={errors.name}>
          {(inputProps) => (
            <input
              {...inputProps}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((prev) => { const n = { ...prev }; delete n.name; return n; });
              }}
              placeholder="e.g. Red"
              className={inputClasses(Boolean(errors.name))}
            />
          )}
        </Field>
        <Field id="trainer-class" label="Class">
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
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Class suggestions">
        {CLASS_SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setTrainerClass(s)}
            className="rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-surface-pressed hover:text-ink"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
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
              onChange={(e) => {
                setMaxHP(e.target.value);
                if (errors.maxHP || errors.currentHP) {
                  setErrors((prev) => {
                    const n = { ...prev };
                    delete n.maxHP;
                    delete n.currentHP;
                    return n;
                  });
                }
              }}
              onBlur={() => {
                const maxNum = Number(maxHP);
                if (
                  maxHP.trim() !== "" &&
                  Number.isFinite(maxNum) &&
                  maxNum >= 1 &&
                  currentHP.trim() !== "" &&
                  Number(currentHP) > maxNum
                ) {
                  setCurrentHP(String(Math.round(maxNum)));
                }
              }}
              className={`${inputClasses(Boolean(errors.maxHP))} tabular`}
            />
          )}
        </Field>
        <Field id="currentHP" label="Current HP" error={errors.currentHP}>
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
      </div>

      <section className="space-y-3 border-t border-line pt-4">
        <h3 className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">
          Ability scores (1–30)
        </h3>
        <AbilityGrid values={attrs} onChange={handleAbilityChange} errors={errors} />
      </section>
    </form>
  );
}
