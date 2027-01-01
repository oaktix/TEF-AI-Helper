import { TEF_FAQ_URL } from "./policy";

/**
 * Eligibility checks (PRD section 3). Each check is asked on its own page.
 * Every question is asked positively, and `passAnswer` says which answer is
 * the eligible one. A founder must give the pass answer to every check.
 * Any other answer shows a warning with the reason and a link to TEF's rules.
 *
 * Do not phrase a question with "never" or "not": negatives are easy to misread.
 * Ids are versioned (`_v2`) so answers saved under the old wording are ignored.
 */
export interface EligibilityRule {
  id: string;
  question: string;
  /** The answer that keeps the founder eligible. */
  passAnswer: "yes" | "no";
  /** Short reason shown when the founder gives the other answer. */
  failReason: string;
}

export const ELIGIBILITY_RULES: EligibilityRule[] = [
  {
    id: "age_v2",
    question: "Are you 18 years old or older?",
    passAnswer: "yes",
    failReason: "TEF accepts applicants aged 18 or over.",
  },
  {
    id: "citizen_v2",
    question: "Are you an African citizen or a legal resident of an African country?",
    passAnswer: "yes",
    failReason: "TEF accepts African citizens or legal residents.",
  },
  {
    id: "africa_business_v2",
    question: "Is your business based in Africa?",
    passAnswer: "yes",
    failReason: "The business must be based in Africa.",
  },
  {
    id: "for_profit_v2",
    question: "Is your business for profit?",
    passAnswer: "yes",
    failReason: "The programme is for for-profit businesses.",
  },
  {
    id: "age_of_business_v2",
    question: "Is your business at idea stage, or no more than 5 years old?",
    passAnswer: "yes",
    failReason: "The business must be an idea or no more than 5 years old.",
  },
  {
    id: "prior_tef_v2",
    question: "Have you benefited from a TEF programme before?",
    passAnswer: "no",
    failReason:
      "Founders who have already benefited from a TEF programme are not eligible. If you have not, go back and answer No.",
  },
  {
    id: "excluded_type_v2",
    question:
      "Is your organisation an NGO, faith-based organisation, research institution, government contractor or value-adding trading company?",
    passAnswer: "no",
    failReason:
      "NGOs, faith-based organisations, research institutions, government contractors and value-adding trading companies are not eligible.",
  },
];

export const ELIGIBILITY_SOURCE_URL = TEF_FAQ_URL;

/** True when the answer keeps the founder eligible for this rule. */
export function passes(rule: EligibilityRule, answer: "yes" | "no" | undefined): boolean {
  return answer === rule.passAnswer;
}
