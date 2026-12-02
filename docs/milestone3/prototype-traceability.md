# Prototype traceability matrix (revised US13)

**Numbering.** US13 follows the team's final US13: criterion 5 = correction history, criterion 6 = payment status unknown.

**Revision.** Supersedes `../initial-build/traceability.md`. The US13 block is rewritten for the revised authoritative US13 (six criteria). US1 and US10 blocks are unchanged except where payment corrections were checked for regressions.

Five columns: **Objective → Requirement → Model element → Acceptance criterion → Evidence.**
Workflow IDs (W, Q), entities, fields, constraints (C), assumptions (A), evidence (E, D, SI) and open questions (OQ) are those in the Milestone 2 report. Where no source supports a link the cell says **none yet** and the gap is listed in §4.

**What was verified, and against what.** The sources read were the M3 handout, the M2 report, the M2 Mermaid source and the team's rough draft `CIS3300_M3_Rough_Draft.pdf` (Section 4 stories and criteria, change log, assumption table, interview excerpts). Evidence mappings were checked against the text of those documents only. The M1 document, the full interview transcripts (SI-1…SI-6) and the case documents (D-01…D-12) were **not read**, so facts that exist only there are marked *not independently verifiable here*.

## 1. Objectives

| Objective | Statement as supplied | Baseline / target / date |
|---|---|---|
| **O1** | "catch problems before the day of the trip" (M2 §7 traceability table) | none yet. M1 §2 not supplied |
| **O3** | "guides get a correct passenger list" (M2 §7; M2 revision row 8 says O3 is passenger-list accuracy) | none yet. M1 §2 not supplied |
| **O7** | Revised US13: "the desk knows whether a party has paid in full or owes a balance (E18)". (The first-build wording in M2, "unpaid balance or open refund", is superseded.) | none yet. No baseline or target in the supplied documents; the team's final M3 text for O7 was not supplied |

## 2. Matrix

### US1: Identify Missing Participant Information

