"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAppState } from "@/lib/store";
import { ELIGIBILITY_RULES, ELIGIBILITY_SOURCE_URL, passes } from "@/config/eligibility";
import { StepShell } from "@/components/StepShell";
import { ProgressBar } from "@/components/ProgressBar";
import { StorageBanner } from "@/components/StorageBanner";
import { ErrorState, PageSkeleton, WarningState } from "@/components/ui/states";

function EligibilityCheckPageInner() {
  const params = useParams<{ n: string }>();
  const { state, ready, update } = useAppState();
  const router = useRouter();

  if (!ready || !state) return <PageSkeleton label="Loading checks" />;

  const total = ELIGIBILITY_RULES.length;
  const n = Number(params.n);
  if (!Number.isInteger(n) || n < 1 || n > total) {
    return (
      <div className="tef-container py-16">
        <ErrorState
          title="This check does not exist"
          message="The link may be out of date. Start the checks again."
          action={
            <Link href="/start" className="tef-btn tef-btn-ghost min-h-11 px-4">
              Back to the start
            </Link>
          }
        />
      </div>
    );
  }

  const rule = ELIGIBILITY_RULES[n - 1];
  const answer = state.eligibility[rule.id];
  const failed = answer !== undefined && !passes(rule, answer);

  function choose(value: "yes" | "no") {
    update((s) => ({ ...s, eligibility: { ...s.eligibility, [rule.id]: value } }));
    if (passes(rule, value)) {
      if (n < total) router.push(`/start/check/${n + 1}`);
      else router.push(`/q/${state!.lastStep}`);
    }
  }

  function resetAnswer() {
    update((s) => {
      const eligibility = { ...s.eligibility };
      delete eligibility[rule.id];
      return { ...s, eligibility };
    });
  }

  const backHref = n === 1 ? "/start" : `/start/check/${n - 1}`;

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref={backHref}
        eyebrow={`Eligibility check ${n} of ${total}`}
        title={rule.question}
        progress={<ProgressBar value={n / total} label="Checks" />}
        actions={
          failed ? (
            <button type="button" onClick={resetAnswer} className="tef-btn tef-btn-ghost w-full sm:w-auto">
              Change my answer
            </button>
          ) : (
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
              <button
                type="button"
                onClick={() => choose("no")}
                className="tef-btn tef-btn-ghost min-h-14 text-lg"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => choose("yes")}
                className="tef-btn tef-btn-primary min-h-14 text-lg"
              >
                Yes
              </button>
            </div>
          )
        }
      >
        {failed ? (
          <WarningState title="You are not eligible for this programme" message={rule.failReason}>
            <p className="text-ink-2">
              Read TEF&apos;s rules to check this yourself. You can change your answer if you made a mistake.
            </p>
            <a
              href={ELIGIBILITY_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="pt-2 font-bold text-tef underline-offset-4 hover:underline"
            >
              TEF eligibility rules (opens in a new tab)
            </a>
          </WarningState>
        ) : (
          <p className="text-ink-2">Tap Yes or No. We cannot move on without an answer.</p>
        )}
      </StepShell>
    </>
  );
}

export default function EligibilityCheckPage() {
  return (
    <Suspense fallback={<PageSkeleton label="Loading checks" />}>
      <EligibilityCheckPageInner />
    </Suspense>
  );
}
