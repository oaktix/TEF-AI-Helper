import { NextResponse } from "next/server";
import type { ApiFailureCode } from "@/lib/api-client";
import { ModelError } from "./anthropic";

/** JSON error body used by every API route: a message for logs and a code for the UI. */
export function errorResponse(status: number, code: ApiFailureCode, message: string) {
  return NextResponse.json({ error: message, code }, { status });
}

/** Maps a thrown error to an HTTP response. Never includes answer text. */
export function modelErrorResponse(err: unknown) {
  if (err instanceof ModelError) {
    const status =
      err.code === "no_api_key"
        ? 503
        : err.code === "rate_limited"
          ? 429
          : err.code === "model_unavailable"
            ? 503
            : 502;
    return errorResponse(status, err.code, err.message);
  }
  console.error("[api] unexpected error", err instanceof Error ? err.name : "unknown");
  return errorResponse(500, "server_error", "Unexpected error.");
}

/** Retry once when the model output does not match the schema (PRD section 10). */
export async function withRetry<T extends { success: boolean }>(attempt: () => Promise<T>): Promise<T> {
  const first = await attempt();
  if (first.success) return first;
  return attempt();
}
