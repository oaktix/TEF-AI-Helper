import { TEF_FAQ_URL } from "./policy";

/**
 * Eligibility checks (PRD section 3). Each check is asked on its own page.
 * A founder must answer "yes" to every check to continue. Any "no" shows a
 * warning with the reason and a link to TEF's rules.
 */
export interface EligibilityRule {
  id: string;
  question: string;
  /** Short reason shown when the answer is "no". */
  failReason: string;
}

export const ELIGIBILITY_RULES: EligibilityRule[] = [
  {
    id: "age",
    question: "Are you 18 years old or older?",
    failReason: "TEF accepts applicants aged 18 or over.",
  },
  {
    id: "citizen",
    question: "Are you an African citizen or a legal resident of an African country?",
    failReason: "TEF accepts African citizens or legal residents.",
  },
  {
    id: "africa_business",
    question: "Is your business based in Africa?",
    failReason: "The business must be based in Africa.",
  },
  {
    id: "for_profit",
    question: "Is your business for profit?",
    failReason: "The programme is for for-profit businesses.",
  },
  {
    id: "age_of_business",
    question: "Is your business at idea stage, or no more than 5 years old?",
    failReason: "The business must be an idea or no more than 5 years old.",
  },
  {
    id: "no_prior_tef",
    question: "Have you never benefited from a TEF programme before?",
    failReason: "Founders who have already benefited from a TEF programme are not eligible.",
  },
  {
    id: "not_excluded_type",
    question:
      "Is your organisation NOT an NGO, faith-based organisation, research institution, government contractor or value-adding trading company?",
    failReason:
      "NGOs, faith-based organisations, research institutions, government contractors and value-adding trading companies are not eligible.",
  },
];

export const ELIGIBILITY_SOURCE_URL = TEF_FAQ_URL;
