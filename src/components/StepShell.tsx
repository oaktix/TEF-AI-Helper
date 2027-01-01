"use client";

import Link from "next/link";
import type { ReactNode } from "react";

/** Common frame for every step: back link, progress, heading and a footer action bar. */
export function StepShell({
  backHref,
  backLabel = "Back",
  eyebrow,
  title,
  intro,
  progress,
  children,
  actions,
}: {
  backHref?: string;
  backLabel?: string;
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  progress?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="tef-container flex flex-1 flex-col gap-6 pb-36 pt-6 sm:pt-10">
      <div className="flex items-center justify-between gap-4">
        {backHref ? (
          <Link href={backHref} className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-ink-2 hover:text-ink">
            <span aria-hidden>←</span> {backLabel}
          </Link>
        ) : (
          <span />
        )}
        <span aria-hidden className="grid size-8 place-items-center rounded-xl bg-tef text-[0.65rem] font-black text-white">
          TEF
        </span>
      </div>

      {progress}

      <div className="tef-rise flex flex-col gap-3">
        {eyebrow && <p className="tef-eyebrow">{eyebrow}</p>}
        <h1 className="text-3xl font-black leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {intro && <div className="text-lg text-ink-2">{intro}</div>}
      </div>

      <div className="tef-rise flex flex-1 flex-col gap-5" style={{ animationDelay: "80ms" }}>
        {children}
      </div>

      {actions && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/80 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3">
          <div className="tef-container flex flex-col gap-3 sm:flex-row sm:justify-end">{actions}</div>
        </div>
      )}
    </div>
  );
}
