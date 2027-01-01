import Link from "next/link";
import { TEF_SITE_URL, TEF_FAQ_URL } from "@/config/policy";

export const metadata = {
  title: "Support",
  description: "Help with TEF Application Helper.",
};

const FAQ = [
  {
    q: "Why is a draft missing or showing an error?",
    a: "Drafting needs the AI service. If it is busy or offline, your answers stay saved. Use Try again on the drafts page. If the message says the key is not set, the site owner needs to add it.",
  },
  {
    q: "Why does a draft say a number is not in my answers?",
    a: "Every number in a draft must come from your answers or from the app's own calculations. Check it, or replace it with your own figure. The app never guesses a number.",
  },
  {
    q: "Why does the app ask me to confirm the facts and rewrite?",
    a: "Drafts are starting points. TEF reviewers read for your own experience. You must tick both boxes before the downloads unlock.",
  },
  {
    q: "Can I stop and come back later?",
    a: "Yes. Every answer saves as you go. Return on the same phone and browser and choose Continue where you stopped.",
  },
  {
    q: "I share this phone. How do I remove my answers?",
    a: "Use Clear my answers on the home page. Download a copy first, because this cannot be undone.",
  },
  {
    q: "Does the app decide if I will win?",
    a: "No. It does not guarantee a grant. Your result depends on how viable your business is and on the funders' focus.",
  },
];

export default function SupportPage() {
  return (
    <div className="tef-container flex flex-col gap-8 py-10">
      <Link href="/" className="text-sm font-bold text-ink-2 hover:text-ink">← Home</Link>
      <header className="flex flex-col gap-3">
        <p className="tef-eyebrow">Support</p>
        <h1 className="text-3xl font-black tracking-tight">Help and answers</h1>
      </header>

      <section className="flex flex-col gap-3">
        {FAQ.map((item) => (
          <details key={item.q} className="tef-card group p-5">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-bold">
              {item.q}
              <span aria-hidden className="text-tef transition-transform duration-300 group-open:rotate-45">+</span>
            </summary>
            <p className="pt-3 text-ink-2">{item.a}</p>
          </details>
        ))}
      </section>

      <section className="tef-card flex flex-col gap-3 p-5 text-ink-2">
        <h2 className="text-lg font-extrabold text-ink">Official TEF information</h2>
        <p>Check deadlines, eligibility and the form itself on TEF&apos;s own pages. This app does not replace them.</p>
        <div className="flex flex-col gap-2 font-bold text-tef">
          <a href={TEF_SITE_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
            tonyelumelufoundation.org (opens in a new tab)
          </a>
          <a href={TEF_FAQ_URL} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">
            TEF programme FAQs (opens in a new tab)
          </a>
        </div>
      </section>
    </div>
  );
}
