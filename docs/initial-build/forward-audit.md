# Forward audit: does the prototype meet each requirement?

One row per explicitly available acceptance criterion (AC). Wording of Given / When / Then is the Milestone 2 text (§7), lightly shortened. Results come from the runs recorded at the bottom.

**Rating key.** *Met*: behaviour matches the criterion as written, and a test or screenshot shows it. *Partly Met*: behaves safely and mostly as written, but one element differs or cannot be shown. *Missing*: not implemented or not evaluated.

**Status of US1 and US10: NOT fully verified.** AC1–AC3 of each story were "retained from Milestone 1" and are not reproduced in the supplied Milestone 2 report. They are rated *Missing* below because they were **not implemented or evaluated**, not because the behaviour is known to be absent. They must be recovered from the M1 document and evaluated before either story is called complete.

Test references: `V:` = Vitest test in `src/domain/acceptance.test.ts`; `E:` = Playwright test in `e2e/scenario.spec.ts`; `Shot` = file in `docs/screenshots/`.

## US1: Identify Missing Participant Information (O1)

| Story | AC | Given | When | Then | Actual prototype behaviour | Rating | Evidence | Remaining limitation |
|---|---|---|---|---|---|---|---|---|
| US1 | AC1 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US1 | AC2 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US1 | AC3 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US1 | AC4 | Places held for a party without names | Readiness is checked | Each unnamed place is listed as not ready and counted, not ignored | BRAT-248817 holds 4 places with 2 named. "Unnamed Place 1/2" appear as separate not-ready rows, are counted in the summary (14 = 12 named + 2 unnamed), and are derived entries, not Participant records. Naming a place reduces the count; naming past `places_held` is rejected (test T1) | **Met** | V: "US1-AC4"; E: scenario step 1; Shot 03 | The per-booking naming action is an addition (see backward audit B-28) |
| US1 | AC5 | A paper waiver staff have seen at check-in but not yet entered | Readiness is checked | Participant is pending while the paper waiver goes through the §6 review, not ready and not missing | *Record paper waiver received* creates a waiver in `pending` with a queued review. Row reads "Paper received, pending review". Receipt is not verification: nothing becomes ready until a review is accepted. Hana Kim is seeded in this state | **Met** | V: "US1-AC5"; Shot 05 | Real paper-entry lag (E15) is unmeasured |
| US1 | AC6 | An emergency contact who is also on the same departure | Readiness is checked | Participant is identified as not ready for emergency contact | Dev Raman lists Priya Raman (also on D-4471): "On this departure", not ready. Correcting the contact recalculates readiness to Ready. Invalid corrections (no name/phone) are rejected | **Met** | V: "US1-AC6"; Shot 03 | Matching is by contact *name* (case-insensitive) because the dictionary stores `emergency_contact` as one free-text string. Duplicate names could false-positive |
| US1 | AC7 | A waiver status that cannot be read | Readiness is checked | Participant is not ready and the reason is stated | Anika Raman's stored value `N/A#err` parses to `unreadable`. Row shows "Unreadable"; the drawer states the raw value and that it is treated as not ready, never complete | **Met** | V: "US1-AC7"; Shot 03 | Only one synthetic unreadable value; no real data source exists to test others |
| US1 | AC8 | An open waiver review | The submission arrives empty or missing a required status | Reviewer sees the rejection at submission; check-in staff see "unverified" on the next roster view | Empty payload or a missing `waiverStatus` / `guardianConsentStatus` is rejected with named errors. The waiver is set `unverified`, the roster then shows Unverified. A corrected reply inside the window can still succeed (§6(c) row 6) | **Met** | V: "US1-AC8"; E: scenario; Shot 06 | "Check-in staff" and "reviewer" are the same persona (Keisha) here |
| US1 | AC9 | A review has been requested and the clock is running | No usable response by the 120 s deadline (proposed) | Participant is shown unverified; check-in staff see it at the deadline or next view | Per-review deadline = request + 120 s on the simulation clock. At the deadline the waiver becomes `unverified`, the roster updates and a staff notification is raised. Boundary tested at 119 s / 120 s | **Met** | V: "US1-AC9"; E: "review timeout"; Shot 07 | 120 s is a **team proposal (A2)**, not stakeholder policy. Clock is simulated |
| US1 | AC10 | The deadline has passed and the participant is unverified | A response for that expired review finally arrives | Participant stays unverified; late response is rejected | Response to an expired review is rejected ("Rejected: response is late") and the participant stays Unverified. Also rejected when the tick has not run yet (deadline compared on submit) | **Met** | V: "US1-AC10"; E: "review timeout"; Shot 07 | None beyond A2 |
| US1 | AC11 | A matching open review | The response reports a missing/incomplete waiver or missing required guardian consent | Gap shown; participant stays uncleared; reviewer gets immediate feedback; check-in staff see the gap; a fresh review can be requested after correction | Each case shows its own gap ("Waiver incomplete", "Waiver missing", "Required guardian consent missing"); the participant stays not ready; the reviewer gets an immediate result banner; a fresh review after correction can verify (tested for a minor). A reviewer cannot use `not_required` for a minor | **Partly Met** | V: "US1-AC11" (two tests); Shot 06/08 (related) | **Source wording conflict.** M2 §7 says the participant "remains **unverified**"; §6(d) and the task say "uncleared". The prototype keeps them not ready with the reviewer's specific gap and stores `incomplete`/`missing`, not `unverified`. Needs a team ruling |
| US1 | AC12 | Staff open a waiver check | The review cannot be queued and nothing is sent | Participant shown unverified; failure shown immediately; fresh review offered | One-shot demo "queue failure" makes the next request fail: red error, participant Unverified with reason, button becomes **Retry failed review**, which queues normally | **Met** | V: "US1-AC12"; E: "queue failure then retry" | Failure is simulated; no real queue exists |

