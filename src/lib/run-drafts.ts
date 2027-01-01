import { DRAFT_BATCH_SIZE } from "@/config/policy";
import { TEF_FIELDS, TEF_FIELD_BY_KEY } from "@/config/tef-fields";
import type { TefField } from "@/config/types";
import { postJson } from "./api-client";
import { calculationFacts, allFacts, codeFieldEntry, factsFor, isCodeField } from "./drafting";
import { getState, updateState } from "./store";
import { buildVoiceCard, pickShape } from "./voice";
import {
  draftResponseSchema,
  impactSpineSchema,
  type DraftRequest,
  type DraftResponse,
  type ImpactSpineResponse,
} from "./schemas";
import type { AppState, DraftEntry } from "./types";
import { countWords } from "./flow";

/**
 * Drafting pipeline (PRD section 10, steps 1 to 3):
 * code fields first, then the impact spine once, then model fields in small batches.
 * Each draft is saved as soon as it finishes, so progress survives a dropped connection.
 */

export type ReviseAction = "shorter" | "simpler" | "redo";

let runningAll: Promise<void> | null = null;

/** Field keys with a request open right now, in this page session. Lost on reload. */
const inFlight = new Set<string>();

/** True while a request for this field is open in this page session. */
export function isInFlight(key: string): boolean {
  return inFlight.has(key);
}
let spineNotice: string | null = null;

export function getSpineNotice(): string | null {
  return spineNotice;
}

export function isDraftingRunning(): boolean {
  return runningAll !== null;
}

function setDraft(key: string, entry: DraftEntry) {
  updateState((s) => ({ ...s, drafts: { ...s.drafts, [key]: entry } }));
}

function setLoading(key: string) {
  updateState((s) => {
    const prev = s.drafts[key];
    return {
      ...s,
      drafts: {
        ...s.drafts,
        [key]: {
          status: "loading",
          text: prev?.text ?? "",
          items: prev?.items,
          words: prev?.words ?? 0,
          flags: [],
          updatedAt: new Date().toISOString(),
        },
      },
    };
  });
}

function ensureVoiceAndShape() {
  const s = getState();
  if (!s) return;
  if (s.voice && s.shape) return;
  updateState((st) => ({
    ...st,
    voice: st.voice ?? buildVoiceCard(st.answers),
    shape: st.shape ?? pickShape(),
  }));
}

/** Builds the spine once. On failure the run continues without it and says so. */
async function ensureSpine(): Promise<ImpactSpineResponse | null> {
  const s = getState();
  if (!s) return null;
  if (s.spine) return s.spine;
  const facts = allFacts(s);
  if (facts.length === 0) return null;

  const result = await postJson(
    "/api/understand",
    { mode: "spine", facts: facts.slice(0, 80) },
    impactSpineSchema,
  );
  if (!result.ok) {
    spineNotice = `The impact spine could not be built. Drafts continue without it. ${result.message}`;
    return null;
  }
  spineNotice = null;
  updateState((st) => ({ ...st, spine: result.data }));
  return result.data;
}

function requestFor(field: TefField, s: AppState, spine: ImpactSpineResponse | null | undefined): DraftRequest {
  return {
    action: "draft",
    field: {
      key: field.key,
      question: field.question,
      wordLimit: field.wordLimit,
      kind: field.kind === "list" ? "list" : "draft",
      listSize: field.listSize,
      help: field.help,
    },
    facts: factsFor(s, field.sources),
    calculations: calculationFacts(s),
    spine: spine ?? s.spine ?? undefined,
    voice: s.voice ?? { keepWords: [], avgSentenceWords: 14, style: "direct", informal: false },
    shape: s.shape ?? "person",
  };
}

function fromResponse(field: TefField, data: DraftResponse): DraftEntry {
  return {
    status: "ready",
    text: data.text,
    items: field.kind === "list" ? data.items : undefined,
    words: countWords(data.text),
    flags: data.flags,
    updatedAt: new Date().toISOString(),
  };
}

