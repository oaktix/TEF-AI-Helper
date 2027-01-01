"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";
import { useAppState } from "@/lib/store";
import { Spotlight } from "@/components/Spotlight";
import { Disclaimer } from "@/components/Disclaimer";
import { StorageBanner } from "@/components/StorageBanner";
import { PageSkeleton } from "@/components/ui/states";
import { ClearAnswersButton } from "@/components/ClearAnswersButton";
import { canStartQuestions } from "@/lib/flow";

const FEATURES = [
  {
    title: "Answer one question at a time",
    body: "Plain questions, a real example from another trade, and a big box to type in. Pidgin is fine. Your answers save as you go.",
  },
  {
    title: "Get drafts in the form's order",
    body: "Each TEF field gets a draft inside its word limit. Every draft shows what you said beside how it is written.",
  },
  {
    title: "Check, then download",
    body: "Flags show missing facts and contradictions. Download a PDF or Word file and rewrite it in your own voice.",
  },
];

export default function LandingPage() {
  const { state, ready } = useAppState();
  const heroRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero='eyebrow']", { opacity: 0, y: 12, duration: 0.45 })
        .from("[data-hero='word']", { opacity: 0, y: 28, duration: 0.55, stagger: 0.06 }, "-=0.2")
        .from("[data-hero='body'], [data-hero='cta']", { opacity: 0, y: 16, duration: 0.5, stagger: 0.08 }, "-=0.3")
        .from("[data-hero='mark']", { opacity: 0, scale: 0.85, rotate: -8, duration: 0.6 }, 0);

      gsap.from("[data-reveal]", {
        opacity: 0,
        y: 24,
        duration: 0.5,
        ease: "power2.out",
        stagger: 0.08,
        scrollTrigger: { trigger: cardsRef.current, start: "top 85%", once: true },
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  if (!ready) {
    return <PageSkeleton label="Loading" />;
  }

  const hasProgress = Object.keys(state?.answers ?? {}).length > 0;
  const continueHref =
    state && canStartQuestions(state) && hasProgress ? `/q/${state.lastStep}` : "/start";

  return (
    <>
      <StorageBanner />
      <div ref={heroRef} className="tef-container flex flex-col gap-10 pb-16 pt-10 sm:pt-16">
        <header className="flex items-center justify-between">
          <div data-hero="mark" className="flex items-center gap-3">
            <span aria-hidden className="grid size-10 place-items-center rounded-2xl bg-tef text-sm font-black text-white shadow-[0_8px_24px_-8px_var(--color-tef-glow)]">
              TEF
            </span>
            <span className="text-sm font-extrabold leading-tight">
              Application<br />Helper
            </span>
          </div>
          <span className="rounded-full bg-tef-soft px-3 py-1 text-xs font-bold text-tef">Free</span>
        </header>

        <section className="flex flex-col gap-6">
          <p data-hero="eyebrow" className="tef-eyebrow">
            Tony Elumelu Foundation · 2027 application
          </p>
          <h1 className="text-[2.6rem] font-black leading-[1.02] tracking-tight sm:text-6xl">
            {["Draft", "your", "TEF", "answers,"].map((w) => (
              <span key={w} data-hero="word" className="mr-[0.25em] inline-block">{w}</span>
            ))}
            <span className="tef-gradient-text inline-block">
              {["one", "question", "at", "a", "time."].map((w) => (
                <span key={w} data-hero="word" className="mr-[0.25em] inline-block">{w}</span>
              ))}
            </span>
          </h1>
          <p data-hero="body" className="max-w-xl text-lg text-ink-2">
            Answer simple questions about your business. Get a draft for each TEF field, inside its word limit,
            built only from your own facts. You stay in charge of every word.
          </p>
          <div data-hero="cta" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href={continueHref} className="tef-btn tef-btn-primary w-full sm:w-auto">
              {continueHref === "/start" ? "Start free" : "Continue where you stopped"}
            </Link>
            <p className="text-sm text-ink-3">Free. Not affiliated with TEF. No sign-in.</p>
          </div>
        </section>

        <div ref={cardsRef} className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <Spotlight key={f.title} className="p-5">
              <div data-reveal className="flex flex-col gap-2">
                <h2 className="font-extrabold">{f.title}</h2>
                <p className="text-sm text-ink-2">{f.body}</p>
              </div>
            </Spotlight>
          ))}
        </div>

        <Disclaimer />

        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-3">
          <span>Want to start over on a shared phone?</span>
          <ClearAnswersButton className="min-h-9 px-4 text-sm" />
        </div>
      </div>
    </>
  );
}
