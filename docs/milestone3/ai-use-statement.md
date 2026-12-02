# AI-use statement (DRAFT: requires team review)

*Prepared by the AI tool itself. No team member has reviewed or edited it. It records what the AI did and what the AI's own checks showed. It makes **no claim about any human contribution**; the team must add its own contribution lines and correct anything it disagrees with before submission.*

**Tool:** Claude Code (model Claude Sonnet 5.5), one terminal session on 2026-12-01.

## What the AI was asked to build
A clickable prototype of three Blue Ridge Adventure Tours user stories (US1, US10, US13) on one deterministic dataset, with automated tests, real screenshots and an audit (Prompt 1). It was later asked (Prompt 3) to apply a **revised US13**, add payment-status correction history, re-verify US1 and US10, and produce the Section 7 audit. Full prompt text: `prompt-history.md`.

## What the AI implemented
A React and TypeScript web application with a pure business-rule engine, a browser-storage persistence layer, three personas (Keisha Williams, Maya Chen, Jake Morrison), seven screens, a demonstration-control panel, 39 unit/acceptance tests and 11 browser tests, and documentation. Components were hand-written (the shadcn/ui library named in the prompt was not installed).

## What the original version misunderstood about payment visibility
The first build followed an earlier wording of US13-AC4 and displayed **"Refund Pending" at the check-in desk** in five places: a badge, a filter chip, a drawer note ("no refund can be marked complete here"), a guidance sentence, and a desk-visible internal note. It also offered `refund_pending` as a status staff could choose, and it overwrote the stored status through a single "confirm status" form with no record of who changed what. The guide-facing manifest was correct throughout.

## What was corrected in the revised US13
* One function now maps the **stored** status to the **check-in display**; the check-in view no longer carries the stored value, so a screen cannot show it by accident. Refund pending reads Paid in Full, with the same styling and guidance as an ordinary paid booking, and the stored value is preserved.
* The refund chip, drawer note and desk-visible refund text were removed. The refund detail moved to a field (`office_exception_note`) that no screen renders.
* Unknown, invoiced, balance and paid displays were re-verified; `refunded` and `credited` (not in the revised mapping) now display as Payment Status Unknown.
* A **correction form** and a **history record** (previous status, new status, staff identity, simulation-clock time) were added. Cancelled, refused, no-change and unauthorised attempts write nothing; history survives reload and is cleared by Reset.
* Payment corrections were tested to leave participant readiness and the manifest untouched.

## Additions accepted, revised or rejected
Judgements below are the AI's recommendations for the team to confirm; they are not team decisions. The full analysis is Section 7.6 and `backward-audit.md`.

| Addition | Origin | Recommended |
|---|---|---|
| Role switcher, simulation clock, reset, scenario controls | Prompt 1 | Accept for prototype only |
| Search, filter chips, five count tiles, extra notifications | Prompt 1 | Accept as supporting usability |
| Check in group and `checked_in_at` | Implementation | Revise (propose extension or remove) |
| Persisted review history | Implementation | Revise (contradicts the dictionary) |
| Stored manifest content and offline cache | Implementation | Revise (propose extension) |
| Medical note field | Implementation | Revise (open question) |
| Unknown payment blocks boarding | Implementation | Revise after OQ-15 |
| Date-of-birth change guard | Implementation | Accept with a team ruling |
| Payment correction history screen and `PaymentCorrection` structure | Revision | Accept the record, revise the screen |
| Hidden `office_exception_note` | Revision | Fixture only |
| History masking and identical-refusal rule | Revision | Accept; validate with Tom |
| Payment corrections never create a manifest version | Revision | Accept; confirm |

No addition was rejected outright by the AI; removals made were the first build's refund chip, drawer note and desk-visible refund text, and (earlier) an offline-screen note that leaked server knowledge to an offline phone.

## How the implementation was checked (AI-run, actual results)
* `npx tsc --noEmit`: no errors. `npm run build`: succeeded.
* `npx vitest run`: 47 of 47 tests passed, including tests per US13 criterion (numbered as the team's final US13: criterion 5 correction history, criterion 6 payment status unknown), a regression test that payment corrections create no manifest version, and the existing US1 and US10 criteria tests.
* `npx playwright test`: 11 of 11 passed, including a test that reads the rendered page text and HTML for a refund-pending booking and finds no "refund", and a test that a correction survives a full page reload.
* The final set is 8 screenshots. The AI looked at 4 of them (figures 4, 6, 7 and 8). Figures 1, 2, 3 and 5 came from the same script run and were **not individually inspected**. Earlier versions of figures 2, 4, 5 and 6 (then numbered differently) were inspected before regeneration, and that review found one defect (a correction wrongly zeroing the balance amount, since fixed).
* No linter is configured; none was run.

## Checks that remain unverified
* **No human has reviewed** the prototype, the audit or the rating of any criterion. Every rating is the AI's.
* Other browsers, real phones, screen readers and a formal accessibility audit were not tried.
* The revised refund-pending presentation was **not validated with Tom**; **OQ-15** is unanswered; the **Milestone 1 document and interview transcripts** were not read. The criteria were taken from Section 4 of the team's *rough draft*; if that wording changes, the ratings must be re-checked. US10 criterion 4 ("before the departure leaves") was initially left as a gap and was then implemented using the departure's scheduled start; whether Maya wants an earlier warning is open.
* The waiver-outdated rule has no fixture or test.
* Evidence identifiers were checked only against the text of the Milestone 2 report.
* The office exception record and any refund workflow are not implemented, so nothing about them has been verified.

## Team contribution (to be completed by the team)
| Member | Contribution |
|---|---|
| Jaybe Penny | _to be completed_ |
| Abrar Sarwar | _to be completed_ |
| Katherine Marroquin | _to be completed_ |
| Jazmine Wells | _to be completed_ |
