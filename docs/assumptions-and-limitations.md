# Assumptions and limitations

Status words: **Proposed** = team/tool design choice, not stakeholder-confirmed. **Open** = unresolved question in the systems analysis. **Simulated** = faked for the demonstration.

## A. Proposed thresholds (from M2)

| # | Assumption | Source | Effect in the prototype | Validate with |
|---|---|---|---|---|
| A2 | **120-second waiver review window.** No usable response in 120 s means the participant is unverified; a late response cannot clear them | M2 A2: "Proposed by the team. No interviewee gave this number" | `REVIEW_DEADLINE_SECONDS = 120` in `src/domain/time.ts`. If the real wait is longer, check-in will see false "unverified" flags | Keisha Williams and check-in staff |
| A3 | **Reworded.** M2's 15-minute acknowledgement window was disproved on Dec 1 (SI-3 answer 14, SI-2 answer 19); the final US10 criterion 4 says acknowledge **before the departure leaves** | Draft change M3-3 and assumption A3 | **Implemented in this revision**: the deadline is the departure's scheduled start (`ackDeadline` in `src/domain/manifest.ts`); the 15-minute constant was removed. No earlier warning exists, and a version issued after the scheduled start is late immediately | Jake Morrison, Maya Chen |
| A4 | One departure can need up to 32 reviews and Reservations can handle that | M2 A4: partly evidenced (D-12) | Not modelled (no reviewer capacity) | Keisha Williams |

## B. Open business questions (not decided by the prototype)

| Item | What is unknown | How the prototype behaves |
|---|---|---|
| **Payment processing party** (OQ-15) | Neither Tom nor Keisha knows who processes payments or refunds; both point to Maya | No provider assumed. Staff **record** outcomes after external confirmation. No card fields |
| **Pending-refund presentation** (revised US13-AC4) | Tom and Keisha disagreed on whether the desk sees a pending refund (E18). The revised criterion says Paid in Full. **Not yet confirmed with Tom** | Stored status kept; the desk reads Paid in Full with no refund indicator anywhere; refund detail kept in a field no screen renders. The office exception record is **not implemented** |
| **Who may read raw payment history / approve corrections** | Undecided | Only Reservations Staff can correct and see history; history shows desk-safe labels; no approval hierarchy invented |
| **`refunded` and `credited` statuses** | In the dictionary enumeration, absent from the revised US13 mapping | Display as Payment Status Unknown until the team decides |
| **`PaymentCorrection`** | No ERD element records a status change | Proposed model extension, not part of M2 |
| **Corporate collection rule** | None documented | Invoiced is shown as Invoiced and imposes no collection step |
| **Late/missing/unverified waiver at check-in** (OQ-20) | Customer handling is undecided; Tom: "I don't accept late waivers" (E15) | The participant stays not ready. No override exists |
| **Medical notes** | US10 asks for them; dictionary has no field | A free-text `medical_note` extension is used (backward audit B-65) |
| **Edit audit** | C3's append-only rule covers decisions, not participant edits | Edits are not logged |
| **Unknown payment blocking boarding** | Not stated | Unknown blocks "cleared to board" (B-55) |
| **Who may do what** (E20) | There is no written list | Roles/routes are the tool's design (B-01) |

## C. Missing source material

* **US1 and US10 criteria 1–3** are read from Section 4 of the rough draft and rated in the forward audit. The draft may still change.
* The M1 document, the interview transcripts and the case documents were not supplied. Evidence IDs were checked against M2's own citations only (traceability §3).
* **Wording conflict:** M2 US1-AC11 says "remains unverified"; M2 §6(d) and the task say "uncleared" (forward audit, AC11).
* **M2 inconsistency:** E18 is listed as supporting US10 while US13 also cites it.

## D. Simulated parts

| Area | What is faked | Consequence |
|---|---|---|
| **Authentication** | A role switcher. Route guards are client-side | No login, sessions or permissions. The guide data projection shows *intended* visibility; anyone with browser dev tools can read all LocalStorage |
| **Connectivity** | One "guide phone" online/offline flag; the phone cache updates only while online | Offline behaviour is a model of the story, not a service worker or real network handling |
| **Notifications** | In-app list and bell only | No SMS, e-mail or push (task). Whether Maya is notified is demonstrated, not delivered |
| **Time** | A simulated clock, **paused by default**, advanced by buttons or run live at 1× | All deadlines (A2, A3) use it, so a "real" 120 s never has to elapse |
| **Queue** | A one-shot "queue failure" switch | No real queue |
| **Review** | The "Reservations reviewer" is played by the same persona as check-in staff, with preset payloads | Not a real two-party workflow |
| **Departure events** | "Simulate departure" records an event but does not set `Departure.status` | No go/no-go decision (`DepartureDecision`) exists |

## E. Mock data
All people, bookings, amounts and dates are **fictional fixtures** (`src/domain/fixtures.ts`). Names such as Jordan Doyle and BRAT-248817 echo examples in M2's tests but are illustrative. The case-document and interview facts quoted in M2 were not reproduced as data. Fixtures were designed to trigger each criterion, so they are not representative of real BRAT volumes (a real departure can have 32 participants).

## F. LocalStorage
* Single key `brat-prototype-state`, schema version 3. A schema change discards saved state.
* About 5 MB browser quota; the state is far smaller, and quota errors are swallowed silently.
* Per-browser, per-origin, plaintext and user-editable. Two tabs can overwrite each other.
* Reset restores fixtures but does not remove the key.

## G. Features outside the three selected stories (not built, not claimed)
Guide qualifications and eligibility (US5), scheduling conflicts (US6), equipment and vehicle seats (US8), approved exceptions and who-was-told (US12, US14), departure outcome and go/no-go (US15), `StaffQualification` and `DepartureDecision` entities, capacity enforcement (C4(a) is respected only when naming participants), payment gateways, refunds, SMS/e-mail/push. A fully "ready" roster **does not** mean the departure is authorised.

## H. Technical limits
* Only Chromium (headless, Playwright) was exercised; no Safari/Firefox, real phones or screen readers.
* No formal WCAG audit was run. Colour pairs were chosen to meet normal contrast, but this was **not measured**.
* Production bundle is one ~587 kB chunk (no code splitting).
* shadcn/ui was not used; components are hand-written.
* `waiver_outdated` (version ≠ 4.2) logic has no fixture or test.
