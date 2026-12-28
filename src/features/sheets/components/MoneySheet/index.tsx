"use client";

import { useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";
import { formatCompactNumber } from "@/utils/format";

interface MoneySheetProps {
  open: boolean;
  onClose: () => void;
}

export function MoneySheet({ open, onClose }: MoneySheetProps) {
  const trainer = useAppStore((s) => s.trainer);
  const formId = "money-sheet-form";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Pokédollars"
      subtitle="Log earnings and purchases without doing math in your head."
      footer={
        <Button variant="secondary" className="w-full" onClick={onClose}>
          Done
        </Button>
      }
    >
      {trainer ? (
        <MoneyFormInner balance={trainer.pokedollars} formId={formId} onClose={onClose} />
      ) : null}
    </Sheet>
  );
}

function MoneyFormInner({
  balance,
  formId,
  onClose,
}: {
  balance: number;
  formId: string;
  onClose: () => void;
}) {
  const adjustPokedollars = useAppStore((s) => s.adjustPokedollars);
  const setPokedollars = useAppStore((s) => s.setPokedollars);
  const { showToast } = useToast();

  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | undefined>();

  const readAmount = (): number | null => {
    const n = Number(amount);
    if (amount.trim() === "" || !Number.isFinite(n) || n <= 0) {
      setError("Enter an amount of at least 1.");
      return null;
    }
    return Math.round(n);
  };

  const handleSpend = () => {
    const n = readAmount();
    if (n === null) return;
    const actualSpend = Math.min(balance, n);
    adjustPokedollars(-n);
    showToast(`Spent ${formatCompactNumber(actualSpend)} Pokédollars`, {
      action: { label: "Undo", onClick: () => setPokedollars(balance) },
    });
    onClose();
  };

  const handleAdd = () => {
    const n = readAmount();
    if (n === null) return;
    adjustPokedollars(n);
    showToast(`Added ${formatCompactNumber(n)} Pokédollars`, {
      variant: "success",
      action: { label: "Undo", onClick: () => setPokedollars(balance) },
    });
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleSpend();
  };

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface-subtle/60 py-6">
        <span className="flex items-center gap-2 text-ink">
          <Icon name="coin" size={28} className="text-accent" />
          <span className="tabular text-3xl font-bold sm:text-4xl">{formatCompactNumber(balance)}</span>
        </span>
        <span className="mt-1 text-xs font-medium tracking-wider text-ink-subtle uppercase">
          Current balance
        </span>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Quick amounts">
        {[100, 500, 1000, 5000].map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={amount === String(v)}
            onClick={() => {
              setAmount(String(v));
              setError(undefined);
            }}
            className={
              amount === String(v)
                ? "tabular rounded-full border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-hover"
                : "tabular rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink"
            }
          >
            {formatCompactNumber(v)}
          </button>
        ))}
      </div>

      <Field id="money-amount" label="Amount" error={error} hint="Whole Pokédollars">
        {(inputProps) => (
          <input
            {...inputProps}
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="0"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(undefined);
            }}
            className={`${inputClasses(Boolean(error))} tabular text-lg`}
          />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-2.5">
        <Button variant="primary" size="lg" type="button" onClick={handleSpend}>
          Spend
        </Button>
        <Button variant="secondary" size="lg" type="button" onClick={handleAdd}>
          Add money
        </Button>
      </div>
    </form>
  );
}
