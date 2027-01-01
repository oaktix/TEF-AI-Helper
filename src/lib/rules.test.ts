import { describe, expect, it } from "vitest";
import { breakEven, computeAll, toUsd, readFx, readMoney } from "./calc";
import { extractAmount } from "./amount";
import { draftModelOutputSchema, normaliseDraftOutput } from "./schemas";
import { countWords, isQuestionVisible, eligibilityStatus, canStartQuestions } from "./flow";
import { allowedNumbers, findStockPhrases, flagsFor, unsupportedNumbers, wordsOver } from "./validate";
import { safeBusinessName, buildExportModel } from "./export/model";
import { EMPTY_STATE, type AppState } from "./types";
import { QUESTIONS } from "@/config/questions";
import { ELIGIBILITY_RULES, passes } from "@/config/eligibility";

const base = (answers: Record<string, string>, extra: Partial<AppState> = {}): AppState => ({
  ...EMPTY_STATE,
  answers,
  ...extra,
});

describe("word limits (PRD section 10)", () => {
  it("counts words and reports words over the limit", () => {
    expect(countWords("  one two   three ")).toBe(3);
    expect(wordsOver("a b c d", 3)).toBe(1);
    expect(wordsOver("a b c", 3)).toBe(0);
    expect(wordsOver("any amount of words", null)).toBe(0);
  });
});

describe("number check (PRD section 10)", () => {
  it("flags a number that is not in the facts", () => {
    const allowed = allowedNumbers(["We sold 40 bags in May"]);
    expect(unsupportedNumbers("We sold 40 bags and reach 500 farmers", allowed)).toEqual([500]);
  });

  it("accepts comma-formatted numbers that appear in the facts", () => {
    const allowed = allowedNumbers(["Revenue of 1,200,000 naira"]);
    expect(unsupportedNumbers("Revenue of 1,200,000", allowed)).toEqual([]);
  });
});

describe("stock phrases (PRD section 8)", () => {
  it("finds blocked words as whole words only", () => {
    expect(findStockPhrases("We empower farmers with a seamless app")).toEqual(
      expect.arrayContaining(["empower", "seamless"]),
    );
    expect(findStockPhrases("Our robustness grows")).not.toContain("robust");
  });

  it("raises a flag for over-limit text", () => {
    const flags = flagsFor({ text: "We leverage data", limit: 2, allowed: new Set([0, 1]) });
    expect(flags.some((f) => f.includes("word limit"))).toBe(true);
    expect(flags.some((f) => f.includes("stock wording"))).toBe(true);
  });
});

describe("break-even (PRD section 7)", () => {
  it("rounds up units", () => {
    const r = breakEven(100, 60, 1000); // margin 40 -> 25 exactly
    expect(r.value?.units).toBe(25);
    const r2 = breakEven(100, 60, 1001);
    expect(r2.value?.units).toBe(26);
  });

  it("warns instead of calculating when price is not above cost", () => {
    const r = breakEven(50, 50, 1000);
    expect(r.value).toBeNull();
    expect(r.warning).toMatch(/not above/);
  });
});

describe("text alongside numbers (owner request)", () => {
  it("reads the amount out of mixed text", () => {
    expect(extractAmount("4,500 naira a bag")).toBe(4500);
    expect(extractAmount("about 1,200,000 naira")).toBe(1200000);
    expect(extractAmount("1 200 naira")).toBe(1200);
    expect(extractAmount("1550")).toBe(1550);
  });

  it("returns null when there is no number", () => {
    expect(extractAmount("no sales yet")).toBeNull();
  });

  it("treats Not yet as 0 and text-only money as a warning", () => {
    expect(readMoney("Not yet")).toBe(0);
    const c = computeAll(base({ invested: "about my savings", fx_rate: "1550" }));
    expect(c.invested.value).toBeNull();
    expect(c.invested.warning).toBeTruthy();
  });

  it("calculates break-even from price and cost written with text", () => {
    const c = computeAll(
      base({ price: "4,500 naira a bag", unit_cost: "3200 naira", monthly_costs: "120,000 naira" }),
    );
    // margin 1300, 120000 / 1300 = 92.3 -> 93
    expect(c.breakEven.value?.units).toBe(93);
  });

  it("reads the exchange rate from text", () => {
    expect(readFx({ fx_rate: "1,550 naira to the dollar" }).rate).toBe(1550);
  });
});

