import { QUESTIONS } from "@/config/questions";
import { TEF_FIELDS } from "@/config/tef-fields";
import type { TefField } from "@/config/types";
import { breakEvenSentence, computeAll, readMoney, usdSentence } from "./calc";
import { countWords } from "./flow";
import { parseAmount } from "./amount";
import type { AppState, DraftEntry } from "./types";
import { flagsFor, allowedNumbers } from "./validate";

/**
 * Builds the facts a field may use, and writes the fields that code can fill
 * (copy, choices, derived values, calculations). The model never sees private answers.
 */

/** Input key -> human label, e.g. "invested" -> "Total money put in". */
export const INPUT_LABEL: Record<string, string> = Object.fromEntries(
  QUESTIONS.flatMap((q) => q.inputs.map((i) => [i.key, i.label] as const)),
);

/** Input key -> question id (for privacy and skip checks). */
export const INPUT_QUESTION: Record<string, string> = Object.fromEntries(
  QUESTIONS.flatMap((q) => q.inputs.map((i) => [i.key, q.id] as const)),
);

export const QUESTION_TITLE_BY_INPUT: Record<string, string> = Object.fromEntries(
  QUESTIONS.flatMap((q) => q.inputs.map((i) => [i.key, q.title] as const)),
);

export type Fact = { label: string; value: string };

function isPrivate(state: AppState, key: string): boolean {
  const qid = INPUT_QUESTION[key];
  return !!qid && !!state.privateQuestions[qid];
}

/**
 * Facts from a list of input keys. Private answers are left out entirely.
 * Skipped answers are left out. "I don't know" is passed on so the model flags it, not invents.
 */
export function factsFor(state: AppState, keys: string[]): Fact[] {
  const facts: Fact[] = [];
  for (const key of keys) {
    if (isPrivate(state, key)) continue;
    const qid = INPUT_QUESTION[key];
    const label = INPUT_LABEL[key] ?? key;
    const value = (state.answers[key] ?? "").trim();
    if (value) {
      facts.push({ label, value });
      const follow = state.answers[`${qid}__followup`]?.trim();
      if (follow && qid && !facts.some((f) => f.label === `${label} (follow-up)`)) {
        facts.push({ label: `${label} (follow-up)`, value: follow });
      }
    } else if (qid && state.unknown[qid]) {
      facts.push({ label, value: "The founder does not know this. Flag it. Do not guess." });
    }
  }
  return facts;
}

/** Every non-private answer, for the impact spine. */
export function allFacts(state: AppState): Fact[] {
  const keys = Object.keys(state.answers).filter((k) => !k.endsWith("__followup"));
  return factsFor(state, keys);
}

/** Calculated numbers the model may quote. */
export function calculationFacts(state: AppState): Fact[] {
  const c = computeAll(state);
  const out: Fact[] = [];
  if (c.fx.rate) out.push({ label: "Exchange rate (local per US dollar)", value: String(c.fx.rate) });
  if (c.invested.value !== null) out.push({ label: "Total cash invested (USD)", value: String(c.invested.value) });
  if (c.expenses.value !== null) out.push({ label: "Monthly cash expenses (USD)", value: String(c.expenses.value) });
  if (c.lifetimeRevenue.value !== null) out.push({ label: "Revenue since inception (USD)", value: String(c.lifetimeRevenue.value) });
  if (c.breakEven.value) {
    out.push({ label: "Break-even sales per month", value: String(c.breakEven.value.units) });
    out.push({ label: "Price per sale", value: String(c.breakEven.value.price) });
    out.push({ label: "Cost per sale", value: String(c.breakEven.value.unitCost) });
    out.push({ label: "Monthly spending", value: String(c.breakEven.value.monthlyFixed) });
  }
  return out;
}

/** The numbers a field may contain: its facts plus its calculations. */
export function allowedFor(state: AppState, field: TefField): Set<number> {
  const texts = [
    ...factsFor(state, field.sources).map((f) => f.value),
    ...calculationFacts(state).map((f) => f.value),
  ];
  return allowedNumbers(texts);
}

