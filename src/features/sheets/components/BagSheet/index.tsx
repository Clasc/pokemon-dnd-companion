"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useAppStore } from "@/store";
import { useResourceList } from "@/lib/useResourceList";
import { useToast } from "@/components/shared/Toast";
import type { InventoryItem } from "@/types/trainer";
import { Icon } from "@/components/shared/Icon";
import { IconButton } from "@/components/shared/ui/IconButton";
import { Button } from "@/components/shared/ui/Button";
import { Combobox } from "@/components/shared/ui/Combobox";
import { Field, inputClasses } from "@/components/shared/ui/Field";
import { Sheet } from "@/components/shared/ui/Sheet";

interface BagSheetProps {
  open: boolean;
  onClose: () => void;
}

export function BagSheet({ open, onClose }: BagSheetProps) {
  const [view, setView] = useState<"list" | "add">("list");
  const trainer = useAppStore((s) => s.trainer);
  const formId = useId();

  useEffect(() => {
    if (!open) setView("list");
  }, [open]);

  const title = view === "add" ? "Add to Bag" : "Trainer's Bag";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      subtitle={view === "add" ? "Stacks by name — custom items welcome." : "Adjust quantities without leaving Session."}
      size="lg"
      footer={
        view === "list" ? (
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Done
            </Button>
            <Button variant="primary" className="flex-[1.5]" onClick={() => setView("add")}>
              <Icon name="plus" size={18} /> Add item
            </Button>
          </div>
        ) : (
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={() => setView("list")}>
              Back to Bag
            </Button>
            <Button variant="primary" className="flex-[1.5]" type="submit" form={formId}>
              Add to Bag
            </Button>
          </div>
        )
      }
    >
      {/* Remount view state fresh whenever sheet reopens */}
      {open ? (
        <BagBody
          view={view}
          setView={setView}
          formId={formId}
          items={trainer?.inventory ?? []}
        />
      ) : null}
    </Sheet>
  );
}

function BagBody({
  view,
  setView,
  formId,
  items,
}: {
  view: "list" | "add";
  setView: (v: "list" | "add") => void;
  formId: string;
  items: InventoryItem[];
}) {
  const adjustQuantity = useAppStore((s) => s.adjustInventoryQuantity);
  const removeItem = useAppStore((s) => s.removeInventoryItem);
  const restoreItem = useAppStore((s) => s.restoreInventoryItem);
  const { showToast } = useToast();

  const handleRemoveAll = (item: InventoryItem) => {
    const removed = removeItem(item.id);
    if (removed) {
      showToast(`Removed ${removed.item.name} (×${removed.item.quantity})`, {
        action: {
          label: "Undo",
          onClick: () => restoreItem(removed.item, removed.index),
        },
      });
    }
  };

  if (view === "add") {
    return <AddItemForm formId={formId} onDone={() => setView("list")} />;
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface-subtle/40 px-6 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-ink-muted shadow-sm">
          <Icon name="bag" size={28} />
        </span>
        <h3 className="mt-4 font-display text-lg font-semibold text-ink">Your bag is empty</h3>
        <p className="mt-1 max-w-xs text-sm text-ink-muted">
          Stock up on Potions, Poké Balls, or your campaign&apos;s custom gear.
        </p>
        <Button variant="primary" className="mt-5" onClick={() => setView("add")}>
          <Icon name="plus" size={18} /> Add your first item
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium text-ink-subtle">
        {items.length} {items.length === 1 ? "stack" : "stacks"} · {totalItems} total items
      </p>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{item.name}</p>
              {item.description ? (
                <p className="mt-0.5 truncate text-xs text-ink-muted">{item.description}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <IconButton
                label={`Decrease ${item.name} quantity`}
                variant="subtle"
                size="md"
                onClick={() => adjustQuantity(item.id, -1)}
              >
                <Icon name="minus" size={16} />
              </IconButton>
              <span className="tabular w-9 text-center text-sm font-bold text-ink">
                <span className="sr-only">{item.name}: </span>
                {item.quantity}
              </span>
              <IconButton
                label={`Increase ${item.name} quantity`}
                variant="subtle"
                size="md"
                onClick={() => adjustQuantity(item.id, 1)}
              >
                <Icon name="plus" size={16} />
              </IconButton>
            </div>
            <IconButton
              label={`Remove all ${item.name}`}
              variant="ghost"
              size="sm"
              onClick={() => handleRemoveAll(item)}
            >
              <Icon name="trash" size={17} />
            </IconButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AddItemForm({ formId, onDone }: { formId: string; onDone: () => void }) {
  const addInventoryItem = useAppStore((s) => s.addInventoryItem);
  const { options, loading, loadError } = useResourceList("item", true);

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!name.trim()) {
      setError("Type or choose an item name.");
      return;
    }
    const qty = Number(quantity);
    const safeQty = Number.isFinite(qty) && qty >= 1 ? Math.round(qty) : 1;
    addInventoryItem(name.trim(), safeQty, note.trim() || undefined);
    onDone();
  };

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
      <Field id="bag-item-name" label="Item name" required error={error}>
        {(inputProps) => (
          <Combobox
            id={inputProps.id}
            value={name}
            onChange={(v) => {
              setName(v);
              setError(undefined);
            }}
            options={options}
            placeholder="Potion, Great Ball, or custom gear…"
            error={Boolean(error)}
            aria-describedby={inputProps["aria-describedby"]}
            loading={loading}
            loadError={loadError}
            freeText
          />
        )}
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="bag-item-qty" label="Quantity">
          {(inputProps) => (
            <input
              {...inputProps}
              type="number"
              inputMode="numeric"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={`${inputClasses()} tabular`}
            />
          )}
        </Field>
      </div>

      <Field id="bag-item-note" label="Short note (optional)" hint="e.g. Restores 20 HP">
        {(inputProps) => (
          <input
            {...inputProps}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Your table's effect reminder"
            className={inputClasses()}
          />
        )}
      </Field>
    </form>
  );
}
