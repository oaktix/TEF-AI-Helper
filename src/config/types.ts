/** Shared config types. Config is the only place questions and TEF fields are defined. */

export type SectionId =
  | "business"
  | "about"
  | "problem"
  | "offer"
  | "customers"
  | "money"
  | "people"
  | "next";

export interface SectionInfo {
  id: SectionId;
  title: string;
  intro: string;
}

export interface QuestionInput {
  /** Fact key. Stored in IndexedDB and used by drafts. Unique across questions. */
  key: string;
  label: string;
  kind: "text" | "long" | "number" | "choice";
  options?: readonly string[];
  placeholder?: string;
  /** Allow the founder to skip this input without blocking progress. */
  optional?: boolean;
  /** Show only when another fact has this value, e.g. LGA only for Nigeria. */
  showIf?: { key: string; equals: string };
  /** Hint under the box, e.g. "Local currency, for example naira". */
  hint?: string;
  /** Answer may be "Not yet" (used for the registration year). */
  allowNotYet?: boolean;
}

export interface Question {
  id: string;
  section: SectionId;
  /** The question, in plain words. */
  title: string;
  /** A short example from a different trade. */
  example: string;
  inputs: QuestionInput[];
}

export type FieldKind =
  | "copy" // typed by founder, copied as-is
  | "choice" // dropdown picked by founder
  | "draft" // model drafts prose within the word limit
  | "list" // model returns exactly N short items
  | "calc" // computed in code, never by the model
  | "derived" // computed in code from answers (e.g. stage)
  | "typed"; // optional field the founder types

export interface TefField {
  key: string;
  /** TEF form section header. */
  section: "Business profile" | "Entrepreneurial story";
  /** Question text as printed in the TEF form. */
  question: string;
  /** Word limit, or null when the form has none. */
  wordLimit: number | null;
  kind: FieldKind;
  /** Number of items for list fields. */
  listSize?: number;
  /** Question input keys whose answers feed the draft. */
  sources: string[];
  /** Options when the form uses a dropdown. */
  options?: readonly string[];
  /** Short help shown to the founder. */
  help?: string;
  optional?: boolean;
}
