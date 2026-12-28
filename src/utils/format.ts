export function formatName(slug: string): string {
  return slug
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function normalizeLookup(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, " ").trim();
}

export function formatCompactNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}
