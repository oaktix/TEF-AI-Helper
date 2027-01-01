"use client";

import { useEffect, useState } from "react";
import type { TefField } from "@/config/types";
import { factsFor, checkText } from "@/lib/drafting";
import { countWords } from "@/lib/flow";
import { wordsOver } from "@/lib/validate";
import { updateState } from "@/lib/store";
import { reviseField, generateField, type ReviseAction } from "@/lib/run-drafts";
import type { AppState, DraftEntry } from "@/lib/types";
import { Skeleton } from "@/components/ui/states";

/**
 * One card per TEF field (PRD section 4, step 5):
 * "What you said" beside "How to write it", word count, flags and the actions.
 */
export function DraftCard({
  field,
  draft,
  state,
  index,
  running = false,
}: {
  field: TefField;
  draft: DraftEntry | undefined;
  state: AppState;
  index: number;
  running?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [askFeedback, setAskFeedback] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const said = factsFor(state, field.sources);
  const status = draft?.status ?? "idle";
  const text = draft?.text ?? "";
  const items = draft?.items ?? [];
  const displayText = field.kind === "list" && items.length ? items.join("\n") : text;
  const words = countWords(displayText);
  const limit = field.wordLimit;
  const over = wordsOver(displayText, limit);
  const liveFlags = displayText ? checkText(field, displayText, state) : [];
  const flags = [...new Set([...(draft?.flags ?? []), ...liveFlags])];
  const hasText = displayText.trim() !== "";
  const busy = status === "loading";

  function startEdit() {
    setEditText(displayText);
    setEditing(true);
  }

  function saveEdit() {
    const clean = editText.replace(/\s+$/g, "");
    updateState((s) => {
      const prev = s.drafts[field.key];
      const nextItems = field.kind === "list" ? clean.split("\n").map((l) => l.trim()).filter(Boolean) : undefined;
      return {
        ...s,
        drafts: {
          ...s.drafts,
          [field.key]: {
            status: "ready",
            text: clean,
            items: nextItems,
            words: countWords(clean),
            flags: prev?.flags ?? [],
            edited: true,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    setEditing(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(displayText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function revise(action: ReviseAction) {
    void reviseField(field.key, action);
  }

  function sendFeedback() {
    if (!feedback.trim()) return;
    void reviseField(field.key, "redo", feedback.trim());
    setAskFeedback(false);
    setFeedback("");
  }

  const numberLabel = `${index + 1}`;

  return (
    <article
      aria-labelledby={`draft-${field.key}`}
      className="tef-card tef-rise flex flex-col gap-5 p-5 sm:p-6"
      style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-3">Field {numberLabel}</p>
          <h3 id={`draft-${field.key}`} className="mt-1 text-lg font-extrabold leading-snug">
            {field.question}
          </h3>
          {field.help && <p className="mt-1 text-sm text-ink-2">{field.help}</p>}
        </div>
        {limit !== null && hasText && (
          <span
            aria-live="polite"
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold tabular-nums ${
              over > 0 ? "bg-err-soft text-err" : "bg-parchment text-ink-2"
            }`}
          >
            {words} / {limit} words
          </span>
        )}
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="What you said" className="flex flex-col gap-2 rounded-2xl bg-parchment p-4">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-3">What you said</p>
          {said.length === 0 ? (
            <p className="text-sm text-ink-2">No answer yet for this field.</p>
          ) : (
            <ul className="flex flex-col gap-2 text-sm text-ink-2">
              {said.map((f) => (
                <li key={f.label} className="break-words">
                  <span className="font-bold text-ink">{f.label}:</span> {f.value}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="How to write it" className="flex min-h-40 flex-col gap-3">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-ink-3">How to write it</p>

          {status === "idle" && (
            <p className="text-ink-2">Not drafted yet.</p>
          )}

          {((busy || (running && status === "idle")) && !hasText) && (
            <div role="status" aria-live="polite" className="flex flex-col gap-3">
              <span className="sr-only">Writing this draft</span>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          )}

          {status === "error" && (
            <div role="alert" className="flex flex-col gap-3 rounded-2xl border border-err/25 bg-err-soft p-4">
              <p className="font-bold text-err">This draft did not finish.</p>
              <p className="text-sm text-ink-2">{draft?.error}</p>
              <button
                type="button"
                className="tef-btn tef-btn-primary min-h-11 self-start px-4"
                onClick={() => void generateField(field.key)}
              >
                Try again
              </button>
            </div>
          )}

          {status === "ready" && !hasText && (
            <p className="rounded-2xl bg-warn-soft p-4 text-sm text-warn">
              {draft?.flags[0] ?? "No draft yet. Answer the questions that feed this field."}
            </p>
          )}

          {editing && (
            <div className="flex flex-col gap-3">
              <label htmlFor={`edit-${field.key}`} className="sr-only">
                Edit {field.question}
              </label>
              <textarea
                id={`edit-${field.key}`}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                rows={field.kind === "list" ? 5 : 8}
                className="tef-input min-h-40 resize-y leading-relaxed"
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="tef-btn tef-btn-primary min-h-11 px-4" onClick={saveEdit}>
                  Save my version
                </button>
                <button type="button" className="tef-btn tef-btn-ghost min-h-11 px-4" onClick={() => setEditing(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {!editing && hasText && (
            <div className={`flex flex-col gap-3 transition-opacity duration-200 ${busy ? "opacity-60" : ""}`}>
              {field.kind === "list" && items.length > 0 ? (
                <ol className="list-decimal space-y-2 pl-5 text-[1.0625rem] leading-relaxed">
                  {items.map((it, i) => (
                    <li key={`${i}-${it}`}>{it}</li>
                  ))}
                </ol>
              ) : (
                <p className="whitespace-pre-line text-[1.0625rem] leading-relaxed">{displayText}</p>
              )}
              {draft?.edited && <p className="text-xs font-bold text-ink-3">Edited by you</p>}
            </div>
          )}

          {draft?.notice && (
            <p role="status" className="rounded-2xl bg-warn-soft p-3 text-sm text-warn">
              {draft.notice} Your previous text is still here.
            </p>
          )}
        </section>
      </div>

      {flags.length > 0 && (
        <ul role="list" aria-label="Flags" className="flex flex-col gap-2">
          {flags.map((f) => (
            <li key={f} className="rounded-2xl bg-warn-soft px-4 py-3 text-sm font-semibold text-warn">
              {f}
            </li>
          ))}
        </ul>
      )}

      {hasText && !editing && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Actions">
            <button type="button" onClick={copy} className="tef-btn tef-btn-ghost min-h-11 px-4 text-sm">
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={startEdit} className="tef-btn tef-btn-ghost min-h-11 px-4 text-sm" disabled={busy}>
              Edit
            </button>
            {field.kind !== "list" && (
              <>
                <button type="button" onClick={() => revise("simpler")} className="tef-btn tef-btn-ghost min-h-11 px-4 text-sm" disabled={busy}>
                  Simpler
                </button>
                <button type="button" onClick={() => revise("shorter")} className="tef-btn tef-btn-ghost min-h-11 px-4 text-sm" disabled={busy}>
                  Shorter
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setAskFeedback((v) => !v)}
              className="tef-btn tef-btn-ghost min-h-11 px-4 text-sm"
              aria-expanded={askFeedback}
              disabled={busy}
            >
              That&apos;s not what I meant
            </button>
          </div>

          {askFeedback && (
            <div className="tef-rise flex flex-col gap-3 rounded-2xl border border-line p-4">
              <label htmlFor={`fb-${field.key}`} className="font-bold">
                Tell us in one line what it missed
              </label>
              <input
                id={`fb-${field.key}`}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="tef-input"
                placeholder="For example: I wanted to talk about the cold store, not the farm."
              />
              <div>
                <button type="button" onClick={sendFeedback} className="tef-btn tef-btn-primary min-h-11 px-4" disabled={!feedback.trim()}>
                  Write it again
                </button>
              </div>
            </div>
          )}
        </>
      )}

    </article>
  );
}
