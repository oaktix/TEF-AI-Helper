"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { canStartQuestions } from "@/lib/flow";
import { useAppState } from "@/lib/store";
import { buildExportModel, toPlainText, type ExportModel } from "@/lib/export/model";
import { saveBlob } from "@/lib/export/save";
import { StepShell } from "@/components/StepShell";
import { StorageBanner } from "@/components/StorageBanner";
import { Disclaimer } from "@/components/Disclaimer";
import { DonationButtons } from "@/components/DonationButtons";
import { EmptyState, ErrorState, PageSkeleton, WarningState } from "@/components/ui/states";

type Busy = null | "pdf" | "docx" | "copy";

export default function DownloadPage() {
  const { state, ready, update } = useAppState();
  const router = useRouter();
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (ready && state && !canStartQuestions(state)) router.replace("/start");
  }, [ready, state, router]);

  const model: ExportModel | null = useMemo(
    () => (state ? buildExportModel(state) : null),
    [state],
  );

  if (!ready || !state || !model) return <PageSkeleton label="Preparing your files" />;

  const answeredAny = Object.values(state.answers).some((v) => v.trim() !== "");
  if (!answeredAny) {
    return (
      <>
        <StorageBanner />
        <StepShell backHref="/" backLabel="Home" title="Nothing to download yet">
          <EmptyState
            title="No answers to download"
            message="Answer the questions and build your drafts first. Every field appears here in TEF order."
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

  const checks = state.checks;
  const unlocked = checks.factsChecked && checks.rewritten;
  const answered = model.fields.filter((f) => f.answered).length;
  const flagged = model.fields.filter((f) => f.flags.length > 0).length;

  function setCheck(key: "factsChecked" | "rewritten", value: boolean) {
    update((s) => ({ ...s, checks: { ...s.checks, [key]: value } }));
  }

  async function download(kind: "pdf" | "docx") {
    setError(null);
    setBusy(kind);
    try {
      const fresh = buildExportModel(state!);
      if (kind === "pdf") {
        const { buildPdf } = await import("@/lib/export/pdf");
        saveBlob(await buildPdf(fresh), `${fresh.fileBase}.pdf`);
      } else {
        const { buildDocx } = await import("@/lib/export/docx");
        saveBlob(await buildDocx(fresh), `${fresh.fileBase}.docx`);
      }
    } catch {
      setError("The file could not be made on this phone. Close other apps, then try again. Your answers are saved.");
    } finally {
      setBusy(null);
    }
  }

  async function copyAll() {
    setBusy("copy");
    try {
      await navigator.clipboard.writeText(toPlainText(buildExportModel(state!)));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Copy did not work on this browser. Use Download instead.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <StorageBanner />
      <StepShell
        backHref="/final-check"
        backLabel="Final check"
        eyebrow="Download"
        title="Download your answers"
        intro="One file, in TEF form order. Every answer uses your latest edits. Private answers are left out."
        actions={
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="tef-btn tef-btn-ghost w-full sm:w-auto" onClick={copyAll} disabled={!unlocked || busy !== null}>
              {copied ? "Copied" : "Copy all"}
            </button>
            <button type="button" className="tef-btn tef-btn-ghost w-full sm:w-auto" onClick={() => download("docx")} disabled={!unlocked || busy !== null}>
              {busy === "docx" ? "Making Word file..." : "Download Word (.docx)"}
            </button>
            <button type="button" className="tef-btn tef-btn-primary w-full sm:w-auto" onClick={() => download("pdf")} disabled={!unlocked || busy !== null}>
              {busy === "pdf" ? "Making PDF..." : "Download PDF"}
            </button>
          </div>
        }
      >
        <section aria-labelledby="summary" className="tef-card flex flex-col gap-3 p-5">
          <h2 id="summary" className="font-extrabold">Before you download</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Answered" value={`${answered}`} sub={`of ${model.fields.length}`} />
            <Stat label="Open" value={`${model.openCount}`} sub="not answered" />
            <Stat label="To check" value={`${flagged}`} sub="with flags" />
          </dl>
          <p className="text-sm text-ink-3">File name: {model.fileBase}</p>
        </section>

        <section aria-labelledby="ticks" className="tef-card flex flex-col gap-4 p-5">
          <h2 id="ticks" className="font-extrabold">Confirm before you download</h2>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-tef)]"
              checked={checks.factsChecked}
              onChange={(e) => setCheck("factsChecked", e.target.checked)}
            />
            <span>I checked every fact in these answers against my own records.</span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--color-tef)]"
              checked={checks.rewritten}
              onChange={(e) => setCheck("rewritten", e.target.checked)}
            />
            <span>I rewrote these answers in my own words before I send them to TEF.</span>
          </label>
          {!unlocked && (
            <p className="text-sm font-semibold text-warn">
              Tick both boxes to unlock the downloads and Copy all.
            </p>
          )}
        </section>

        {error && (
          <ErrorState
            title="Download did not work"
            message={error}
            onRetry={() => setError(null)}
            retryLabel="Dismiss"
          />
        )}

        {model.excluded.length > 0 && (
          <WarningState
            title={`${model.excluded.length} ${model.excluded.length === 1 ? "field is" : "fields are"} left out`}
            message="These use an answer you marked private. They show as Not answered in the file."
          >
            <ul className="list-disc pl-5 text-sm text-ink-2">
              {model.excluded.map((e) => (
                <li key={e.key}>{e.question}</li>
              ))}
            </ul>
          </WarningState>
        )}

        <section aria-labelledby="flags-title" className="flex flex-col gap-2">
          <h2 id="flags-title" className="text-sm font-extrabold uppercase tracking-[0.12em] text-ink-3">Files will say</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
            <li>Draft only, with the TEF disclaimer at the end.</li>
            <li>Not answered, for any field you have not filled.</li>
            <li>Word counts for each written field.</li>
          </ul>
        </section>

        <Disclaimer compact />

        <section aria-labelledby="support" className="tef-card flex flex-col gap-4 p-5">
          <div>
            <h2 id="support" className="font-extrabold">Support the work (optional)</h2>
            <p className="text-sm text-ink-2">This tool is free and always will be. Donations are welcome, never required.</p>
          </div>
          <DonationButtons />
        </section>

        <p className="text-xs text-ink-3">
          Your files are made on this device. We do not upload or keep them.
        </p>
      </StepShell>
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-parchment p-3">
      <dt className="text-xs font-bold text-ink-2">{label}</dt>
      <dd className="text-2xl font-black tabular-nums">{value}</dd>
      <p className="text-xs text-ink-3">{sub}</p>
    </div>
  );
}
