"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { QUESTIONS } from "@/config/questions";
import { SECTIONS } from "@/config/sections";
import { useAppState } from "@/lib/store";
import {
  canStartQuestions,
  firstOpenStep,
  isQuestionDone,
  isQuestionVisible,
  visibleInputs,
} from "@/lib/flow";
import { StepShell } from "@/components/StepShell";
import { StorageBanner } from "@/components/StorageBanner";
import { EmptyState, PageSkeleton, WarningState } from "@/components/ui/states";
import type { AppState } from "@/lib/types";
import { computeAll } from "@/lib/calc";
import { formatAmount } from "@/lib/amount";

type LineStatus = "answered" | "skipped" | "unknown" | "open";

function lineStatus(state: AppState, qIndex: number): LineStatus {
  const q = QUESTIONS[qIndex];
  if (state.skipped[q.id]) return "skipped";
  if (state.unknown[q.id]) return "unknown";
  return isQuestionDone(state, q) ? "answered" : "open";
}

function summary(state: AppState, qIndex: number): string {
  const q = QUESTIONS[qIndex];
  if (state.privateQuestions[q.id]) return "Kept private. Not used in drafts or files.";
  const parts = visibleInputs(q, state.answers)
    .map((i) => (state.answers[i.key] ?? "").trim())
    .filter(Boolean);
  if (parts.length === 0) {
    if (state.skipped[q.id]) return "Skipped";
    if (state.unknown[q.id]) return "You said you do not know. This will be flagged in the drafts.";
    return "Not answered yet";
  }
  return parts.join(" · ");
}

/** Numbers calculated in code (PRD section 7). Shows the rate and date used. */
function NumbersCard({ state }: { state: AppState }) {
  const c = computeAll(state);
  const rows: { label: string; value: string | null; warning: string | null }[] = [
    {
      label: "Total cash invested (USD)",
      value: c.invested.value === null ? null : `USD ${formatAmount(c.invested.value)}`,
      warning: c.invested.warning,
    },
    {
      label: "Monthly cash expenses (USD)",
      value: c.expenses.value === null ? null : `USD ${formatAmount(c.expenses.value)}`,
      warning: c.expenses.warning,
    },
    {
      label: "Revenue since you started (USD)",
      value: c.lifetimeRevenue.value === null ? null : `USD ${formatAmount(c.lifetimeRevenue.value)}`,
      warning: c.lifetimeRevenue.warning,
    },
    {
      label: "Break-even sales per month",
      value: c.breakEven.value ? c.breakEven.value.units.toLocaleString("en-GB") : null,
      warning: c.breakEven.warning,
    },
  ];
  return (
    <section aria-labelledby="numbers-title" className="tef-card flex flex-col gap-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="numbers-title" className="font-extrabold">Your numbers</h2>
        <span className="text-xs font-bold uppercase tracking-wide text-ink-3">Calculated in code</span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="rounded-2xl bg-parchment p-4">
            <dt className="text-sm font-semibold text-ink-2">{r.label}</dt>
            <dd className="mt-1 text-xl font-black tabular-nums">
              {r.value ?? <span className="text-base font-semibold text-warn">Needs a number</span>}
            </dd>
            {r.warning && <p className="mt-1 text-sm text-warn">{r.warning}</p>}
          </div>
        ))}
      </dl>
      <p className="text-sm text-ink-2">{c.lines[0]}</p>
    </section>
  );
}

const STATUS_STYLE: Record<LineStatus, { label: string; cls: string }> = {
  answered: { label: "Done", cls: "bg-ok-soft text-ok" },
  skipped: { label: "Skipped", cls: "bg-parchment text-ink-2" },
  unknown: { label: "Don't know", cls: "bg-warn-soft text-warn" },
  open: { label: "Open", cls: "bg-err-soft text-err" },
};

export default function ReviewPage() {
  const { state, ready } = useAppState();
  const router = useRouter();

  useEffect(() => {
    if (ready && state && !canStartQuestions(state)) router.replace("/start");
  }, [ready, state, router]);

  if (!ready || !state) return <PageSkeleton label="Loading your answers" />;

  const answeredAny = Object.values(state.answers).some((v) => v.trim() !== "");
  const openCount = QUESTIONS.filter((q) => !isQuestionDone(state, q)).length;
  const firstOpen = firstOpenStep(state);

  if (!answeredAny) {
    return (
      <>
        <StorageBanner />
        <StepShell backHref="/" backLabel="Home" title="Nothing to review yet" intro="Answer a few questions first. Your answers appear here.">
          <EmptyState
            title="No answers yet"
            message="Start with the business basics. It takes about 2 minutes for the first page."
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

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref={`/q/${Math.min(state.lastStep, QUESTIONS.length)}`}
        backLabel="Back to questions"
        eyebrow="Review"
        title="Check what you said"
        intro="Tap any line to fix it. Plain words only. Nothing here is sent to TEF until you download."
        actions={
          <div className="flex w-full flex-col gap-3">
            {openCount > 0 && (
              <Link href={`/q/${firstOpen}`} className="tef-btn tef-btn-ghost w-full">
                Finish {openCount} open {openCount === 1 ? "question" : "questions"}
              </Link>
            )}
            <Link href="/drafts" className="tef-btn tef-btn-primary w-full">
              Build my drafts
            </Link>
          </div>
        }
      >
        {openCount > 0 && (
          <WarningState
            title={`${openCount} ${openCount === 1 ? "question is" : "questions are"} still open`}
            message="You can build drafts now. Open questions are flagged in the drafts, so they do not get invented."
          />
        )}

        <NumbersCard state={state} />

        {SECTIONS.map((section) => {
          const indexes = QUESTIONS.map((q, i) => (q.section === section.id ? i : -1)).filter((i) => i >= 0);
          const visible = indexes.filter((i) => isQuestionVisible(QUESTIONS[i], state.answers));
          if (visible.length === 0) return null;
          return (
            <section key={section.id} aria-labelledby={`sec-${section.id}`} className="flex flex-col gap-3">
              <h2 id={`sec-${section.id}`} className="pt-2 text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">
                {section.title}
              </h2>
              <ul className="flex flex-col gap-2">
                {visible.map((i) => {
                  const st = lineStatus(state, i);
                  const style = STATUS_STYLE[st];
                  const q = QUESTIONS[i];
                  return (
                    <li key={q.id}>
                      <Link
                        href={`/q/${i + 1}`}
                        className="tef-card flex min-h-14 items-start justify-between gap-4 p-4 transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
                      >
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="text-sm font-bold text-ink-2">{q.title}</span>
                          <span className="break-words text-ink">{summary(state, i)}</span>
                        </span>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${style.cls}`}>
                          {style.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <p className="text-sm text-ink-3">
          Tip: a line that reads &ldquo;Open&rdquo; can be finished at any time. Drafts never invent the missing part.
        </p>
      </StepShell>
    </>
  );
}
