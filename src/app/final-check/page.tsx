"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { TEF_FIELDS } from "@/config/tef-fields";
import { canStartQuestions } from "@/lib/flow";
import { allFacts, checkText, isCodeField } from "@/lib/drafting";
import { postJson } from "@/lib/api-client";
import { checkResponseSchema, type CheckResponse } from "@/lib/schemas";
import { useAppState } from "@/lib/store";
import { useDraftingRunning } from "@/lib/use-running";
import { StepShell } from "@/components/StepShell";
import { StorageBanner } from "@/components/StorageBanner";
import { EmptyState, ErrorState, PageSkeleton, Skeleton, WarningState } from "@/components/ui/states";
import { wordsOver } from "@/lib/validate";

const ISSUE_LABEL: Record<string, string> = {
  unsupported: "Not in your facts",
  contradiction: "Contradiction",
  repeat: "Repeated sentence",
  wrong_question: "Does not answer its question",
};

type CheckState =
  | { kind: "idle" }
  | { kind: "running" }
  | { kind: "done"; issues: CheckResponse["issues"] }
  | { kind: "failed"; message: string };

export default function FinalCheckPage() {
  const { state, ready, update } = useAppState();
  const router = useRouter();
  const drafting = useDraftingRunning();
  const [check, setCheck] = useState<CheckState>({ kind: "idle" });

  useEffect(() => {
    if (ready && state && !canStartQuestions(state)) router.replace("/start");
  }, [ready, state, router]);

  // Code checks (word limits, numbers, stock words) run on every visit, no model needed.
  const codeFlags = useMemo(() => {
    if (!state) return [] as { key: string; title: string; flags: string[] }[];
    return TEF_FIELDS.filter((f) => !isCodeField(f))
      .map((f) => {
        const d = state.drafts[f.key];
        if (!d || !d.text) return null;
        const flags = checkText(f, d.text, state);
        const over = wordsOver(d.text, f.wordLimit);
        const all = [...(d.flags ?? []), ...flags].filter((x, i, arr) => arr.indexOf(x) === i);
        return all.length || over ? { key: f.key, title: f.question, flags: all } : null;
      })
      .filter((x): x is { key: string; title: string; flags: string[] } => x !== null);
  }, [state]);

  if (!ready || !state) return <PageSkeleton label="Loading your drafts" />;

  const draftable = TEF_FIELDS.filter((f) => !isCodeField(f) && (state.drafts[f.key]?.text ?? "").trim() !== "");
  const hasDrafts = draftable.length > 0;

  async function runCheck() {
    setCheck({ kind: "running" });
    const drafts = TEF_FIELDS.filter((f) => (state!.drafts[f.key]?.text ?? "").trim() !== "").map((f) => ({
      key: f.key,
      title: f.question,
      text: state!.drafts[f.key].text,
    }));
    const facts = allFacts(state!).map((f) => ({ label: f.label, value: f.value }));
    const result = await postJson("/api/check", { drafts, facts }, checkResponseSchema);
    if (!result.ok) {
      setCheck({ kind: "failed", message: result.message });
      return;
    }
    setCheck({ kind: "done", issues: result.data.issues });
  }

  const titleFor = (key: string) => TEF_FIELDS.find((f) => f.key === key)?.question ?? key;

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref="/drafts"
        backLabel="Drafts"
        eyebrow="Final check"
        title="Check before you download"
        intro="We look for things a reviewer would catch: claims your facts do not support, contradictions between fields, repeats, and answers to the wrong question. Nothing is rewritten for you."
        actions={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="tef-btn tef-btn-ghost w-full sm:w-auto"
              onClick={() => void runCheck()}
              disabled={!hasDrafts || drafting || check.kind === "running"}
            >
              {check.kind === "running" ? "Checking..." : check.kind === "done" ? "Run it again" : "Run the AI check"}
            </button>
            <Link href="/download" className="tef-btn tef-btn-primary w-full sm:w-auto">
              Continue to download
            </Link>
          </div>
        }
      >
        {!hasDrafts ? (
          <EmptyState
            title="No drafts to check yet"
            message="Build your drafts first. The check reads the drafts against your facts."
            action={
              <Link href="/drafts" className="tef-btn tef-btn-primary">
                Go to drafts
              </Link>
            }
          />
        ) : (
          <>
            <WarningState title="Rewrite in your own voice" message="A draft is a starting point, not a final answer. TEF reviewers read for your own experience. Change the words so they sound like you, and keep only facts you can prove." />

            <section aria-labelledby="code-flags" className="flex flex-col gap-3">
              <h2 id="code-flags" className="text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">Checked in code</h2>
              {codeFlags.length === 0 ? (
                <p className="rounded-2xl bg-ok-soft p-4 font-semibold text-ok">
                  No word limit, number or stock-word problems found.
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {codeFlags.map((f) => (
                    <li key={f.key} className="tef-card flex flex-col gap-2 p-4">
                      <Link href={`/drafts#draft-${f.key}`} className="font-bold underline-offset-4 hover:underline">
                        {f.title}
                      </Link>
                      {f.flags.map((m) => (
                        <p key={m} className="text-sm text-warn">{m}</p>
                      ))}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="ai-flags" className="flex flex-col gap-3">
              <h2 id="ai-flags" className="text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">AI check</h2>
              {check.kind === "idle" && (
                <p className="text-ink-2">Run the AI check to look for unsupported claims, contradictions and repeats across all drafts.</p>
              )}
              {check.kind === "running" && (
                <div role="status" aria-live="polite" className="flex flex-col gap-3">
                  <span className="sr-only">Running the AI check</span>
                  <Skeleton className="h-16 w-full rounded-2xl" />
                  <Skeleton className="h-16 w-full rounded-2xl" />
                </div>
              )}
              {check.kind === "failed" && (
                <ErrorState
                  title="The AI check did not run"
                  message={check.message}
                  onRetry={() => void runCheck()}
                />
              )}
              {check.kind === "done" && check.issues.length === 0 && (
                <p className="rounded-2xl bg-ok-soft p-4 font-semibold text-ok">
                  The AI check found nothing to fix. Read each draft once more anyway.
                </p>
              )}
              {check.kind === "done" && check.issues.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {check.issues.map((issue, i) => (
                    <li key={`${issue.fieldKey}-${i}`} className="tef-card flex flex-col gap-2 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-warn-soft px-2.5 py-1 text-xs font-bold text-warn">
                          {ISSUE_LABEL[issue.type] ?? issue.type}
                        </span>
                        <Link href={`/drafts#draft-${issue.fieldKey}`} className="text-sm font-bold underline-offset-4 hover:underline">
                          {titleFor(issue.fieldKey)}
                        </Link>
                      </div>
                      <p className="text-ink-2">{issue.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </StepShell>
    </>
  );
}
