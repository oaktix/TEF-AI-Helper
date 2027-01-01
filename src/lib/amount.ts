/**
 * Money and number parsing. The founder types amounts like "4,500" or "1 200".
 * Returns null when the text is not a valid non-negative amount.
 */
export function parseAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/[,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Format for display: 4500 -> "4,500". */
export function formatAmount(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}
