"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { QUESTIONS } from "@/config/questions";
import { SECTION_BY_ID, SECTIONS } from "@/config/sections";
import { CONFIRM_WORD_THRESHOLD } from "@/config/policy";
import { useAppState } from "@/lib/store";
import {
  canStartQuestions,
  countWords,
  isQuestionDone,
  isQuestionVisible,
  nextVisibleStep,
  prevVisibleStep,
  progressOf,
  visibleInputs,
} from "@/lib/flow";
import { parseAmount } from "@/lib/amount";
import { postJson } from "@/lib/api-client";
import { understandRequestSchema, understandAnswerResponseSchema } from "@/lib/schemas";
import { StepShell } from "@/components/StepShell";
import { ProgressBar } from "@/components/ProgressBar";
import { StorageBanner } from "@/components/StorageBanner";
import { InputField } from "@/components/questions/InputField";
import { ErrorState, PageSkeleton, WarningState } from "@/components/ui/states";

type Pending =
  | { kind: "none" }
  | { kind: "checking" }
  | { kind: "confirm"; restatement: string; followUp: string | null }
  | { kind: "failed"; message: string };

function QuestionPageInner() {
  const params = useParams<{ step: string }>();
  const router = useRouter();
  const { state, ready, update } = useAppState();

  const step = Number(params.step);
  const total = QUESTIONS.length;
  const validStep = Number.isInteger(step) && step >= 1 && step <= total;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Pending>({ kind: "none" });
  const [followUpAnswer, setFollowUpAnswer] = useState("");

  const q = validStep ? QUESTIONS[step - 1] : null;

  // Keep lastStep in sync so "Continue where you stopped" works.
  useEffect(() => {
    if (ready && state && validStep && state.lastStep !== step) {
      update((s) => ({ ...s, lastStep: step }));
    }
  }, [ready, state, step, validStep, update]);

  // Reset local state when moving between questions.
  useEffect(() => {
    setErrors({});
    setPending({ kind: "none" });
    setFollowUpAnswer("");
  }, [step]);

  // Guard: must pass eligibility first. Hidden questions are skipped.
  useEffect(() => {
    if (!ready || !state) return;
    if (!canStartQuestions(state)) {
      router.replace("/start");
      return;
    }
    if (q && !isQuestionVisible(q, state.answers)) {
      const next = nextVisibleStep(state, step);
      router.replace(next > total ? "/review" : `/q/${next}`);
    }
  }, [ready, state, q, step, router, total]);

  if (!ready || !state) return <PageSkeleton label="Loading your question" />;

  if (!validStep || !q) {
    return (
      <div className="tef-container py-16">
        <ErrorState
          title="We cannot find that question"
          message="The link may be out of date. Pick up where you stopped."
          action={
            <Link href={`/q/${Math.min(Math.max(state.lastStep, 1), total)}`} className="tef-btn tef-btn-ghost min-h-11 px-4">
              Go to my place
            </Link>
          }
        />
      </div>
    );
  }

  if (!isQuestionVisible(q, state.answers)) {
    return <PageSkeleton label="Moving to the next question" />;
  }

  const section = SECTION_BY_ID[q.section];
  const sectionIndex = SECTIONS.findIndex((s) => s.id === q.section);
  const firstOfSection = QUESTIONS.findIndex((x) => x.section === q.section) + 1 === step;
  const inputs = visibleInputs(q, state.answers);
  const isPrivate = !!state.privateQuestions[q.id];
  const progress = progressOf(state);
  const backStep = prevVisibleStep(state, step);
  const backHref = backStep === 0 ? "/start" : `/q/${backStep}`;
  const longAnswer = inputs.find((i) => i.kind === "long" && countWords(state.answers[i.key] ?? "") > CONFIRM_WORD_THRESHOLD);

  function setAnswer(key: string, value: string) {
    setErrors((e) => {
      if (!e[key]) return e;
      const copy = { ...e };
      delete copy[key];
      return copy;
    });
    update((s) => {
      const skipped = { ...s.skipped };
      const unknown = { ...s.unknown };
      delete skipped[q!.id];
      delete unknown[q!.id];
      const confirmed = { ...s.confirmed };
      delete confirmed[q!.id];
      return { ...s, answers: { ...s.answers, [key]: value }, skipped, unknown, confirmed };
    });
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    for (const input of inputs) {
      const value = (state!.answers[input.key] ?? "").trim();
      if (!input.optional && value === "") {
        next[input.key] = "This question needs an answer. Type one, or use Skip or I don't know.";
      } else if (input.kind === "number" && value !== "" && value !== "Not yet" && parseAmount(value) === null) {
        next[input.key] = "Enter a number, for example 4500. Write 0 if there is none.";
      } else if (input.kind === "choice" && input.options && value !== "" && !input.options.includes(value)) {
        next[input.key] = "Pick one of the options.";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goTo(nextStep: number) {
    if (nextStep > total) router.push("/review");
    else router.push(`/q/${nextStep}`);
  }

  function markSkipOrUnknown(kind: "skipped" | "unknown") {
    update((s) => ({ ...s, [kind]: { ...s[kind], [q!.id]: true } }));
    goTo(nextVisibleStep(state!, step));
  }

  async function onNext() {
    if (pending.kind === "checking") return;
    if (!validate()) return;

    const confirmed = !!state!.confirmed[q!.id];
    if (longAnswer && !confirmed) {
      // Did I get you right? One sentence check before saving (PRD section 6).
      setPending({ kind: "checking" });
      const answers = inputs
        .filter((i) => i.kind === "long")
        .map((i) => ({ label: i.label, value: state!.answers[i.key] ?? "" }))
        .filter((a) => a.value.trim() !== "");
      const body = understandRequestSchema.safeParse({
        mode: "answer",
        questionTitle: q!.title,
        answers,
      });
      if (!body.success) {
        setPending({ kind: "failed", message: "This answer is too long to check in one go. Shorten it a little." });
        return;
      }
      const result = await postJson("/api/understand", body.data, understandAnswerResponseSchema);
      if (!result.ok) {
        setPending({ kind: "failed", message: result.message });
        return;
      }
      setPending({
        kind: "confirm",
        restatement: result.data.restatement,
        followUp: result.data.followUp,
      });
      return;
    }

    finishAndMove();
  }

  function confirmAndMove() {
    update((s) => ({ ...s, confirmed: { ...s.confirmed, [q!.id]: true } }));
    if (pending.kind === "confirm" && pending.followUp && followUpAnswer.trim()) {
      update((s) => ({
        ...s,
        answers: { ...s.answers, [`${q!.id}__followup`]: followUpAnswer.trim() },
      }));
    }
    finishAndMove();
  }

  function finishAndMove() {
    update((s) => ({ ...s, confirmed: { ...s.confirmed, [q!.id]: true } }));
    goTo(nextVisibleStep(state!, step));
  }

  const followUpText = pending.kind === "confirm" ? pending.followUp : null;

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref={backHref}
        eyebrow={`${section.title} · Question ${step} of ${total}`}
        title={q.title}
        progress={<ProgressBar value={progress} label={`Section ${sectionIndex + 1} of ${SECTIONS.length}`} />}
        intro={
          <div className="flex flex-col gap-3">
            {firstOfSection && <p>{section.intro}</p>}
            <p className="rounded-2xl bg-parchment px-4 py-3 text-base text-ink-2">{q.example}</p>
          </div>
        }
        actions={
          pending.kind === "confirm" ? (
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
              <button type="button" className="tef-btn tef-btn-ghost" onClick={() => setPending({ kind: "none" })}>
                Let me edit it
              </button>
              <button type="button" className="tef-btn tef-btn-primary" onClick={confirmAndMove}>
                Yes, that is right
              </button>
            </div>
          ) : (
            <div className="flex w-full flex-col gap-3">
              <button
                type="button"
                className="tef-btn tef-btn-primary w-full"
                onClick={onNext}
                disabled={pending.kind === "checking"}
              >
                {pending.kind === "checking" ? "Checking your answer..." : step === total ? "Review my answers" : "Next"}
              </button>
              <div className="grid grid-cols-3 gap-2">
                <Link href={backHref} className="tef-btn tef-btn-ghost min-h-12 px-2 text-sm">Back</Link>
                <button
                  type="button"
                  className="tef-btn tef-btn-ghost min-h-12 px-2 text-sm"
                  onClick={() => markSkipOrUnknown("skipped")}
                >
                  Skip
                </button>
                <button
                  type="button"
                  className="tef-btn tef-btn-ghost min-h-12 px-2 text-sm"
                  onClick={() => markSkipOrUnknown("unknown")}
                >
                  I don&apos;t know
                </button>
              </div>
            </div>
          )
        }
      >
        <form
          id="question-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void onNext();
          }}
          className="flex flex-col gap-6"
        >
          {inputs.map((input) => (
            <InputField
              key={input.key}
              input={input}
              id={`f-${input.key}`}
              value={state.answers[input.key] ?? ""}
              onChange={(v) => setAnswer(input.key, v)}
              error={errors[input.key]}
            />
          ))}

          <PrivacySwitch
            checked={isPrivate}
            onChange={(checked) =>
              update((s) => {
                const privateQuestions = { ...s.privateQuestions };
                if (checked) privateQuestions[q.id] = true;
                else delete privateQuestions[q.id];
                return { ...s, privateQuestions };
              })
            }
          />

          {pending.kind === "checking" && (
            <div role="status" aria-live="polite" className="tef-card flex flex-col gap-3 p-5">
              <div className="tef-skeleton h-4 w-2/3" />
              <div className="tef-skeleton h-4 w-5/6" />
              <span className="sr-only">Checking that we understood your answer</span>
            </div>
          )}

          {pending.kind === "confirm" && (
            <section aria-labelledby="confirm-title" className="tef-card tef-rise flex flex-col gap-3 border-tef/30 p-5">
              <h2 id="confirm-title" className="font-extrabold text-tef">Did I get you right?</h2>
              <p className="text-lg">{pending.restatement}</p>
              {followUpText && (
                <div className="flex flex-col gap-2 pt-2">
                  <label htmlFor="followup" className="font-bold">
                    One quick question: {followUpText}
                  </label>
                  <input
                    id="followup"
                    value={followUpAnswer}
                    onChange={(e) => setFollowUpAnswer(e.target.value)}
                    className="tef-input"
                    placeholder="A short answer is fine"
                  />
                  <p className="text-sm text-ink-3">Optional. You can skip it.</p>
                </div>
              )}
            </section>
          )}

          {pending.kind === "failed" && (
            <WarningState title="We could not check this answer" message={`${pending.message} You can still continue. Your answer is saved as you wrote it.`}>
              <button
                type="button"
                className="tef-btn tef-btn-ghost mt-2 min-h-11 self-start px-4"
                onClick={() => {
                  setPending({ kind: "none" });
                  finishAndMove();
                }}
              >
                Continue anyway
              </button>
            </WarningState>
          )}

          {isQuestionDone(state, q) && pending.kind === "none" && (
            <p className="text-sm text-ink-3" aria-live="polite">Saved on this device.</p>
          )}
        </form>
      </StepShell>
    </>
  );
}

function PrivacySwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-line p-4">
      <div>
        <p id="private-label" className="font-bold">Keep this private</p>
        <p className="text-sm text-ink-2">
          Private answers are never used in drafts or downloads. Use this for anything you do not want written down.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby="private-label"
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${checked ? "bg-tef" : "bg-line"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform duration-300 ${checked ? "translate-x-5" : ""}`}
          style={{ transitionTimingFunction: "var(--ease-out-expo)" }}
        />
      </button>
    </div>
  );
}

export default function QuestionPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading your question" />}>
      <QuestionPageInner />
    </Suspense>
  );
}
