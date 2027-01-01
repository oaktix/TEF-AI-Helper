import { NextResponse } from "next/server";
import { DRAFT_RETRIES, SHORTEN_ATTEMPTS } from "@/config/policy";
import { countWords } from "@/lib/flow";
import { allowedNumbers, flagsFor, wordsOver } from "@/lib/validate";
import {
  draftModelOutputSchema,
  normaliseDraftOutput,
  draftRequestSchema,
  type DraftModelOutput,
  type DraftRequest,
  type DraftResponse,
} from "@/lib/schemas";
import { ModelError, callModel } from "@/lib/server/anthropic";
import { DRAFT_SYSTEM_NOTE, DRAFT_TOOL, SYSTEM_BASE, draftUser } from "@/lib/server/prompts";
import { allowRequest } from "@/lib/server/rate-limit";
import { errorResponse, modelErrorResponse, withRetry } from "@/lib/server/errors";

export const maxDuration = 60;

/**
 * Drafts one TEF field. Word counts and number checks run here, in code (PRD section 10).
 * If the draft is over the limit it is asked to shorten twice, then flagged.
 * Nothing is stored. Logs no answer text.
 */
export async function POST(req: Request) {
  if (!allowRequest(req, "draft")) return errorResponse(429, "rate_limited", "Too many requests.");

  const json = await req.json().catch(() => null);
  const parsed = draftRequestSchema.safeParse(json);
  if (!parsed.success) return errorResponse(400, "bad_request", "The request was not in the right shape.");

  const body = parsed.data;
  if (body.field.kind === "derived") {
    return errorResponse(400, "bad_request", "This field is worked out in code, not drafted.");
  }

  // Numbers the draft may use: those in the founder's facts, calculations and spine.
  const spineValues = body.spine ? Object.values(body.spine) : [];
  const allowed = allowedNumbers([
    ...body.facts.map((f) => f.value),
    ...body.calculations.map((c) => c.value),
    ...spineValues,
  ]);

  try {
    let current: DraftModelOutput = await generate(body);
    let text = joinedText(current, body);

    // Shorten up to twice when over the limit (PRD section 10).
    for (let i = 0; i < SHORTEN_ATTEMPTS && wordsOver(text, body.field.wordLimit) > 0; i++) {
      current = await generate({ ...body, action: "shorter", currentText: text });
      text = joinedText(current, body);
    }

    const items = cleanItems(current.items, body);
    const finalText = body.field.kind === "list" ? items.join("\n") : text;
    const words = countWords(finalText);
    const flags = [
      ...current.flags,
      ...flagsFor({ text: finalText, limit: body.field.wordLimit, allowed }),
    ];
    if (body.field.kind === "list" && items.length < (body.field.listSize ?? 3)) {
      flags.push(`Only ${items.length} of ${body.field.listSize ?? 3} items could be written from your answers. Add more detail to fill the rest.`);
    }

    return NextResponse.json<DraftResponse>({
      text: finalText,
      items,
      words,
      overLimit: wordsOver(finalText, body.field.wordLimit) > 0,
      flags: [...new Set(flags)],
      facts_used: current.facts_used,
    });
  } catch (err) {
    return modelErrorResponse(err);
  }
}

async function generate(req: DraftRequest): Promise<DraftModelOutput> {
  const result = await withRetry(async () => {
    const raw = await callModel({
      route: "draft",
      system: `${SYSTEM_BASE}\n\n${DRAFT_SYSTEM_NOTE}`,
      user: draftUser(req),
      tool: DRAFT_TOOL,
      maxTokens: 2000,
    });
    return draftModelOutputSchema.safeParse(normaliseDraftOutput(raw));
  });
  if (!result.success) {
    // Log the field names only, never the answer text.
    console.warn(
      "[draft] output did not match schema at:",
      result.error.issues.map((i) => i.path.join(".") || "(root)").join(", "),
    );
    throw new ModelError("model_invalid", "Draft did not match the expected shape");
  }
  return result.data;
}

function joinedText(out: DraftModelOutput, req: DraftRequest): string {
  if (req.field.kind === "list") {
    return cleanItems(out.items, req).join("\n") || out.text.trim();
  }
  return out.text.trim();
}

/** Exactly listSize items at most, trimmed, no empty lines. */
function cleanItems(items: string[], req: DraftRequest): string[] {
  const max = req.field.listSize ?? 3;
  return items.map((i) => i.trim()).filter(Boolean).slice(0, max);
}