describe("draft output shape (wrong-shape regression)", () => {
  it("accepts a list sent as a string and a flag that is a little long", () => {
    const raw = {
      text: ["Line one.", "Line two."],
      items: "first\nsecond",
      facts_used: "Business name",
      flags: ["x".repeat(400)],
    };
    const parsed = draftModelOutputSchema.safeParse(normaliseDraftOutput(raw));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.items).toEqual(["first", "second"]);
      expect(parsed.data.flags[0].length).toBeLessThanOrEqual(300);
      expect(parsed.data.text).toBe("Line one.\nLine two.");
    }
  });

  it("caps long lists instead of failing", () => {
    const parsed = draftModelOutputSchema.safeParse(
      normaliseDraftOutput({ text: "", items: Array(9).fill("a"), flags: Array(15).fill("b") }),
    );
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.items.length).toBe(5);
      expect(parsed.data.flags.length).toBe(10);
    }
  });
});

describe("USD conversion (PRD section 7)", () => {
  it("divides local amount by the stated rate", () => {
    const fx = readFx({ fx_rate: "1,550", fx_date: "1 January 2027" });
    expect(toUsd(155000, fx)).toBe(100);
  });

  it("treats no revenue as 0 and never invents traction", () => {
    const c = computeAll(base({ lifetime_revenue: "", fx_rate: "1550" }));
    expect(c.lifetimeRevenue.value).toBe(0);
  });

  it("asks for a rate when none is given", () => {
    const c = computeAll(base({ invested: "50000" }));
    expect(c.invested.value).toBeNull();
    expect(c.invested.warning).toMatch(/exchange rate/);
  });
});

describe("conditional questions", () => {
  const lga = QUESTIONS.find((q) => q.id === "lga")!;

  it("shows the LGA question only for Nigeria", () => {
    expect(isQuestionVisible(lga, { country: "Nigeria" })).toBe(true);
    expect(isQuestionVisible(lga, { country: "Kenya" })).toBe(false);
  });
});

describe("eligibility gate (PRD section 3)", () => {
  // Build the answers a fully eligible founder gives, using each rule's pass answer.
  const passing = () =>
    Object.fromEntries(ELIGIBILITY_RULES.map((r) => [r.id, r.passAnswer])) as Record<string, "yes" | "no">;

  it("passes when every check gets its pass answer", () => {
    expect(eligibilityStatus(base({}, { eligibility: passing() }))).toBe("passed");
  });

  it("fails when any check gets the other answer", () => {
    for (const rule of ELIGIBILITY_RULES) {
      const other = rule.passAnswer === "yes" ? "no" : "yes";
      const status = eligibilityStatus(base({}, { eligibility: { ...passing(), [rule.id]: other } }));
      expect(status, rule.id).toBe("failed");
    }
  });

  it("is incomplete while a check is unanswered", () => {
    const partial = passing();
    delete partial[ELIGIBILITY_RULES[0].id];
    expect(eligibilityStatus(base({}, { eligibility: partial }))).toBe("incomplete");
  });

  it("does not start questions without consent", () => {
    expect(canStartQuestions(base({}, { eligibility: passing() }))).toBe(false);
  });
});

describe("prior TEF benefit check (regression)", () => {
  // A founder who has NOT benefited before answers "No" and must stay eligible.
  // A founder who HAS benefited answers "Yes" and must be ineligible.
  const rule = ELIGIBILITY_RULES.find((r) => r.id === "prior_tef_v2")!;

  it("asks positively, so No means not benefited", () => {
    expect(rule.question).not.toMatch(/never|not /i);
    expect(passes(rule, "no")).toBe(true);
    expect(passes(rule, "yes")).toBe(false);
  });

  it("ignores answers saved under the old wording", () => {
    const state = base({}, { eligibility: { no_prior_tef: "no" } as Record<string, "yes" | "no"> });
    expect(eligibilityStatus(state)).toBe("incomplete");
  });
});

describe("NGO check wording (regression)", () => {
  const rule = ELIGIBILITY_RULES.find((r) => r.id === "excluded_type_v2")!;

  it("asks positively, so an NGO answers Yes and fails", () => {
    expect(rule.question).not.toMatch(/\bNOT\b/);
    expect(passes(rule, "yes")).toBe(false);
    expect(passes(rule, "no")).toBe(true);
  });
});

describe("export rules (PRD section 12)", () => {
  it("builds a file-safe name", () => {
    expect(safeBusinessName("Adaeze & Sons / Cold Chain!")).toBe("Adaeze-Sons-Cold-Chain");
    expect(safeBusinessName("   ")).toBe("Business");
  });

  it("leaves out fields that depend on a private answer", () => {
    const q = QUESTIONS.find((x) => x.inputs.some((i) => i.key === "affected"))!;
    const model = buildExportModel(
      base({ affected: "Poultry farmers", business_name: "Test Farm" }, { privateQuestions: { [q.id]: true } }),
    );
    const problem = model.fields.find((f) => f.key === "problem")!;
    expect(problem.answered).toBe(false);
    expect(model.excluded.some((e) => e.key === "problem")).toBe(true);
  });
});
