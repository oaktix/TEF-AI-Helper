import { STOCK_PHRASES } from "@/config/policy";
import { countWords } from "./flow";

/**
 * Checks run in code on every draft (PRD section 10):
 * word count, numbers that must exist in facts, and blocked stock phrases.
 * Pure functions, so they can be unit tested.
 */

/** Every number written in the text, with commas removed. */
export function extractNumbers(text: string): number[] {
  const matches = text.match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return matches
    .map((m) => Number(m.replace(/,/g, "")))
    .filter((n) => Number.isFinite(n));
}

/** Numbers the text may use: those in facts and calculations, plus 0 and 1. */
export function allowedNumbers(texts: string[]): Set<number> {
  const allowed = new Set<number>([0, 1]);
  for (const t of texts) {
    for (const n of extractNumbers(t)) allowed.add(n);
  }
  return allowed;
}

/** Numbers in the draft that do not appear in the facts or calculations. */
export function unsupportedNumbers(text: string, allowed: Set<number>): number[] {
  return extractNumbers(text).filter((n) => !allowed.has(n));
}

/** Stock phrases found in the text (whole-word, case-insensitive). */
export function findStockPhrases(text: string): string[] {
  const found: string[] = [];
  for (const phrase of STOCK_PHRASES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(^|[^a-z])${escaped}([^a-z]|$)`, "i");
    if (re.test(text)) found.push(phrase);
  }
  return found;
}

/** Words over the limit. 0 when within it or when there is no limit. */
export function wordsOver(text: string, limit: number | null): number {
  if (limit === null) return 0;
  return Math.max(0, countWords(text) - limit);
}

/** Plain-words flags for the founder. Each flag says what to do. */
export function flagsFor(params: {
  text: string;
  limit: number | null;
  allowed: Set<number>;
}): string[] {
  const flags: string[] = [];
  const over = wordsOver(params.text, params.limit);
  if (over > 0) {
    flags.push(`Over the word limit by ${over} ${over === 1 ? "word" : "words"}. Cut it down before you download.`);
  }
  const bad = unsupportedNumbers(params.text, params.allowed);
  if (bad.length > 0) {
    const list = [...new Set(bad)].join(", ");
    flags.push(`The number ${list} is not in your answers. Check it, or replace it with your own figure.`);
  }
  const stock = findStockPhrases(params.text);
  if (stock.length > 0) {
    flags.push(`Change the stock wording: ${stock.join(", ")}.`);
  }
  return flags;
}
