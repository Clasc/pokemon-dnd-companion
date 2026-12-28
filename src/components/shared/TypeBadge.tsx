import type { ReactNode } from "react";
import { TYPE_META } from "@/data/pokemonTypes";
import type { PokemonType } from "@/types/pokemon";
import { cn } from "@/utils/cn";

export type TypeIconName = PokemonType | "empty";

const TYPE_SHAPES: Record<TypeIconName, ReactNode> = {
  normal: <path d="M12 3.5 14.6 9l5.9.6-4.4 4 1.3 5.8L12 16.4l-5.4 3 1.3-5.8-4.4-4L9.4 9 12 3.5Z" />,
  fire: <path d="M12.4 2.5c.6 3-1.3 4.6-2.9 6.2-1.4 1.4-2.5 3-2.5 5.1a5.5 5.5 0 0 0 11 0c0-2.7-1.4-4.6-3-6.4-.2 1.4-.9 2.3-1.9 2.6.3-2.7-.2-5.1-.7-7.5Z" />,
  water: <path d="M12 2.8S5.2 10.4 5.2 14.6a6.8 6.8 0 0 0 13.6 0C18.8 10.4 12 2.8 12 2.8Z" />,
  electric: <path d="M13.8 2 4.5 13.6h6.3L10 22l9.5-11.8h-6.4L13.8 2Z" />,
  grass: <path d="M19.8 3.2C11 3.4 4.8 7.3 4.8 14.2c0 2.4 1.4 4.3 1.4 4.3s2.2-5.3 7.1-8.3c-3.6 3.1-5.5 6.5-6 8.9 1.4.5 3.3.6 4.9-.1 5.2-2.2 8-8.5 7.6-15.8Z" />,
  ice: (
    <path
      d="M12 2.5v19M4 7l16 10M20 7 4 17M9 4.5 12 7l3-2.5M9 19.5 12 17l3 2.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  fighting: <path d="M7 11V7.5a1.5 1.5 0 0 1 3 0V10m0-2.5V6a1.5 1.5 0 0 1 3 0v4m0-2.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0v4.3c0 3.8-2.5 6.2-6.2 6.2h-.8c-2.3 0-3.8-1.1-4.9-3L4.2 14a1.5 1.5 0 0 1 2.5-1.6L7 13.4V11Z" />,
  poison: <path d="M12 3a8 8 0 0 0-8 8c0 3.5 2 5.6 4.5 6.4V21h2.2v-2h2.6v2h2.2v-3.6c2.5-.8 4.5-2.9 4.5-6.4a8 8 0 0 0-8-8Zm-3.2 10.2a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm6.4 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />,
  ground: <path d="M2.5 18.5 8.8 7l3.6 6 2.6-4.3 6.5 9.8H2.5Z" />,
  flying: <path d="M21.5 5.5C14 4 7.5 7.4 4.5 13.5L2.5 19l5.3-2c5.5-2 11-4.8 13.7-11.5Zm-13 9.5 6.5-5.2" />,
  psychic: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  bug: <path d="M12 6a5.5 5.5 0 0 1 5.5 5.5v4A5.5 5.5 0 0 1 12 21a5.5 5.5 0 0 1-5.5-5.5v-4A5.5 5.5 0 0 1 12 6Zm0 0V3m-4 4L5 4.5M16 7l3-2.5M4 13H2m18 0h-2M4.5 18 2 19.5M19.5 18l2.5 1.5M12 9v11" />,
  rock: <path d="M8 4.5h8l5 6.5-4 8.5H7l-4-8.5 5-6.5Z" />,
  ghost: <path d="M12 3a7 7 0 0 0-7 7v10l2.3-2 2.4 2 2.3-2 2.3 2 2.4-2 2.3 2V10a7 7 0 0 0-7-7Zm-2.5 8a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z" />,
  dragon: <path d="M18.5 3 16 6.5 19.5 8l-3 2.5L20 13l-4 1.5c-.8 4-3.7 6.5-8 6.5l2-3.5-4-.5 3-3-3.5-1.5 5.5-2L14 7l4.5-4Z" />,
  dark: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />,
  steel: <path d="M8.5 3.5h7L21 9v6l-5.5 5.5h-7L3 15V9l5.5-5.5Zm3.5 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />,
  fairy: <path d="M12 2.5c1.2 4.5 3.5 6.8 8 8-4.5 1.2-6.8 3.5-8 8-1.2-4.5-3.5-6.8-8-8 4.5-1.2 6.8-3.5 8-8Z" />,
  empty: <circle cx="12" cy="12" r="7" />,
};

const FILLED_TYPES = new Set<TypeIconName>([
  "fire",
  "water",
  "electric",
  "grass",
  "fighting",
  "poison",
  "ground",
  "dragon",
  "dark",
  "fairy",
  "ghost",
]);

export function TypeIcon({
  type,
  size = 14,
  className,
}: {
  type: TypeIconName;
  size?: number;
  className?: string;
}) {
  const filled = FILLED_TYPES.has(type);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      {TYPE_SHAPES[type]}
    </svg>
  );
}

export function TypeBadge({
  type,
  size = "sm",
}: {
  type: PokemonType;
  size?: "xs" | "sm";
}) {
  const meta = TYPE_META[type];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap",
        size === "xs" ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs",
      )}
      style={{ backgroundColor: meta.bg, color: meta.text }}
    >
      <TypeIcon type={type} size={size === "xs" ? 11 : 12} />
      {meta.label}
    </span>
  );
}
