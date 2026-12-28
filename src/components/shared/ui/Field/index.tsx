import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function inputClasses(hasError = false): string {
  return cn(
    "w-full rounded-xl border bg-surface px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors",
    "focus:outline-none focus:ring-2",
    hasError
      ? "border-accent focus:border-accent focus:ring-accent/20"
      : "border-line hover:border-line-strong focus:border-accent focus:ring-accent/20",
  );
}

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: (inputProps: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}

export function Field({ id, label, error, hint, required, className, children }: FieldProps) {
  const describedById = `${id}-help`;
  const describedBy = error || hint ? describedById : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex flex-nowrap items-baseline justify-between gap-x-2">
        <label htmlFor={id} className="shrink-0 whitespace-nowrap text-sm font-semibold text-ink">
          {label}
          {required ? (
            <span className="ml-0.5 text-accent" aria-hidden="true">
              {" "}
              *
            </span>
          ) : null}
        </label>
        {hint && !error ? (
          <span className="truncate text-xs text-ink-subtle" title={hint}>
            {hint}
          </span>
        ) : null}
      </div>
      {children({
        id,
        name: id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
      })}
      {error ? (
        <p id={describedById} role="alert" className="text-xs font-medium text-hp-low">
          {error}
        </p>
      ) : hint ? (
        <p id={describedById} className="sr-only">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
