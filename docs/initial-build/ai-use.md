# AI-use statement (DRAFT for Appendix B)

**This is a draft written by the AI that did the implementation.** The team must read it, correct it and add what its members did. Nothing here claims that any team member reviewed or tested anything unless the team adds that. The only verification recorded as done is verification the AI ran itself (listed below).

## 1. What the AI was asked to produce
One prompt (preserved in `docs/prompt-history.md`) asked an AI coding assistant (Claude Code, model Claude Sonnet 5.5) to read three team documents and then build and document, in one run:
* a working React/TypeScript prototype of US1, US13 and US10 on shared mock data, with three simulated roles and a demo-control panel;
* automated tests (Vitest, Playwright) and real screenshots;
* the §7 documentation: prototype overview, prompt history, forward audit, backward audit, traceability matrix, assumptions and limitations, this AI-use draft, and a demo guide.

## 2. What the AI did (implementation work)
* Read the M3 handout, the M2 report and the M2 Mermaid source (all extracted from the files in `~/Downloads`).
* Wrote all application code, fixtures, tests, screenshots spec, README and the documents in `docs/`.
* Installed Node.js on the machine via Homebrew, because it was missing, and installed the npm dependencies.
* Ran the tests, the type checker and the build; fixed the failures described below.

**Not done by the AI:** it did not interview anyone, did not have the M1 document, interview transcripts or case documents, and did not confer with the team. Every evidence mapping is checked against M2's text only.

## 3. What was accepted from the source material
Entity and field names from the M2 ERD and dictionary; the §6(c) interface fields and §6(d) failure table (including reference matching, 120 s expiry, late/duplicate/superseded handling); constraints C2 and C3 (safety gaps are never cleared by payment); the "never default unknown payment to paid" rule; the 18 criteria as written in M2 (with the wording conflict recorded); proposed values A2 (120 s) and A3 (15 min), kept and labelled as proposals.

## 4. What was rejected, revised or corrected, and why
| Decision | Why |
|---|---|
| **Did not invent US1/US10 AC1–AC3** | Not in the supplied M2; recorded as *pending source verification*, rated Missing |
| **shadcn/ui not installed**; components hand-written in a similar style | Avoids CLI/network setup; deviates from "shadcn where appropriate" |
| **Clock paused by default** | A live 120 s countdown would expire a seeded review during a recording |
| **No payment gateway, no card fields, no refund completion** | Task and OQ-15; no policy exists |
| **Removed** the offline "simulation note" that told a disconnected phone about a newer version | The AI's own audit found it contradicted "do not pretend verification occurred" |
| **Added** a guard so a date-of-birth correction cannot silently remove guardian-consent rules | Found while preparing the audit; the tool-introduced rule is flagged as an unapproved addition (B-32) |
| **Fixed** a real horizontal-overflow bug on 390 px screens | Found by the Playwright check |
| **Fixed** a drawer that re-focused itself on every render | Found while debugging the Playwright run |
| Rated US1-AC11 and US10-AC7 **Partly Met** rather than Met | M2 wording conflict; the system can see acknowledgement but not delivery |
| Kept unapproved additions (check-in record, review history, snapshot storage, medical note…) | Needed for the demonstration. Each is listed with a decision in the backward audit §9–10 |

## 5. How retained functionality was checked (by the AI, actual results)
* `npx tsc --noEmit`: no errors. `npm run build`: success.
* **Vitest: 1 file, 32 tests, 32 passed.** Covers US1-AC4 to AC12, US13-AC1 to AC5, US10-AC4 to AC7, role/projection visibility, readiness recalculation, booking status updates, manifest versioning, late acknowledgement, clock behaviour, reset, offline queueing and the DOB guard.
* **Playwright: 7 tests, 7 passed** (6 end-to-end scenario tests including the 28-step connected scenario and a 390 px overflow/no-payment-text check, and the screenshot capture).
* **16 screenshots** captured from the running app (`docs/screenshots/`) at 1440×1000 and 390×844; the AI looked at five of the final images (06, 07, 10, 14, 15; 07, 10 and 15 from an earlier capture run) and at earlier scratch screenshots of the overview, roster, drawer and mobile manifest.
* Failures along the way (all recorded in `docs/prompt-history.md`, "Development notes") were test mistakes, one fixed UI bug, one fixed accessibility bug.

## 6. What remains unverified
* **Any human review.** No team member has, to the AI's knowledge, reviewed the code, the audits, or the traceability. Team review is still required.
* The M1 criteria (AC1–AC3 of US1 and US10) and any M1 evidence wording.
* Evidence mappings against the interview transcripts and case documents (not supplied).
* Browsers other than headless Chromium; real phones; screen readers; keyboard-only full pass; a measured WCAG contrast audit.
* The `waiver_outdated` rule (no fixture or test).
* The AI inspected only five of the 16 final screenshots (06, 07, 10, 14, 15). The rest were generated but not individually inspected, and all 16 were regenerated after the last code change.
* That the "manual inspection" in US10-AC6 was done by a person.

## 7. Team contributions (to be completed by the team)
Per M2 Appendix C: Abrar (domain and sequence model), Jaybe (M1 updates, requirements, traceability), Jazmine (ERD, data dictionary), Katherine (workflow). **The contribution of each member to this prototype is not recorded here and must be written by the team.** The AI will not state who did what.
