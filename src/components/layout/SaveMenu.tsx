"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useAppStore } from "@/store";
import { createSampleSave } from "@/data/sampleSave";
import { defaultSaveFilename, parseSaveText, serializeSave } from "@/lib/backup";
import type { SaveData } from "@/types/save";
import { useToast } from "@/components/shared/Toast";
import { Icon } from "@/components/shared/Icon";
import { Button } from "@/components/shared/ui/Button";
import { IconButton } from "@/components/shared/ui/IconButton";
import { Sheet } from "@/components/shared/ui/Sheet";

interface ReplaceDialogState {
  heading: string;
  confirmLabel: string;
  toastMessage: string;
  data: SaveData;
}

export function SaveMenu() {
  const importSaveData = useAppStore((s) => s.importSaveData);
  const resetAll = useAppStore((s) => s.resetAll);
  const { showToast } = useToast();

  const [menuOpen, setMenuOpen] = useState(false);
  const [replaceDialog, setReplaceDialog] = useState<ReplaceDialogState | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuWrapRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    // Focus first menuitem for keyboard users
    const first = menuPanelRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleExport = () => {
    const { trainer, pokemonTeam, activePokemonId } = useAppStore.getState();
    const text = serializeSave({ trainer, pokemonTeam, activePokemonId });
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = defaultSaveFilename();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMenuOpen(false);
    showToast("Exported backup file", { variant: "success" });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const data = parseSaveText(text);
      setReplaceDialog({
        heading: "Import backup?",
        confirmLabel: "Import save",
        toastMessage: "Backup imported",
        data,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Couldn't read that backup file.", {
        variant: "error",
        durationMs: 6500,
      });
    }
  };

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    );
    if (items.length === 0) return;
    const idx = items.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === "ArrowDown"
        ? (idx + 1) % items.length
        : idx <= 0
          ? items.length - 1
          : idx - 1;
    items[next].focus();
  };

  const partyCount = (d: SaveData) => Object.keys(d.pokemonTeam).length;

  return (
    <div ref={menuWrapRef} className="relative">
      <IconButton
        label="Save and data options"
        variant="ghost"
        size="md"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
      >
        <Icon name="dots" size={20} />
      </IconButton>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFileChange}
      />

      {menuOpen ? (
        <div
          ref={menuPanelRef}
          role="menu"
          aria-label="Save and data options"
          onKeyDown={handleMenuKeyDown}
          className="anim-modal-pop absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-pop"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleExport}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            <Icon name="download" size={17} className="text-ink-muted" />
            Export save (.json)
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              fileInputRef.current?.click();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            <Icon name="upload" size={17} className="text-ink-muted" />
            Import save…
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setReplaceDialog({
                heading: "Load sample party?",
                confirmLabel: "Load sample party",
                toastMessage: "Sample party loaded",
                data: createSampleSave(),
              });
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            <Icon name="sparkles" size={17} className="text-ink-muted" />
            Load sample party
          </button>
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setResetOpen(true);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-accent-hover hover:bg-accent-soft"
          >
            <Icon name="trash" size={17} />
            Reset all data
          </button>
          <p className="border-t border-line px-3 pt-2.5 pb-1 text-[11px] leading-snug text-ink-subtle">
            Unofficial fan tool · Everything is stored locally in this browser.
          </p>
        </div>
      ) : null}

      <Sheet
        open={replaceDialog !== null}
        onClose={() => setReplaceDialog(null)}
        title={replaceDialog?.heading ?? "Replace save"}
        subtitle="Your current trainer and party will be replaced on this device."
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={() => setReplaceDialog(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-[1.5]"
              onClick={() => {
                if (replaceDialog) {
                  importSaveData(replaceDialog.data);
                  showToast(replaceDialog.toastMessage, { variant: "success" });
                }
                setReplaceDialog(null);
              }}
            >
              {replaceDialog?.confirmLabel ?? "Confirm"}
            </Button>
          </div>
        }
      >
        {replaceDialog ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface-subtle/60 p-4">
              <p className="text-xs font-semibold tracking-wider text-ink-subtle uppercase">Incoming save</p>
              <p className="font-display mt-1 text-xl font-semibold text-ink">
                {replaceDialog.data.trainer
                  ? `${replaceDialog.data.trainer.name} · Lv ${replaceDialog.data.trainer.level}`
                  : "No trainer"}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {partyCount(replaceDialog.data)} Pokémon ·{" "}
                {replaceDialog.data.trainer?.inventory.length ?? 0} item stacks ·{" "}
                {replaceDialog.data.trainer?.pokedollars ?? 0} Pokédollars
              </p>
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              Tip: you can{" "}
              <button
                type="button"
                onClick={handleExport}
                className="font-semibold text-accent-hover underline underline-offset-2"
              >
                export your current save
              </button>{" "}
              before replacing it.
            </p>
          </div>
        ) : null}
      </Sheet>

      <Sheet
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all data?"
        subtitle="This clears your trainer, party, bag, and Pokédollars from your save (cloud and this device)."
        footer={
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-[1.5]"
              onClick={() => {
                resetAll();
                setResetOpen(false);
                showToast("Cleared local save data", { variant: "info" });
              }}
            >
              Reset everything
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-ink-muted">
          Reset cannot be undone. If you might want this party back later, export a backup file first from the Save menu.
        </p>
      </Sheet>
    </div>
  );
}