/** Drafts one model field. Saves the result or an error state. */
export async function generateField(key: string, spine?: ImpactSpineResponse | null): Promise<void> {
  inFlight.add(key);
  try {
    await generateFieldInner(key, spine);
  } finally {
    inFlight.delete(key);
  }
}

async function generateFieldInner(key: string, spine?: ImpactSpineResponse | null): Promise<void> {
  const field = TEF_FIELD_BY_KEY[key];
  if (!field || isCodeField(field)) return;
  const s = getState();
  if (!s) return;

  const facts = factsFor(s, field.sources);
  if (facts.length === 0) {
    // No answers behind this field. Never invent content.
    setDraft(key, {
      status: "ready",
      text: "",
      words: 0,
      flags: ["Needs your answer first. Go back to the questions that feed this field."],
      updatedAt: new Date().toISOString(),
    });
    return;
  }

  setLoading(key);
  const result = await postJson("/api/draft", requestFor(field, s, spine), draftResponseSchema);
  if (!result.ok) {
    setDraft(key, {
      status: "error",
      text: "",
      words: 0,
      flags: [],
      error: result.message,
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  setDraft(key, fromResponse(field, result.data));
}

/** Shorter, simpler or "not what I meant". Keeps the old text if it fails. */
export async function reviseField(key: string, action: ReviseAction, feedback?: string): Promise<void> {
  inFlight.add(key);
  try {
    await reviseFieldInner(key, action, feedback);
  } finally {
    inFlight.delete(key);
  }
}

async function reviseFieldInner(key: string, action: ReviseAction, feedback?: string): Promise<void> {
  const field = TEF_FIELD_BY_KEY[key];
  const s = getState();
  if (!field || !s) return;
  const current = s.drafts[key];
  if (!current || !current.text) return;

  updateState((st) => ({
    ...st,
    drafts: { ...st.drafts, [key]: { ...current, status: "loading", notice: undefined } },
  }));

  const body: DraftRequest = {
    ...requestFor(field, s, s.spine),
    action,
    currentText: current.text,
    feedback,
  };
  const result = await postJson("/api/draft", body, draftResponseSchema);
  if (!result.ok) {
    updateState((st) => ({
      ...st,
      drafts: {
        ...st.drafts,
        [key]: { ...current, status: "ready", notice: result.message, updatedAt: new Date().toISOString() },
      },
    }));
    return;
  }
  setDraft(key, { ...fromResponse(field, result.data), edited: false });
}

/** Run all drafts. Code fields first, then the spine, then model fields in batches. */
export function runAllDrafts(): Promise<void> {
  if (!runningAll) {
    runningAll = doRunAll().finally(() => {
      runningAll = null;
      // Notify subscribers so the UI leaves the "running" state.
      updateState((s) => ({ ...s }));
    });
  }
  return runningAll;
}

async function doRunAll() {
  const start = getState();
  if (!start) return;
  ensureVoiceAndShape();

  // 1. Code fields: instant, no model.
  updateState((s) => {
    const drafts = { ...s.drafts };
    for (const f of TEF_FIELDS) {
      if (isCodeField(f)) drafts[f.key] = codeFieldEntry(f, s);
    }
    return { ...s, drafts };
  });

  // 2. Spine, once.
  const spine = await ensureSpine();

  // 3. Model fields in batches, each saved as it finishes.
  const modelFields = TEF_FIELDS.filter((f) => !isCodeField(f));
  for (let i = 0; i < modelFields.length; i += DRAFT_BATCH_SIZE) {
    const batch = modelFields.slice(i, i + DRAFT_BATCH_SIZE);
    await Promise.all(batch.map((f) => generateField(f.key, spine)));
  }
}

/** Fields that the model writes and that have no draft yet, or errored. */
export function pendingModelFields(state: AppState): TefField[] {
  return TEF_FIELDS.filter((f) => !isCodeField(f)).filter((f) => {
    const d = state.drafts[f.key];
    return !d || d.status === "idle" || d.status === "error";
  });
}