Also exercised for US1 (§6(d) rows without an AC number): mismatched / superseded / duplicate responses preserve the current outcome (V: "failure table"); a new review withdraws earlier clearance (V: "a new review invalidates prior clearance").

## US13: Show Payment Status at Check-in (O7, proposed)

| Story | AC | Given | When | Then | Actual prototype behaviour | Rating | Evidence | Remaining limitation |
|---|---|---|---|---|---|---|---|---|
| US13 | AC1 | Payment status is paid in full | Desk opens it at check-in | Shows "paid in full"; group can be checked in with no payment step | Shows **Paid in Full**; no payment action offered; recording a balance payment is refused | **Met** | V: "US13-AC1"; E: scenario | Check-in is still blocked if *participants* are not cleared (e.g. BRAT-248817 with unnamed places). That follows the safety floor (C3) but is stricter than the literal AC text |
| US13 | AC2 | Deposit recorded or balance due | Desk opens it at check-in | Shows "balance owed"; not shown as cleared to board until staff record the payment | Both values show **Balance Owed**, with amount where the fixture has one. "Check in group" is refused with the reason until staff record payment. Recording updates the shared booking. Payment alone never clears the boarding gate if participants are uncleared | **Met** | V: "US13-AC2" (two tests); E: scenario; Shot 10, 11 | "Cleared to board" and the *Check in group* action are team additions (B-57, B-58). The balance amounts are extension fields |
| US13 | AC3 | A corporate booking with status invoiced | Desk opens it | Shows "invoiced", never "paid in full" or "balance owed" | BRAT-260188 shows **Invoiced**. No collection rule is applied. Balance recording is refused | **Met** | V: "US13-AC3" | No corporate payment policy is documented; none was invented |
| US13 | AC4 | Payment status is refund pending | Reservations staff open it; guide manifest | "refund pending" shown to staff; guide manifest never shows payment status or refunds | BRAT-260230 shows **Refund Pending** with "not yet decided" guidance; nothing can complete a refund. Guide projection verified free of payment/refund text | **Met** | V: "US13-AC4", "US10-AC6" | Whether the desk should see pending refunds is an **open question** (Tom vs Keisha disagree, E18) |
| US13 | AC5 | Payment status blank or unreadable | Desk opens it at check-in | Shows "payment status unknown", never "paid in full"; staff told to confirm with organiser; no provider assumed | BRAT-260275 (blank) shows **Payment Status Unknown** with "confirm it with the organiser". Any unrecognised string, including `PAID`, parses to unknown. Staff can record the status the organiser confirmed | **Met** | V: "US13-AC5" | Unknown also *blocks* boarding in the prototype. The AC does not say that (assumption B-55) |

