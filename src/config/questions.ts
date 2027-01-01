import { AFRICAN_COUNTRIES } from "./countries";
import { HEARD_OPTIONS, SECTORS, SETTINGS, STAGES } from "./sectors";
import type { Question } from "./types";

/**
 * One question per page (PRD section 5). Each input has a unique fact key.
 * Fact keys feed the TEF form fields in tef-fields.ts.
 * Examples come from different trades so no single sector is assumed.
 */
export const QUESTIONS: Question[] = [
  // ---- Your business -------------------------------------------------------
  {
    id: "business_name",
    section: "business",
    title: "What is your business called?",
    example: "For example: Adaeze Cold Chain Ltd, or just the name on your sign.",
    inputs: [{ key: "business_name", label: "Business name", kind: "text", placeholder: "Business name" }],
  },
  {
    id: "sector",
    section: "business",
    title: "Which sector are you in?",
    example: "For example: a tailor picks Fashion & Textiles. A phone repair shop picks Retail & Consumer Goods.",
    inputs: [{ key: "sector", label: "Sector", kind: "choice", options: SECTORS }],
  },
  {
    id: "offer",
    section: "business",
    title: "What do you sell or do?",
    example: "For example: I dry and pack fish for market women in my town. Or: I teach maths to secondary students after school.",
    inputs: [{ key: "offer", label: "What you sell or do", kind: "long", placeholder: "Say it the way you would to a friend." }],
  },
  {
    id: "location_country",
    section: "business",
    title: "Which country and state?",
    example: "For example: Nigeria, Oyo State. Or: Kenya, Kiambu County.",
    inputs: [
      { key: "country", label: "Business country", kind: "choice", options: AFRICAN_COUNTRIES },
      { key: "state", label: "State, province, region or county", kind: "text", placeholder: "For example: Oyo" },
    ],
  },
  {
    id: "city",
    section: "business",
    title: "Which city or town?",
    example: "For example: Iseyin, or Nairobi.",
    inputs: [{ key: "city", label: "Business city or town", kind: "text", placeholder: "City or town" }],
  },
  {
    id: "lga",
    section: "business",
    title: "Which local government?",
    example: "For example: Iseyin Local Government Area. Only asked for Nigeria.",
    inputs: [
      {
        key: "lga",
        label: "Local government area",
        kind: "text",
        optional: true,
        showIf: { key: "country", equals: "Nigeria" },
        placeholder: "Local government area",
      },
    ],
  },
  {
    id: "address",
    section: "business",
    title: "What is the business address?",
    example: "For example: Shop 4, Market Road, near the mosque. You can write a landmark.",
    inputs: [{ key: "address", label: "Business address", kind: "text", placeholder: "Street, landmark" }],
  },
  {
    id: "setting",
    section: "business",
    title: "Is it rural or urban?",
    example: "Rural means a village or farming area. Urban means a town or city.",
    inputs: [{ key: "setting", label: "Rural or urban", kind: "choice", options: SETTINGS }],
  },
  {
    id: "stage",
    section: "business",
    title: "Which stage is your business at?",
    example: "Idea stage: not selling yet. Pre-revenue: set up but no sales yet. Early revenue: selling, still small. Growing: selling and hiring. Choose the one that fits you.",
    inputs: [{ key: "stage", label: "Current stage", kind: "choice", options: STAGES }],
  },
  {
    id: "reg_year",
    section: "business",
    title: "What year did you register it?",
    example: "Write the year, for example 2024. If you have not registered yet, choose Not yet.",
    inputs: [
      {
        key: "reg_year",
        label: "Year of registration",
        kind: "text",
        allowNotYet: true,
        placeholder: "For example: 2024",
      },
    ],
  },
  {
    id: "operational",
    section: "business",
    title: "Is it running now?",
    example: "Running means you are selling or delivering something this month.",
    inputs: [{ key: "operational", label: "Is the business operational?", kind: "choice", options: ["Yes", "No"] }],
  },

  // ---- About you -----------------------------------------------------------
  {
    id: "prior_work",
    section: "about",
    title: "What did you do before this?",
    example: "For example: I worked four years as a sales agent for a telecom company.",
    inputs: [{ key: "prior_work", label: "Before this", kind: "long" }],
  },
  {
    id: "origin",
    section: "about",
    title: "What did you see or go through that made you start?",
    example: "For example: I watched my neighbours lose their crops because there was no cold store nearby.",
    inputs: [{ key: "origin", label: "What made you start", kind: "long" }],
  },
  {
    id: "lead_story",
    section: "about",
    title: "Tell me about a time people followed your lead. What happened?",
    example: "For example: When the rains came late, I organised six traders to buy in bulk together. Four still do it.",
    inputs: [{ key: "lead_story", label: "A time people followed you", kind: "long" }],
  },

  // ---- The problem ---------------------------------------------------------
  {
    id: "affected",
    section: "problem",
    title: "Who is suffering from this?",
    example: "For example: Small-scale poultry farmers who buy feed once a month.",
    inputs: [{ key: "affected", label: "Who is affected", kind: "long" }],
  },
  {
    id: "struggle",
    section: "problem",
    title: "What do they go through?",
    example: "For example: They travel two hours to the nearest shop, and often the feed is out of stock.",
    inputs: [{ key: "struggle", label: "What they go through", kind: "long" }],
  },
  {
    id: "cost",
    section: "problem",
    title: "What does it cost them?",
    example: "For example: Lost sales, spoiled stock, or money spent on transport.",
    inputs: [{ key: "cost", label: "What it costs them", kind: "long" }],
  },
  {
    id: "evidence",
    section: "problem",
    title: "How do you know?",
    example: "For example: I asked 30 farmers at the market last month. Or: I lost stock three times myself.",
    inputs: [{ key: "evidence", label: "How you know", kind: "long" }],
  },

  // ---- What you offer ------------------------------------------------------
  {
    id: "how_help",
    section: "offer",
    title: "How do you help them?",
    example: "For example: I deliver weekly to their farm gate, with credit for two weeks.",
    inputs: [{ key: "how_help", label: "How you help them", kind: "long" }],
  },
  {
    id: "working_now",
    section: "offer",
    title: "What is working today, and what is only a plan?",
    example: "For example: Working: weekly deliveries. Plan: a second van by next year.",
    inputs: [{ key: "working_now", label: "Working today and plans", kind: "long" }],
  },
  {
    id: "hard_to_copy",
    section: "offer",
    title: "What can you do that others cannot copy quickly?",
    example: "For example: I already have the farmers' trust, and I know their payment dates.",
    inputs: [{ key: "hard_to_copy", label: "What is hard to copy", kind: "long" }],
  },

  // ---- Customers -----------------------------------------------------------
  {
    id: "payers",
    section: "customers",
    title: "Who pays you?",
    example: "For example: Individual farmers pay cash. Restaurants pay monthly by bank transfer.",
    inputs: [{ key: "payers", label: "Who pays you", kind: "long" }],
  },
  {
    id: "reach",
    section: "customers",
    title: "How many could you reach, and how do you know?",
    example: "For example: About 200 farmers within my local government. I counted them with the agric office list.",
    inputs: [{ key: "reach", label: "How many you could reach", kind: "long" }],
  },
  {
    id: "hear",
    section: "customers",
    title: "How do they hear about you?",
    example: "For example: Word of mouth at the market, and a WhatsApp group of buyers.",
    inputs: [{ key: "hear", label: "How customers hear about you", kind: "long" }],
  },
  {
    id: "competitors",
    section: "customers",
    title: "Name up to 3 others doing something similar",
    example: "Write one per line. For example: a supermarket chain, a local dealer, an online seller.",
    inputs: [{ key: "competitors", label: "Up to 3 others, one per line", kind: "long", optional: true }],
  },

  // ---- Money ---------------------------------------------------------------
  {
    id: "price",
    section: "money",
    title: "What do you charge?",
    example: "For example: 4,500 per bag of feed. Write the amount for one sale, in your local currency.",
    inputs: [{ key: "price", label: "Price per sale (local currency)", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" }],
  },
  {
    id: "unit_cost",
    section: "money",
    title: "What does one sale cost you?",
    example: "For example: The feed costs me 3,200 per bag, plus 300 for the fuel to deliver it.",
    inputs: [{ key: "unit_cost", label: "Cost of one sale (local currency)", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" }],
  },
  {
    id: "monthly_costs",
    section: "money",
    title: "What do you spend each month?",
    example: "For example: Rent, salaries, fuel, and phone credit, added up. Write 0 if nothing.",
    inputs: [{ key: "monthly_costs", label: "Monthly spending (local currency)", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" }],
  },
  {
    id: "invested",
    section: "money",
    title: "How much money has gone in?",
    example: "For example: My savings and a loan from my cousin, in total. Write 0 if none.",
    inputs: [{ key: "invested", label: "Total money put in (local currency)", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" }],
  },
  {
    id: "lifetime_revenue",
    section: "money",
    title: "How much has come in since you started?",
    example: "Total sales since you started, in local currency. Write 0 if you have no revenue yet.",
    inputs: [{ key: "lifetime_revenue", label: "Total money in since you started (local currency)", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" }],
  },
  {
    id: "fx",
    section: "money",
    title: "What exchange rate should we use?",
    example: "For example: 1 US dollar = 1,550 naira, on 1 January 2027. Check a bank or an app for today's rate.",
    inputs: [
      {
        key: "fx_rate",
        label: "1 US dollar equals how much of your currency?",
        kind: "number",
        hint: "Your local currency per 1 US dollar.",
        placeholder: "For example: 1550",
      },
      { key: "fx_date", label: "Date of this rate", kind: "text", placeholder: "For example: 1 January 2027" },
    ],
  },

  // ---- People and impact ---------------------------------------------------
  {
    id: "staff",
    section: "people",
    title: "How many people work with you?",
    example: "Count each group. Full time, part time and contract. Write 0 for any group with no one.",
    inputs: [
      { key: "staff_full", label: "Full-time employees", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" },
      { key: "staff_part", label: "Part-time employees", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" },
      { key: "staff_contract", label: "Contract workers", kind: "number", placeholder: "For example: 4500, or 4,500 naira a bag" },
    ],
  },
  {
    id: "earners",
    section: "people",
    title: "Who earns money because of your business?",
    example: "For example: Delivery riders, market women who resell my products, and my farm suppliers.",
    inputs: [{ key: "earners", label: "Who earns because of you", kind: "long" }],
  },
  {
    id: "life_better",
    section: "people",
    title: "Whose life is better, and how?",
    example: "For example: Farmers who now buy feed on credit and no longer sell their flock early.",
    inputs: [{ key: "life_better", label: "Whose life is better, and how", kind: "long" }],
  },
  {
    id: "jobs_planned",
    section: "people",
    title: "How many jobs could you add, and by when?",
    example: "For example: Two delivery jobs by mid 2028, if the second van is funded. Write 0 if none.",
    inputs: [{ key: "jobs_planned", label: "Jobs you could add, and by when", kind: "long" }],
  },

  // ---- Next steps ----------------------------------------------------------
  {
    id: "achieved",
    section: "next",
    title: "What have you achieved so far?",
    example: "For example: Opened the first cold store in May 2026. Served 40 customers in the first quarter.",
    inputs: [{ key: "achieved", label: "What you have achieved", kind: "long" }],
  },
  {
    id: "next_steps",
    section: "next",
    title: "What will you do next, and by when?",
    example: "For example: Buy a second van by March 2028. Open a depot in the next town by September 2028.",
    inputs: [{ key: "next_steps", label: "What you will do next, and by when", kind: "long" }],
  },
  {
    id: "use_5k",
    section: "next",
    title: "What would you use $5,000 for?",
    example: "For example: $2,000 for a van, $2,000 for stock, and $1,000 for training my two staff.",
    inputs: [{ key: "use_5k", label: "Use of the $5,000", kind: "long" }],
  },
  {
    id: "hope_tef",
    section: "next",
    title: "What do you hope TEF helps you do?",
    example: "For example: Reach farmers in three more towns, and train my team on record keeping.",
    inputs: [{ key: "hope_tef", label: "What you hope TEF helps with", kind: "long" }],
  },
  {
    id: "problems3",
    section: "next",
    title: "What are your 3 biggest problems?",
    example: "Write one per line. For example: Power cuts, late payments, and a shortage of drivers.",
    inputs: [{ key: "problems3", label: "Your 3 biggest problems, one per line", kind: "long" }],
  },
  {
    id: "learn",
    section: "next",
    title: "What do you want to learn?",
    example: "For example: How to price for growth, and how to keep simple accounts.",
    inputs: [{ key: "learn", label: "What you want to learn", kind: "long" }],
  },
  {
    id: "heard",
    section: "next",
    title: "How did you hear about the programme?",
    example: "Pick the closest answer.",
    inputs: [{ key: "heard", label: "How you heard about TEF", kind: "choice", options: HEARD_OPTIONS }],
  },
  {
    id: "mentor",
    section: "next",
    title: "Do you have a mentor? (optional)",
    example: "Leave both boxes empty if you do not have one. Your mentor's name and email go on the form.",
    inputs: [
      { key: "mentor_name", label: "Mentor name (up to 20 words)", kind: "text", optional: true },
      { key: "mentor_email", label: "Mentor email", kind: "text", optional: true, placeholder: "name@example.com" },
    ],
  },
];

/** Inputs that a founder can always skip (used by the Skip button and the review). */
export const OPTIONAL_KEYS = new Set(
  QUESTIONS.flatMap((q) => q.inputs.filter((i) => i.optional).map((i) => i.key)),
);

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
