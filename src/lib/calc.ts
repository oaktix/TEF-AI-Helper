import { extractAmount, formatAmount } from "./amount";
import type { AppState } from "./types";

/**
 * All money maths happens here, never in the model (PRD section 7).
 * Every result carries the warning text the founder should see when a value is missing.
 */

export interface Fx {
  rate: number | null;
  date: string;
}

export interface Calculated<T> {
  value: T | null;
  /** Plain-words note for the founder. Null when everything is fine. */
  warning: string | null;
}

/** Exchange rate: one US dollar equals `rate` local units, on `date`. */
export function readFx(answers: Record<string, string>): Fx {
  const raw = answers.fx_rate ?? "";
  const rate = extractAmount(raw);
  return { rate: rate && rate > 0 ? rate : null, date: (answers.fx_date ?? "").trim() };
}

/** Local amount to USD, rounded to cents. Null when the rate is missing or zero. */
export function toUsd(localAmount: number, fx: Fx): number | null {
  if (!fx.rate) return null;
  return Math.round((localAmount / fx.rate) * 100) / 100;
}

/**
 * Reads a money answer. Blank or "Not yet" counts as 0 (PRD: no revenue yet means 0).
 * Returns null when the text is present but not a valid amount.
 */
export function readMoney(raw: string | undefined): number | null {
  const text = (raw ?? "").trim();
  if (text === "" || text.toLowerCase() === "not yet") return 0;
  return extractAmount(text);
}

export function usdField(
  localRaw: string | undefined,
  fx: Fx,
  label: string,
): Calculated<number> {
  const local = readMoney(localRaw);
  if (local === null) {
    return { value: null, warning: `${label}: enter a number, for example 4500. Write 0 if none.` };
  }
  if (!fx.rate) {
    return {
      value: null,
      warning: `${label}: add your exchange rate (1 US dollar = ? of your currency) to convert to USD.`,
    };
  }
  return { value: toUsd(local, fx), warning: null };
}

/** Break-even units per month = monthly fixed costs / (price - variable cost per sale), rounded up. */
export interface BreakEven {
  units: number;
  price: number;
  unitCost: number;
  monthlyFixed: number;
  margin: number;
}

export function breakEven(price: number, unitCost: number, monthlyFixed: number): Calculated<BreakEven> {
  if (price <= 0) {
    return { value: null, warning: "Break-even: enter what you charge per sale, above 0." };
  }
  if (price <= unitCost) {
    return {
      value: null,
      warning:
        "Break-even: your price is not above what one sale costs you, so the business cannot break even yet. Check your price and costs.",
    };
  }
  const margin = price - unitCost;
  const units = Math.ceil(monthlyFixed / margin);
  return { value: { units, price, unitCost, monthlyFixed, margin }, warning: null };
}

/** One plain sentence for the break-even field. Written in code, not by the model. */
export function breakEvenSentence(b: BreakEven, currency: string): string {
  const n = b.units.toLocaleString("en-GB");
  return `We break even at ${n} sales a month, at ${formatAmount(b.price)} ${currency} a sale, after ${formatAmount(b.unitCost)} ${currency} of cost per sale and ${formatAmount(b.monthlyFixed)} ${currency} of monthly spending.`;
}

export interface CalculatedSet {
  fx: Fx;
  invested: Calculated<number>;
  expenses: Calculated<number>;
  lifetimeRevenue: Calculated<number>;
  breakEven: Calculated<BreakEven>;
  /** Short lines for the review page. */
  lines: string[];
}

/** Every calculated value from the founder's answers. */
export function computeAll(state: Pick<AppState, "answers">): CalculatedSet {
  const a = state.answers;
  const fx = readFx(a);
  const invested = usdField(a.invested, fx, "Total cash invested");
  const expenses = usdField(a.monthly_costs, fx, "Monthly spending");
  const lifetimeRevenue = usdField(a.lifetime_revenue, fx, "Revenue since you started");

  const price = readMoney(a.price);
  const unitCost = readMoney(a.unit_cost);
  const monthlyFixed = readMoney(a.monthly_costs);
  const be =
    price === null || unitCost === null || monthlyFixed === null
      ? {
          value: null,
          warning: "Break-even: enter your price, cost per sale and monthly spending as numbers.",
        }
      : breakEven(price, unitCost, monthlyFixed);

  const lines: string[] = [];
  const rateLine = fx.rate
    ? `Rate used: 1 US dollar = ${formatAmount(fx.rate)} local, ${fx.date || "date not given"}.`
    : "Rate used: not set yet.";
  lines.push(rateLine);
  for (const c of [invested, expenses, lifetimeRevenue]) {
    if (c.warning) lines.push(c.warning);
  }
  if (be.warning) lines.push(be.warning);

  return { fx, invested, expenses, lifetimeRevenue, breakEven: be, lines };
}

/** USD sentence used in draft fields, e.g. "USD 1,234.56 (1 USD = 1,550 naira, 1 January 2027)". */
export function usdSentence(value: number, fx: Fx): string {
  const rate = fx.rate ? `1 US dollar = ${formatAmount(fx.rate)} local, ${fx.date || "rate date not given"}` : "rate not given";
  return `USD ${formatAmount(value)} (${rate})`;
}
