import { NextResponse } from "next/server";
import {
  understandAnswerResponseSchema,
  understandRequestSchema,
  impactSpineSchema,
  type ImpactSpineResponse,
  type UnderstandAnswerResponse,
} from "@/lib/schemas";
import { callModel } from "@/lib/server/anthropic";
import { SYSTEM_BASE, UNDERSTAND_ANSWER_TOOL, UNDERSTAND_SPINE_TOOL, understandUser } from "@/lib/server/prompts";
import { allowRequest } from "@/lib/server/rate-limit";
import { errorResponse, modelErrorResponse, withRetry } from "@/lib/server/errors";

export const maxDuration = 60;

/**
 * Step 1 (answer): restates one answer, with at most one follow-up.
 * Step 2 (spine): builds who/where/change/how many/by when from all facts.
 * Stores nothing. Logs no answer text.
 */
export async function POST(req: Request) {
  if (!allowRequest(req, "understand")) return errorResponse(429, "rate_limited", "Too many requests.");

  const json = await req.json().catch(() => null);
  const parsed = understandRequestSchema.safeParse(json);
  if (!parsed.success) return errorResponse(400, "bad_request", "The request was not in the right shape.");

  const body = parsed.data;
  try {
    if (body.mode === "answer") {
      const result = await withRetry(async () => {
        const raw = await callModel({
          route: "understand",
          system: SYSTEM_BASE,
          user: understandUser(body),
          tool: UNDERSTAND_ANSWER_TOOL,
          maxTokens: 400,
        });
        return understandAnswerResponseSchema.safeParse(raw);
      });
      if (!result.success) return errorResponse(502, "model_invalid", "The model returned an unexpected answer.");
      return NextResponse.json<UnderstandAnswerResponse>(result.data);
    }

    const result = await withRetry(async () => {
      const raw = await callModel({
        route: "understand",
        system: SYSTEM_BASE,
        user: understandUser(body),
        tool: UNDERSTAND_SPINE_TOOL,
        maxTokens: 700,
      });
      return impactSpineSchema.safeParse(raw);
    });
    if (!result.success) return errorResponse(502, "model_invalid", "The model returned an unexpected spine.");
    return NextResponse.json<ImpactSpineResponse>(result.data);
  } catch (err) {
    return modelErrorResponse(err);
  }
}
