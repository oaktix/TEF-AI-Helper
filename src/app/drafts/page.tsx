"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SECTIONS } from "@/config/sections";
import { TEF_FIELDS } from "@/config/tef-fields";
import { QUESTIONS } from "@/config/questions";
import { canStartQuestions } from "@/lib/flow";
import { isCodeField } from "@/lib/drafting";
import { useAppState } from "@/lib/store";
import {
  generateField,
  getSpineNotice,
  isInFlight,
  runAllDrafts,
} from "@/lib/run-drafts";
import { useDraftingRunning } from "@/lib/use-running";
import { StepShell } from "@/components/StepShell";
import { ProgressBar } from "@/components/ProgressBar";
import { StorageBanner } from "@/components/StorageBanner";
import { DraftCard } from "@/components/drafts/DraftCard";
import { EmptyState, ErrorState, PageSkeleton, Skeleton, WarningState } from "@/components/ui/states";

const MODEL_FIELD_COUNT = TEF_FIELDS.filter((f) => !isCodeField(f)).length;

export default function DraftsPage() {
  const { state, ready, update } = useAppState();
  const router = useRouter();
  const running = useDraftingRunning();

  useEffect(() => {
    if (ready && state && !canStartQuestions(state)) router.replace("/start");
  }, [ready, state, router]);

  // A draft left "loading" when the tab closed is marked as interrupted, not stuck.
  useEffect(() => {
    if (!ready || !state) return;
    // Only drafts with no request open in this session were really interrupted.
    const stuck = Object.entries(state.drafts).filter(([k, d]) => d.status === "loading" && !isInFlight(k));
    if (stuck.length === 0) return;
    update((s) => {
      const drafts = { ...s.drafts };
      for (const [k, d] of stuck) {
        drafts[k] = {
          ...d,
          status: "error",
          error: "This draft was interrupted when the page closed. Try again.",
        };
      }
      return { ...s, drafts };
    });
  }, [ready, state, update]);

  if (!ready || !state) return <PageSkeleton label="Loading your drafts" />;

  const answeredAny = Object.values(state.answers).some((v) => v.trim() !== "");
  if (!answeredAny) {
    return (
      <>
        <StorageBanner />
        <StepShell backHref="/review" backLabel="Review" title="No drafts yet">
          <EmptyState
            title="Answer a few questions first"
            message="Drafts are built from your answers. Nothing is invented, so an empty page means there is nothing to draft yet."
            action={
              <Link href="/q/1" className="tef-btn tef-btn-primary">
                Start the questions
              </Link>
            }
          />
        </StepShell>
      </>
    );
  }

  const hasDrafts = Object.keys(state.drafts).length > 0;
  const modelDrafts = TEF_FIELDS.filter((f) => !isCodeField(f)).map((f) => state.drafts[f.key]);
  const doneCount = modelDrafts.filter((d) => d && (d.status === "ready" || d.status === "error")).length;
  const errorKeys = TEF_FIELDS.filter((f) => !isCodeField(f) && state.drafts[f.key]?.status === "error").map((f) => f.key);
  const spineNotice = getSpineNotice();
  const openQuestions = QUESTIONS.filter((q) => !state.skipped[q.id] && !state.unknown[q.id] && q.inputs.some((i) => !i.optional && !(state.answers[i.key] ?? "").trim())).length;

  async function retryFailed() {
    const s = state!;
    for (const key of errorKeys) {
      await generateField(key, s.spine ?? null);
    }
  }

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref="/review"
        backLabel="Review"
        eyebrow="Drafts"
        title="Your draft answers"
        intro="Each draft is a starting point. It uses only your facts. Rewrite it in your own voice before you send it to TEF."
        progress={
          hasDrafts ? (
            <ProgressBar value={doneCount / MODEL_FIELD_COUNT} label={`Written fields: ${doneCount} of ${MODEL_FIELD_COUNT}`} />
          ) : null
        }
        actions={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
            {errorKeys.length > 0 && (
              <button type="button" className="tef-btn tef-btn-ghost" onClick={() => void retryFailed()} disabled={running}>
                Retry {errorKeys.length} failed {errorKeys.length === 1 ? "draft" : "drafts"}
              </button>
            )}
            <Link href="/final-check" className="tef-btn tef-btn-primary w-full sm:w-auto">
              Go to the final check
            </Link>
          </div>
        }
      >
        {!hasDrafts && (
          <div className="tef-card flex flex-col gap-4 p-5 sm:p-6">
            <p className="text-lg font-bold">Ready to draft {MODEL_FIELD_COUNT} written fields.</p>
            <p className="text-ink-2">
              The short fields (business name, sector and numbers) are filled in straight away. The written fields take a minute or two.
              {openQuestions > 0 && ` ${openQuestions} ${openQuestions === 1 ? "question is" : "questions are"} still open. Those fields will be flagged.`}
            </p>
            <button
              type="button"
              onClick={() => void runAllDrafts()}
              disabled={running}
              className="tef-btn tef-btn-primary w-full sm:w-auto"
            >
              {running ? "Writing your drafts..." : "Build my drafts"}
            </button>
          </div>
        )}

        {running && !hasDrafts && (
          <div role="status" aria-live="polite" className="flex flex-col gap-4">
            <span className="sr-only">Writing your drafts</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="tef-card flex flex-col gap-3 p-5">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-5 w-4/5" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
              </div>
            ))}
          </div>
        )}

        {spineNotice && (
          <WarningState title="Impact spine not built" message={spineNotice} />
        )}

        {errorKeys.length > 0 && !running && (
          <ErrorState
            title={`${errorKeys.length} ${errorKeys.length === 1 ? "draft" : "drafts"} did not finish`}
            message="Your answers are still saved. Retry, or go on and fix these by hand later."
            onRetry={() => void retryFailed()}
            retryLabel="Retry failed drafts"
          />
        )}

        {hasDrafts &&
          SECTIONS.map((section) => {
            const fields = TEF_FIELDS.filter((f) => sectionFor(f.key) === section.id);
            if (fields.length === 0) return null;
            return (
              <section key={section.id} aria-labelledby={`dsec-${section.id}`} className="flex flex-col gap-4">
                <h2 id={`dsec-${section.id}`} className="pt-2 text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">
                  {section.title}
                </h2>
                {fields.map((f, i) => (
                  <DraftCard key={f.key} field={f} draft={state.drafts[f.key]} state={state} index={i} running={running} />
                ))}
              </section>
            );
          })}
      </StepShell>
    </>
  );
}

/**
 * Groups TEF fields under the question sections. TEF's own form order is kept
 * in the card list; this only chooses the heading.
 */
function sectionFor(fieldKey: string): string {
  const map: Record<string, string> = {
    sector: "business",
    business_name: "business",
    address: "business",
    country: "business",
    state: "business",
    city: "business",
    lga: "business",
    setting: "business",
    leadership: "about",
    about_you: "about",
    problem: "problem",
    wow: "offer",
    stage: "business",
    reg_year: "business",
    operational: "business",
    sub_sector: "offer",
    sdgs: "people",
    staff: "people",
    market: "customers",
    revenue_model: "customers",
    marketing: "customers",
    competitors: "customers",
    differentiation: "offer",
    current_milestones: "next",
    next_milestones: "next",
    invested: "money",
    expenses: "money",
    lifetime_revenue: "money",
    break_even: "money",
    impact: "people",
    challenges: "next",
    tef_goals: "next",
    skills: "next",
    mentor: "next",
    heard: "next",
  };
  return map[fieldKey] ?? "next";
}
