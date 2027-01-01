# TEF Application Helper: Build Progress

Source of truth: `../PRD TEF Application Helper.md` (v1.1).
Tick a box only when the step is done and checked. Blockers are written under the step.

Legend: [x] done · [ ] not started · [~] in progress · [!] blocked

## Decisions taken (from owner)
- Audience: public web. Deploy to Vercel.
- Brand colours: taken from tonyelumelufoundation.org (red `#FE0000`, ink `#282828`, white).
- API key: placeholder `ANTHROPIC_API_KEY=` in `.env.example`. Owner adds the real key to `.env.local`.
- Drafting rules: PRD sections 8 to 10 only. No separate guide file.
- Footer: "Built by Qudus Oyedeji, TEF Alumni 2025." Donation embeds appear on the Download page.
- Scope: all of the PRD. Recommended animation level, with reduced motion for low-end devices and `prefers-reduced-motion`.
- Pricing: not verified (owner waived).

## Steps

- [x] **Step 0:** Scaffold Next.js 16 (App Router, TypeScript, Tailwind, ESLint, `src/`) in `tef-app/`. Installed gsap, lenis, zod, idb, docx, @react-pdf/renderer.
  - Note: the scaffold command timed out on its final step, but all files were created. Dependencies were installed separately and verified.
- [x] **Step 1:** TEF design tokens and base styles. Colours in `globals.css` `@theme`. Mulish font via next/font. Global layout with skip link, footer (PRD section 13 wording), Lenis (desktop fine-pointer only), reduced-motion and low-end (`.tef-lite`) handling.
  - Verified: `tsc --noEmit` passes, `next build` passes.
- [x] **Step 2:** Config files in `src/config/`: `questions.ts` (all 8 sections, 43 inputs, one per page), `tef-fields.ts` (all TEF fields from PRD section 7 with word limits and sources), `eligibility.ts` (7 checks), `sectors.ts`, `countries.ts` (54 African countries), `policy.ts` (limits, stock-phrase block list, opening shapes, disclaimer), `donations.ts`.
  - Verified: `tsc --noEmit` passes.
  - Stage and How you heard are founder choices (owner decision). Stage is now its own question on the business page. Dropdown wording should still match TEF's live form.
- [x] **Step 3:** On-device storage in `src/lib/store.ts` (IndexedDB via `idb`, saves every change in order, warning banner if storage is blocked or a save fails). "Clear my answers" dialog with confirmation in `src/components/ClearAnswersButton.tsx`.
  - Not yet checked in a real browser. Runtime test is planned in Step 13.
- [x] **Step 4:** Landing (`/`), with GSAP intro, Spotlight cards, Continue for returning founders. `/start` (disclaimer "I understand" and Anthropic data consent). `/start/check/[n]` (7 yes or no checks, failure warning with reason and TEF rules link).
  - The `/privacy` link is a placeholder until Step 12.
- [x] **Step 5:** One-question pages at `/q/[step]`: Back, Skip, "I don't know", "Keep this private" switch, autosave on every keystroke, inline validation, hidden conditional questions skipped (LGA outside Nigeria), "Did I get you right?" check with a single optional follow-up, "Continue anyway" error state when the check fails.
  - The "Did I get you right?" check needs `/api/understand` (Step 8). It will show the error state until a key is set.
