import { z } from "zod";
import { OPENING_SHAPES } from "@/config/policy";

/**
 * Shared request and response schemas for /api/understand, /api/draft and /api/check.
 * The same Zod schemas validate input on the server and output from the model (PRD section 10).
 */

const MAX_ANSWER_CHARS = 4000;

const fact = z.object({
  label: z.string().min(1).max(200),
  value: z.string().max(MAX_ANSWER_CHARS),
});

export const understandRequestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("answer"),
    questionTitle: z.string().min(1).max(300),
    answers: z.array(fact).min(1).max(5),
  }),
  z.object({
    mode: z.literal("spine"),
    facts: z.array(fact).min(1).max(80),
  }),
]);
export type UnderstandRequest = z.infer<typeof understandRequestSchema>;

export const understandAnswerResponseSchema = z.object({
  restatement: z.string().min(1).max(400),
  followUp: z.string().max(200).nullable(),
});
export type UnderstandAnswerResponse = z.infer<typeof understandAnswerResponseSchema>;

export const impactSpineSchema = z.object({
  who: z.string().max(400),
  where: z.string().max(300),
  change: z.string().max(400),
  how_many: z.string().max(300),
  by_when: z.string().max(300),
  jobs_income: z.string().max(400),
});
export type ImpactSpineResponse = z.infer<typeof impactSpineSchema>;

export const voiceSchema = z.object({
  keepWords: z.array(z.string().max(40)).max(12),
  avgSentenceWords: z.number().min(0).max(200),
  style: z.enum(["direct", "story"]),
  informal: z.boolean(),
});

export const draftRequestSchema = z.object({
  action: z.enum(["draft", "shorter", "simpler", "redo"]),
  field: z.object({
    key: z.string().min(1).max(60),
    question: z.string().min(1).max(400),
    wordLimit: z.number().int().positive().nullable(),
    kind: z.enum(["draft", "list", "derived"]),
    listSize: z.number().int().positive().optional(),
    help: z.string().max(400).optional(),
  }),
  facts: z.array(fact).max(80),
  /** Numbers the app calculated. The model may quote these and no others. */
  calculations: z.array(fact).max(10).default([]),
  spine: impactSpineSchema.optional(),
  voice: voiceSchema,
  shape: z.enum(OPENING_SHAPES),
  /** Current text, for shorter / simpler / redo. */
  currentText: z.string().max(MAX_ANSWER_CHARS).optional(),
  /** Founder's note, for "That's not what I meant". */
  feedback: z.string().max(500).optional(),
});
export type DraftRequest = z.infer<typeof draftRequestSchema>;

export const draftModelOutputSchema = z.object({
  text: z.string().max(3000),
  items: z.array(z.string().max(400)).max(5).default([]),
  facts_used: z.array(z.string().max(120)).max(20).default([]),
  flags: z.array(z.string().max(300)).max(10).default([]),
});
export type DraftModelOutput = z.infer<typeof draftModelOutputSchema>;

function clip(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function cleanList(v: unknown, maxItems: number, maxChars: number): string[] {
  const arr: unknown[] = Array.isArray(v) ? v : typeof v === "string" ? v.split("\n") : [];
  return arr
    .filter((x): x is string | number => typeof x === "string" || typeof x === "number")
    .map((x) => clip(String(x).trim(), maxChars))
    .filter(Boolean)
    .slice(0, maxItems);
}

/**
 * Tidies model output before validation. Models sometimes send a list as a
 * string, join text into an array, or run a flag a few words too long. These
 * are fixed here rather than failing the whole draft. Limits are still enforced.
 */
export function normaliseDraftOutput(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown>;
  const text = Array.isArray(r.text)
    ? r.text.filter((x) => typeof x === "string").join("\n")
    : typeof r.text === "string"
      ? r.text
      : "";
  return {
    text: clip(text.trim(), 3000),
    items: cleanList(r.items, 5, 400),
    facts_used: cleanList(r.facts_used, 20, 120),
    flags: cleanList(r.flags, 10, 300),
  };
}

export const draftResponseSchema = z.object({
  text: z.string(),
  items: z.array(z.string()),
  words: z.number().int().nonnegative(),
  overLimit: z.boolean(),
  flags: z.array(z.string()),
  facts_used: z.array(z.string()),
});
export type DraftResponse = z.infer<typeof draftResponseSchema>;

export const checkRequestSchema = z.object({
  drafts: z
    .array(
      z.object({
        key: z.string().min(1).max(60),
        title: z.string().min(1).max(200),
        text: z.string().max(MAX_ANSWER_CHARS),
      }),
    )
    .min(1)
    .max(40),
  facts: z.array(fact).max(120),
});
export type CheckRequest = z.infer<typeof checkRequestSchema>;

export const checkModelOutputSchema = z.object({
  issues: z
    .array(
      z.object({
        fieldKey: z.string().max(60),
        type: z.enum(["unsupported", "contradiction", "repeat", "wrong_question"]),
        message: z.string().max(400),
      }),
    )
    .max(40)
    .default([]),
});

export const checkResponseSchema = z.object({
  issues: checkModelOutputSchema.shape.issues,
});
export type CheckResponse = z.infer<typeof checkResponseSchema>;

/** Error body shape returned by every API route. */
export const apiErrorSchema = z.object({
  error: z.string(),
  code: z.enum([
    "no_api_key",
    "bad_request",
    "model_unavailable",
    "model_invalid",
    "rate_limited",
    "server_error",
  ]),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
