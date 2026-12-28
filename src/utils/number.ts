/**
 * Coerces unknown input into a bounded integer. Empty strings and non-finite values use `fallback`,
 * preventing `""` or `NaN` from ever reaching the store via numeric form fields.
 */
export function toInt(
  value: unknown,
  fallback: number,
  min = Number.NEGATIVE_INFINITY,
  max = Number.POSITIVE_INFINITY,
): number {
  let n: number;
  if (typeof value === "number") {
    n = value;
  } else if (typeof value === "string" && value.trim() !== "") {
    n = Number(value);
  } else {
    n = Number.NaN;
  }

  if (!Number.isFinite(n)) {
    n = fallback;
  }

  return Math.min(max, Math.max(min, Math.round(n)));
}
