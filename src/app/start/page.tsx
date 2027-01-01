"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAppState } from "@/lib/store";
import { PRIVACY_NOTE } from "@/config/policy";
import { eligibilityStatus } from "@/lib/flow";
import { StepShell } from "@/components/StepShell";
import { Disclaimer } from "@/components/Disclaimer";
import { StorageBanner } from "@/components/StorageBanner";
import { PageSkeleton } from "@/components/ui/states";
import { ELIGIBILITY_RULES } from "@/config/eligibility";

export default function StartPage() {
  const { state, ready, update } = useAppState();
  const router = useRouter();
  const [disclaimerTick, setDisclaimerTick] = useState(false);
  const [consentTick, setConsentTick] = useState(false);

  if (!ready || !state) return <PageSkeleton label="Loading" />;

  const disclaimerReady = state.disclaimerAccepted || disclaimerTick;
  const consentReady = state.consentAccepted || consentTick;
  const canContinue = disclaimerReady && consentReady;

  function next() {
    if (!canContinue) return;
    update((s) => ({ ...s, disclaimerAccepted: true, consentAccepted: true }));
    const status = eligibilityStatus(state!);
    if (status === "passed") {
      router.push(`/q/${state!.lastStep}`);
    } else {
      // First check not yet answered, or resume at the first unanswered check.
      const nextIdx = ELIGIBILITY_RULES.findIndex((r) => !state!.eligibility[r.id]);
      router.push(`/start/check/${(nextIdx === -1 ? 0 : nextIdx) + 1}`);
    }
  }

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref="/"
        backLabel="Home"
        eyebrow="Before you begin · Step 1 of 2"
        title="Read this first"
        intro="Two things to confirm. Then a few quick checks, one per page."
        actions={
          <button
            type="button"
            onClick={next}
            disabled={!canContinue}
            className="tef-btn tef-btn-primary w-full sm:w-auto"
          >
            Continue to eligibility
          </button>
        }
      >
        <Disclaimer />

        <label className="tef-card flex cursor-pointer items-start gap-4 p-5">
          <input
            type="checkbox"
            className="mt-1 size-5 accent-[var(--color-tef)]"
            checked={disclaimerReady}
            disabled={state.disclaimerAccepted}
            onChange={(e) => setDisclaimerTick(e.target.checked)}
          />
          <span>
            <span className="block font-extrabold">I understand</span>
            <span className="text-ink-2">
              This tool does not guarantee a grant. Applying to TEF is free.
            </span>
          </span>
        </label>

        <div className="tef-card flex flex-col gap-4 p-5">
          <p className="font-extrabold">Your data</p>
          <ul className="list-disc space-y-2 pl-5 text-ink-2">
            <li>Your answers stay in this browser until you clear them or download them.</li>
            <li>{PRIVACY_NOTE}</li>
            <li>We never ask for ID numbers, bank details or certificates.</li>
            <li>Clearing your browser or changing phones loses your answers. Download a copy first.</li>
          </ul>
          <Link href="/privacy" className="text-sm font-bold text-tef underline-offset-4 hover:underline">
            Read the full privacy notice
          </Link>
          <label className="flex cursor-pointer items-start gap-4 pt-2">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-tef)]"
              checked={consentReady}
              disabled={state.consentAccepted}
              onChange={(e) => setConsentTick(e.target.checked)}
            />
            <span className="text-ink-2">
              I agree that my answers are processed by Anthropic&apos;s API to write drafts.
            </span>
          </label>
        </div>
      </StepShell>
    </>
  );
}
