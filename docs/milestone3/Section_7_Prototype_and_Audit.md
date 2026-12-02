# Section 7: Prototype and Audit

**Team 04, CIS 3300 Systems Analysis, Georgia State University, Fall 2026.** Blue Ridge Adventure Tours (BRAT) Operations prototype.
*Draft for team review. This report was prepared by the AI tool that built the prototype and has not been reviewed by any team member. Nothing in it should be read as human sign-off.*

Companion files in this folder: `forward-audit.md`, `backward-audit.md`, `prompt-history.md`, `prototype-traceability.md`, `screenshot-index.md`, `ai-use-statement.md`, `prototype-defense-script.md`.

---

## 7.1 Prototype purpose and scope

**What it demonstrates.** The prototype is a clickable web application that runs three of BRAT's user stories against one shared, deterministic set of fictional data, so that a change made in one story is visible in the others. It was built with an AI coding tool (Claude Code) from a written specification, then corrected against a revised US13 supplied by the team.

**Stories and why they were chosen.**

* **US1, Identify Missing Participant Information (objective O1)** is the central workflow. It is the check that decides whether each person on a departure is ready: named, with a verified waiver, guardian consent where required, and a usable emergency contact. It contains the richest rules and failure paths (review deadline, late responses, unreadable status), which is what an audit of an AI-built tool most needs to probe.
* **US10, Maintain Accurate Participant Manifests (objective O3)** carries the outcome of US1 to the lead guide. It was chosen because it tests *information boundaries*: the guide must receive names, contacts, medical flags and waiver status, but never payment or refund data (E18), and it adds versioning, acknowledgement and offline behaviour.
* **US13, Show Payment Status at Check-in (objective O7)** is the reservations desk's view of the same booking. It was chosen because it sits exactly on the boundary US10 protects, and because its requirement was **revised** during this milestone, which gives a real test of whether the tool can follow a changed requirement without leaking the old behaviour.

**Stakeholders who interact with the prototype** (as personas, not real accounts): Keisha Williams (Reservations Staff), Maya Chen (Operations Manager) and Jake Morrison (Lead Guide).

**How the stories connect.** Reservations staff prepare a departure: they resolve participant gaps (US1), then at check-in see each booking's payment display and record or correct payment (US13). Payment and participant readiness are *separate gates*; paying never marks an unsafe participant ready. The manifest sent to the lead guide (US10) is built only from participant and waiver facts, so a payment correction produces no new manifest version. Operations monitors whether the guide acknowledged the latest manifest.

**Outside prototype scope.** Real authentication and permissions; any payment provider, card handling or refund processing; the office exception record where refunds are handled (workflow W24); guide qualification, scheduling, equipment and vehicle checks; the go/no-go departure decision; real notification channels (SMS, e-mail, push); multi-user data sharing; and anything the team's final Milestone 3 package changes after this rough-draft Section 4.

---

## 7.2 Prototype access and screenshots

**Working link.** There is **no hosted preview**. None was created, and none is claimed.

**Local startup** (Node.js and npm; verified here on Node v26.14.0 only):

```
cd brat
npm install
npm run dev        # open http://localhost:5173/
```

Use *Prototype Demo Controls* (bottom-left) to switch role, advance the simulated clock, and *Reset demonstration data*. `docs/demo-guide.md` gives a step-by-step walk-through. Data is held in the browser's localStorage only.

**Screenshots** were captured from the running application by an automated browser script (`e2e/screenshots.spec.ts`), not drawn or mocked. Desktop 1440x1000, mobile 390x844. All data is fictional. Eight figures were chosen to cover the stories and the revised US13; the filenames carry the story and criterion IDs. US13 numbering follows the team's final US13 (criterion 5 correction history, criterion 6 payment status unknown). The full index is `screenshot-index.md`.


![Figure 1](screenshots/fig01_US1-AC4-AC7_participant-readiness.png)

**Figure 1.** Participant Readiness for D-4471: unnamed places, an emergency-contact conflict and an unreadable waiver status are listed as not ready (US1-AC4, AC6, AC7). Story and criterion: `US1-AC4-AC7`.


![Figure 2](screenshots/fig02_US1-AC9-AC10_review-timeout-late-response.png)

**Figure 2.** After the simulated 120-second deadline the review is expired; a late response is rejected and the participant stays unverified (US1-AC9, AC10). Story and criterion: `US1-AC9-AC10`.


![Figure 3](screenshots/fig03_US13-AC2_balance-owed.png)

**Figure 3.** A booking with a deposit recorded shows Balance Owed and is not cleared to board until payment is recorded (US13-AC2). Story and criterion: `US13-AC2`.


![Figure 4](screenshots/fig04_US13-AC4_refund-pending-fixture-shows-paid-in-full.png)

**Figure 4.** The refund-pending fixture shows Paid in Full with no refund badge, warning or note (US13-AC4). The stored status is evidenced separately in the screenshot index, not by this image. Story and criterion: `US13-AC4`.


![Figure 5](screenshots/fig05_US13-AC6_payment-status-unknown.png)

**Figure 5.** A blank payment status shows Payment Status Unknown with an instruction to confirm with the organiser (US13-AC6). Story and criterion: `US13-AC6`.


![Figure 6](screenshots/fig06_US13-AC5_payment-correction-history.png)

**Figure 6.** Payment status history after two saved corrections: previous status, new status, responsible staff member and time (US13-AC5). Story and criterion: `US13-AC5`.


![Figure 7](screenshots/fig07_US10-AC6_mobile-lead-guide-manifest.png)

**Figure 7.** The lead guide manifest at phone width: names, waiver labels, contacts and late changes, with no payment or refund data (US10-AC6). Story and criterion: `US10-AC6`.


![Figure 8](screenshots/fig08_US10-AC4_unacknowledged-manifest-version.png)

**Figure 8.** Manifest Monitoring after the 8:30 departure time passed: the latest manifest version is shown as not acknowledged ("Departure leaves 8:30 AM"), the Operations Manager has been notified, and an older version had been acknowledged (US10-AC4, AC5). Story and criterion: `US10-AC4`.


---

## 7.3 AI prompts used

Every prompt available to this report is listed in order. The complete text of each is in **Appendix A** and, with the same content, in `prompt-history.md`. They are not edited or summarised in place of the original.

| # | Kind | Content |
|---|---|---|
| 1 | Original application generation prompt | The full build specification: three stories, roles, screens, acceptance criteria, demo controls, tests, screenshots and docs (Appendix A.1) |
| 2 | Interaction prompt | "open it so i can see it" (Appendix A.2) |
| 3 | Functionality correction prompt | The revised authoritative US13, the payment display and correction-history requirements, regression checks and this audit (Appendix A.3) |

**Not available.** No design-refinement prompts exist; none were issued. Any prompts the team used elsewhere (for example to draft Milestone 1, 2 or the final stories, or in another tool) are **not in this session and must be supplied by the team**. They have not been reconstructed. The session was continued once after the model's context filled; the automatically generated continuation summary is not a user prompt and is not listed.

---

## 7.4 Forward audit

**Method.** All 25 acceptance criteria (US1 criteria 1-12, US10 criteria 1-7, US13 criteria 1-6) was compared with the running prototype and rated with exactly one status. Definitions: **Met**: the complete expected behaviour was implemented and verified through an actual test or observed interaction. **Partly Met**: some behaviour exists but one or more required conditions are incomplete or unverified. **Missing**: the required behaviour is absent. Criterion wording comes from Section 4 of the team's rough draft (`CIS3300_M3_Rough_Draft.pdf`); no criterion text was invented. Section 4 is a rough draft, so the ratings should be re-checked if its wording changes before submission. No rating rests on the source code alone. The detailed table with limitations is `forward-audit.md`.

### 7.4.1 Results by criterion


**US1: Identify Missing Participant Information**