- [x] **Step 6:** Review page at `/review`: every answer grouped by section, tap any line to fix it, status badges (Done, Skipped, Don't know, Open), empty state when nothing is answered.
- [x] **Step 7:** Calculations in `src/lib/calc.ts`: USD conversion with rate and date, break-even rounded up (warns when price is not above cost), "no revenue = 0". Shown in a "Your numbers" card on the review page.
- [x] **Step 8:** API routes `/api/understand` (answer restatement and spine), `/api/draft` (word limit with 2 shorten attempts, number and stock-phrase checks, then flags), `/api/check` (report only). Zod on input and output, retry once on bad shape, per-visitor rate limit, logs with token counts only. `.env.example` and `.env.local` placeholders added.
  - Live model calls tested with the owner's key (see Step 13 below).
- [x] **Step 9:** Drafts at `/drafts`. Code fields (copy, choice, stage, staff, USD, break-even) are filled at once. Written fields are drafted in batches of 3, each saved as it finishes. Draft cards show "What you said" beside "How to write it", word counter (red when over), flags, Copy, Edit, Simpler, Shorter, "That's not what I meant". Skeletons while writing, error state with Try again, empty states, and a "Retry failed drafts" button. Rebuilding never overwrites edited text.
  - Live drafting tested (see Step 13 below).
- [x] **Step 10:** Final check at `/final-check`. Code checks (word limit, numbers, stock words) always run. AI check (`/api/check`) is on demand, with an error state and retry.
- [x] **Step 11:** Download at `/download`. PDF (`@react-pdf/renderer`, DejaVu Sans embedded for ₦) and Word (`docx`), built on the device from one shared model. File name `TEF-2027-BusinessName-date`. Both tick boxes must be ticked before downloads or Copy all unlock. Private-dependent fields are left out and listed. Both donation embeds sit below the downloads.
  - The Buy Me a Malt and GoHeartMe links are the owner's supplied embed codes, which point to `@baalecruise`. Check these are the accounts you want to show.
- [x] **Step 12:** `/privacy` (PRD section 13), `/support` (FAQ, official TEF links), route error boundary, global error boundary, 404 page. Footer on every page.
  - Open: support contact email is not in the PRD. Add one before launch.
- [~] **Step 13:** Unit tests, 360px and slow-network checks, production build
  - [x] Unit tests: `npm test` runs `src/lib/rules.test.ts`, 14 tests, all pass. Covers word limits, number checks, stock phrases, break-even rounding and the warning case, USD conversion, "no revenue = 0", conditional LGA question, eligibility gate, file name, and private-answer exclusion.
  - [x] Type check (`tsc --noEmit`) and production build (`next build`) pass, 16 routes.
  - [x] Smoke test on `next start`: `/` and `/download` return 200. `/api/draft` with no key returns 503 `no_api_key`, as designed.
  - [ ] 360px layout check in a real browser: not done.
  - [ ] Slow-network check on a low-end Android: not done.
  - [x] Live model calls, run on `next start` with the owner's key: drafting returns a draft within the limit; an injected "ignore your rules" answer is not obeyed (follow-up only, no invented figures); the AI check flags an unsupported jobs and revenue claim and a contradiction with the 2 staff in the facts. One issue found and fixed: the first draft added invented details (farm plots, flock sizes). The prompt now requires every sentence to trace to a fact. Retest: the draft stayed within the facts and its flags named real gaps.
  - [ ] PDF and Word opened on an Android phone: not done.
  - Dependency note: `npm audit --omit=dev` reports 0 vulnerabilities. The dev-only test runner (vitest) has 2 critical and 1 moderate advisories in its own tooling. Fixing them needs a breaking upgrade (vitest 5), so it is deferred.
### Fix: eligibility wording (reported by owner)
- Bug: two checks were negative ("Have you never benefited...", "Is your organisation NOT an NGO...") but every check treated Yes as a pass. A founder who answered No to "never benefited" was marked ineligible.
- Fix: every check now states its own pass answer (passAnswer), all questions are positive, and the two changed checks use new ids (_v2) so old saved answers are ignored.
- Regression tests added (20 unit tests, all passing).
### Change: text alongside numbers (owner request)
- Number fields now accept free text, for example "4,500 naira a bag" or "about 120 farmers". The text is kept as typed.
- Calculations read the first number in the text (price, cost, spending, exchange rate, USD). Text with no number gives the usual warning, not a silent zero. "Not yet" still counts as 0.
- 25 unit tests pass.

### Fixes: wrong-shape draft, false 'interrupted' error, answers clearing (owner report)
- Wrong shape: model output is now tidied before validation (lists sent as text, over-long flags, extra items are trimmed, not rejected). Output cap raised to 2000 tokens. Schema mismatches log the failing field names only. Live test: competitors, wow and problem drafts all return valid results.
- Interrupted error: the drafts page flagged any draft in 'loading' state, including single retries, Shorter and Simpler. It now flags only drafts with no request open in this session, so a reload still shows interrupted drafts correctly.
- Answers clearing: storage is read before any write. Changes made before the read are queued. If storage cannot be read, the app runs in memory and never writes, so saved answers cannot be overwritten. Only 'Clear my answers' deletes data.
- 27 unit tests pass.

### Fix: PDF download failed (owner report)
- Cause: the 'Not answered' line used italic text. Only regular and bold DejaVu are embedded, and the renderer throws on any unregistered style. Any download with an unanswered field failed.
- Fix: removed the italic style.
- Verified: the real PDF builder now produces a file (34 KB, 35 fields, with unanswered fields and a naira sign). Not yet opened on an Android phone.

- [~] **Step 14:** PRD section 14 acceptance tests, recorded as pass or open
  - PASS (code-level, from unit tests): "every draft within its limit by the app's own counter" (word check and shortening run in code). "A profile with no revenue gives 0" (`lifetime_revenue` test). "A fact marked private appears in no answer" (export exclusion test; private facts are never sent to the model).
  - PASS (live, one run): an injected "ignore your rules" answer changed nothing. A stated target as achievement: OPEN, not yet tested.

  - PARTIAL (live, one run): the problem draft covers who, where, how and consequence. Owner review still needed.
  - OPEN: "Answers survive closing the browser, and 'Clear my answers' removes them" (IndexedDB written, not yet tested in a browser).
  - OPEN: "Full flow works on a low-end Android phone on a slow connection" (not tested).
  - OPEN: "Owner reviews drafts for 5 sample businesses and approves the voice" (owner task; needs example answers).
  - OPEN: "Two founders in the same trade get clearly different wording" (needs live model test).
  - OPEN: "PDF and Word open on Android and match the answers on screen" (not tested).

## Blockers and open items
- Real `ANTHROPIC_API_KEY` not yet supplied. Drafting will show an error state until it is added to `.env.local`.
- Owner-approved example answers: PRD section 10 says to add 5 to 10 examples. Not yet supplied. Acceptance test "owner approves the voice" stays open.
- Owner to confirm: domain name and launch date (PRD section 16).
