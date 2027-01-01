import { NextResponse } from "next/server";
import { checkRequestSchema, checkModelOutputSchema, type CheckResponse } from "@/lib/schemas";
import { callModel } from "@/lib/server/anthropic";
import { CHECK_SYSTEM_NOTE, CHECK_TOOL, SYSTEM_BASE, checkUser } from "@/lib/server/prompts";
import { allowRequest } from "@/lib/server/rate-limit";
import { errorResponse, modelErrorResponse, withRetry } from "@/lib/server/errors";

export const maxDuration = 60;

/**
 * Final check (PRD section 4, step 6): unsupported claims, contradictions,
 * repeats and answers to the wrong question. It reports only; it never rewrites.
 */
export async function POST(req: Request) {
  if (!allowRequest(req, "check")) return errorResponse(429, "rate_limited", "Too many requests.");

  const json = await req.json().catch(() => null);
  const parsed = checkRequestSchema.safeParse(json);
  if (!parsed.success) return errorResponse(400, "bad_request", "The request was not in the right shape.");

  try {
    const result = await withRetry(async () => {
      const raw = await callModel({
        route: "check",
        system: `${SYSTEM_BASE}\n\n${CHECK_SYSTEM_NOTE}`,
        user: checkUser(parsed.data),
        tool: CHECK_TOOL,
        maxTokens: 1200,
      });
      return checkModelOutputSchema.safeParse(raw);
    });
    if (!result.success) return errorResponse(502, "model_invalid", "The check returned an unexpected result.");
    return NextResponse.json<CheckResponse>({ issues: result.data.issues });
  } catch (err) {
    return modelErrorResponse(err);
  }
}
