"use client";

import { useRef, useState } from "react";
import { useAppState } from "@/lib/store";

/**
 * "Clear my answers" (PRD section 13). Made for shared phones.
 * Uses a native <dialog> so focus, Escape and screen readers work without extra code.
 */
export function ClearAnswersButton({ className = "" }: { className?: string }) {
  const { clearAll } = useAppState();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function confirm() {
    setBusy(true);
    await clearAll();
    setBusy(false);
    setDone(true);
    dialogRef.current?.close();
    // Reload so every screen starts from a clean state.
    window.location.assign("/");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDone(false);
          dialogRef.current?.showModal();
        }}
        className={`tef-btn tef-btn-ghost min-h-11 ${className}`}
      >
        Clear my answers
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="clear-title"
        aria-describedby="clear-desc"
        className="m-auto w-[min(92vw,26rem)] rounded-3xl border border-line bg-canvas p-6 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:animate-[tef-pop_260ms_var(--ease-out-expo)]"
      >
        <h2 id="clear-title" className="text-xl font-extrabold">
          Clear all your answers?
        </h2>
        <p id="clear-desc" className="mt-2 text-ink-2">
          This deletes your answers and drafts from this browser. It cannot be undone. Download a copy first if you need one.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            className="tef-btn tef-btn-ghost"
            onClick={() => dialogRef.current?.close()}
            disabled={busy}
          >
            Keep my answers
          </button>
          <button
            type="button"
            className="tef-btn tef-btn-primary"
            onClick={confirm}
            disabled={busy || done}
          >
            {busy ? "Clearing..." : "Yes, clear everything"}
          </button>
        </div>
      </dialog>
    </>
  );
}
