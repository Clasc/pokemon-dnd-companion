import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export type IconName =
  | "plus"
  | "minus"
  | "x"
  | "check"
  | "chevron-right"
  | "chevron-left"
  | "chevron-down"
  | "chevron-up"
  | "dots"
  | "download"
  | "upload"
  | "trash"
  | "refresh"
  | "sparkles"
  | "coin"
  | "bag"
  | "shield"
  | "heart"
  | "pokeball"
  | "book"
  | "compass"
  | "bolt"
  | "search"
  | "alert"
  | "arrow-up"
  | "arrow-down"
  | "sliders";

const PATHS: Record<IconName, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="m5 12 4.5 4.5L19 7" />,
  "chevron-right": <path d="m9 6 6 6-6 6" />,
  "chevron-left": <path d="m15 6-6 6 6 6" />,
  "chevron-down": <path d="m6 9 6 6 6-6" />,
  "chevron-up": <path d="m6 15 6-6 6 6" />,
  dots: (
    <>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  download: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />,
  upload: <path d="M12 16V5m0 0L8 9m4-4 4 4M5 19h14" />,
  trash: <path d="M4 7h16M9 7V4.5h6V7m-9 0 .8 12.2a1 1 0 0 0 1 .8h8.4a1 1 0 0 0 1-.8L18 7M10 11v5m4-5v5" />,
  refresh: <path d="M20 11a8 8 0 0 0-14-4.5L4 9m0-4v4h4m-4 4a8 8 0 0 0 14 4.5L20 15m0 4v-4h-4" />,
  sparkles: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Zm6.5 11 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />,
  coin: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 16.5v-9h3.2a2.6 2.6 0 0 1 0 5.2H9.5m-1.7-3.4h7.2" />
    </>
  ),
  bag: <path d="M6 8h12l-.8 11.2a1 1 0 0 1-1 .8H7.8a1 1 0 0 1-1-.8L6 8Zm3 0V6a3 3 0 0 1 6 0v2m-8 5h10" />,
  shield: <path d="M12 3 5 6v5.5c0 4.4 3 7.7 7 9.5 4-1.8 7-5.1 7-9.5V6l-7-3Z" />,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  pokeball: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h5m8 0h5" />
      <circle cx="12" cy="12" r="2.6" />
    </>
  ),
  book: <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H11v17H6.5A1.5 1.5 0 0 0 5 21.5v-17Zm14 0A1.5 1.5 0 0 0 17.5 3H13v17h4.5a1.5 1.5 0 0 1 1.5 1.5v-17Z" />,
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  bolt: <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />,
  search: <path d="m20 20-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V13m0 3.2v.1" />
    </>
  ),
  "arrow-up": <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  "arrow-down": <path d="M12 5v14m0 0 6-6m-6 6-6-6" />,
  sliders: <path d="M4 7h10m4 0h2M4 17h4m4 0h8M14 4v6M8 14v6" />,
};

interface IconProps {
  name: IconName;
  className?: string;
  size?: number;
}

export function Icon({ name, className, size = 20 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {PATHS[name]}
    </svg>
  );
}