## US10: Maintain Accurate Participant Manifests (O3)

| Story | AC | Given | When | Then | Actual prototype behaviour | Rating | Evidence | Remaining limitation |
|---|---|---|---|---|---|---|---|---|
| US10 | AC1 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US10 | AC2 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US10 | AC3 | *Not in the supplied M2 report* | | | Not implemented or evaluated | **Missing** (pending source verification) | none | Recover original M1 wording |
| US10 | AC4 | A new manifest version the guide's phone has not acknowledged within a set time (15 min) | That time passes | Operations Manager is told; the version is shown as not acknowledged | At issue + 15 min on the simulation clock the latest unacknowledged version shows **Not acknowledged** and one in-app notification goes to Maya (once per version). Boundary tested at 14:59 / 15:00 | **Met** | V: "US10-AC4"; E: scenario; Shot 15 | 15 min is a **team proposal (A3)**. In-app only: no SMS/e-mail/push. Clock is simulated |
| US10 | AC5 | An acknowledgement naming an older manifest version | It arrives | The latest version is still shown as not acknowledged | Demonstrated with v1, v2, v3: a v2 ack when v3 is latest records v2 and leaves v3 unacknowledged; an ack that is not newer than the recorded one is ignored; only an ack of v3 clears v3. Seed D-4485 starts in this state | **Met** | V: "US10-AC5" (two tests); E: scenario; Shot 15, 16 | None |
| US10 | AC6 | Any manifest version | The guide opens it | It contains no payment status, pending refund or internal notes | Guide data is a separate whitelist projection (`buildGuideEntries`) of six fields. Test serialises every snapshot and the phone cache and asserts none of 17 forbidden terms/values appear; the phone-size e2e page text is checked for payment, balance, deposit, refund, invoice, booking refs and `$` amounts | **Met** | V: "US10-AC6"; E: scenario; Shot 12, 13 | "Manual inspection" was done by the AI in screenshots only. **Team inspection not yet performed.** Client-side projection shows intended visibility, **not** production authorization |
| US10 | AC7 | A guide who was never given the latest version | The departure leaves | This is visible afterwards as a recorded event | "Simulate departure event" records a handoff incident (latest vs acknowledged version) when the latest version is not acknowledged, shown on Manifest Monitoring and as an ops notification. D-4466 is seeded with one. Departure `status` is **not** changed (no go decision is invented) | **Partly Met** | V: "US10-AC7"; Shot 15 (list shows D-4466) | The system can see *acknowledgement*, not *delivery*, so "never given" is approximated as "latest version not acknowledged". No source defines "given" |

Also exercised for US10: offline snapshot labelled "may not be current", offline acknowledgement queued on the phone and unknown to operations until restore (V: "offline", E: "offline snapshot", Shot 14); issuing a version does not carry over an old acknowledgement (V: "manifest version changes").

## Summary

| Story | Criteria available | Met | Partly Met | Missing (pending source) |
|---|---|---|---|---|
| US1 | 12 (9 in M2 text + AC1–3 absent) | 8 | 1 (AC11) | 3 |
| US13 | 5 | 5 | 0 | 0 |
| US10 | 7 (4 in M2 text + AC1–3 absent) | 3 | 1 (AC7) | 3 |

Of the **18** criteria explicitly available in M2: 16 Met, 2 Partly Met, 0 Missing. Six further criteria (US1/US10 AC1–3) are unevaluated.

## Results of the verification runs (actual)

Run on the delivered code, Node v26.14.0, Chromium headless shell 159 (Playwright):

* `npx tsc --noEmit` — no errors. `npm run build` — success.
* `npx vitest run` — **1 file, 32 tests, 32 passed.**
* `npx playwright test` — **7 tests, 7 passed** (6 scenario tests + screenshot capture).

**Not verified:** other browsers or real phones; screen-reader behaviour; a formal WCAG audit; human review of this audit against the M1 document; `waiver_outdated` (waiver version ≠ 4.2) has logic but **no fixture, test or screenshot**.
