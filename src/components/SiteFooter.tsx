import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-parchment">
      <div className="tef-container flex flex-col gap-3 py-8 text-sm text-ink-2">
        <p>
          Independent tool. Not affiliated with or endorsed by the Tony Elumelu
          Foundation. Applying to TEF is free.
        </p>
        <p>Built by Qudus Oyedeji, TEF Alumni 2025.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 font-semibold">
          <Link href="/privacy" className="hover:text-tef">Privacy</Link>
          <Link href="/support" className="hover:text-tef">Support</Link>
          <Link href="/download" className="hover:text-tef">Download</Link>
        </nav>
      </div>
    </footer>
  );
}
