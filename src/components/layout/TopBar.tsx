"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/utils/cn";
import { Icon } from "@/components/shared/Icon";
import { SaveMenu } from "./SaveMenu";

export function TopBar() {
  const pathname = usePathname();
  const isReference = pathname?.startsWith("/reference") ?? false;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link
          href="/"
          aria-label="Field Guide — Session home"
          className="flex shrink-0 items-center gap-2 rounded-lg text-ink"
        >
          <svg viewBox="0 0 32 32" width={28} height={28} aria-hidden="true" className="shrink-0">
            <rect width="32" height="32" rx="8" fill="var(--color-surface)" stroke="var(--color-line)" />
            <circle cx="16" cy="16" r="10" fill="var(--color-surface)" stroke="var(--color-ink)" strokeWidth="1.8" />
            <path d="M6 16a10 10 0 0 1 20 0Z" fill="var(--color-accent)" />
            <path d="M6 16h20" stroke="var(--color-ink)" strokeWidth="1.8" />
            <circle cx="16" cy="16" r="3.6" fill="var(--color-surface)" stroke="var(--color-ink)" strokeWidth="1.8" />
          </svg>
          <span className="font-display hidden text-lg font-semibold tracking-tight min-[400px]:inline">
            Field Guide
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          <nav
            aria-label="Primary"
            className="flex items-center rounded-full border border-line bg-surface p-1"
          >
            <Link
              href="/"
              aria-current={!isReference ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm",
                !isReference ? "bg-accent text-white" : "text-ink-muted hover:text-ink",
              )}
            >
              <Icon name="pokeball" size={15} />
              Session
            </Link>
            <Link
              href="/reference"
              aria-current={isReference ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm",
                isReference ? "bg-accent text-white" : "text-ink-muted hover:text-ink",
              )}
            >
              <Icon name="book" size={15} />
              Reference
            </Link>
          </nav>
          <SaveMenu />
        </div>
      </div>
    </header>
  );
}
