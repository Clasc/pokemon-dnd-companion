"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { NamedResource } from "@/lib/pokeapi";
import { filterNamedResources } from "@/lib/pokeapi";
import { cn } from "@/utils/cn";
import { inputClasses } from "../Field";
import { Icon } from "../../Icon";

export interface ComboboxProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: NamedResource[];
  onSelectOption?: (option: NamedResource) => void;
  placeholder?: string;
  error?: boolean;
  hint?: string;
  "aria-describedby"?: string;
  "aria-label"?: string;
  freeText?: boolean;
  loading?: boolean;
  loadError?: boolean;
  maxResults?: number;
  autoComplete?: string;
}

export function Combobox({
  id,
  value,
  onChange,
  options,
  onSelectOption,
  placeholder,
  error = false,
  hint,
  "aria-describedby": ariaDescribedBy,
  "aria-label": ariaLabel,
  freeText = true,
  loading = false,
  loadError = false,
  maxResults = 40,
}: ComboboxProps) {
  const rawId = useId();
  const listboxId = `${id || rawId}-listbox`;
  const optionId = (index: number) => `${listboxId}-opt-${index}`;

  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(
    () => filterNamedResources(options, value, maxResults),
    [options, value, maxResults],
  );

  useEffect(() => {
    if (highlight >= filtered.length) {
      setHighlight(filtered.length > 0 ? 0 : -1);
    }
  }, [filtered.length, highlight]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setHighlight(-1);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const selectOption = (option: NamedResource) => {
    onChange(option.label);
    onSelectOption?.(option);
    setOpen(false);
    setHighlight(-1);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlight(filtered.length > 0 ? 0 : -1);
      } else {
        setHighlight((h) => (filtered.length === 0 ? -1 : h + 1 >= filtered.length ? 0 : h + 1));
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlight(filtered.length > 0 ? filtered.length - 1 : -1);
      } else {
        setHighlight((h) =>
          filtered.length === 0 ? -1 : h <= 0 ? filtered.length - 1 : h - 1,
        );
      }
      return;
    }

    if (open && e.key === "Home" && filtered.length > 0) {
      e.preventDefault();
      setHighlight(0);
      return;
    }

    if (open && e.key === "End" && filtered.length > 0) {
      e.preventDefault();
      setHighlight(filtered.length - 1);
      return;
    }

    if (e.key === "Enter") {
      if (open && highlight >= 0 && filtered[highlight]) {
        e.preventDefault();
        selectOption(filtered[highlight]);
      }
      // Otherwise let Enter submit the enclosing form naturally.
      return;
    }

    if (e.key === "Escape" && open) {
      // Consume Escape so an enclosing Sheet stays open when closing this suggestion list.
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setHighlight(-1);
    }
  };

  const activeDescendant =
    open && highlight >= 0 && filtered[highlight] ? optionId(highlight) : undefined;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          name={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-activedescendant={activeDescendant}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          aria-invalid={error}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setHighlight(-1);
          }}
          onFocus={() => {
            setOpen(true);
            setHighlight(-1);
          }}
          onKeyDown={handleKeyDown}
          className={cn(inputClasses(error), "pr-10")}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-subtle">
          {loading ? (
            <span
              data-testid="combobox-spinner"
              className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-accent"
              aria-hidden="true"
            />
          ) : (
            <Icon name="chevron-down" size={16} />
          )}
        </span>
      </div>

      {open ? (
        <div className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop">
          {filtered.length > 0 ? (
            <ul role="listbox" id={listboxId} aria-label={ariaLabel} className="max-h-56 overflow-y-auto p-1.5">
              {filtered.map((option, index) => {
                const active = index === highlight;
                return (
                  <li
                    key={`${option.id}-${option.slug}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={active}
                    onPointerDown={(e) => {
                      // Keep focus on input so touch/Safari blur never swallows the tap.
                      e.preventDefault();
                    }}
                    onClick={() => selectOption(option)}
                    onMouseEnter={() => setHighlight(index)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors",
                      active ? "bg-accent-soft font-semibold text-accent-hover" : "text-ink hover:bg-surface-subtle",
                    )}
                  >
                    <span className="truncate">{option.label}</span>
                    {active ? <Icon name="check" size={15} /> : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-3.5 py-3 text-sm text-ink-muted">
              {loading
                ? "Loading suggestions…"
                : options.length === 0
                  ? "No suggestions available."
                  : "No matching suggestions."}
            </div>
          )}

          {freeText && value.trim() ? (
            <div className="border-t border-line bg-surface-subtle/60 px-3.5 py-2 text-xs text-ink-muted">
              Or use custom name{" "}
              <span className="font-semibold text-ink">“{value.trim()}”</span>
            </div>
          ) : loadError ? (
            <div className="border-t border-line bg-surface-subtle px-3.5 py-2 text-xs text-ink-muted">
              Offline — you can still type a name manually.
            </div>
          ) : null}
        </div>
      ) : null}
      {hint ? <p className="mt-1 text-xs text-ink-subtle">{hint}</p> : null}
    </div>
  );
}
