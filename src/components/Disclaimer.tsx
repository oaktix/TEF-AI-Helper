import { DISCLAIMER_QUOTE } from "@/config/policy";

/** Disclaimer from PRD section 13. Shown on landing, before the first question, on Download and in files. */
export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      aria-label="Disclaimer"
      className={`rounded-2xl border border-line bg-parchment ${compact ? "p-4 text-sm" : "p-5"} text-ink-2`}
    >
      <p className="font-bold text-ink">Please read</p>
      <blockquote className="mt-2 space-y-3">
        <p>{DISCLAIMER_QUOTE.story}</p>
        <p>{DISCLAIMER_QUOTE.caveat}</p>
      </blockquote>
    </aside>
  );
}