| User Story | Acceptance Criterion | Expected Behavior | Observed Prototype Behavior | Status | Verification Evidence |
|---|---|---|---|---|---|
| US1 | AC1 | Given a booking with incomplete participant information, when staff review it, then the missing information is identified. | Each gap is named per participant: missing waiver, missing guardian consent, emergency contact on the same departure, missing emergency contact, missing date of birth, missing weight for rafting. Every issue carries a readable message and appears in the departure readiness list. | **Met** | [V: US1-AC1](../../src/domain/acceptance.test.ts#L36); [fig01](screenshots/fig01_US1-AC4-AC7_participant-readiness.png) |
| US1 | AC2 | Given a minor without valid parent or guardian consent, when readiness is checked, then the participant is identified as not ready. | Jordan Doyle (age 15) is shown as Minor, guardian consent Missing, Not ready. An organiser-only guardian record does not clear a minor; only a verified review that reports signed consent does. | **Met** | [V: US1-AC2](../../src/domain/acceptance.test.ts#L53); [V: US1-AC11 organiser-only](../../src/domain/acceptance.test.ts#L216); [fig01](screenshots/fig01_US1-AC4-AC7_participant-readiness.png) |
| US1 | AC3 | Given missing information is provided, when staff review the booking again, then its readiness status reflects the updated information. | Correcting a missing weight on a rafting participant removes the issue and moves the participant from Not ready to Ready; the departure's ready count rises by one. Correcting an emergency contact and a fresh review work the same way. | **Met** | [V: US1-AC3](../../src/domain/acceptance.test.ts#L62); [V: US1-AC6](../../src/domain/acceptance.test.ts#L109); [V: US1-AC11](../../src/domain/acceptance.test.ts#L184) |
| US1 | AC4 | Places held with no names: each unnamed place is listed as not ready and counted, not ignored. | BRAT-248817 holds 4 places with 2 named. 'Unnamed Place 1/2' appear as separate not-ready rows and are counted (D-4471: 14 places = 12 named + 2 unnamed). They are derived entries, not Participant records. Naming a place reduces the count; naming past places_held is rejected. | **Met** | [V: US1-AC4](../../src/domain/acceptance.test.ts#L77); [E: staff → guide → operations](../../e2e/scenario.spec.ts); [fig01](screenshots/fig01_US1-AC4-AC7_participant-readiness.png) |
| US1 | AC5 | Given a paper waiver that staff have seen at check-in but not yet entered in the system, when readiness is checked, then the participant is shown as waiver pending entry, not as ready and not as missing. | 'Record paper waiver received' creates a waiver in pending with a queued review. Row reads 'Paper received, pending review'. Receipt is not verification. Hana Kim is seeded in this state. | **Met** | [V: US1-AC5](../../src/domain/acceptance.test.ts#L94) |
| US1 | AC6 | An emergency contact who is also on the same departure: participant is not ready for emergency contact. | Dev Raman lists Priya Raman (also on D-4471): 'On this departure', not ready. Correcting the contact recalculates readiness to Ready. Invalid corrections are rejected. | **Met** | [V: US1-AC6](../../src/domain/acceptance.test.ts#L109); [fig01](screenshots/fig01_US1-AC4-AC7_participant-readiness.png) |
| US1 | AC7 | A waiver status that cannot be read: not ready, and the reason is stated. | Anika Raman's stored value 'N/A#err' parses to unreadable. The row says 'Unreadable'; the drawer states the raw value and that it is treated as not ready. | **Met** | [V: US1-AC7](../../src/domain/acceptance.test.ts#L124); [fig01](screenshots/fig01_US1-AC4-AC7_participant-readiness.png) |
| US1 | AC8 | An open review receives an empty or status-less submission: reviewer sees the rejection; check-in staff see 'unverified' on the next roster view. | Empty or status-less payloads are rejected with named errors; the waiver is set unverified and the roster shows Unverified. A corrected reply inside the window can still succeed. | **Met** | [V: US1-AC8](../../src/domain/acceptance.test.ts#L135); [E: staff → guide → operations](../../e2e/scenario.spec.ts) |
| US1 | AC9 | No usable response by the deadline (120 s, proposed): participant shown unverified; staff see it at the deadline or next view. | Deadline = request + 120 s on the simulation clock. At the deadline the waiver becomes unverified, the roster updates and a staff notification is raised. Boundary tested at 119 s and 120 s. | **Met** | [V: US1-AC9](../../src/domain/acceptance.test.ts#L157); [E: review timeout and late response](../../e2e/scenario.spec.ts); [fig02](screenshots/fig02_US1-AC9-AC10_review-timeout-late-response.png) |
| US1 | AC10 | Deadline passed, participant unverified, a response for that expired review arrives: participant stays unverified; late response rejected. | A response to an expired review is rejected ('Rejected: response is late') and the participant stays Unverified, including when the clock tick has not yet run. | **Met** | [V: US1-AC10](../../src/domain/acceptance.test.ts#L171); [E: review timeout and late response](../../e2e/scenario.spec.ts); [fig02](screenshots/fig02_US1-AC9-AC10_review-timeout-late-response.png) |
| US1 | AC11 | Given a review open for a participant, when a response that matches it reports the waiver as missing, incomplete, or required guardian consent as missing, then the gap is shown, the participant remains unverified, the reviewer is aware immediately, the check-in staff member sees the gap, and staff can request a fresh check after the gap is corrected. | Each case shows its own gap; the participant stays not ready; the reviewer gets an immediate result banner; a fresh review after correction can verify (tested for a minor). A reviewer cannot use not_required for a minor. | **Partly Met** | [V: US1-AC11](../../src/domain/acceptance.test.ts#L184); [V: US1-AC11 organiser-only](../../src/domain/acceptance.test.ts#L216) |
| US1 | AC12 | Staff open a waiver check but the review cannot be queued: participant shown unverified; failure shown immediately; fresh review offered. | One-shot demo 'queue failure' makes the next request fail: red error, participant Unverified with reason, button becomes 'Retry failed review', which queues normally. | **Met** | [V: US1-AC12](../../src/domain/acceptance.test.ts#L222); [E: queue failure then retry](../../e2e/scenario.spec.ts) |

**US10: Maintain Accurate Participant Manifests**

| User Story | Acceptance Criterion | Expected Behavior | Observed Prototype Behavior | Status | Verification Evidence |
|---|---|---|---|---|---|
| US10 | AC1 | Given a scheduled departure, when the guide reviews the participant manifest, then available participant information and outstanding requirements are identifiable. | The guide manifest lists each participant with name, waiver label (Verified complete, Pending review, Missing, Not verified, Incomplete, Status unreadable), guardian consent for minors, emergency contact and medical note, plus a count of unnamed places and the version. | **Met** | [V: US10-AC1](../../src/domain/acceptance.test.ts#L490); [fig07](screenshots/fig07_US10-AC6_mobile-lead-guide-manifest.png) |
| US10 | AC2 | Given participant information changes after a manifest is issued, when the change is recorded, then the updated information and whether the guide received it are identifiable. | A change after issue produces a new version whose 'late changes' list names the participant and the kind of change. Acknowledgement status shows whether the guide has received it: after a change, an earlier acknowledgement shows 'Older version acknowledged' until the new version is acknowledged. | **Met** | [V: US10-AC2](../../src/domain/acceptance.test.ts#L504); [V: manifest version changes](../../src/domain/acceptance.test.ts#L669); [fig07](screenshots/fig07_US10-AC6_mobile-lead-guide-manifest.png) |
| US10 | AC3 | Given that phone service is unavailable, when the guide needs previously provided essential departure information, then that information remains accessible. | While offline the guide's phone keeps the last version it received, labelled 'may not be current'. Changes made at base while the phone is offline do not alter it, and an acknowledgement is queued on the phone and not received by operations until the connection returns. | **Met** | [V: US10-AC3](../../src/domain/acceptance.test.ts#L519); [V: offline](../../src/domain/acceptance.test.ts#L651); [E: offline snapshot and queued acknowledgement](../../e2e/scenario.spec.ts) |
| US10 | AC4 | Given a new manifest version that the guide's phone has not acknowledged before the departure leaves, when that time passes, then the Operations Manager is told and the version is shown as not acknowledged. | The acknowledgement deadline is the departure's scheduled start (D-4471 leaves 8:30 AM, D-4478 9:15 AM, D-4485 10:00 AM). Before that time a version stays Awaiting / Older version acknowledged, even 15 minutes or 2 hours after issue. At the scheduled start, the latest unacknowledged version shows 'Not acknowledged' and one in-app notification goes to Maya, once per version (boundary tested at 08:29:59 and 08:30:00). An acknowledgement before the departure time produces no notification. A version issued after the scheduled start is unacknowledged immediately. Monitoring shows 'Departure leaves' instead of a timer. | **Met** | [V: US10-AC4](../../src/domain/acceptance.test.ts#L532); [V: US10-AC4 acknowledged in time](../../src/domain/acceptance.test.ts#L557); [V: US10-AC4 issued late](../../src/domain/acceptance.test.ts#L567); [E: staff → guide → operations](../../e2e/scenario.spec.ts); [fig08](screenshots/fig08_US10-AC4_unacknowledged-manifest-version.png) |
| US10 | AC5 | An acknowledgement naming an older version arrives: the latest version is still shown as not acknowledged. | With versions 1, 2, 3: a v2 acknowledgement when v3 is latest records v2 and leaves v3 unacknowledged; an acknowledgement not newer than the recorded one is ignored; only an acknowledgement of v3 clears v3. Seed D-4485 starts in this state. | **Met** | [V: US10-AC5](../../src/domain/acceptance.test.ts#L575); [V: US10-AC5 fixture](../../src/domain/acceptance.test.ts#L602); [fig08](screenshots/fig08_US10-AC4_unacknowledged-manifest-version.png) |
| US10 | AC6 | Any manifest version opened by the guide contains no payment status, pending refund or internal notes. | The guide data is a separate whitelist projection of six fields. Tests serialise every snapshot and the phone cache and assert none of the forbidden terms or values appear (now including the office exception note and the refund-pending booking). The rendered guide page at phone size is checked in the browser for payment, refund, balance, invoice, booking references and dollar amounts. | **Met** | [V: US10-AC6](../../src/domain/acceptance.test.ts#L610); [V: US13-AC4 guide manifest](../../src/domain/acceptance.test.ts#L371); [E: rendered refund check](../../e2e/us13.spec.ts); [fig07](screenshots/fig07_US10-AC6_mobile-lead-guide-manifest.png) |
| US10 | AC7 | A guide who was never given the latest version, and the departure leaves: this is visible afterwards as a recorded event. | 'Simulate departure event' records a handoff incident (latest vs acknowledged version) when the latest version is not acknowledged; it appears on Manifest Monitoring and as an ops notification. D-4466 is seeded with one. Departure status is not changed. | **Partly Met** | [V: US10-AC7](../../src/domain/acceptance.test.ts#L629); [fig08](screenshots/fig08_US10-AC4_unacknowledged-manifest-version.png) |

**US13: Show Payment Status at Check-in (revised)**

| User Story | Acceptance Criterion | Expected Behavior | Observed Prototype Behavior | Status | Verification Evidence |
|---|---|---|---|---|---|
| US13 | AC1 | A booking whose payment status is paid in full, opened at check-in: shows 'paid in full' and the group can be checked in with no payment step. | BRAT-260101 shows Paid in Full with no payment action; recording a balance payment is refused. The group can be checked in when its participants are ready. | **Met** | [V: US13-AC1](../../src/domain/acceptance.test.ts#L299); [E: rendered AC1/AC2/AC3/AC5](../../e2e/us13.spec.ts) |
| US13 | AC2 | Deposit recorded or balance due, opened at check-in: shows 'balance owed'; the group is not shown as cleared to board until staff record the payment. | Both stored values display Balance Owed. 'Not cleared to board' and a refused check-in until payment is recorded. Recording changes the stored status to paid_in_full. Payment alone never clears the participant gate. | **Met** | [V: US13-AC2](../../src/domain/acceptance.test.ts#L309); [V: US13-AC2 safety independence](../../src/domain/acceptance.test.ts#L326); [E: rendered AC1/AC2/AC3/AC5](../../e2e/us13.spec.ts); [fig03](screenshots/fig03_US13-AC2_balance-owed.png) |
| US13 | AC3 | A corporate booking whose payment status is invoiced: shows 'invoiced' and never 'paid in full' or 'balance owed' (E19). | BRAT-260188 shows Invoiced. No collection rule is applied; balance recording is refused. | **Met** | [V: US13-AC3](../../src/domain/acceptance.test.ts#L344); [E: rendered AC1/AC2/AC3/AC5](../../e2e/us13.spec.ts) |
| US13 | AC4 | Refund pending, opened at check-in: shows 'paid in full' with no refund indicator; the lead guide's manifest never shows payment status or refunds (E18). | BRAT-260230 (stored refund_pending) renders Paid in Full with the same badge class and the same guidance as BRAT-260101. No refund badge, warning, tooltip, filter, count, history entry or note appears anywhere in the rendered page or its HTML. The stored value is still refund_pending. The refund note is kept as office data (office_exception_note) that no screen renders. The guide manifest contains no payment or refund text. | **Met** | [V: US13-AC4 display](../../src/domain/acceptance.test.ts#L352); [V: US13-AC4 guide manifest](../../src/domain/acceptance.test.ts#L371); [V: US13-AC4 mapping](../../src/domain/acceptance.test.ts#L378); [E: rendered AC4 (page text and HTML)](../../e2e/us13.spec.ts); [fig04](screenshots/fig04_US13-AC4_refund-pending-fixture-shows-paid-in-full.png) |
| US13 | AC6 | Payment status blank or cannot be read, opened at check-in: shows 'payment status unknown', not 'paid in full'; staff told to confirm with the organiser; no payment provider assumed (OQ-15). | BRAT-260275 (blank) shows Payment Status Unknown with 'Confirm it with the organiser'. Tested for blank, whitespace, null, undefined, garbled and case-variant strings, and for an unreadable value on a real booking; none default to Paid in Full. No provider is referenced. | **Met** | [V: US13-AC6](../../src/domain/acceptance.test.ts#L389); [E: rendered AC1/AC2/AC3/AC5](../../e2e/us13.spec.ts); [fig05](screenshots/fig05_US13-AC6_payment-status-unknown.png) |
| US13 | AC5 | Staff correct a booking's payment status at check-in: when saved, the earlier status, the new status, who made the correction and when are kept (SI-4 answer 19). | A saved correction stores previous status, new status, the active staff member's name and id, and the simulation-clock timestamp. Several corrections accumulate and earlier ones are never changed. Cancelling, refused, no-change and unauthorised attempts write nothing. History survives reload and is cleared by Reset. Booking status, displayed status and boarding gate update immediately. | **Met** | [V: US13-AC5 saved correction](../../src/domain/acceptance.test.ts#L410); [V: US13-AC5 no record](../../src/domain/acceptance.test.ts#L440); [V: US13-AC5 hidden previous value](../../src/domain/acceptance.test.ts#L454); [E: rendered AC6 save/cancel/reload](../../e2e/us13.spec.ts); [fig06](screenshots/fig06_US13-AC5_payment-correction-history.png) |

### 7.4.2 Summary (calculated from the rows above)

| Story | Verified Criteria | Met | Partly Met | Missing | Pending Source Verification |
|---|---|---|---|---|---|
| US1 | 12 | 11 | 1 | 0 | 0 |
| US10 | 7 | 6 | 1 | 0 | 0 |
| US13 | 6 | 6 | 0 | 0 | 0 |
| **Total** | **25** | **23** | **2** | **0** | **0** |

* **US1**: eleven of twelve criteria are Met. **AC11** is Partly Met: the criterion says the participant "remains unverified", but the prototype shows the participant as not ready with the reviewer's specific gap and stores incomplete or missing, not unverified. The sources use two terms ("unverified", "uncleared"), so the team should settle one.
* **US10**: six of seven criteria are Met. **AC4** was a gap in the first revision (a fixed 15-minute window instead of "before the departure leaves") and has now been fixed: the acknowledgement deadline is the departure's scheduled start, and it is tested at 08:29:59 and 08:30:00. **AC7** is Partly Met because the system can observe *acknowledgement* but not *delivery*, so "never given the latest version" is approximated.
* **US13**: all six criteria are Met **as written**. That is a statement about behaviour, not about stakeholder agreement: the revised refund-pending presentation has not been confirmed with Tom, and the office exception record where refunds belong is not implemented.
* Criteria 1-3 of US1 and US10 were rated in this revision from the Section 4 text, with new tests (`US1-AC1` to `AC3`, `US10-AC1` to `AC3`) as evidence. No story is reported as fully compliant by this audit alone, and nothing here is human-reviewed.

### 7.4.3 Numbering and wording notes

* **US13** follows the final US13 in Section 4: criterion 5 is the payment correction history and criterion 6 is payment status unknown (the first build numbered them the other way round).
* **US10 criterion 4** reads "before the departure leaves". The draft's change log (M3-3) records that assumption A3 (15 minutes) was disproved after Jake (SI-3, answer 14) and Maya (SI-2, answer 19) said guides have no signal on the road and Maya wants an unacknowledged change shown plainly on the departure rather than a timer. The prototype originally still used the 15-minute window (rated Partly Met); it was changed to use the departure's scheduled start and is now rated Met. The draft also notes the criterion text still says "the guide's phone" and "when that time passes", which the team may want to tidy.
* **US1 criterion 5** says "waiver pending entry"; the prototype's label is "Paper received, pending review" with the same status (pending, not ready, not missing). Rated Met with the label noted.

### 7.4.4 Simulation limitations

Time is a simulated clock. The 120-second review window is a team proposal (A2), partly validated with Keisha (SI-4, answer 22) but not confirmed policy. The earlier 15-minute acknowledgement window (superseded A3) has been removed; the deadline is the departure's scheduled start. Roles are a demonstration switcher and the route guard is client-side only; it is not authorization. Connectivity is one flag, not a network. State lives in one browser; nothing is shared. No payment provider, card handling or refund processing exists or is assumed.

### 7.4.5 Verification runs (actual results)

Run on the delivered code on macOS with Node v26.14.0 and Playwright's Chromium headless shell:

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | No errors |
| Build | `npm run build` | Succeeded (one warning: a bundle chunk above 500 kB) |
| Unit and acceptance tests | `npx vitest run` | **1 file, 47 tests, 47 passed** |
| Browser tests | `npx playwright test` | **11 tests, 11 passed** (6 end-to-end scenarios, 4 US13 rendered-interface tests, 1 screenshot capture) |
| Lint | none | **No linter is configured in the project**; none was run. The TypeScript compiler is the only static check |

**Not verified:** other browsers or real phones; screen-reader behaviour or a formal accessibility audit; human review of any document here; the waiver-outdated rule (waiver version other than 4.2), which has logic but no fixture or test; the unreadable *non-blank* payment value as a stored fixture (it is tested by changing state, not by a fixture); and the evidence identifiers (E, D, SI numbers) beyond what the Milestone 2 text itself says.

---

## 7.5 Backward audit

**Method.** Every implemented screen and meaningful control was traced back to the requirement that supports it, the model element it touches, and a classification: **Required** (a source asks for it), **Supporting UI** (needed to make something required usable, specifics are the tool's), **Demo-only** (exists to demonstrate criteria), or **Unapproved addition** (nobody asked for it). The complete 94-row audit (`B-01` to `B-94`) and the table of unrequested additions are in `backward-audit.md`. A full audit was also done on the first build, and its identifiers are preserved.

**Totals across all 94 audited elements:** 30 Required, 36 Supporting UI, 9 Demo-only, 19 Unapproved additions. (Counted from the rows of `backward-audit.md`; one Demo-only row, B-71, describes an element that was *removed* from the code.) The classification of a row is a judgement, and several "Required" rows contain a smaller unrequested detail that is noted in the assumption column.

**Business-relevant elements (extract; the full table is in `backward-audit.md`)**

| Screen | Interface Element | Requirement / AC | Model Element | Classification | Assumption Introduced | Decision and Reason |
|---|---|---|---|---|---|---|
| All | Role switcher (demo panel) | No business requirement; demo utility | `AppState.role` | Demo-only | One prototype can simulate three roles without authentication | Retain for testing only; not an access-control design |
| All | Simulation clock and +120 s / +15 min / +2 h controls | Supports US1-AC9/AC10, US10-AC4 | `clock` (EXT) | Demo-only | Time failures reproducible without waiting | Retain for demonstration; not an employee capability |
| All | Notification bell (extra kinds beyond the unacknowledged-manifest alert) | US10-AC4 only | `notifications` (EXT) | Unapproved addition (the extra kinds) | Staff want pushed notices | Retain as demo support; only AC4 is required |
| Overview | Five count tiles with the tool's definitions | Loosely O1, O3 | derived | Supporting UI | "Readiness issues" = not ready + unnamed (excludes pending) | Retain; state definitions. There is **no** readiness percentage |
| Readiness | Search and filter chips | None (proposed usability) | none | Supporting UI | Staff scan long lists | Retain; not a business requirement |
| Readiness | Name this place (creates a Participant) | AC4 lists and counts only | `Participant` | Unapproved addition | Staff may create participants with only a name | Retain; flag in defense |
| Readiness | Date-of-birth change guard | C2, no manual safety override | `Waiver.waiver_status` | Unapproved addition (safety) | Changing a DOB must not drop guardian consent | Retain; needs team ruling |
| Waiver Review | Reviewer form with editable interface fields | AC8, AC10, AC11; section 6(c) | interface fields | Required | Fields editable on purpose to show mismatches | Retain |
| Waiver Review | Persisted review history and activity log | Prompt asked for "history or current details"; dictionary says history is not kept | `ReviewAttempt` (EXT) | Unapproved addition | History is kept, contradicting the dictionary | Retain or propose as extension |
| Reservations | Payment badge (Paid in Full, Balance Owed, Invoiced, Payment Status Unknown) | US13-AC1 to AC4 and AC6 | `Booking.payment_status` via one mapping | Required | Refund pending reads Paid in Full (unconfirmed with Tom); refunded/credited fall to Unknown | Retain; validate |
| Reservations | Payment filter chips (no refund chip) | None | derived | Supporting UI | Counts must not reveal a refund | Retain |
| Reservations | Record balance payment | US13-AC2; W6, W24 | `payment_status` to paid | Required | Staff record after outside confirmation | Retain |
| Reservations | Correct payment status form | US13-AC5 | `payment_status` (write) | Required (capability) | Any reservations staff, four statuses, no approval, no reason | Retain; approval is an open question |
| Reservations | Payment status history list | AC5 requires keeping, not displaying | `PaymentCorrection` (EXT, not in M2) | Unapproved addition | All reservations staff may read history, with refund masked | Retain; revise after access decision |
| Reservations | Unknown blocks boarding | AC6 says show and confirm, not block | derived | Unapproved addition | Unknown payment must stop check-in | Retain; revise after OQ-15 |
| Reservations | Check in group + `checked_in_at` | AC2 says "cleared to board" only | `Booking.checked_in_at` (EXT) | Unapproved addition | BRAT stores a check-in result | Retain for demo; propose or remove |
| Reservations | Internal note; hidden `office_exception_note` | US10-AC6 (internal notes); brief | `internal_note`, `office_exception_note` (EXT) | Unapproved addition | Extra fields exist to prove exclusion / keep refund data off-screen | Retain as fixtures |
| Manifest | Whitelist guide projection (six fields) | US10-AC6, E18 | `ManifestSnapshot` (EXT) | Required | Guide data is a separate structure | Retain |
| Manifest | Medical note field | US10 story names medical notes; dictionary has no field | `Participant.medical_note` (EXT) | Unapproved addition | Free-text note | Retain; open question |
| Manifest | Stored manifest content and offline cache | Dictionary: "only the number is stored" | `manifestSnapshots`, `deviceCache` (EXT) | Unapproved addition | Overrides a stated model limit | Retain; propose extension |
| Monitoring | Acknowledgement deadline = scheduled departure start; tile "Departure has not left yet"; "Departure leaves" row | **US10-AC4** ("before the departure leaves") | `Departure.start_at`, `manifest_ack_version` | Required | The scheduled start is when the departure "leaves"; a version issued after it is already late; no earlier warning | Retain; confirm with Maya |
| Monitoring | Four ack states, recorded handoff incidents | US10-AC4, AC5, AC7 | `Departure.manifest_*`, `handoffIncidents` (EXT) | Required | Precedence rule: after the departure time "Not acknowledged" beats "Older acknowledged" | Retain |

---

## 7.6 AI-invented functionality

All of the following are present in the delivered application. None was added to satisfy the grading rubric. Each is classified by **origin**: *Prompt 1* means the original generation prompt asked for something of that kind (though not the BRAT business requirements); *Implementation* means the AI introduced it independently while building; *Revision* means the AI introduced it while applying Prompt 3.

### 1. Check in group and a stored check-in timestamp (origin: Implementation, from a one-word cue in Prompt 1)
1. **What the AI added:** a button that checks a booking in, a `checked_in_at` field, and a "Checked in" badge.
2. **Requested by BRAT?** No. US13-AC2 says only "not shown as cleared to board". Prompt 1 listed "Check-in information" as a table field but specified no action or stored result. The data model has no check-in field.
3. **Business assumption:** BRAT records a check-in result per booking, per group.
4. **Decision:** *Revise.* Keep for demonstrating the boarding gate; label it a proposed model extension or remove it.
5. **Why reasonable:** the gate cannot be shown without something to gate, but the team has no evidence BRAT wants this record.
6. **Stakeholder validation:** yes, Keisha Williams (does the desk record check-in per booking?).

### 2. Persisted review history and activity log (origin: Prompt 1 asked for "review history or current review details"; the persistence is Implementation)
1. **What the AI added:** every review attempt, with submission outcomes, is kept permanently.
2. **Requested by BRAT?** No. The data dictionary says review history is **not kept**.
3. **Assumption:** history is wanted and affordable to store; it contradicts a stated model decision.
4. **Decision:** *Revise.* Either propose history as a model extension or collapse to the current review.
5. **Why reasonable:** the failure paths (late, superseded, duplicate) are only demonstrable with history.
6. **Validation:** yes, the team (data model owner).

### 3. Payment correction history screen and the `PaymentCorrection` structure (origin: Revision)
1. **What the AI added:** AC5 requires the earlier status, new status, who and when to be *kept*. The AI also invented a persistent structure for it and a screen that lists it to every reservations user, newest first.
2. **Requested by BRAT?** The *record* is requested by the revised US13-AC5. The structure and the screen are not. The M2 model has no element for it (traceability: "none yet").
3. **Assumption:** any reservations staff member may read history; history belongs in its own entity; the desk-visible labels mask office-held statuses.
4. **Decision:** *Accept the record, revise the screen.* Propose the entity formally; decide who may read raw history.
5. **Why reasonable:** the record satisfies AC5; limiting display to the desk-safe labels avoids exposing a refund through history.
6. **Validation:** yes, Maya (who processes payments, who may read raw history) and Tom (refund visibility).

### 4. Hidden `office_exception_note` field (origin: Revision)
1. **What the AI added:** a booking field that holds refund detail but is rendered nowhere.
2. **Requested by BRAT?** No. The brief says refund information belongs with the office exception record, which is not built; this field is a stand-in.
3. **Assumption:** refund detail can sit on the booking until an exception module exists.
4. **Decision:** *Retain as a fixture only;* replace with the real exception record later.
5. **Why reasonable:** the first build leaked refund text through the desk-visible internal note; moving it was the least invasive fix.
6. **Validation:** yes, Maya (what an exception record contains).

### 5. Unknown payment status blocks boarding (origin: Implementation)
1. **What the AI added:** a booking with an unknown payment status cannot be checked in.
2. **Requested by BRAT?** No. US13-AC6 says to show "payment status unknown" and tell staff to confirm it; it does not say to block.
3. **Assumption:** an unconfirmed payment must stop boarding. This is payment policy, which OQ-15 says nobody has defined.
4. **Decision:** *Revise* after the policy is known.
5. **Why reasonable:** it is the conservative default and never defaults to paid; but it is still invented policy.
6. **Validation:** yes, Keisha and Maya.

### 6. Date-of-birth change safety guard (origin: Implementation)
1. **What the AI added:** if a correction turns a minor into an adult (or the reverse), earlier clearance is withdrawn and a fresh review is needed.
2. **Requested by BRAT?** No. It was added after the AI noticed that editing a date of birth could silently drop the guardian-consent requirement.
3. **Assumption:** a changed age invalidates a verified waiver.
4. **Decision:** *Accept* with a team ruling.
5. **Why reasonable:** it closes a real safety bypass; but it is a rule the business never stated.
6. **Validation:** yes, Dr Walsh / Keisha.

### 7. Medical note field (origin: Implementation; the story asks for the information)
1. **What the AI added:** a free-text `medical_note` on a participant.
2. **Requested by BRAT?** US10 names "medical notes", but the dictionary has no field for them.
3. **Assumption:** one free-text note is the right shape.
4. **Decision:** *Revise;* an open question for the model.
5. **Why reasonable:** the story cannot be shown without it, but the shape is a guess.
6. **Validation:** yes, Dr Walsh and Jake Morrison.

### 8. Search, filtering, count tiles and extra notification kinds (origin: Prompt 1)
1. **What the AI added:** search and filter chips, five summary counts with the tool's own definitions, and notifications beyond the single one US10-AC4 requires.
2. **Requested by BRAT?** No. Prompt 1 itself labelled search and filters "proposed usability features rather than explicit business requirements".
3. **Assumption:** staff scanning 60-80 people want narrowing tools and counts; unspecified definitions are acceptable.
4. **Decision:** *Accept* as supporting usability; state the definitions.
5. **Why reasonable:** low risk and clearly labelled, but they are not business requirements and have no baseline or target.
6. **Validation:** optional; confirm the definitions with Maya.

### 9. Role switcher, simulation clock, reset and scenario controls (origin: Prompt 1)
1. **What the AI added:** the *Prototype Demo Controls* panel.
2. **Requested by BRAT?** No; these are demonstration utilities, requested by Prompt 1 for testing and labelled as such.
3. **Assumption:** roles and time can be simulated; real permissions do not exist.
4. **Decision:** *Accept for the prototype only.*
5. **Why reasonable:** they make the timing and role criteria testable. They are not a design for production access control.
6. **Validation:** no, but Maya must define real permissions (E20).

**Candidates investigated and found absent.** A readiness *percentage*, export or download functions, and manually invented departure categories do **not** exist in the application and are not claimed.

**What the first build got wrong.** It showed "Refund Pending" to the desk in a badge, a filter chip, a drawer note, a guidance sentence and an internal note. That followed the earlier wording of US13-AC4; the revision removed all of it. The AI's own filter chip and drawer note were unrequested elaborations of the old criterion.

---

## 7.7 Limitations and open questions

**Confirmed requirements** (stated in the supplied sources): the desk must know "paid in full or owes a balance" (E18); the lead guide's manifest never shows payment status, pending refunds or internal notes (E18); corporate bookings are invoiced (E19); nobody knows who processes payments (E19, OQ-15). **Proposed design decisions** (not confirmed): everything in the list below, and the revised US13 text itself until the stakeholder checks are done.

| Open item | Status |
|---|---|
| **OQ-15**: who processes payments and refunds | Open. Ask Maya. No provider is assumed anywhere in the prototype |
| **Refund pending reads "Paid in Full" at the desk** (revised US13-AC4) | **Not validated.** Confirm with Tom. E18 records that Tom and Keisha disagreed about desk visibility of pending refunds. The prototype implements the revised text as written; it is not described as stakeholder policy |
| **Office exception record** (where a pending refund is handled) | **Not implemented.** Refund information is preserved on the booking but no refund or exception workflow was built, so that part of the requirement is unverified |
| **Does correction history need a new logical model element?** | Yes, as far as the supplied model shows. `PaymentCorrection` is a **proposed extension**, not part of Milestone 2 |
| **Which roles may inspect raw historical payment status** | Undecided. The prototype shows desk-safe labels to Reservations Staff only; no approval hierarchy was invented. A raw value (such as an earlier refund-pending) is stored but displayed nowhere |
| **Who may correct payment status** | The prototype allows only the Reservations Staff persona. Whether Maya may is unknown |
| **`refunded` and `credited`** | In the dictionary enumeration, absent from the revised mapping. They display as Payment Status Unknown; the team must decide |
| **SI-4 answer 19** (cited by US13 criterion 5) | Quoted in the rough draft (Keisha: "What I can't do is open a booking afterwards and see that it was touched at all"); the transcript itself was not read |
| **120-second review limit** (A2) | Team proposal, partly validated with Keisha (SI-4, answer 22); stays a proposal |
| **US10-AC4 timing** | Implemented as the departure's scheduled start (A3 reworded). No earlier warning exists; whether Maya wants one is open || **Simulated connectivity and roles** | Prototype-only; the route guard is client-side, not authorization |
| **Unknown payment blocks boarding** | AI-added policy (7.6, item 5) |
| **Payment corrections do not create a manifest version** | Implementation decision, documented and tested; not an approved rule |
| **Data held in the browser only** | No sharing, no backup, no concurrency |
| **Matching an emergency contact by name** | Free-text field; duplicate names could cause a false positive |

---

## 7.8 Conclusion

The prototype demonstrates, on one shared dataset, that participant readiness (US1), the guide manifest (US10) and the check-in payment display (US13) can be connected without letting payment override safety and without letting payment or refund data reach the lead guide. All 25 acceptance criteria were evaluated: 23 were rated Met and 2 Partly Met; none is Missing. The two Partly Met results are a wording difference (US1-AC11: the criterion says "unverified", the prototype shows not ready with the specific gap) and the system observing acknowledgement rather than delivery (US10-AC7). US10-AC4 was a genuine functional gap in the first revision and has been fixed. No rating has been reviewed by a human.

The revised US13 was applied: stored payment status is now separate from the check-in display, a refund-pending booking reads "Paid in Full" with no refund trace on any check-in screen (checked in the rendered page and its HTML), and corrections are recorded with the earlier status, new status, the responsible staff member and the time. The backward audit found 19 unapproved additions among 94 elements, including a check-in record the model does not contain, a persisted review history the dictionary says is not kept, an invented payment-correction entity and an unrequested policy that unknown payment blocks boarding. Before production development the team should validate with Tom that a refund-pending booking reads "paid in full" at the desk, ask Maya who processes payments and who may read raw payment history, decide whether `PaymentCorrection` and a check-in record belong in the model, ask Maya whether she wants an earlier warning than the departure start, and confirm the 120-second review window with stakeholders.

---

## Appendix A: Prompts (verbatim)

### A.1 Prompt 1, original application generation prompt

~~~~~markdown

# BRAT — Adventure Operations and Reservation Management System

## 1. Project overview

You are acting as a senior full-stack software engineer, systems analyst, product designer, UX researcher, and quality assurance engineer.

Build a visually exceptional, fully interactive, clickable web application prototype for Blue Ridge Adventure Tours (BRAT).

This project is being developed for:

- Institution: Georgia State University
- Course: CIS 3300 Systems Analysis
- Semester: Fall 2026
- Team: Team 04
- Deliverable: Milestone 3, Final Package and Recorded Defense
- Team members: Jaybe Penny, Abrar Sarwar, Katherine Marroquin, Jazmine Wells

The application must be based on the existing systems analysis conducted during Milestones 1 and 2.

Read and analyze the following supplied documents before beginning implementation:

- CIS3300_Milestone3_Final_Package.docx
- CIS3300_M2_Team04_BlueRidgeAdventureTours.pdf
- CIS3300_M2_Team04_mermaid_sources.pdf

Do not blindly generate a generic reservation management application. Understand the business problem, domain model, workflow, data dictionary, sequence diagrams, constraints, stakeholder responsibilities, and acceptance criteria.

The system must demonstrate how BRAT can improve departure readiness, identify missing participant information, manage payment visibility at check-in, and ensure guides receive accurate participant manifests.

This is an academic prototype, not a production deployment. However, the visual quality and interaction quality should resemble a polished commercial software product.

The prototype must be functional and suitable for a recorded demonstration.

---

# 2. Primary user stories

Implement three existing user stories from Milestone 2.

## Primary story: US1 — Identify Missing Participant Information

As a reservations staff member, I want to identify missing or unverified participant information before departure, so that I can follow up with customers and prevent delays.

Objective: O1.

This is the most important user story and must receive the most development attention.

## Secondary story: US10 — Maintain Accurate Participant Manifests

As a lead guide, I want the current manifest, with waiver status, medical notes and late changes, issued to me with a version number and a record that I received it, so that I never run a trip on an outdated list, even where there is no phone signal.

Objective: O3.

## Supporting story: US13 — Show Payment Status at Check-in

As a reservations staff member, I want to see each booking's payment status at check-in, so that I collect any balance before the group boards and do not promise a refund that has not been decided.

Objective: O7, proposed.

Evidence: E18, E19, D-01, D-12, SI-4 Q16.

All three stories must operate on the same shared mock data and demonstrate a connected business workflow.

Do not create three isolated applications.

---

# 3. Technology stack

Use the following preferred stack:

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui where appropriate
- Lucide React icons
- Framer Motion for subtle transitions
- React Router
- Zustand or another lightweight state management solution
- LocalStorage for prototype persistence
- Vitest for business logic tests
- Playwright for end-to-end verification where available

A production database, external authentication service, payment processor, or paid API is not required.

The prototype must run locally without external credentials.

Provide a clear README containing installation and execution instructions.

Prefer simple, reliable implementation decisions over unnecessary architectural complexity.

Use reusable components, strongly typed data structures, centralized business rules, and clean separation between presentation and state management.

Do not introduce backend infrastructure unless it is genuinely needed to demonstrate a documented requirement.

---

# 4. Visual identity and design philosophy

The application should feel like a premium enterprise operations platform built specifically for an outdoor adventure company.

The visual experience should combine:

- The cleanliness of Linear.
- The structured dashboards of Stripe.
- The thoughtful spacing of Notion.
- The outdoor visual identity of Patagonia and modern adventure travel brands.

Do not directly copy any company's interface.

Avoid generic AI-generated design patterns.

Do not use excessive gradients, oversized cards, glowing borders, unnecessarily rounded containers, emojis as navigation icons, or random illustrations.

Use a sophisticated, restrained, professional design.

## Color palette

- Primary forest green: #142E26
- Secondary evergreen: #34785B
- Light canvas: #F5F5EF
- Main surface: #FFFFFF
- Border: #E2E7E1
- Primary text: #18251F
- Secondary text: #66736B
- Warning amber: #D9A65B
- Error red: #BB4141
- Informational blue: #477AA8

Status colors should communicate actual business conditions, not serve as decoration.

## Typography

Use Manrope for headings and Inter for interface text, if available.

Create a strong visual hierarchy:

- Large but restrained page headings.
- Medium-weight section headings.
- Highly readable table text.
- Small muted metadata.
- Clear labels and supporting descriptions.

## Branding

Create a simple BRAT wordmark accompanied by a minimal mountain-inspired icon.

The logo should feel like a real adventure operations brand.

Display the name:

Blue Ridge Adventure Tours

Use BRAT Operations as the compact sidebar branding.

## General layout

Desktop-first application with a responsive mobile experience.

Use:

- Fixed left navigation sidebar.
- Top utility bar.
- Spacious central content area.
- Contextual right-side panels.
- Consistent status badges.
- Breadcrumb navigation.
- Accessible color contrast.
- Responsive tables.
- Meaningful empty states.
- Clear success and error notifications.

The lead guide interface must also be optimized for mobile phones because guides may access manifests outdoors.

Use subtle animations for drawer transitions, status changes, navigation, and successful acknowledgements.

Animations must not interfere with usability.

---

# 5. Application roles

Implement three simulated roles.

## Reservations Staff — Keisha Williams

Responsibilities:

- Reviewing participant information.
- Identifying missing waivers.
- Reviewing guardian consent.
- Checking emergency contacts.
- Identifying unnamed reservation places.
- Requesting waiver verification.
- Reviewing payment status.
- Recording payment outcomes.
- Following up on unresolved participant information.

## Operations Manager — Maya Chen

Responsibilities relevant to this prototype:

- Monitoring departure readiness.
- Viewing unresolved participant issues.
- Monitoring manifest acknowledgement.
- Identifying outdated manifest versions.
- Reviewing recorded handoff incidents.

## Lead Guide — Jake Morrison

Responsibilities:

- Viewing the current participant manifest.
- Reviewing relevant waiver information.
- Viewing emergency contact information.
- Viewing appropriate medical flags.
- Reviewing late participant changes.
- Acknowledging a specific manifest version.
- Accessing a previously issued manifest offline.

Create a clearly labeled demonstration role switcher.

The role switcher is a prototype testing utility, not a documented production authentication requirement.

Ensure that switching roles actually changes accessible information and available actions.

The Lead Guide must never receive payment statuses, pending refunds, or internal reservations notes.

---

# 6. Application navigation

Create the following main screens:

1. Operations Overview
2. Departures
3. Participant Readiness
4. Waiver Review
5. Reservations and Check-in
6. Participant Manifest
7. Manifest Monitoring

Navigation must be based on the selected role.

Do not add irrelevant modules such as marketing campaigns, payroll, employee recruitment, customer loyalty systems, accounting integrations, or AI chatbots.

All screens must support one or more of the three selected user stories.

---

# 7. Screen 1 — Operations Overview

Create a visually compelling dashboard that immediately communicates the condition of upcoming departures.

## Header

Display:

- Current simulated staff member.
- Current role.
- Current demonstration date.
- Greeting.
- Operational status summary.

## Summary metrics

Display derived values from the actual prototype state:

- Upcoming departures.
- Participants expected.
- Participants with readiness issues.
- Waivers pending review.
- Unacknowledged manifests.

Do not hardcode these metrics independently from the application data.

When an issue is resolved, the relevant counts must update.

## Upcoming departures

Create a professional departure table or structured list with:

- Departure reference.
- Activity name.
- Departure date.
- Departure time.
- Assigned lead guide.
- Expected participants.
- Participants ready.
- Participants requiring attention.
- Manifest status.

Provide meaningful status indicators.

Selecting a departure must open the actual departure detail page.

## Operational attention panel

Show unresolved issues such as:

- Missing guardian consent.
- Unnamed booking places.
- Unverified waivers.
- Unreadable waiver records.
- Invalid emergency contacts.
- Manifests awaiting acknowledgement.

Clicking an issue must navigate directly to the associated participant, booking, or departure.

Do not create decorative buttons with no functionality.

---

# 8. Screen 2 — Departure Detail

Create a detailed departure workspace.

Display:

- Activity name.
- Departure reference.
- Scheduled start and return times.
- Assigned lead guide.
- Expected participant count.
- Current readiness information.
- Manifest version.
- Manifest acknowledgement state.

Use tabs or another consistent navigation pattern for:

- Overview.
- Participant Readiness.
- Reservations.
- Manifest.

A departure can contain multiple bookings, and each booking can contain multiple participants.

Ensure these relationships match the Milestone 2 domain model and ERD.

Provide a visual readiness breakdown that differentiates:

- Ready participants.
- Participants with pending review.
- Participants not ready.
- Unnamed reservation places.

Do not imply that an overall departure is fully cleared merely because all three prototype stories pass. Other readiness checks, including guide qualifications and equipment availability, remain outside the implemented prototype scope.

Clearly distinguish prototype participant readiness from full operational authorization.

---

# 9. Screen 3 — Participant Readiness

This is the centerpiece of the application.

Invest the most effort in its visual clarity, functionality, and acceptance criteria.

Create a polished, information-dense participant management interface.

## Page header

Display:

Participant Readiness

Supporting description:

Review participant information and resolve outstanding requirements before departure.

Display the selected departure and its readiness summary.

## Readiness summary

Include:

- Total places held.
- Named participants.
- Ready participants.
- Participants pending review.
- Participants not ready.
- Unnamed places.

Use a segmented progress indicator or similarly restrained visualization.

## Participant roster

Create a searchable and filterable table containing:

- Participant name.
- Booking reference.
- Waiver status.
- Guardian consent status where applicable.
- Emergency contact status.
- Overall participant readiness.
- Outstanding issue.
- Available review action.

Unnamed places must appear as individual unresolved entries.

For example:

Unnamed Place 1

Unnamed Place 2

These cannot disappear from the participant count simply because the organizer has not provided their names.

## Filters

Allow staff to filter by:

- All participants.
- Ready.
- Pending.
- Not ready.
- Missing waiver.
- Missing guardian consent.
- Emergency contact issue.
- Unnamed places.
- Unverified review.

Search and filters are proposed usability features rather than explicit business requirements. Record them in the backward audit.

## Participant detail drawer

Selecting a participant should open a detailed side panel without navigating away from the roster.

Display:

- Participant identity.
- Booking reference.
- Relevant personal information defined in the data dictionary.
- Emergency contact.
- Waiver review state.
- Guardian consent state.
- Review history or current review details.
- Explicit readiness problems.

Provide applicable actions:

- Correct participant information.
- Record that a paper waiver has been received.
- Request waiver review.
- Submit corrected information.
- Retry failed review.

Actions must update the underlying application state.

Do not treat a paper waiver as verified simply because staff have physically received it.

Do not provide a manual override that bypasses safety-related participant requirements.

---

# 10. US1 acceptance criteria

Implement the following documented Milestone 2 acceptance criteria.

## US1-AC4 — Unnamed reservation places

Given places held for a party without names,

When readiness is checked,

Then each unnamed place is listed as not ready and counted, not ignored.

Implementation:

If a booking holds more places than the number of identified participants, generate individual unnamed-place entries in the readiness view.

These are derived representations, not automatically invented Participant database records.

## US1-AC5 — Paper waiver pending

Given a paper waiver that staff have seen at check-in but not yet entered into the system,

When readiness is checked,

Then the participant is shown as pending while the paper waiver undergoes review, not as ready and not as missing.

Implementation:

Provide an action to record receipt of a paper waiver and initiate the documented review workflow.

The participant remains uncleared until the appropriate verification is complete.

## US1-AC6 — Invalid emergency contact

Given an emergency contact who is also on the same departure,

When readiness is checked,

Then the participant is identified as not ready for emergency contact.

Implementation:

Use deterministic mock participant references to demonstrate this condition.

Allow authorized reservations staff to correct the emergency contact information.

Recalculate readiness after correction.

## US1-AC7 — Unreadable waiver status

Given a waiver status that cannot be read,

When readiness is checked,

Then the participant is identified as not ready and the reason is stated.

Implementation:

Display a clear reason rather than silently converting unavailable data into a successful status.

## US1-AC8 — Invalid review submission

Given an open waiver review for a participant,

When the submission arrives empty or missing a required status,

Then the reviewer sees the rejection at submission, and check-in staff see the participant as unverified on the next roster view.

Implementation:

Provide a waiver review form with explicit validation.

An incomplete response must not produce a verified waiver.

## US1-AC9 — Review timeout

Given a waiver review has been requested,

When no usable response is received within 120 seconds,

Then the participant is marked unverified and the check-in staff member sees the result.

Implementation:

Use a simulated 120-second review deadline.

Provide a demonstration clock control that advances time without requiring the presenter to wait two minutes.

The 120-second threshold is a proposed design assumption from Milestone 2, not a confirmed stakeholder policy.

## US1-AC10 — Late review response

Given a review deadline has already passed and the participant is unverified,

When a response for that expired review finally arrives,

Then the response is rejected and the participant remains unverified.

Implementation:

Use unique review references and track the deadline for each request.

Do not allow a late response to clear the participant.

## US1-AC11 — Missing paperwork or guardian consent

Given a matching open review,

When the response reports a missing or incomplete waiver or missing required guardian consent,

Then the gap is shown, the participant remains uncleared, the reviewer receives immediate feedback, check-in staff see the gap, and a fresh review can be requested after correction.

Implementation:

Support different reasons for an unsuccessful review.

A participant must not become ready merely because a review response was received.

## US1-AC12 — Failed review request

Given a staff member opens a waiver check for a participant,

When the review cannot be queued,

Then the participant is shown as unverified, the failure is displayed immediately, and a fresh review is offered.

Implementation:

Provide a simulated queue failure in the demonstration environment.

Display a meaningful error state and a functional retry action.

## Missing original criteria

US1 acceptance criteria 1–3 were retained from Milestone 1 but are not reproduced in the supplied Milestone 2 document.

Do not invent their original wording.

Record these criteria as pending source verification in the audit documentation.

---

# 11. Screen 4 — Waiver Review Workspace

Create a dedicated waiver review interface based on the existing normal-path and failure-path sequence diagrams.

The interface should include:

- Review reference.
- Participant reference.
- Departure reference.
- Request timestamp.
- Review deadline.
- Waiver record reference where applicable.
- Waiver status.
- Guardian consent status where applicable.

Use the existing data dictionary and interface field definitions as the source of truth.

Support the following flows:

1. Review requested.
2. Review successfully queued.
3. Reviewer receives request.
4. Reviewer submits a valid response.
5. Response is validated.
6. Participant readiness is recalculated.

Also demonstrate failure paths:

- Request cannot be queued.
- Empty response.
- Missing required status.
- Review timeout.
- Late response.
- Missing or incomplete waiver.
- Missing required guardian consent.
- Mismatched review references.

Use the existing sequence diagrams and failure table to determine the exact behavior for reference validation.

Do not invent an external waiver verification company.

Waiver review is performed through the staff workflow.

Use a visible but unobtrusive countdown indicator for the proposed review deadline.

Display clear feedback when the review succeeds, remains pending, or fails.

---

# 12. Screen 5 — Reservations and Check-in

Implement US13.

Create a reservation management workspace with a clean table and booking detail drawer.

Display:

- Booking reference.
- Organizer name.
- Places held.
- Booking status.
- Payment status.
- Outstanding balance where supported by the mock scenario.
- Check-in information.
- Associated participants.

Use the existing Booking entity and its documented payment status values.

Do not build an actual payment gateway.

Do not request credit card information.

Payments are recorded by staff in the prototype after an external payment outcome has been confirmed.

## US13-AC1 — Paid in full

Given a booking whose payment status is paid in full,

When staff open it at check-in,

Then it displays Paid in Full and requires no additional payment step.

## US13-AC2 — Balance owed

Given a booking whose payment status is deposit recorded or balance due,

When staff open it at check-in,

Then it displays Balance Owed and is not shown as cleared to board until staff record payment.

Recording the payment must update the shared booking state.

Payment completion must not bypass participant safety checks.

## US13-AC3 — Corporate invoice

Given a corporate booking whose payment status is invoiced,

When staff open it,

Then it displays Invoiced and never Paid in Full or Balance Owed.

Do not impose an undocumented corporate payment collection rule.

## US13-AC4 — Pending refund

Given a booking whose payment status is refund pending,

When reservations staff open it,

Then Refund Pending is displayed.

The lead guide's manifest must never include payment status or refund information.

Do not present pending refunds as completed refunds.

## US13-AC5 — Unknown payment status

Given a booking whose payment status is blank or cannot be read,

When staff open it at check-in,

Then it displays Payment Status Unknown and instructs staff to confirm it with the organizer.

Never default unknown payment status to Paid in Full.

No external payment provider is assumed.

The payment provider and pending refund policy remain open questions in the systems analysis.

---

# 13. Screen 6 — Lead Guide Participant Manifest

Implement US10.

Create a visually distinct, mobile-friendly workspace designed for a lead guide preparing for an outdoor departure.

It should work well at desktop, tablet, and mobile viewport widths.

## Manifest header

Display:

- Activity.
- Departure date and time.
- Departure reference.
- Lead guide.
- Manifest version.
- Manifest issue timestamp.
- Acknowledgement status.
- Connectivity simulation state.

Example:

Manifest Version 3

Issued at 8:15 AM

Awaiting acknowledgement

## Participant list

Display appropriate manifest information supported by the source documents:

- Participant names.
- Waiver status.
- Emergency contacts.
- Medical flags or notes relevant to the guide.
- Late participant changes.

Never display:

- Payment status.
- Amount owed.
- Deposit amount.
- Pending refunds.
- Internal reservations notes.

Create a separate guide-facing data projection that does not contain those fields.

Do not merely hide payment information with CSS.

Because this is a client-side prototype, document that this projection demonstrates intended information visibility rather than production-grade authorization.

## Late changes

When an applicable participant change occurs and a new manifest is issued, update the manifest version.

Show that a previously acknowledged version can become outdated when a new version is issued.

Do not represent an acknowledgement of an earlier version as acknowledgement of a later version.

## Acknowledgement

Provide a functional action:

Acknowledge Manifest Version [number]

Store:

- Acknowledged version.
- Acknowledgement timestamp.

Use the existing Departure manifest attributes where appropriate.

## Offline experience

Provide a clearly labeled simulation of offline connectivity.

When offline:

- Display the last locally available issued manifest.
- Show its version and issue timestamp.
- Clearly indicate that it may not be current.
- Do not pretend that a new server-side verification occurred.
- Do not claim an acknowledgement reached operations until the simulated connection is restored and the acknowledgement is processed.

An offline snapshot is evidence of what was previously issued, not proof that no changes have occurred.

---

# 14. US10 acceptance criteria

## US10-AC4 — Unacknowledged manifest

Given a new manifest version that the guide's phone has not acknowledged within 15 minutes,

When that time passes,

Then the Operations Manager is notified and the version is shown as not acknowledged.

Use the simulation clock to demonstrate this.

The 15-minute window is a proposed design assumption requiring stakeholder validation.

## US10-AC5 — Older version acknowledged

Given an acknowledgement naming an older manifest version,

When it arrives,

Then the latest version remains unacknowledged.

Demonstrate this using versions 1, 2, and 3.

## US10-AC6 — Restricted information

Given any manifest version,

When the guide opens it,

Then it contains no payment status, pending refund, or internal notes.

Verify this through automated tests and manual inspection.

## US10-AC7 — Missing manifest handoff

Given a guide who was never given the latest version,

When the departure leaves,

Then this is visible afterward as a recorded event.

Use a simulated departure event and display the recorded handoff issue to authorized operations staff.

Do not interpret this criterion as an automatic departure authorization policy.

## Missing original criteria

US10 acceptance criteria 1–3 were retained from Milestone 1 but are not reproduced in the supplied Milestone 2 report.

Document them as pending source verification.

Do not fabricate their original wording.

---

# 15. Screen 7 — Manifest Monitoring

Create an Operations Manager workspace for reviewing manifest acknowledgement.

Display:

- Departure.
- Lead guide.
- Latest issued version.
- Acknowledged version.
- Issue timestamp.
- Acknowledgement timestamp.
- Time elapsed.
- Handoff status.

Use meaningful statuses:

- Awaiting acknowledgement.
- Acknowledged.
- Not acknowledged.
- Older version acknowledged.

Display recorded incidents where the latest version was not delivered before departure.

Selecting an issue must open its associated departure and relevant manifest information.

Use in-application notifications for the demonstration.

Do not assume external SMS, email, or push notification integrations.

---

# 16. Domain model and data architecture

Use the Milestone 2 domain model, ERD, and dictionary as the foundation.

The documented business concepts are:

- Departure
- Booking
- Participant
- Waiver
- Staff
- StaffQualification
- StaffAssignment
- DepartureDecision

Implement the subset needed for the selected stories.

Preserve documented entity names and relationships.

Do not silently replace these concepts with unrelated database structures.

Important documented attributes include:

Departure:

- activity_name
- required_qualification
- start_at
- return_at
- status
- capacity_limit
- manifest_version
- manifest_issued_at
- manifest_ack_version
- manifest_ack_at

Booking:

- organiser_name
- places_held
- payment_status
- booking_status

Participant:

- name
- date_of_birth
- weight
- emergency_contact

Waiver:

- version
- signed_at
- waiver_status
- guardian_consent_status
- review_reference
- review_requested_at

Consult the original data dictionary for additional fields, definitions, identifiers, permitted values, optionality, and constraints.

Do not assume an attribute exists simply because it would make implementation convenient.

If a prototype-specific representation is required, such as a cached manifest snapshot, simulated clock, synthetic review history, or UI issue description, explicitly distinguish it from the approved logical data model.

Any additional persistent business field must be documented as a proposed model extension or unresolved design issue.

---

# 17. Mock demonstration data

Create a deterministic dataset using fictional participants and clearly labeled demonstration values.

Include at least three departures.

## Departure A

Activity: Whitewater Rafting

Lead Guide: Jake Morrison

Include participants demonstrating:

- Complete participant information.
- Missing waiver.
- Paper waiver pending review.
- Missing required guardian consent.
- Emergency contact traveling on the same departure.
- Unreadable waiver status.
- Unnamed reservation places.

## Departure B

Activity: Guided Kayaking

Include bookings demonstrating:

- Paid in full.
- Deposit recorded with balance owed.
- Corporate invoiced booking.
- Refund pending.
- Unknown payment status.

## Departure C

Activity: Guided Mountain Adventure

Include manifest scenarios demonstrating:

- Latest version acknowledged.
- New version awaiting acknowledgement.
- Older version acknowledged.
- Offline snapshot.
- Recorded missed handoff.

These activities and participant records are illustrative prototype fixtures unless verified against the supplied case evidence.

Do not present invented demonstration data as actual stakeholder evidence.

All summary metrics must be derived from this dataset.

---

# 18. Demonstration controls

Create a small, collapsible demonstration control panel.

Label it clearly:

Prototype Demo Controls

This panel must be visually separated from the business application.

Include:

- Switch user role.
- Reset demonstration data.
- Advance time by 120 seconds.
- Advance time by 15 minutes.
- Simulate queue failure.
- Simulate offline connectivity.
- Simulate restored connectivity.
- Simulate an acknowledgement of an older version.
- Simulate a departure event.

These controls exist solely to demonstrate acceptance criteria without waiting for real operational events.

They are not production requirements.

Do not show the demonstration panel as though it were a normal BRAT employee feature.

All controls must trigger actual changes in the application's simulated state.

---

# 19. Connected demonstration scenario

Create a guided scenario that can be completed within a few minutes.

The scenario should demonstrate the following sequence:

1. Open the application as Keisha Williams.
2. Select an upcoming departure.
3. Identify several participants who are not ready.
4. Open a participant with missing waiver information.
5. Request a waiver review.
6. Submit an incomplete response.
7. Show the rejection and unverified state.
8. Correct the participant's information.
9. Request a fresh review.
10. Complete a valid review.
11. Show the readiness status and summary counts updating.
12. Open a booking with an outstanding balance.
13. Demonstrate the payment clearance restriction.
14. Record the externally confirmed payment outcome.
15. Issue an updated participant manifest.
16. Switch to Jake Morrison.
17. Open the manifest on a mobile-friendly screen.
18. Verify that payment information is absent.
19. Acknowledge the current manifest.
20. Issue another manifest version after a relevant change.
21. Simulate an acknowledgement of the older version.
22. Show that the latest version remains unacknowledged.
23. Advance the simulation clock by 15 minutes.
24. Switch to Maya Chen.
25. Show the unacknowledged manifest notification.
26. Return to the lead guide.
27. Acknowledge the correct latest version.
28. Verify that operations sees the updated acknowledgement.

The demonstration must show actual connected state transitions rather than static mockups.

---

# 20. Business rules and safety constraints

The following behaviors are mandatory:

- Missing waivers must not silently become verified.
- Unverified waiver reviews must not clear participants.
- Missing required guardian consent must prevent participant clearance.
- A pending paper waiver is not a verified waiver.
- Late review responses must not clear expired requests.
- Unnamed places must not disappear from readiness counts.
- Emergency contact conflicts must be surfaced.
- Unknown payment status must not become paid in full.
- Payment completion must not override safety requirements.
- Lead guides must not receive financial information.
- Acknowledgement of an older manifest must not clear the latest version.
- Offline information must be labeled as a snapshot.
- Missing manifest handoffs must be recorded as required.
- Commercial exceptions must not be introduced as a mechanism for bypassing safety constraints.

Do not invent approval authority, safety policy, payment policy, or additional operational permissions.

If a business rule remains unclear in the supplied documents, identify it as an open question.

---

# 21. Functional and UX quality requirements

Every visible primary action must work.

Ensure:

- Navigation routes load correctly.
- Tables support relevant search and filtering.
- Participant drawers open and close.
- Form submissions validate inputs.
- Review requests update state.
- Payment recording updates the booking.
- Manifest issuance updates version information.
- Acknowledgements update the appropriate version.
- Operations notifications reflect the simulated clock.
- Role switching changes the available data.
- LocalStorage preserves prototype state.
- Reset restores deterministic demonstration fixtures.
- Empty states explain what is happening.
- Error states provide meaningful next actions.
- Mobile layouts do not overflow horizontally.
- Text and controls are keyboard accessible.
- Focus indicators remain visible.

Do not create loading animations that never resolve.

Do not use placeholder navigation or dead-end screens.

Do not generate a button unless it has a meaningful behavior.

---

# 22. Automated testing

Create automated business logic tests for every documented acceptance criterion included in the prototype.

At minimum, cover:

- US1-AC4 through US1-AC12.
- US10-AC4 through US10-AC7.
- US13-AC1 through US13-AC5.

These constitute 18 explicitly available acceptance criteria across the selected stories.

Also test:

- Role-specific information visibility.
- Participant readiness recalculation.
- Booking status updates.
- Manifest version changes.
- Late acknowledgement handling.
- Simulation clock behavior.
- Reset behavior.

Create end-to-end tests for the connected demonstration scenario where feasible.

Run the tests.

Report actual results.

Do not fabricate successful test outcomes.

If a test cannot be executed because of an environment limitation, explicitly report it as unverified.

---

# 23. Milestone 3 academic deliverables

The prototype is worth seven points in the Milestone 3 package.

The assignment grades the audit, not merely visual polish.

Create a documentation directory containing the following files.

## docs/prototype-overview.md

Include:

- System name.
- Purpose.
- Selected user stories.
- Stakeholders.
- Scope.
- Prototype limitations.
- Screen descriptions.
- Instructions to reproduce the demonstration.

## docs/prompt-history.md

Preserve this complete initial development prompt.

Record subsequent development, correction, and refinement prompts in chronological order.

Do not rewrite prompt history to make the process appear more successful.

## docs/forward-audit.md

Create a table containing:

- Requirement or story ID.
- Acceptance criterion ID.
- Given.
- When.
- Then.
- Actual prototype behavior.
- Met, Partly Met, or Missing.
- Supporting screenshot or test reference.
- Remaining limitation.

Every explicitly available acceptance criterion must have an individual row.

Do not claim US1 or US10 are completely verified until their missing Milestone 1 criteria have been recovered and evaluated.

## docs/backward-audit.md

Inspect every screen and meaningful UI element.

Create a table containing:

- Screen.
- UI element.
- Requirement or criterion it supports.
- Relevant model element.
- Whether it is directly required, supporting UI, demonstration-only, or an unapproved addition.
- Assumption introduced.
- Decision to retain, revise, or remove it.

Pay special attention to:

- Role switching.
- Search and filtering.
- Summary metrics.
- Simulation controls.
- Offline controls.
- Cached manifest representations.
- Additional review history.
- Visual status indicators.
- Notifications.
- Any additional persistent data fields.

The professor expects identification of functionality introduced by the AI that was not explicitly requested by the original business requirements.

Find genuine examples from the implemented prototype.

Do not fabricate an invented feature solely to satisfy the audit.

Document why each additional feature was retained or rejected.

## docs/traceability.md

Create the required five-column matrix for the selected prototype requirements:

Objective → Requirement → Model Element → Acceptance Criterion → Evidence

Use precise model references.

Examples:

US1:

- Objective O1.
- Workflow W7, W7a, QR, W7b, W7c, W12, W13, W14, W16, Q5, W18.
- Participant and Waiver entities.
- Booking.places_held.
- Section 6 interface fields and failure table.

US10:

- Objective O3.
- Workflow W15, W17, W21, W26.
- Departure.manifest_version.
- Departure.manifest_issued_at.
- Departure.manifest_ack_version.
- Departure.manifest_ack_at.
- Participant and Waiver.
- Evidence E7 and E18 where applicable.

US13:

- Proposed Objective O7.
- Workflow W6, W16, W24.
- Booking.payment_status.
- Evidence E18, E19, D-01, D-12, SI-4 Q16.

Verify each evidence mapping against the source documents.

If a link cannot be established, write none yet and identify the missing information.

## docs/assumptions-and-limitations.md

Document:

- Proposed 120-second waiver review threshold.
- Proposed 15-minute manifest acknowledgement threshold.
- Unknown payment processing party.
- Unresolved pending refund visibility policy.
- Missing original Milestone 1 acceptance criteria.
- Simulated authentication.
- Simulated connectivity.
- Simulated notifications.
- Mock participant data.
- LocalStorage limitations.
- Features outside the selected user stories.

## docs/ai-use.md

Prepare a draft AI-use statement that accurately records:

- What the AI was asked to produce.
- What functionality was accepted.
- What functionality was rejected or revised.
- Why those decisions were made.
- How retained functionality was checked.
- Which checks remain unverified.

Clearly distinguish the AI's implementation work from human review and team contributions.

Do not claim that team members completed work they did not perform.

## docs/demo-guide.md

Create a step-by-step demonstration guide.

Include:

- Starting role.
- Selected departure.
- Actions to perform.
- Expected results.
- Associated acceptance criteria.
- Suggested screenshots.
- A short explanation suitable for the recorded defense.

---

# 24. Screenshots and presentation assets

If browser automation is available, capture real screenshots of the implemented application.

Save screenshots for:

1. Operations Overview.
2. Departure Detail.
3. Participant Readiness.
4. Participant with missing waiver information.
5. Pending paper waiver.
6. Invalid review submission.
7. Waiver review timeout.
8. Successful waiver review.
9. Updated participant readiness.
10. Booking with outstanding balance.
11. Recorded payment outcome.
12. Lead Guide manifest.
13. Mobile manifest view.
14. Offline manifest snapshot.
15. Unacknowledged manifest warning.
16. Successful latest-version acknowledgement.

Use consistent viewport dimensions.

Capture desktop screenshots at approximately 1440 × 1000.

Capture mobile guide screenshots at approximately 390 × 844.

Do not create fake application screenshots.

Screenshots must come from the actual running prototype.

If screenshots cannot be captured, report the limitation and provide exact manual capture instructions.

---

# 25. Implementation process

Follow these phases.

## Phase 1 — Source analysis

Read all supplied documents.

Extract relevant business requirements, model elements, acceptance criteria, assumptions, open questions, and evidence.

Create a requirements mapping before implementation.

## Phase 2 — Foundation

Initialize the application.

Create the design system, reusable layout, navigation, routing, role selection, and shared data structures.

## Phase 3 — US1

Implement participant readiness, waiver review, failure handling, participant correction, and readiness calculations.

This is the highest-priority implementation phase.

## Phase 4 — US13

Implement booking payment visibility, check-in restrictions, and recorded payment outcomes.

## Phase 5 — US10

Implement manifest issuance, guide-specific information visibility, version acknowledgement, offline simulation, and monitoring.

## Phase 6 — Integration

Connect all three stories through shared application state.

Verify that changes propagate correctly between screens and roles.

## Phase 7 — Visual refinement

Improve typography, spacing, responsiveness, hierarchy, table design, status feedback, empty states, and transitions.

Inspect every screen.

Ensure the application does not resemble a generic template.

## Phase 8 — Verification

Execute automated tests and inspect the application manually.

Fix discovered issues.

Document actual test outcomes.

## Phase 9 — Academic documentation

Complete the forward audit, backward audit, traceability mapping, AI-use draft, prompt history, demonstration guide, and limitations.

Capture verified screenshots where possible.

---

# 26. Definition of done

The project is complete when:

- The application runs locally.
- All three user stories are represented.
- US1 is the central and most developed experience.
- Every explicitly supplied acceptance criterion has an implementation and verification status.
- All primary buttons and navigation routes function.
- The application uses connected and persistent prototype state.
- The lead guide cannot see financial information through the guide-facing interface.
- Waiver failure scenarios can be demonstrated.
- Manifest version acknowledgement scenarios can be demonstrated.
- Payment status exceptions can be demonstrated.
- The interface is polished and responsive.
- The demonstration can be reset and repeated.
- The forward audit is complete.
- The backward audit identifies real additional features and assumptions.
- Traceability is grounded in the supplied documents.
- Prompt history is preserved.
- Actual test results are documented.
- Remaining limitations are disclosed.

---

# 27. Final delivery

Do not stop after producing a plan or a static UI design.

Implement the actual working application.

At completion, provide:

- Project directory.
- Local startup instructions.
- Local preview URL if successfully running.
- Implemented screens.
- Implemented user stories.
- Acceptance criteria coverage.
- Actual test results.
- Screenshot locations.
- Academic documentation locations.
- Remaining open questions.
- Unverified functionality.
- Recommended demonstration sequence.

The final product should be a visually refined, fully interactive systems analysis prototype that Team 04 can confidently demonstrate during the CIS 3300 recorded defense.

Begin by analyzing the supplied documents, then proceed through implementation and verification.
~~~~~

### A.2 Prompt 2

~~~~~text
open it so i can see it
~~~~~

### A.3 Prompt 3, revised US13 correction and audit prompt

~~~~~markdown

# BRAT — Milestone 3 Prototype Corrections, Verification and Academic Audit

## 1. Existing project context

The BRAT Adventure Operations and Reservation Management System prototype has already been implemented for Georgia State University's CIS 3300 Systems Analysis course, Team 04.

The prototype covers three core user stories:

- US1 — Identify Missing Participant Information
- US10 — Maintain Accurate Participant Manifests
- US13 — Show Payment Status at Check-in

We have received a revised version of US13 that supersedes the previous payment-related requirements.

Your task is to update the existing application, verify all three user stories, and produce the complete academic prototype audit required for Section 7 of Milestone 3.

Do not rebuild the application from scratch.

Preserve the existing visual identity, polished design system, responsive layouts, working interactions, and functionality unrelated to the corrections.

Before modifying anything:

- Inspect the existing repositorylementation.
- Review the existing documentation and tests.
- Identify where payment statuses are stored, displayed, modified, and passed between roles.
- Identify which existing components and tests conflict with the revised US13.
- Preserve the functionality of US1 and US10.
- Do not overwrite unrelated work.
- Use the revised US13 below as the authoritative requirement.

---

# 2. Updated authoritative US13

## US13 — Show Payment Status at Check-in

**User story:** As a reservations staff member, I want to see each booking's payment status at check-in, so that I collect any balance before the group boards.

**Objective:** O7, the desk knows whether a party has paid in full or owes a balance (E18).

**Evidence:** E18, E19, D-01, D-12, SI-4 answers 15, 16 and 19.

## Acceptance criteria

### US13-AC1

Given a booking whose payment status is paid in full, when the desk opens it at check-in, then it shows "paid in full" and the group can be checked in with no payment step.

### US13-AC2

Given a booking whose payment status is deposit recorded or balance due, when the desk opens it at check-in, then it shows "balance owed" and the group is not shown as cleared to board until staff record the payment.

### US13-AC3

Given a corporate booking whose payment status is invoiced, when the desk opens it, then it shows "invoiced" and never "paid in full" or "balance owed" (E19).

### US13-AC4

Given a booking whose payment status is refund pending, when the desk opens it at check-in, then it shows "paid in full" with no refund indicator, because a pending refund is an office matter handled with the refund's exception record; the lead guide's manifest never shows payment status or refunds (E18).

### US13-AC5

Failure path: Given a booking whose payment status is blank or cannot be read, when the desk opens it at check-in, then it shows "payment status unknown", not "paid in full", and staff are told to confirm it with the organiser. No payment provider is assumed to supply it (OQ-15).

### US13-AC6

Given staff corct a booking's payment status at check-in, when the correction is saved, then the earlier status, the new status, who made the correction and when are kept (SI-4, answer 19).

## Still to validate

- Ask Maya who processes payments (OQ-15).
- Confirm with Tom that a refund-pending booking should read "paid in full" at the desk.

Implement the revised criteria as written while explicitly documenting the unresolved stakeholder validation.

Do not represent an unconfirmed requirement as a confirmed stakeholder policy.

---

# 3. Correct the payment display logic

Separate the stored payment status from the status presented to the reservations desk.

The underlying payment status must not be overwritten simply to change its display label.

Use the following mapping:

| Stored payment status | Check-in display |
|---|---|
| Paid in full | Paid in Full |
| Deposit recorded | Balance Owed |
| Balance due | Balance Owed |
| Invoiced | Invoiced |
| Refund pending | Paid in Full |
| Blank, unavailable or unreadable | Payment Status Unknown |

Inspect the existing data dictionary and actual status enumeration before implementing the mapping.

Centralize this mapping in a reusable business logic function.

Do not scatter conditional payment display logic across unrelated UI components.

## Refund-pending behavior

This is the highest-priority correction.

For bookings with an underlying refund-pending status:

- Display Paid in Full at the reservations check-in desk.
- Use the same visual styling as an ordinary fully paid booking.
- Do not display a refund badge.
- Do not display a refund warning.
- Do not display a pending refund tooltip.
- Do not expose the underlying refund-pending status through check-in filters, summaries, booking drawers, or other check-in elements.
- Do not require the customer to complete another payment step merely because a refund is pending.
- Preserve the underlying refund-pending status.
- Keep refund-related information associated with the relevant office exception record.

Do not create an entire exception management module unless one already exists.

If the existing prototype does not implement office exception management, preserve the underlying data and document that office exception handling remains outside the selected prototype scope.

Do not claim that the exception-record workflow has been verified if it has not been implemented.

Do not expose payment information or refund information in the lead guide interface.

## Unknown payment behavior

If payment status is missing, unreadable, or unavailable:

- Display Payment Status Unknown.
- Show an instruction to confirm payment status with the organiser.
- Do not default to Paid in Full.
- Do not assume a payment provider exists.
- Do not invent a payment provider integration.

---

# 4. Implement payment status correction history

Implement US13-AC6.

When an authorized reservations staff member corrects a booking's payment status, preserve:

- Associated booking reference.
- Previous payment status.
- New payment status.
- Staff member responsible for the correction.
- Date and time of correction.

The history must be created when the correction is successfully saved.

Do not create a history entry merely because someone opens a form or cancels a change.

Keep previous corrections rather than replacing them with the newest correction.

Use the actual active demonstration staff member as the person responsible.

For example, when Keisha Williams performs a payment status correction, the correction record should identify Keisha Williams.

Use the existing simulation clock or application timestamp mechanism consistently.

Preserve the correction history across page navigation and application refreshes using the existing prototype persistence mechanism.

Resetting the demonstration should restore its original deterministic dataset.

Inspect the existing ERD and data dictionary before deciding how to represent correction history.

If the original logical model does not contain an appropriate correction history structure, identify the necessary proposed model extension in the academic audit.

Do not silently introduce a new entity and claim it was already part of Milestone 2.

## Correction workflow

The reservations staff interface should provide a clear and polished way to record an authorized payment status correction.

Use a contextual drawer or modal consistent with the existing design system.

Include:

- Booking identifier.
- Current check-in payment status.
- Permitted corrected status.
- Cancel action.
- Save correction action.

After saving:

- Update the booking's stored status.
- Recalculate the displayed payment status.
- Update any affected payment readiness information.
- Preserve the previous status.
- Create the correction history record.
- Display a concise confirmation.

The correction interface must not reveal refund-related information to a role that is not supposed to see it.

The historical record must retain the required underlying information, but any interface exposing that history must respect the distinction between office records and check-in visibility.

If the requirements do not establish who may inspect raw correction history, identify that as an unresolved access-control decision.

Do not invent an approval hierarchy.

Do not allow payment corrections to bypass waiver, guardian consent, emergency contact, or other participant safety requirements.

---

# 5. Visual refinement

Preserve the existing BRAT visual identity.

The payment status correction experience should look like a professional feature integrated into the current application.

Use:

- Existing forest-green brand colors.
- Consistent typography and spacing.
- Existing button styles.
- Clear payment status labels.
- Accessible form inputs.
- Restrained confirmation messages.
- Responsive layouts.
- Consistent drawer or modal transitions.

Where a correction history interface is implemented for an appropriate role, present it using a clean chronological activity list.

Each entry should clearly identify the previous value, corrected value, responsible staff member, and timestamp, subject to appropriate information visibility.

Do not add excessive dashboard cards or unnecessary visual complexity.

Do not introduce unrelated functionality.

The professor explicitly states that polish is not graded. Correct business behavior and a complete audit take precedence.

---

# 6. Regression verification

After implementing the revised US13, verify that the existing US1 and US10 workflows still function.

## US1 regression checks

Verify the existing documented participant readiness functionality, including:

- Missing participant information.
- Unnamed booking places.
- Pending paper waivers.
- Missing guardian consent.
- Invalid emergency contacts.
- Unreadable waiver status.
- Incomplete review responses.
- Review timeout.
- Late review rejection.
- Failed review requests.
- Fresh review after correction.

Confirm that recording or correcting a payment does not mark an unsafe or unverified participant as ready.

## US10 regression checks

Verify:

- Manifest version tracking.
- Appropriate participant information.
- Late manifest changes.
- Latest-version acknowledgement.
- Older-version acknowledgement rejection as acknowledgement of the latest version.
- Unacknowledged manifest monitoring.
- The proposed 15-minute acknowledgement threshold.
- Offline snapshot behavior.
- Recorded missed handoff incidents.
- Complete exclusion of payment and refund information from guide-facing manifests.

Ensure that payment corrections do not unnecessarily generate a new participant manifest version if no guide-relevant information has changed.

If this behavior is not specified in the existing requirements, document the implementation decision rather than presenting it as an approved rule.

---

# 7. Automated US13 acceptance testing

Create or update automated tests for all six revised US13 acceptance criteria.

## Test US13-AC1

Load a fully paid booking.

Verify that it displays Paid in Full and requires no additional payment step.

## Test US13-AC2

Load a booking with an outstanding balance.

Verify that:

- Balance Owed is displayed.
- The payment requirement prevents boarding clearance.
- Recording the externally confirmed payment updates the payment status.
- Participant safety restrictions remain independent.

## Test US13-AC3

Load an invoiced corporate booking.

Verify that Invoiced is displayed.

Verify that neither Paid in Full nor Balance Owed is substituted.

## Test US13-AC4

Load a booking with a stored refund-pending status.

Verify that:

- The check-in interface displays Paid in Full.
- No refund badge or indicator is displayed.
- The underlying payment status remains refund pending.
- Check-in filters and summaries do not expose the refund.
- The lead guide manifest does not contain payment or refund information.

Inspect the actual rendered interface in addition to testing the display mapping.

## Test US13-AC5

Load bookings with blank, missing, or unreadable payment statuses.

Verify that:

- Payment Status Unknown is displayed.
- Staff are instructed to confirm with the organiser.
- None of these statuses default to Paid in Full.

## Test US13-AC6

Perform a payment status correction as a simulated staff member.

Verify that:

- The booking receives the corrected status.
- The earlier status is preserved.
- The new status is recorded.
- The responsible staff member is recorded.
- The correction timestamp is recorded.
- Multiple corrections preserve earlier records.
- The correction history persists after refresh.
- Cancelling a correction does not generate a history record.

Run the available unit tests, integration tests, end-to-end tests, build checks, and linting.

Report actual results.

Never fabricate a passing test result.

If a test cannot run, identify the environment limitation.

---

# 8. Milestone 3 Section 7 — Prototype and Audit

This is an academic deliverable, not simply a software implementation task.

The professor's requirements are:

Build a small prototype of two or three core stories with a low-code or AI tool. Include screenshots or a working link; every prompt used, in order; a forward check indicating whether each prototyped requirement is met, partly met, or missing; and a backward check tracing every screen element to a requirement and identifying anything the tool added that nobody requested, including the assumptions those additions introduce.

The backward check must find at least one genuine feature or design decision that the AI introduced without an original business requirement.

Polish is not graded. The audit is.

Produce the following complete deliverables.

---

# 9. Deliverable: Section 7 report

Create:

`docs/milestone3/Section_7_Prototype_and_Audit.md`

Write this as a formal academic report that can be inserted into the team's final Milestone 3 package.

Do not write it as an engineering status update.

Use the following structure.

## 7.1 Prototype purpose and scope

Explain:

- What the prototype demonstrates.
- Why US1, US10 and US13 were selected.
- Which BRAT stakeholders interact with the prototype.
- How the three stories connect through departure preparation and check-in.
- Which parts of the full system remain outside prototype scope.

Explain that US1 is the central participant readiness workflow, US10 supports communication with lead guides, and US13 supports payment visibility and correction at check-in.

## 7.2 Prototype access and screenshots

Provide:

- Working preview link if one genuinely exists.
- Local startup instructions if the prototype is not publicly deployed.
- Actual screenshots of the implemented interface.
- Figure numbers.
- Descriptive captions.
- Associated user story and acceptance criterion IDs.

Do not invent a hosted preview URL.

Do not generate fictional screenshots.

Capture screenshots from the running application.

## 7.3 AI prompts used

Provide every available prompt in chronological order.

Include:

1. The original application generation prompt.
2. Any design refinement prompts.
3. Any functionality correction prompts.
4. This revised US13 and audit prompt.
5. Any subsequent implementation or verification prompts actually available.

Preserve the original wording.

If earlier prompts are unavailable, explicitly identify the missing prompt records and ask the team to supply them.

Do not reconstruct an invented prompt history and present it as authentic.

## 7.4 Forward audit

Evaluate the actual application against every available acceptance criterion for US1, US10 and revised US13.

For each criterion, assign exactly one status:

- Met
- Partly Met
- Missing

Use the following definitions:

Met: The complete expected behavior was implemented and verified through an actual test or observed application interaction.

Partly Met: Some behavior exists, but one or more required conditions are incomplete or unverified.

Missing: The required behavior is absent.

Do not assign Met based solely on source code appearing to implement the feature.

Include an individual row for every acceptance criterion.

Use the following columns:

| User Story | Acceptance Criterion | Expected Behavior | Observed Prototype Behavior | Status | Verification Evidence |

Include a short summary of results for each user story.

Where the original Milestone 1 criteria are unavailable, mark them as pending source verification. Do not fabricate their content or include them in the verified-criteria denominator.

Explain any simulation limitations.

## 7.5 Backward audit

Inspect every implemented screen and meaningful interface element.

For every element, determine:

- Which original requirement supports it.
- Which acceptance criterion supports it, if applicable.
- Which existing model element relates to it.
- Whether the element was explicitly required, a supporting usability decision, a demonstration-only utility, or an unrequested AI addition.
- What assumption it introduces.
- Whether the team should retain, revise, or remove it.

Use the following columns:

| Screen | Interface Element | Requirement / AC | Model Element | Classification | Assumption Introduced | Decision and Reason |

Do not simply classify every element as required.

The purpose of this audit is to identify where AI-generated implementation diverges from the original requirements.

Inspect the actual interface, including its navigation, actions, fields, filters, status labels, cards, indicators, and demonstration utilities.

## 7.6 AI-invented functionality

Identify at least one genuine unrequested feature present in the implemented application.

Potential candidates to investigate include:

- Dashboard readiness percentages.
- Search and filtering.
- Role switching.
- Simulated time advancement.
- Reset demonstration data.
- Activity history.
- Export or download functionality.
- Additional notification mechanisms.
- Additional payment status fields.
- Manually introduced departure categories.

These are examples to inspect, not permission to claim that they exist.

Only report features that are actually present.

Distinguish between an addition introduced by the original AI-generated design prompt and an addition independently intruced during implementation.

For each identified addition, explain:

1. What the AI added.
2. Whether the original BRAT requirements requested it.
3. What business assumption it introduces.
4. Whether the team accepts, revises, or rejects it.
5. Why that decision is reasonable.
6. Whether a stakeholder must validate it.

Do not fabricate an invented feature to satisfy the grading rubric.

## 7.7 Limitations and open questions

Document relevant unresolved issues, including:

- OQ-15: Who processes payments and refunds?
- Whether Tom confirms the revised refund-pending presentation at the check-in desk.
- Whether correction history requires a new logical data model element.
- Which staff roles may inspect historical raw payment statuses.
- The proposed 120-second waiver review threshold.
- The proposed 15-minute manifest acknowledgement threshold.
- Any unavailable original Milestone 1 acceptance criteria.
- Prototype-only simulated connectivity and staff roles.
- Any other actually discovered implementation limitation.

Clearly distinguish confirmed requirements from proposed design decisions.

## 7.8 Conclusion

Summarize:

- What the prototype successfully demonstrates.
- Which requirements were verified.
- Which requirements were partly met or missing.
- What the backward audit revealed.
- What should be validated before production development.

Keep the conclusion factual and concise.

---

# 10. Deliverable: Detailed forward audit

Create:

`docs/milestone3/forward-audit.md`

Include the complete criterion-by-criterion evaluation.

Also provide a summary table:

| Story | Verified Criteria | Met | Partly Met | Missing | Pending Source Verification |

Calculate these numbers from the actual audit rows.

Do not hardcode success percentages.

Do not report full story compliance if original criteria remain unavailable.

For each verification result, link to the relevant actual test, screenshot, or manual demonstration evidence.

---

# 11. Deliverable: Detailed backward audit

Create:

`docs/milestone3/backward-audit.md`

Perform a screen-by-screen review of the actual application.

Include all implemented screens, including any not originally specified.

Inspect meaningful interactive elements individually.

Group purely decorative or repeated presentation elements where appropriate, but do not omit business-relevant controls.

Include a separate table of unrequested additions.

For example, if an actual role switcher exists:

- Element: Role switcher.
- Requirement: No original business requirement explicitly requests a role switcher.
- Classification: Demonstration-only utility.
- Assumption: A single prototype can simulate multiple staff roles without production authentication.
- Decision: Retain for prototype testing only.
- Limitation: Does not establish a production access-control mechanism.

If an actual simulation clock exists:

- Element: Simulation clock.
- Requirement: Supports testing US1 and US10 timing criteria.
- Classification: Demonstration-only utility.
- Assumption: Time-based failure scenarios can be reproduced without waiting for actual elapsed time.
- Decision: Retain for academic demonstration.
- Limitation: Not a normal employee capability.

If an actual dashboard readiness percentage exists:

- Element: Participant readiness percentage.
- Requirement: Supports US1 but is not explicitly requested.
- Classification: Supporting usability decision.
- Assumption: Staff benefit from an aggregate readiness measure.
- Decision: Retain only if it is accurately calculated and does not imply that the entire departure has been operationally authorized.

These examples must be validated against the actual implementation before inclusion.

---

# 12. Deliverable: Prompt history

Create:

`docs/milestone3/prompt-history.md`

Preserve the full available chronological prompt history.

Include this correction prompt in full.

If original prompts already exist in the repository, recover them without modification.

If the original generation prompt is not accessible, clearly state that it must be supplied by the team.

Do not substitute summaries for original prompt text.

---

# 13. Deliverable: Updated traceability

Create or update:

`docs/milestone3/prototype-traceability.md`

Use the required five-column format:

| Objective | Requirement | Model Element | Acceptance Criterion | Evidence |

For US13, preserve:

- Objective O7.
- Booking.payment_status.
- Workflow W6, W16 and W24.
- E18.
- E19.
- D-01.
- D-12.
- SI-4 answers 15, 16 and 19.

For US13-AC6, specifically identify how the previous status, corrected status, staff identity and timestamp relate to the existing model.

If an appropriate model element does not exist, write "none yet" and identify the proposed extension as an open issue.

Do not falsely claim that payment correction history was already modeled.

Ensure consistency between the forward audit, backward audit, traceability matrix and actual application.

---

# 14. Deliverable: AI-use statement

Create:

`docs/milestone3/ai-use-statement.md`

Explain:

- What the AI was asked to build.
- What the AI implemented.
- What the original version misunderstood about payment visibility.
- What was corrected in the revised US13.
- Which additions were accepted.
- Which additions were revised or rejected.
- How the implementation was checked.
- Which checks remain unverified.

Do not fabricate human review or team member contributions.

Label the statement as a draft requiring team review.

---

# 15. Screenshot evidence

Capture actual screenshots of the completed prototype.

Prioritize the following:

1. Overall BRAT operations dashboard.
2. Participant readiness interface.
3. Missing or unverified waiver.
4. Pending paper waiver.
5. Failed or timed-out waiver review.
6. Corrected participant readiness.
7. Paid-in-full booking.
8. Balance-owed booking.
9. Invoiced corporate booking.
10. Refund-pending fixture displaying Paid in Full at check-in.
11. Unknown payment status with confirmation instruction.
12. Payment status correction interface.
13. Verified correction-history evidence without violating role-specific information visibility.
14. Lead guide manifest.
15. Mobile lead guide manifest.
16. Unacknowledged or outdated manifest.
17. Successful latest-version acknowledgement.

For the refund-pending screenshot, provide separate test or fixture evidence establishing that the underlying status really is refund pending.

Do not expose the underlying refund status through the check-in interface merely to prove the criterion.

Use fictional demonstration data only.

Save screenshots in:

`docs/milestone3/screenshots/`

Give each screenshot a descriptive filename and associated criterion ID.

Create a screenshot index identifying:

- Filename.
- Figure number.
- Screen.
- User story.
- Acceptance criterion.
- What the screenshot demonstrates.

---

# 16. Recorded defense support

Create:

`docs/milestone3/prototype-defense-script.md`

Write a concise 30–45 second segment explaining the prototype audit.

The script must discuss:

- The three selected stories.
- One thing the AI implemented correctl
- One thing the AI introduced that was not an original requirement.
- The corrected US13 payment behavior.
- What remains unresolved.

Base the script on verified implementation and actual backward audit findings.

Do not invent successful outcomes.

Also provide a short screen-sharing sequence so the presenter knows which screens to display while speaking.

---

# 17. Final verification

Before concluding:

- Run the application build.
- Run available lint checks.
- Run all relevant automated tests.
- Manually inspect the corrected payment interface.
- Verify the refund-pending presentation.
- Verify payment correction history.
- Verify lead guide financial information restrictions.
- Verify that US1 and US10 still operate.
- Verify documentation against the actual implementation.
- Verify that screenshot evidence is genuine.
- Verify that the audit contains at least one genuine unrequested feature.

Do not mark any deliverable complete without inspecting it.

---

# 18. Final output

Provide a concise implementation report containing:

1. What was corrected in US13.
2. Files modified.
3. Verification results for AC1–AC6.
4. Regression results for US1 and US10.
5. Actual test totals.
6. Screenshot locations.
7. Section 7 report location.
8. Forward audit location.
9. Backward audit location.
10. Prompt history location.
11. Identified AI-introduced features.
12. Outstanding requirements and assumptions.
13. Any tests or behaviors that remain unverified.
14. Instructions to launch and demonstrate the corrected prototype.

Complete the implementation and academic documentation rather than stopping after a proposed plan.

The primary goal is a correct, demonstrable prototype and an evidence-based academic audit that satisfies the professor's seven-point Section 7 rubric.
~~~~~
