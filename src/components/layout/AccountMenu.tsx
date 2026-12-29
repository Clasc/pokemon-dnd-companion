"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { cn } from "@/utils/cn";
import { Icon } from "@/components/shared/Icon";
import { useAuth } from "@/features/auth/AuthContext";
import type { CloudSyncStatus } from "@/lib/cloud/types";

function syncLabel(status: CloudSyncStatus): { text: string; dotClass: string } {
  switch (status) {
    case "syncing":
      return { text: "Syncing to cloud…", dotClass: "bg-xp" };
    case "synced":
      return { text: "Saved to cloud", dotClass: "bg-hp-high" };
    case "offline":
      return { text: "Offline — changes saved on this device", dotClass: "bg-hp-mid" };
    case "error":
      return { text: "Sync issue — changes kept on this device", dotClass: "bg-hp-low" };
    default:
      return { text: "Connecting to cloud…", dotClass: "bg-ink-subtle" };
  }
}

export function AccountMenu() {
  const { user, signOut, syncStatus, retrySync } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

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
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const first = menuPanelRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    if (items.length === 0) return;
    const idx = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === "ArrowDown" ? (idx + 1) % items.length : idx <= 0 ? items.length - 1 : idx - 1;
    items[next].focus();
  };

  if (!user) return null;

  const name = user.displayName?.trim() || user.email?.split("@")[0] || "Trainer";
  const initial = name.charAt(0).toUpperCase();
  const sync = syncLabel(syncStatus);
  const canRetry = syncStatus === "error" || syncStatus === "offline";

  return (
    <div ref={menuWrapRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Account and sync options"
        title={`${name} — account & sync`}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((v) => !v)}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-subtle"
      >
        <span className="font-display flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-hover">
          {initial}
        </span>
      </button>

      {menuOpen ? (
        <div
          ref={menuPanelRef}
          role="menu"
          aria-label="Account and sync options"
          onKeyDown={handleMenuKeyDown}
          className="anim-modal-pop absolute right-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-pop"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            {user.email ? <p className="truncate text-xs text-ink-muted">{user.email}</p> : null}
            <p aria-live="polite" className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
              <span className={cn("h-2 w-2 rounded-full", sync.dotClass)} aria-hidden="true" />
              <span>{sync.text}</span>
            </p>
          </div>

          <div className="my-1 border-t border-line" />

          {canRetry ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                retrySync();
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              <Icon name="refresh" size={17} className="text-ink-muted" />
              Retry sync now
            </button>
          ) : null}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              void signOut();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-accent-hover hover:bg-accent-soft"
          >
            <Icon name="x" size={17} />
            Sign out
          </button>

          <p className="border-t border-line px-3 pt-2.5 pb-1 text-[11px] leading-snug text-ink-subtle">
            Signing out clears this browser&apos;s local mirror. Cloud saves stay in your Google account.
          </p>
        </div>
      ) : null}
    </div>
  );
}
