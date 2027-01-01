/** TEF sector options, in the order printed on the form (PRD section 7). */
export const SECTORS = [
  "Agribusiness",
  "Agriculture",
  "Construction & Real Estate",
  "Education & Training",
  "Energy & Utilities",
  "Fashion & Textiles",
  "Financial Services",
  "Green Economy",
  "Healthcare & Wellness",
  "Information & Communication Technology",
  "Manufacturing",
  "Media & Entertainment",
  "Mining & Natural Resources",
  "Professional Services",
  "Retail & Consumer Goods",
  "Tourism & Hospitality",
  "Transport & Logistics",
  "Other",
] as const;

/** TEF "Rural or urban" choice. */
export const SETTINGS = ["Rural", "Urban"] as const;

/** Stage suggestions. The app derives one from answers; the founder confirms it. */
export const STAGES = [
  "Idea stage",
  "Pre-revenue",
  "Early revenue",
  "Growing",
] as const;

/** "How you heard about the programme". Owner to check these match TEF's dropdown. */
export const HEARD_OPTIONS = [
  "TEF website",
  "Social media",
  "Friend or family",
  "Former participant",
  "Email or newsletter",
  "Radio or TV",
  "Other",
] as const;
