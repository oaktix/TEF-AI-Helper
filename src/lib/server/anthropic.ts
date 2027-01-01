import { MODEL_DEFAULT } from "@/config/policy";
import type { ApiFailureCode } from "@/lib/api-client";

/**
 * Server-only Claude client (PRD section 10). The API key never reaches the browser.
 * Structured output is forced through a single tool, then checked with Zod by the caller.
 * Logs contain token counts and error codes only, never answer text.
 */

export class ModelError extends Error {
  constructor(
    public code: ApiFailureCode,
    message: string,
  ) {
    super(message);
  }
}

interface ToolSpec {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export interface CallArgs {
  system: string;
  user: string;
  tool: ToolSpec;
  maxTokens?: number;
  route: string;
}

const API_URL = "https://api.anthropic.com/v1/messages";
const TIMEOUT_MS = 30_000;

export function modelName(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || MODEL_DEFAULT;
}

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

/** Calls the model once and returns the tool input (unvalidated). */
export async function callModel(args: CallArgs): Promise<unknown> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) {
    throw new ModelError("no_api_key", "ANTHROPIC_API_KEY is not set");
  }

  const started = Date.now();
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: modelName(),
        max_tokens: args.maxTokens ?? 1200,
        // Cache the system prompt (PRD section 10: cut cost).
        system: [{ type: "text", text: args.system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: args.user }],
        tools: [
          {
            name: args.tool.name,
            description: args.tool.description,
            input_schema: args.tool.inputSchema,
          },
        ],
        tool_choice: { type: "tool", name: args.tool.name },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    console.warn(`[${args.route}] model request failed before a response`);
    throw new ModelError("model_unavailable", "Could not reach the model");
  }

  if (res.status === 429) throw new ModelError("rate_limited", "Model rate limited");
  if (res.status === 401 || res.status === 403) {
    console.error(`[${args.route}] model rejected the API key (status ${res.status})`);
    throw new ModelError("no_api_key", "API key rejected");
  }
  if (!res.ok) {
    console.warn(`[${args.route}] model error status ${res.status}`);
    throw new ModelError(res.status >= 500 ? "model_unavailable" : "server_error", "Model error");
  }

  const body = (await res.json().catch(() => null)) as
    | {
        content?: { type: string; name?: string; input?: unknown }[];
        usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number };
      }
    | null;

  console.info(
    `[${args.route}] model=${modelName()} stop=${(body as { stop_reason?: string } | null)?.stop_reason ?? "?"} in=${body?.usage?.input_tokens ?? "?"} out=${body?.usage?.output_tokens ?? "?"} cached=${body?.usage?.cache_read_input_tokens ?? 0} ms=${Date.now() - started}`,
  );

  const block = body?.content?.find((c) => c.type === "tool_use" && c.name === args.tool.name);
  if (!block || block.input === undefined) {
    throw new ModelError("model_invalid", "The model did not return the expected structure");
  }
  return block.input;
}

/** Escapes text so founder answers cannot close the XML-style tags in the prompt. */
export function fence(text: string): string {
  return text.replace(/<\/?[a-z_]+>/gi, (m) => m.replace("<", "&lt;").replace(">", "&gt;"));
}
