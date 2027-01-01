import Link from "next/link";
import { PRIVACY_NOTE } from "@/config/policy";

export const metadata = {
  title: "Privacy",
  description: "How TEF Application Helper handles your answers.",
};

export default function PrivacyPage() {
  return (
    <div className="tef-container flex flex-col gap-8 py-10">
      <Link href="/" className="text-sm font-bold text-ink-2 hover:text-ink">← Home</Link>
      <header className="flex flex-col gap-3">
        <p className="tef-eyebrow">Privacy</p>
        <h1 className="text-3xl font-black tracking-tight">How your answers are handled</h1>
        <p className="text-ink-2">Plain words. Read this before you start.</p>
      </header>

      <Section title="Where your answers live">
        <p>Your answers, drafts and the page you are on are saved in your browser, on this device (IndexedDB). We do not have a database and do not ask you to sign in.</p>
        <p>If you clear your browser, or change phone, your answers are lost. Download a copy first.</p>
      </Section>

      <Section title="What is sent to an AI service">
        <p>{PRIVACY_NOTE}</p>
        <p>Only the text needed for one step is sent: one answer when it is checked, the facts for one field when it is drafted, or the drafts when the final check runs. Answers you mark private are never sent.</p>
        <p>The AI service is Anthropic&apos;s API, using the Claude model named by the site owner.</p>
      </Section>

      <Section title="What we do not keep">
        <p>The server does not store your answers. It logs token counts and error codes only, never the text you wrote.</p>
        <p>We never ask for ID numbers, bank details, business registration certificates or any other document.</p>
      </Section>

      <Section title="Your control">
        <p>Use the &ldquo;Keep this private&rdquo; switch on any question to keep it out of drafts and files.</p>
        <p>Use &ldquo;Clear my answers&rdquo; on the home page to delete everything on this device. This cannot be undone.</p>
      </Section>

      <Section title="Data protection">
        <p>This tool follows the principles of the Nigeria Data Protection Act 2023 for the data it handles. It does not sell data, and it does not use your answers for advertising.</p>
      </Section>

      <Section title="Not affiliated">
        <p>This is an independent tool. It is not affiliated with or endorsed by the Tony Elumelu Foundation. Applying to TEF is free.</p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="tef-card flex flex-col gap-3 p-5 text-ink-2">
      <h2 className="text-lg font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  );
}
