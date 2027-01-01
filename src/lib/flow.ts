import { ELIGIBILITY_RULES, passes } from "@/config/eligibility";
import { QUESTIONS } from "@/config/questions";
import type { Question } from "@/config/types";
import type { AppState } from "./types";

/** Pure helpers for the question flow. No React, so they are easy to test. */

export type EligibilityStatus = "incomplete" | "failed" | "passed";

export function eligibilityStatus(state: AppState): EligibilityStatus {
  let complete = true;
  for (const rule of ELIGIBILITY_RULES) {
    const answer = state.eligibility[rule.id];
    if (answer === undefined) {
      complete = false;
    } else if (!passes(rule, answer)) {
      return "failed";
    }
  }
  return complete ? "passed" : "incomplete";
}

/** Consent, disclaimer and every eligibility check must pass before questions. */
export function canStartQuestions(state: AppState): boolean {
  return state.disclaimerAccepted && state.consentAccepted && eligibilityStatus(state) === "passed";
}

/** A question is shown when its conditional input applies (e.g. LGA only for Nigeria). */
export function visibleInputs(q: Question, answers: Record<string, string>) {
  return q.inputs.filter((i) => !i.showIf || answers[i.showIf.key] === i.showIf.equals);
}

/** Required inputs are filled, or the question is skipped or marked "I don't know". */
export function isQuestionDone(state: AppState, q: Question): boolean {
  if (state.skipped[q.id] || state.unknown[q.id]) return true;
  return visibleInputs(q, state.answers)
    .filter((i) => !i.optional)
    .every((i) => (state.answers[i.key] ?? "").trim() !== "");
}

export function questionCount(): number {
  return QUESTIONS.length;
}

/** A question is on screen if at least one of its inputs applies. */
export function isQuestionVisible(q: Question, answers: Record<string, string>): boolean {
  return visibleInputs(q, answers).length > 0;
}

/**
 * Step numbers are 1-based positions in QUESTIONS. Returns the next visible step
 * after `step`, or QUESTIONS.length + 1 when the founder has reached the review.
 */
export function nextVisibleStep(state: AppState, step: number): number {
  for (let s = step + 1; s <= QUESTIONS.length; s++) {
    if (isQuestionVisible(QUESTIONS[s - 1], state.answers)) return s;
  }
  return QUESTIONS.length + 1;
}

/** Previous visible step, or 0 when there is none (back goes to the start page). */
export function prevVisibleStep(state: AppState, step: number): number {
  for (let s = step - 1; s >= 1; s--) {
    if (isQuestionVisible(QUESTIONS[s - 1], state.answers)) return s;
  }
  return 0;
}

/** Share of questions done, 0 to 1. Used by the progress bar. */
export function progressOf(state: AppState): number {
  const done = QUESTIONS.filter((q) => isQuestionDone(state, q)).length;
  return done / QUESTIONS.length;
}

/** Step numbers run from 1. Returns the first question that is not done yet. */
export function firstOpenStep(state: AppState): number {
  const idx = QUESTIONS.findIndex((q) => !isQuestionDone(state, q));
  return idx === -1 ? QUESTIONS.length : idx + 1;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
