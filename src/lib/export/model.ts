import { TEF_FIELDS } from "@/config/tef-fields";
import type { TefField } from "@/config/types";
import { computeAll } from "../calc";
import { codeFieldEntry, INPUT_QUESTION, isCodeField } from "../drafting";
import { countWords } from "../flow";
import type { AppState } from "../types";

/**
 * One shared model for PDF, Word and Copy all (PRD section 12, Download page).
 * Fields appear in TEF form order, use the founder's latest edits, show
 * "Not answered" for gaps, and leave out anything that depends on a private answer.
 */

export interface ExportField {
  key: string;
  section: TefField["section"];
  question: string;
  wordLimit: number | null;
  /** Lines of answer. One line for prose, one per item for lists. */
  lines: string[];
  words: number;
  answered: boolean;
  /** Flags the founder should see before downloading. */
  flags: string[];
}

export interface ExportModel {
  businessName: string;
  fileBase: string;
  dateLabel: string;
  isoDate: string;
  fields: ExportField[];
  excluded: { key: string; question: string; reason: string }[];
  calcLines: string[];
  openCount: number;
}

const NOT_ANSWERED = "Not answered";

function dependsOnPrivate(state: AppState, field: TefField): boolean {
  return field.sources.some((key) => {
    const qid = INPUT_QUESTION[key];
    return !!qid && !!state.privateQuestions[qid];
  });
}

/** File-safe business name: letters, digits and dashes. */
export function safeBusinessName(raw: string): string {
  const cleaned = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "Business";
}

function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function buildExportModel(state: AppState, now = new Date()): ExportModel {
  const businessName = (state.answers.business_name ?? "").trim();
  const calc = computeAll(state);
  const excluded: ExportModel["excluded"] = [];
  const fields: ExportField[] = [];

  for (const field of TEF_FIELDS) {
    if (dependsOnPrivate(state, field)) {
      excluded.push({
        key: field.key,
        question: field.question,
        reason: "It uses an answer you marked private. Change the answer or the switch, then redraft.",
      });
      fields.push({
        key: field.key,
        section: field.section,
        question: field.question,
        wordLimit: field.wordLimit,
        lines: [NOT_ANSWERED],
        words: 0,
        answered: false,
        flags: [],
      });
      continue;
    }

    let lines: string[] = [];
    let flags: string[] = [];
    const draft = state.drafts[field.key];

    if (isCodeField(field) && !draft?.edited) {
      // Code fields always use the latest answers, unless the founder edited them.
      const entry = codeFieldEntry(field, state);
      lines = entry.text ? [entry.text] : [];
      flags = entry.flags;
    } else if (draft && draft.status === "ready" && draft.text.trim()) {
      lines = field.kind === "list" && draft.items?.length ? draft.items : draft.text.split("\n").filter(Boolean);
      flags = draft.flags;
    } else if (draft?.edited && draft.text.trim()) {
      lines = draft.text.split("\n").filter(Boolean);
    }

    const answered = lines.length > 0;
    fields.push({
      key: field.key,
      section: field.section,
      question: field.question,
      wordLimit: field.wordLimit,
      lines: answered ? lines : [NOT_ANSWERED],
      words: answered ? countWords(lines.join(" ")) : 0,
      answered,
      flags,
    });
  }

  const openCount = fields.filter((f) => !f.answered && !excluded.some((e) => e.key === f.key)).length;

  return {
    businessName: businessName || "Not answered",
    fileBase: `TEF-2027-${safeBusinessName(businessName)}-${isoDate(now)}`,
    dateLabel: now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    isoDate: isoDate(now),
    fields,
    excluded,
    calcLines: calc.lines,
    openCount,
  };
}

/** Plain text for "Copy all". Same order and wording as the files. */
export function toPlainText(model: ExportModel): string {
  const out: string[] = [];
  out.push(`TEF Entrepreneurship Programme 2027: draft answers`);
  out.push(`Business: ${model.businessName}`);
  out.push(`Date: ${model.dateLabel}`);
  let current = "";
  for (const f of model.fields) {
    if (f.section !== current) {
      current = f.section;
      out.push("", current.toUpperCase());
    }
    out.push("", f.question);
    out.push(...f.lines);
    out.push(f.wordLimit === null ? "" : `(${f.words} of ${f.wordLimit} words)`);
  }
  out.push("", "Draft only. Check the facts and rewrite in your own words before you send them to TEF.");
  out.push("Independent tool. Not affiliated with or endorsed by the Tony Elumelu Foundation. Applying to TEF is free.");
  out.push("Built by Qudus Oyedeji, TEF Alumni 2025.");
  return out.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}
