"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Route error boundary. Answers are stored on the device, so they survive this screen. */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log the error type only. Never log answer text.
    console.error("[route-error]", error.name, error.digest ?? "");
  }, [error]);

  return (
    <div className="tef-container flex flex-1 flex-col justify-center gap-6 py-16">
      <div role="alert" className="tef-card flex flex-col gap-4 border-err/25 bg-err-soft p-6">
        <p className="text-xl font-black text-err">Something went wrong on this page.</p>
        <p className="text-ink-2">
          Your answers are saved on this device. Try again, or go back to the start and pick up where you stopped.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="tef-btn tef-btn-primary min-h-11 px-5">
            Try again
          </button>
          <Link href="/" className="tef-btn tef-btn-ghost min-h-11 px-5">
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
