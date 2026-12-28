"use client";

import type { AbilityKey } from "@/types/ability";
import { ABILITY_KEYS, ABILITY_LABEL, formatModifier } from "@/utils/attributes";
import type { FieldErrors } from "@/utils/validation";
import { Field, inputClasses } from "@/components/shared/ui/Field";

interface AbilityGridProps {
  values: Record<AbilityKey, string>;
  onChange: (key: AbilityKey, value: string) => void;
  errors?: FieldErrors;
}

export function AbilityGrid({ values, onChange, errors }: AbilityGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {ABILITY_KEYS.map((key) => {
        const num = Number(values[key]);
        const modScore = Number.isFinite(num) && values[key].trim() !== "" ? num : 10;
        return (
          <Field key={key} id={key} label={ABILITY_LABEL[key]} error={errors?.[key]}>
            {(inputProps) => (
              <div className="relative">
                <input
                  {...inputProps}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={values[key]}
                  onChange={(e) => onChange(key, e.target.value)}
                  className={`${inputClasses(Boolean(errors?.[key]))} pr-12 tabular`}
                />
                <span
                  aria-hidden="true"
                  className="tabular pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-ink-muted"
                >
                  {formatModifier(modScore)}
                </span>
              </div>
            )}
          </Field>
        );
      })}
    </div>
  );
}
