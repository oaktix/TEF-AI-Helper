import type { OpeningShape } from "@/config/policy";

export type DraftStatus = "idle" | "loading" | "ready" | "error";

export interface DraftEntry {
  status: DraftStatus;
  /** Prose answer (draft fields) or joined list text. */
  text: string;
  /** Items for list fields (wow, competitors, challenges, sdgs). */
  items?: string[];
  /** Words counted in code. */
  words: number;
  /** Plain-words notes for the founder, e.g. missing numbers. */
  flags: string[];
  /** Error message for the error state (generation failed, no text). */
  error?: string;
  /** Note when a revision failed but the previous text is still shown. */
  notice?: string;
  /** Set when the founder has edited the draft. */
  edited?: boolean;
  updatedAt: string;
}

export interface VoiceCard {
  /** Words and phrases the founder uses, kept in drafts. */
  keepWords: string[];
  /** Average words per sentence in the founder's own replies. */
  avgSentenceWords: number;
  /** Rough style: "direct" or "story". */
  style: "direct" | "story";
  /** True when replies use informal or Pidgin-style English. */
  informal: boolean;
}

export interface ImpactSpine {
  who: string;
  where: string;
  change: string;
  how_many: string;
  by_when: string;
  jobs_income: string;
}

export interface AppState {
  version: 1;
  updatedAt: string;
  /** Eligibility answers: check id -> "yes" | "no". */
  eligibility: Record<string, "yes" | "no">;
  disclaimerAccepted: boolean;
  consentAccepted: boolean;
  /** Answers by input key. Empty string means not answered. */
  answers: Record<string, string>;
  /** Question ids the founder skipped. */
  skipped: Record<string, true>;
  /** Question ids answered "I don't know". */
  unknown: Record<string, true>;
  /** Question ids kept private (never sent to drafts or files). */
  privateQuestions: Record<string, true>;
  /** Question ids confirmed through "Did I get you right?". */
  confirmed: Record<string, true>;
  /** Last question index the founder reached (1-based). */
  lastStep: number;
  /** Founder-reviewed impact spine, created once drafting starts. */
  spine?: ImpactSpine;
  /** Voice card built from replies. */
  voice?: VoiceCard;
  /** Opening shape chosen at random once and saved on this device. */
  shape?: OpeningShape;
  /** Drafts keyed by TEF field key. */
  drafts: Record<string, DraftEntry>;
  /** Founder confirmed the facts and rewrote in their own words. */
  checks: { factsChecked: boolean; rewritten: boolean };
}

export const EMPTY_STATE: AppState = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  eligibility: {},
  disclaimerAccepted: false,
  consentAccepted: false,
  answers: {},
  skipped: {},
  unknown: {},
  privateQuestions: {},
  confirmed: {},
  lastStep: 1,
  drafts: {},
  checks: { factsChecked: false, rewritten: false },
};
