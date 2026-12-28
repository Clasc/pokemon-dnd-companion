import type { RefObject } from "react";

export interface SheetEntry {
  id: string;
  onClose: () => void;
  panelRef: RefObject<HTMLDivElement | null>;
}

const stack: SheetEntry[] = [];
let lockCount = 0;
let previousOverflow = "";
let listenersAttached = false;

function getFocusable(panel: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  return Array.from(panel.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hidden && !el.closest('[aria-hidden="true"]'),
  );
}

function handleGlobalKeyDown(e: KeyboardEvent): void {
  if (stack.length === 0) return;
  const top = stack[stack.length - 1];

  if (e.key === "Escape") {
    // Inner widgets (like Combobox) call stopPropagation() when they consume Escape,
    // so this document-level listener only fires when they didn't handle it.
    e.preventDefault();
    top.onClose();
    return;
  }

  if (e.key !== "Tab") return;
  const panel = top.panelRef.current;
  if (!panel) return;

  const focusables = getFocusable(panel);
  const active = document.activeElement as HTMLElement | null;
  const idx = active ? focusables.indexOf(active) : -1;

  if (focusables.length === 0) {
    e.preventDefault();
    panel.focus();
    return;
  }

  if (e.shiftKey) {
    if (idx <= 0) {
      e.preventDefault();
      focusables[focusables.length - 1].focus();
    }
  } else if (idx === -1 || idx === focusables.length - 1) {
    e.preventDefault();
    focusables[0].focus();
  }
}

function attachListeners(): void {
  if (listenersAttached || typeof document === "undefined") return;
  document.addEventListener("keydown", handleGlobalKeyDown);
  listenersAttached = true;
}

function detachListenersIfIdle(): void {
  if (!listenersAttached || stack.length > 0 || typeof document === "undefined") return;
  document.removeEventListener("keydown", handleGlobalKeyDown);
  listenersAttached = false;
}

export function registerSheet(entry: SheetEntry): () => void {
  stack.push(entry);
  attachListeners();

  return () => {
    const index = stack.findIndex((e) => e.id === entry.id);
    if (index !== -1) stack.splice(index, 1);
    detachListenersIfIdle();
  };
}

/** Ref-counted body scroll lock. Only locks on open and restores on final unlock. */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  if (lockCount === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = previousOverflow;
    }
  };
}

/**
 * Restores focus after a sheet closes without stealing focus from another still-open sheet.
 */
export function restoreFocusAfterClose(previousFocus: HTMLElement | null): void {
  if (stack.length === 0) {
    if (previousFocus && previousFocus.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }
    return;
  }

  const insideAnOpenSheet =
    previousFocus && stack.some((entry) => entry.panelRef.current?.contains(previousFocus));
  if (insideAnOpenSheet) {
    previousFocus.focus({ preventScroll: true });
    return;
  }

  const topPanel = stack[stack.length - 1]?.panelRef.current;
  topPanel?.focus({ preventScroll: true });
}
