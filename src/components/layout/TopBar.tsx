"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/utils/cn";
import { Icon, type IconName } from "@/components/shared/Icon";
import { SaveMenu } from "./SaveMenu";
import { AccountMenu } from "./AccountMenu";

const NAV_ITEMS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Session", icon: "pokeball" },
  { href: "/reference", label: "Reference", icon: "book" },
  { href: "/rules", label: "Rules", icon: "compass" },
];

export function TopBar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return Boolean(pathname?.startsWith(href));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 px-3 py-2.5 sm:flex sm:h-14 sm:items-center sm:justify-start sm:gap-1.5 sm:px-6 sm:py-0">
        <Link
          href="/"
          aria-label="Field Guide — Session home"
          className="col-start-1 row-start-1 flex shrink-0 items-center gap-2 rounded-lg text-ink sm:order-none"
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

        <div className="col-start-2 row-start-1 flex items-center gap-1 justify-self-end sm:order-last">
          <SaveMenu />
          <AccountMenu />
        </div>

        <nav
          aria-label="Primary"
          className="col-span-2 row-start-2 flex items-center gap-1 rounded-full border border-line bg-surface p-1 sm:order-none sm:col-span-1 sm:row-auto sm:ml-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:min-h-0 sm:flex-initial sm:px-3.5 sm:py-1.5 sm:text-sm",
                  active ? "bg-accent text-white" : "text-ink-muted hover:text-ink",
                )}
              >
                <Icon name={item.icon} size={15} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
