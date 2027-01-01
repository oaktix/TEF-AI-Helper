import Link from "next/link";

export default function NotFound() {
  return (
    <div className="tef-container flex flex-1 flex-col justify-center gap-6 py-16">
      <p className="tef-eyebrow">Page not found</p>
      <h1 className="text-3xl font-black tracking-tight">This page does not exist.</h1>
      <p className="text-ink-2">The link may be out of date. Your answers are still saved on this device.</p>
      <div>
        <Link href="/" className="tef-btn tef-btn-primary">
          Go home
        </Link>
      </div>
    </div>
  );
}
