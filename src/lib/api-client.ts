import type { z } from "zod";

/**
 * Browser-side calls to the three API routes. Each call returns a result object,
 * never throws, so the UI can show an error state and keep the founder's text.
 */

export type ApiFailureCode =
  | "no_api_key"
  | "bad_request"
  | "model_unavailable"
  | "model_invalid"
  | "rate_limited"
  | "server_error"
  | "network";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ApiFailureCode; message: string };

export const FAILURE_MESSAGES: Record<ApiFailureCode, string> = {
  no_api_key:
    "Drafting is not switched on yet. The site owner needs to add the AI key. Your answers are saved.",
  bad_request: "Something in this answer could not be sent. Shorten it a little and try again.",
  model_unavailable: "The drafting service is busy right now. Your answers are saved. Try again in a moment.",
  model_invalid: "The draft came back in the wrong shape. Try again.",
  rate_limited: "Too many requests in a short time. Wait a minute, then try again.",
  server_error: "Something went wrong on our side. Your answers are saved. Try again.",
  network: "You appear to be offline or on a weak connection. Your answers are saved. Try again when you are connected.",
};

export async function postJson<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return { ok: false, code: "network", message: FAILURE_MESSAGES.network };
  }

  const json: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const code = readCode(json) ?? (res.status === 429 ? "rate_limited" : "server_error");
    return { ok: false, code, message: FAILURE_MESSAGES[code] };
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, code: "model_invalid", message: FAILURE_MESSAGES.model_invalid };
  }
  return { ok: true, data: parsed.data };
}

const KNOWN_CODES: ApiFailureCode[] = [
  "no_api_key",
  "bad_request",
  "model_unavailable",
  "model_invalid",
  "rate_limited",
  "server_error",
  "network",
];

function readCode(json: unknown): ApiFailureCode | null {
  if (json && typeof json === "object" && "code" in json) {
    const code = (json as { code: unknown }).code;
    if (typeof code === "string" && (KNOWN_CODES as string[]).includes(code)) {
      return code as ApiFailureCode;
    }
  }
  return null;
}
