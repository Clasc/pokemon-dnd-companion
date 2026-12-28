import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible label — required so icon-only buttons are never unlabeled. */
  label: string;
  variant?: "ghost" | "outline" | "subtle";
  size?: "sm" | "md";
  children: ReactNode;
}

const SIZES = {
  sm: "h-9 w-9 rounded-lg",
  md: "h-11 w-11 rounded-xl",
};

const VARIANTS = {
  ghost: "text-ink-muted hover:bg-surface-subtle hover:text-ink",
  outline: "border border-line bg-surface text-ink hover:bg-surface-subtle",
  subtle: "bg-surface-subtle text-ink hover:bg-surface-pressed",
};

export function IconButton({
  label,
  variant = "ghost",
  size = "sm",
  className,
  type = "button",
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center transition-colors duration-150 select-none disabled:cursor-not-allowed disabled:opacity-40",
        SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