| Objective | Requirement | Model element | Acceptance criterion | Evidence |
|---|---|---|---|---|
| O1 | **US1** (whole story) | Workflow **W5, W7, W7a, QR, W7b, W7c, W12, Q4, W13, W14, W16, Q5, W18**. Entities Participant (`name`, `date_of_birth`, `weight`, `emergency_contact`), Waiver (`waiver_status`, `guardian_consent_status`, `review_reference`, `review_requested_at`), Booking (`places_held`). C2. §6(c) rows 1–6, §6(d) rows 1–5 | AC1–AC12 below (AC1–AC3: *incomplete information identified*, *minor without consent not ready*, *readiness reflects updated information*; each is a direct reading of the story's O1 intent; no separate source row) | E1, E2, E9, E15 |
| O1 | Each unnamed place is listed as not ready and counted | W5 writes `Booking.places_held`; W12/W13 list gaps. `Booking.places_held` minus count of `Participant` rows; C4(a) and test T1 | **AC4** | SI-4 Answer 10 ("I hold four seats and don't know who's in them", cited at W5); D-01 (BRAT-248817, cited at W5) |
| O1 | A paper waiver is pending, not ready, not missing, while it is reviewed | W16 ("paper waivers go through the same review (W7a–W7c)"). `Waiver.waiver_status = pending`, `review_reference`, `review_requested_at`. §6(c) rows 1, 2 | **AC5** | E15 (SI-1 Q23: paper is entered later; verbatim in M2), SI-4 Answer 1 and Q2 (paper collected at base, cited at W14/W16), D-02 |
| O1 | An emergency contact on the same departure is not ready | W12/W13 read Participant. `Participant.emergency_contact`; **C2** last sentence | **AC6** | Dictionary cites **D-02; SI-3** for `emergency_contact`. No E-record states the same-departure rule: **none yet** |
| O1 | An unreadable waiver status is not ready, with the reason shown | W12. `Waiver.waiver_status` ("system sets unverified… on an unusable response"); §6(c) row 4 ("A blank or unusable response is unverified") | **AC7** | Dictionary cites §6(c) rows 4–5, **E1**, **E9**. No interviewee describes an unreadable status: **none yet** |
| O1 | An empty or status-less review submission is rejected; participant shows unverified | W7b, W7c. `Waiver.waiver_status`, interface fields `waiverStatus`, `guardianConsentStatus`, `waiverRecordReference`. §6(d) row 3 | **AC8** | Design (M2 §6, per the workflow table "Design" tag), E9 (gap must reach the person who acts). Stakeholder source for the rule itself: **none yet** |
| O1 | No usable response in 120 s means unverified | W7a/QR, W7c. `Waiver.review_requested_at`, `waiver_status`. §6(c) row 5, §6(d) row 2, **A2** | **AC9** | **A2** (proposed: "No interviewee gave this number"). E1, E9. A confirmed 120 s figure: **none yet** |
| O1 | A late response to an expired review is rejected | W7c. `Waiver.review_reference` (responses must match; "a fresh review replaces it"). §6(b) late-response branch, §6(d) row 2 | **AC10** | A2, E9. Stakeholder source: **none yet** |
| O1 | A missing/incomplete waiver or missing guardian consent leaves the participant uncleared; fresh review follows | W7b, W14, Q5, W18. `Waiver.guardian_consent_status`, `guardian_name`, `guardian_relationship`; **C2**. §6(d) row 5 | **AC11** | E2 (SI-2 Q1: 16-year-old booked by an aunt arrived without valid guardian consent, cited at W7/W18), D-02 (guardian signature for minors), SI-6 Answer 4 (cited under C2) |
| O1 | A review that cannot be queued shows unverified and offers a fresh review | W7a. `Waiver.waiver_status`. §6(d) row 1 | **AC12** | Design (§6). E9. Stakeholder source: **none yet** |

### US13: Show Payment Status at Check-in (revised)

| Objective | Requirement | Model element | Acceptance criterion | Evidence |
|---|---|---|---|---|
| O7 | **US13** (whole story, revised) | Workflow **W6** (staff record deposit), **W16** (check-in reads status), **W24** (staff record refund/credit outcome, out of prototype scope). `Booking.payment_status` (written at W6/W24, read at W16). OQ-15 | AC1-AC6 | E18, E19, D-01, D-12, SI-4 answers 15, 16 and 19 |
| O7 | Paid in full: shown as such, no payment step | `payment_status = paid_in_full`. W16 | **AC1** | E18 (Tom, SI-1 Q27: "has this party paid in full, or do they owe a balance"); SI-4 Q16; D-01 |
| O7 | Deposit recorded / balance due: Balance Owed, not cleared to board until staff record the payment | `payment_status in {deposit_recorded, balance_due}`. W6, W16. C3 (payment never clears safety) | **AC2** | D-01 (deposit $120.00, balance $316.00, as quoted in M2); SI-4 Q16; E18 |
| O7 | Corporate invoiced: Invoiced, never Paid in Full or Balance Owed | `payment_status = invoiced` (dictionary: "Corporate bookings use invoiced, never paid_in_full"). W6 | **AC3** | E19; D-12 (corporate booking invoiced, as quoted in M2) |
| O7 | Refund pending: desk shows **Paid in Full**, no refund indicator; refund handled with the office exception record; guide manifest never shows payment or refunds | Stored `payment_status = refund_pending` is **preserved**; display is the output of one mapping function. Refund detail lives with W24's `DepartureDecision (refund, credit, amount)`, **not implemented**; prototype keeps it only as `Booking.office_exception_note` (EXT, rendered nowhere). Guide: dictionary rule "never shown on the lead guide's manifest" | **AC4** | E18 (Tom: "A refund pending is an office matter"; Tom and Keisha **disagreed** about desk visibility). **Revised AC4 itself is not yet confirmed with Tom** (open). Office exception record: none yet |
| O7 | A saved correction keeps earlier status, new status, who made it and when | **Previous status, new status, staff identity, timestamp: none yet.** `Booking.payment_status` holds only the current value. `Staff.staff_id`/`name` can identify the person. **Proposed extension: `PaymentCorrection`** (booking, previous, new, staff, timestamp), see open issue 10 | **AC5** | SI-4 answer 19 as cited by the revised US13 (**text not in the supplied documents, not independently verifiable here**); E18 |
| O7 | Blank or unreadable payment status: Payment Status Unknown, staff told to confirm with the organiser, no provider assumed | `Booking.payment_status` (required in the dictionary, so blank is a data fault). OQ-15 | **AC6** | E19 (nobody knows who processes payments). Evidence that blank values occur: none yet |

### US10: Maintain Accurate Participant Manifests

| Objective | Requirement | Model element | Acceptance criterion | Evidence |
|---|---|---|---|---|
| O3 | **US10** (whole story) | Workflow **W15, W17, W21, W26**. `Departure.manifest_version`, `manifest_issued_at`, `manifest_ack_version`, `manifest_ack_at`; Participant; Waiver | AC1–AC3 **none yet** (final M3 text not supplied to the tool); AC4–AC7 below | **E7** (M2 cites it at W15 and W25: no signal at put-ins, so the manifest must be with the guide: SI-6 Answer 5, SI-1 Q8; **wording of E7 is in M1 Appendix A, not supplied**), **E18** (guide gets "names, emergency contacts, medical flags, whether the waiver's complete", never money) |
| O3 | Latest version unacknowledged before the departure leaves: Operations Manager told, shown as not acknowledged | W15 writes `manifest_issued_at`; W17. `Departure.start_at` (deadline), `manifest_issued_at`, `manifest_ack_version`, `manifest_ack_at`. **A3 (reworded)** | **AC4** | **A3** reworded Dec 1: SI-3 answer 14 (no signal from the forest road to the take-out) and SI-2 answer 19 ("visibility, not a timer"); draft change M3-3 |
| O3 | An acknowledgement of an older version leaves the latest unacknowledged | `Departure.manifest_ack_version` lower than `manifest_version` "means the guide is working from an older version" (dictionary). W17, W21 | **AC5** | SI-6 Answer 5 (cached manifest can go stale on a phone all morning), SI-3 Answer 7 ("a snapshot and the day isn't"), E7 |
| O3 | A guide's manifest contains no payment status, pending refund or internal notes | Dictionary rule on `Booking.payment_status`: "Never shown on the lead guide's manifest". W15 | **AC6** | **E18** (verbatim in M2: guide "no. No, no, and no again"; "A refund pending is an office matter"). Internal notes: **none yet** (E18 names "internal notes" only in M2's *interpretation* column) |
| O3 | A guide who never got the latest version: visible afterwards as a recorded event | W26 (manifest returned at end of trip); compare `manifest_version` with `manifest_ack_version` at departure. **No entity or field records the event** (`DepartureDecision` is out of scope) | **AC7** | D-09 (trip manifest, cited at W26), SI-6 Answer 5, E7. A stakeholder statement that the handoff must be recorded: **none yet** |
| O3 | Offline: the guide still has the last issued manifest | Workflow W15/W25; M2 §6 "Offline handoff" paragraph. `manifest_version` is a number only ("old version cannot be reread, limit of this model") | *(no AC)* | E7. Prototype stores content to show it (extension, backward audit B-69) |

## 3. Evidence mapping check (what was confirmed in M2)

| ID | M2 location | What M2 says | Used for | Status |
|---|---|---|---|---|
| E15 | New elicitation evidence | Tom: no late waivers; what can be late is entry of paper | US1-AC5 | Verified verbatim in M2 |
| E18 | New elicitation evidence | Desk needs paid in full vs balance; guide gets no payment, pending refunds, notes | US13-AC1/2/4/5; US10-AC6 | Verified verbatim. **Inconsistency:** M2 lists E18 as *Supports: US10; Value (Reservations staff)* while US13 also cites it. Both uses are real, but the "Supports" cell should say US10 **and** US13 |
| E19 | New elicitation evidence | Nobody knows who processes payments; corporate is invoiced | US13-AC3/AC6 | Verified verbatim |
| E1, E2, E3, E7, E9 | cited at W7, W7a, W7c, W12, W13, W15, W18, W25 | Short cites ("Erin: failures found at the point of departure", "bus waited while staff phoned a parent", "11 of 32 waivers complete", "no signal at put-ins") | US1, US10 | Cited text is in M2; **full E-record wording is in M1 Appendix A (final M3 text not supplied to the tool)** |
| D-01 | W5, W6, US13 bullets | BRAT-248817 confirmation; deposit $120.00; balance due $316.00 | US13-AC2, US1-AC4 | Facts as quoted in M2; document itself not supplied |
| D-12 | US13 bullet, W2, dictionary | Corporate booking, invoiced, 32-person ceiling | US13-AC3 | As quoted in M2 |
| D-02 | dictionary, C2 | Waiver v4.2, guardian signature for minors | US1-AC5/AC11 | As cited in M2 |
| D-09 | W26 | Trip manifest returned to office | US10-AC7 | As cited in M2 |
| SI-4 answers 15, 16 | dictionary (`payment_status` source), US13 evidence | Answer 15 is cited at W24 and E19; Q16 quoted in M2 | US13-AC2 |
| **SI-4 answer 19** | US13 evidence line; draft change log M3-1 and M3-5; draft O7 baseline text | Draft quotes Keisha: "What I can't do is open a booking afterwards and see that it was touched at all"; desk corrections are made in pen, a notebook or conversation | US13-AC5 | Verified **against the rough draft's quotation**; the transcript itself was not read |
| SI-4 Q16 | US13 evidence | "deposit only with a balance to collect…" | US13-AC2 | Quoted in M2 |

## 4. Gaps and missing links (each also an open question)

1. **US1-AC1–AC3, US10-AC1–AC3**: now read from Section 4 of the rough draft and rated in `forward-audit.md`. Section 4 is a draft; re-check if its wording changes.
2. **O7 baseline**: the draft says "Not known yet" and proposes counting handwritten payment corrections over the first 30 departures (Keisha). No measured baseline exists for O1, O3 or O7.
3. **A2 (120 s)** is a team proposal, partly validated with Keisha on Dec 1 (SI-4, answer 22). **A3 was disproved and reworded** (draft change M3-3; SI-3 answer 14; SI-2 answer 19): acknowledgement is required *before the departure leaves*, not within 15 minutes. The prototype now implements that (US10-AC4, Met); whether an earlier warning than the departure start is wanted is open.
4. **Desk presentation of refund-pending** (US13-AC4, revised): Tom and Keisha disagreed (E18); the revised AC says Paid in Full. **Confirm with Tom.** **OQ-15**: who processes payments and refunds, owner Maya.
5. **No stakeholder evidence** for: unreadable waiver status (AC7), the same-departure contact rule (AC6), blank payment status (US13-AC6), recording a missed handoff (AC7).
6. **Medical notes**: US10 requires them; the dictionary has no field. Owner: Dr Erin Walsh, Jake Morrison.
7. **Internal notes**: no field in the ERD and no evidence beyond E18 (US10-AC6).
8. **OQ-20**: how staff handle a participant whose waiver is late, missing or unverified at check-in (owner Keisha). The prototype does not decide.
9. **OQ-21**: must the equipment lead also receive manifest changes? Not modelled.
10. **Correction history has no model element** (US13-AC5). The M2 ERD has no entity or field for a change to `payment_status`. The prototype adds `PaymentCorrection` as a *proposed extension*. It is **not** part of Milestone 2 and must not be described as modelled.
11. **Who may read raw payment history** (including a stored refund-pending value) is not decided anywhere. No approval hierarchy was invented.
12. **Office exception record** (W24 `DepartureDecision`): not implemented. Refund information is preserved but no refund workflow was built or verified.
13. **`refunded` and `credited`** are in the dictionary enumeration but absent from the revised US13 mapping. The prototype shows them as Payment Status Unknown (safe, not invented as paid).
14. **SI-4 answer 19**: quoted in the rough draft; the transcript was not read (see section 3).
15. **OQ-24**: the draft records that the Booking field holds only the current value, so "earlier status, who and when" has no model element yet (OQ-24). `PaymentCorrection` is the prototype's proposed answer.
