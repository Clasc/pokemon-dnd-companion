import { cn } from "@/utils/cn";

interface BarProps {
  value: number;
  max: number;
  colorClass: string;
  size?: "xs" | "sm" | "md";
  label?: string;
  className?: string;
  trackClassName?: string;
}

const HEIGHTS = {
  xs: "h-1",
  sm: "h-1.5",
  md: "h-2.5",
};

export function Bar({
  value,
  max,
  colorClass,
  size = "sm",
  label,
  className,
  trackClassName,
}: BarProps) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.min(100, Math.max(0, (value / safeMax) * 100));
  const clampedValue = Math.min(Math.max(value, 0), max > 0 ? max : 0);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max > 0 ? Math.round(max) : 0}
      aria-valuenow={Math.round(clampedValue)}
      className={cn(
        "w-full overflow-hidden rounded-full bg-surface-subtle",
        HEIGHTS[size],
        className,
        trackClassName,
      )}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-200 ease-out", colorClass)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
