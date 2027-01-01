import type { SectionInfo } from "./types";

/** Eight sections from PRD section 5, in the order the founder sees them. */
export const SECTIONS: SectionInfo[] = [
  {
    id: "business",
    title: "Your business",
    intro: "The basics. These answers go onto the form as typed.",
  },
  {
    id: "about",
    title: "About you",
    intro: "Your story, in your own words. Pidgin and short answers are fine.",
  },
  {
    id: "problem",
    title: "The problem",
    intro: "Who is affected, and what it costs them. Be specific.",
  },
  {
    id: "offer",
    title: "What you offer",
    intro: "How you help people today, and what is still a plan.",
  },
  {
    id: "customers",
    title: "Customers",
    intro: "Who pays you, and how you reach them.",
  },
  {
    id: "money",
    title: "Money",
    intro: "Rough numbers in your local currency. Write 0 if none. Never guess.",
  },
  {
    id: "people",
    title: "People and impact",
    intro: "Who works with you, and who benefits.",
  },
  {
    id: "next",
    title: "Next steps",
    intro: "What you have done, what you will do, and what you need.",
  },
];

export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
