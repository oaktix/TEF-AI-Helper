/**
 * Rules that the app enforces in code. Change these here, then redeploy.
 * Values come from PRD sections 7, 8, 10 and 13.
 */

export const MODEL_DEFAULT = "claude-haiku-5-5";

/** Word-limit enforcement (PRD section 10). */
export const SHORTEN_ATTEMPTS = 2;
export const DRAFT_RETRIES = 1;

/** Drafting runs in small batches so progress shows and saves as it goes. */
export const DRAFT_BATCH_SIZE = 3;

/** Words that a draft must never contain (PRD section 8). */
export const STOCK_PHRASES = [
  "leverage",
  "leveraging",
  "empower",
  "empowering",
  "empowers",
  "cutting-edge",
  "seamless",
  "seamlessly",
  "passionate about",
  "bridge the gap",
  "revolutionise",
  "revolutionize",
  "game-changer",
  "game changer",
  "synergy",
  "holistic",
  "robust",
  "disrupt",
] as const;

/**
 * How a claim can open. The app picks one at random per application and
 * saves the choice on the device (PRD section 10, voice variation).
 */
export const OPENING_SHAPES = ["person", "number", "place", "action"] as const;
export type OpeningShape = (typeof OPENING_SHAPES)[number];

/** Answers longer than this get a "Did I get you right?" check. */
export const CONFIRM_WORD_THRESHOLD = 25;

/** Draft and download storage rules. */
export const PRIVACY_NOTE =
  "Your answers are processed by Anthropic's API to write drafts. We do not store your answers on a server.";

/** Fixed disclaimer text, shown on landing, before the first question, on Download and at the end of files (PRD section 13). */
export const DISCLAIMER_QUOTE = {
  story:
    "The method behind this tool has helped me get into several programmes, including TEF in 2025, the NBTI Next Gen programme that took me to London, UNDP METI AI Cohort 2 and the Google AI Immersion Programme.",
  caveat:
    "It does not guarantee that you will win this grant. Your result still depends on how viable your business is, and on the direction and industry focus of the funders.",
};

export const TEF_FAQ_URL =
  "https://www.tonyelumelufoundation.org/tef-entrepreneurship-programme/faqs";
export const TEF_SITE_URL = "https://www.tonyelumelufoundation.org";