function entry(text: string, extra: Partial<DraftEntry> = {}): DraftEntry {
  return {
    status: "ready",
    text,
    words: countWords(text),
    flags: [],
    updatedAt: new Date().toISOString(),
    ...extra,
  };
}

/** Stage suggested from answers. The founder confirms or changes it. */
export function deriveStage(answers: Record<string, string>): string {
  const revenue = readMoney(answers.lifetime_revenue) ?? 0;
  const staff = ["staff_full", "staff_part", "staff_contract"]
    .map((k) => parseAmount(answers[k] ?? "") ?? 0)
    .reduce((a, b) => a + b, 0);
  const running = answers.operational === "Yes";
  if (revenue > 0 && staff >= 5) return "Growing";
  if (revenue > 0) return "Early revenue";
  if (running) return "Pre-revenue";
  return "Idea stage";
}

/** Fields the code writes directly: no model call. */
export function isCodeField(field: TefField): boolean {
  return field.kind !== "draft" && field.kind !== "list";
}

/** Entry for a field that code fills. */
export function codeFieldEntry(field: TefField, state: AppState): DraftEntry {
  const a = state.answers;
  const c = computeAll(state);
  const missing = (label: string) =>
    entry("", { flags: [`${label} is not answered yet. Add it on the question page.`] });

  switch (field.key) {
    case "stage":
      return entry(deriveStage(a));
    case "reg_year":
      return a.reg_year ? entry(a.reg_year.trim()) : missing("Year of registration");
    case "operational":
      return a.operational ? entry(a.operational) : missing("Is the business running");
    case "staff": {
      const full = a.staff_full?.trim() || "0";
      const part = a.staff_part?.trim() || "0";
      const contract = a.staff_contract?.trim() || "0";
      const anyAnswer = ["staff_full", "staff_part", "staff_contract"].some((k) => a[k]?.trim());
      if (!anyAnswer) return missing("Staff numbers");
      return entry(`Full-time employees: ${full}. Part-time employees: ${part}. Contractual: ${contract}.`);
    }
    case "invested":
      return c.invested.value !== null
        ? entry(usdSentence(c.invested.value, c.fx), { flags: [] })
        : entry("", { flags: [c.invested.warning ?? "Total invested needs a number."] });
    case "expenses":
      return c.expenses.value !== null
        ? entry(usdSentence(c.expenses.value, c.fx))
        : entry("", { flags: [c.expenses.warning ?? "Monthly spending needs a number."] });
    case "lifetime_revenue":
      return c.lifetimeRevenue.value !== null
        ? entry(usdSentence(c.lifetimeRevenue.value, c.fx))
        : entry("", { flags: [c.lifetimeRevenue.warning ?? "Revenue needs a number."] });
    case "break_even":
      return c.breakEven.value
        ? entry(breakEvenSentence(c.breakEven.value, "local currency"))
        : entry("", { flags: [c.breakEven.warning ?? "Break-even needs your price, cost and spending."] });
    case "mentor": {
      const name = a.mentor_name?.trim();
      const email = a.mentor_email?.trim();
      if (!name && !email) return entry("", { flags: [] });
      return entry([name, email].filter(Boolean).join(", "));
    }
    default: {
      const value = (a[field.sources[0]] ?? "").trim();
      if (!value) {
        if (field.optional) return entry("");
        return missing(field.question);
      }
      if (field.kind === "list") {
        // Lists like competitors come straight from the founder's lines.
        const items = value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, field.listSize ?? 3);
        return entry(items.join("\n"), { items });
      }
      return entry(value);
    }
  }
}

/** Run checks on an edited text. Uses the same rules as the server (word limit, numbers, stock words). */
export function checkText(field: TefField, text: string, state: AppState) {
  return flagsFor({ text, limit: field.wordLimit, allowed: allowedFor(state, field) });
}
