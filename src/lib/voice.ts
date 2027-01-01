import { OPENING_SHAPES, type OpeningShape } from "@/config/policy";
import type { VoiceCard } from "./types";

/**
 * Voice card and opening shape (PRD section 10, "A different voice for each application").
 * Built in code from the founder's own words, once per application.
 */

const STOP_WORDS = new Set(
  (
    "the and for with that this from your their they them have has had was were are will would " +
    "about into over under there here what when where which who how also just only very more most " +
    "some such than then them our out can could should might must been being its it's i'm i've " +
    "we're you're not but or if so as at by on in of to a an is be do does did my me us we he she"
  ).split(" "),
);

const PIDGIN = /\b(dey|wey|na|abi|wahala|sef|no fit|dey go|make i|una|oga|chop)\b/i;

export function buildVoiceCard(answers: Record<string, string>): VoiceCard {
  const text = Object.values(answers).join(" ");
  const sentences = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 3);
  const words = sentences.reduce((n, s) => n + s.split(/\s+/).length, 0);
  const avg = sentences.length ? Math.round(words / sentences.length) : 14;

  const freq = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []) {
    if (STOP_WORDS.has(raw)) continue;
    freq.set(raw, (freq.get(raw) ?? 0) + 1);
  }
  // Keep the founder's own words, most used first. Never more than 12.
  const keepWords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 12)
    .map(([w]) => w);

  const storyCues = (text.match(/\b(i|we|my|our)\b/gi) ?? []).length;
  const style: VoiceCard["style"] = storyCues > words / 6 ? "story" : "direct";

  return {
    keepWords,
    avgSentenceWords: avg,
    style,
    informal: PIDGIN.test(text),
  };
}

/** Random opening shape, picked once and kept on this device. */
export function pickShape(): OpeningShape {
  return OPENING_SHAPES[Math.floor(Math.random() * OPENING_SHAPES.length)];
}
