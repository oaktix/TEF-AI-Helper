"use client";

/** Last-resort boundary when the root layout itself fails. Must render its own html and body. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", margin: 0, padding: 24, color: "#282828" }}>
        <main role="alert" style={{ maxWidth: 560, margin: "48px auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <p style={{ fontSize: 20, fontWeight: 900, color: "#b91c1c", margin: 0 }}>The app could not load.</p>
          <p style={{ margin: 0 }}>Your answers are saved on this device. Reload the page to continue.</p>
          <div>
            <button
              type="button"
              onClick={() => reset()}
              style={{ background: "#fe0000", color: "#fff", border: 0, borderRadius: 999, padding: "12px 20px", fontWeight: 700, cursor: "pointer" }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
