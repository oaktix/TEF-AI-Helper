"use client";

/** Progress bar. Animates with transform only (GPU friendly). */
export function ProgressBar({
  value,
  label,
}: {
  value: number; // 0..1
  label: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm font-semibold text-ink-2">
        <span>{label}</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Application progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-2 w-full overflow-hidden rounded-full bg-parchment"
      >
        <div
          className="h-full origin-left rounded-full bg-tef transition-transform duration-500"
          style={{ transform: `scaleX(${pct / 100})`, transitionTimingFunction: "var(--ease-out-expo)" }}
        />
      </div>
    </div>
  );
}
