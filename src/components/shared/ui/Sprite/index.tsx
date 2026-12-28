"use client";

import { useState } from "react";
import { TYPE_META } from "@/data/pokemonTypes";
import type { PokemonType } from "@/types/pokemon";
import { cn } from "@/utils/cn";
import { TypeIcon } from "../../TypeBadge";

interface SpriteProps {
  src?: string;
  alt: string;
  type?: PokemonType;
  size?: number;
  shape?: "rounded" | "circle";
  className?: string;
  decorative?: boolean;
}

export function Sprite({
  src,
  alt,
  type,
  size = 56,
  shape = "rounded",
  className,
  decorative = false,
}: SpriteProps) {
  const [failedSrc, setFailedSrc] = useState<string | undefined>();
  const showFallback = !src || failedSrc === src;
  const meta = type ? TYPE_META[type] : undefined;
  const bg = meta?.bg ?? "#EFECE6";
  const fg = meta?.text ?? "#6E655A";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden select-none",
        shape === "circle" ? "rounded-full" : "rounded-2xl",
        className,
      )}
      style={{ width: size, height: size, backgroundColor: bg }}
    >
      {!showFallback ? (
        // Tiny hotlinked pixel sprites (~3 KB) — Next image optimizer adds server roundtrips and breaks offline fallback.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={decorative ? "" : alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="pixelated h-full w-full object-contain"
        />
      ) : (
        <span style={{ color: fg }} className="flex items-center justify-center">
          <TypeIcon type={type ?? "normal"} size={Math.round(size * 0.52)} />
        </span>
      )}
    </div>
  );
}
