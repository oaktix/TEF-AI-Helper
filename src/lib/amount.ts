/**
 * Amount parsing. Founders may write text next to a number, for example
 * "4,500 naira a bag" or "about 120 farmers". The first number in the text is
 * used for calculations. The full text is kept as typed and shown to the founder.
 * Returns null when the text contains no number.
 */
export function extractAmount(raw: string): number | null {
  // Remove thousands separators: "1,200,000" and "1 200" become plain digits.
  const normalised = raw
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1");
  const match = normalised.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

/** Format for display: 4500 -> "4,500". */
export function formatAmount(n: number): string {
  return n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
}
