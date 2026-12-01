# Backward audit: where did each screen element come from?

Every screen and meaningful UI element is traced back to a requirement or criterion and a model element. Anything the AI added that no source asked for is classified **Unapproved addition** and judged.

**Classification key**
* **Required**: a source (M1/M2 story, criterion, workflow step, dictionary, §6) directly asks for it.
* **Supporting UI**: needed to make a required thing usable, but its specifics are the tool's choice.
* **Demo-only**: exists to demonstrate criteria; not a BRAT feature.
* **Unapproved addition**: behaviour or data nobody asked for.

**Decision key**: *Retain*; *Revise* (keep, but change/label before submission); *Remove*.

Model references use M2 names (`Departure.manifest_version`, `Waiver.waiver_status`, W-steps, §6(c)/(d), A2/A3, C2/C3/C4). `EXT` = persistent data or structure that is **not** in the approved ERD.

## 1. Global layout and shell

| ID | Screen | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|---|
| B-01 | All | Role-based sidebar (staff 5 items, ops 4, guide 1) | Task §5–6 (not an M2 requirement); E18 "guide gets the manifest, not money" | none | Supporting UI | No documented permission matrix exists (E20: "no list of what anyone can decide"). Which role sees which screen is the tool's design. Maya can view readiness but not payments | Retain; list in open questions |
| B-02 | All | Route guard redirecting a role away from screens it cannot use | US10-AC6, US13-AC4 (guide never sees payment) | none (client-side) | Supporting UI | Client-side only; **not** authorization | Retain, labelled |
| B-03 | All | Top bar: breadcrumbs, simulated date/time chip with "paused/live" | Task §4 | `clock` (EXT) | Supporting UI | The app has a simulated "now". Real BRAT would use real time | Retain |
| B-04 | All | Notification bell and panel (per role) | **US10-AC4** "Operations Manager is notified" | `notifications` (EXT) | Required (for ops); see B-05 for the rest | In-app only, no SMS/e-mail/push (task) | Retain |
| B-05 | All | Extra notification kinds: `review_unverified`, `review_queue_failed`, `review_rejected`, `review_completed` to staff; `manifest_acknowledged` to ops | §6(d) says check-in staff *see* the result on the roster, and does not ask for a notification | `notifications` (EXT) | **Unapproved addition** | Staff want a pushed notice as well as roster status. Ops want to be told of an acknowledgement (used by demo step 28) | Retain as demo support; **Revise**: note in the defense that only the AC4 notification is required |
| B-06 | All | Persona chip, avatar initials | Task §5 | `Staff` (`S-001`…) | Supporting UI | Staff IDs `S-001`–`S-004` are proposed formats (dictionary marks them proposed) | Retain |
| B-07 | All | **Prototype Demo Controls** panel (dark, dashed border, collapsible) | Task §18 | none | Demo-only | None | Retain; excluded from product scope |
| B-08 | Demo panel | **Role switcher** | Task §5 "testing utility" | none | Demo-only | Simulated authentication | Retain |
| B-09 | Demo panel | Clock: +120 s, +15 min, Run live / Pause; default **paused** | US1-AC9, US10-AC4 | `clock` (EXT) | Demo-only | Default paused is the tool's choice so the seeded 120 s review does not expire during a recording | Retain |
| B-10 | Demo panel | Simulate queue failure (one-shot) | US1-AC12 | `queueFailureArmed` (EXT) | Demo-only | One-shot rather than persistent | Retain |
| B-11 | Demo panel | Go offline / Restore | US10 offline | `connectivity`, `deviceCache`, `pendingAcks` (EXT) | Demo-only | A single global "guide phone" connectivity flag | Retain |
| B-12 | Demo panel | Simulate older-version ack; simulate departure; **Issue next version (adds a late change)**; Reset | US10-AC5, AC7; task §18 | `departureEvents` (EXT) | Demo-only | The last one is **not in the task's control list**: it edits a participant's medical note and issues a version so a late change can be shown | Retain, labelled |
| B-13 | Demo panel | Guided scenario checklist with Go buttons | Task §19 | none | Demo-only | None | Retain |

## 2. Operations Overview (`/`)

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-14 | Greeting, role, date, one-line status sentence | Task §7 | derived | Supporting UI | Copy is invented | Retain |
| B-15 | **Summary metrics** (5 tiles) | Task §7; O1/O3 only loosely ("catch problems", "correct list") | derived from `Departure`, `Booking`, `Participant`, `Waiver` | Supporting UI | **Definitions are the tool's own.** "Readiness issues" = not-ready + unnamed (excludes pending). "Expected" = places held on non-cancelled bookings. "Waivers pending" = open reviews. No source defines these metrics, and none has a baseline or target | Retain; **Revise**: add definitions to the defense |
| B-16 | Upcoming-departures table (ref, activity, date, time, guide, expected, ready bar, attention, manifest) | Task §7; W12 (readiness check) | `Departure`, `StaffAssignment.role_type=lead` | Supporting UI | "Needs attention" = pending + not ready + unnamed | Retain |
| B-17 | **Needs attention** list with deep links to participant/booking/departure | **W13** "System lists each gap by name to staff"; US1-AC4/6/7; US10 | derived | Required | Severity order (red before amber) and wording are the tool's | Retain |

## 3. Departures and Departure Detail

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-18 | Departures list (includes already-departed D-4466) | Task §6 | `Departure` | Supporting UI | History is shown | Retain |
| B-19 | Tabs Overview / Participant Readiness / Reservations / Manifest (Reservations hidden for ops) | Task §8 | `Departure`→`Booking`→`Participant` | Supporting UI | Ops cannot open Reservations | Retain |
| B-20 | Segmented readiness bar and legend (ready / pending / not ready / **hatched** unnamed) | US1-AC4 "counted" | derived | Required (counts) / Supporting (visual) | Colour+hatching mapping | Retain |
| B-21 | Callout: readiness is not departure authorisation | Task §8; scope exclusions (US5, US8) | `Departure.status` unchanged | Supporting UI | None; avoids implying clearance | Retain |
| B-22 | Departure facts (capacity limit, status, planned return) | Dictionary `capacity_limit`, `status`, `return_at` | `Departure.*` | Supporting UI | `capacity_limit` is shown but **C4(a) is not enforced** by the prototype | Retain; note limitation |

## 4. Participant Readiness (`/readiness`) — US1

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-23 | **Search** by name or booking reference | Task §9 "proposed usability" | none | Supporting UI | **Not a business requirement** | Retain |
| B-24 | **Filter chips** (9) with live counts | Task §9 "proposed usability"; filters map to AC4–AC8 conditions | derived | Supporting UI | **Not a business requirement.** "Missing guardian consent" and "Unverified review" are defined by issue codes | Retain |
| B-25 | Roster columns: waiver, guardian consent (n/a for adults), emergency contact, readiness, outstanding issue, action | US1 intent; C2; §6(c) row 4 | `Waiver.waiver_status`, `guardian_consent_status`, `Participant.emergency_contact` | Required | Only the **first** issue is shown in the row (+n more); the order is hard-coded (waiver, guardian, contact, weight) | Retain; **Revise** (show all issues in row) if time allows |
| B-26 | Per-row action label ("Request review", "Retry review", "Fix contact"…) | US1-AC12 (retry), AC5, AC6 | derived | Supporting UI | Label is chosen from the first issue; every button just opens the drawer | Retain |
| B-27 | Unnamed Place N rows, marked "Derived from places held" | **US1-AC4** | `Booking.places_held`, count of `Participant` rows | Required | Numbering runs across bookings (1, 2, …), not per booking | Retain |
| B-28 | **Name this place** form (adds a real `Participant`) | AC4 only says list and count; C4(a), test T1 cap naming at `places_held` | `Participant` insert | **Unapproved addition** | Staff can create participants with just a name and optional DOB, with no audit trail | Retain (needed to resolve AC4 gaps); flag in the defense |
| B-29 | Participant drawer: problems, waiver, guardian consent, personal information, review history | Task §9 | `Participant`, `Waiver` | Supporting UI | None | Retain |
| B-30 | **Review history** list (every attempt, with outcome messages) | Task §9 "review history or current review details" | `reviews[]` (EXT) | **Unapproved addition** | **Contradicts the dictionary**: `review_reference` says "Review history is not kept". The prototype keeps every attempt | Retain for demo; **Revise**: propose as a model extension (OQ) or collapse to "current review" |
| B-31 | *Correct participant information* form (name, DOB, weight, emergency contact, medical note, guardian name/relationship) | **US1-AC6** (emergency contact) | `Participant.*`, `Waiver.guardian_name/relationship` | Required (contact) / Supporting (rest) | Staff may edit DOB and guardian fields freely. Corrections are **not** logged (C3 covers only decisions) | Retain; open question on edit audit |
| B-32 | **DOB-change guard**: if a correction flips minor/adult, clearance is withdrawn (`unverified`) and a fresh review is needed | C2; "no manual override of safety requirements" | `Waiver.waiver_status`; pseudo-attempt `WITHDRAWN-n` | **Unapproved addition** (safety) | Found while preparing this audit: without it, editing a DOB removes the guardian requirement. The rule itself is the tool's | Retain; needs a team ruling |
| B-33 | Rules for **date of birth missing** and **weight missing on rafting** | Dictionary: DOB "required for ready"; weight "needed for ready on rafting" | `Participant.date_of_birth`, `weight` | Required (dictionary) | "Rafting" is detected by the substring `rafting` in `activity_name`: fragile. No fixture currently shows the weight case | Retain; **Revise** (use an activity lookup, as the dictionary proposes) |
| B-34 | Waiver-version rule (only 4.2 counts) | Dictionary `version` | `Waiver.version` | Required (dictionary) | Version `4.2` hard-coded. **No fixture, test or screenshot**: unverified | Retain; add a fixture |
| B-35 | Emergency-contact conflict match by **name** | **US1-AC6**, C2 | `Participant.emergency_contact` | Required | Contact stored as one string; the part before the first comma is compared to participant names | Retain; known false-positive risk |
| B-36 | Status icons + text labels ("Verified complete", "Unreadable", "Paper received, pending review") | US1-AC5/7 | derived | Supporting UI | Label vocabulary is the tool's | Retain |

## 5. Waiver Review (`/waiver-review`) — US1

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-37 | Request panel (participant select + *Request waiver review*) | Sequence 6(a) step 1 "Open waiver check"; **AC12** | `Waiver.review_reference`, `review_requested_at` | Required | Anyone on the departure can be selected | Retain |
| B-38 | Reviews list with status badges and countdown | Task §11 | `reviews[]` (EXT) | Supporting UI | Uses the persisted attempts | Retain |
| B-39 | Facts grid (review ref, participant ref, departure ref, requested, deadline, waiver record, status, consent) | Task §11; §6(c) rows 3–4 | `reviewReference`, `participantReference`, `departureReference`, `waiverRecordReference` ↔ `Waiver.review_reference`, `Participant.participant_id`, `Departure.departure_id`, `Waiver.waiver_id` | Required | None | Retain |
| B-40 | Countdown ("2:00 left · clock paused") | Task §11; **A2** 120 s | `review_requested_at` | Required (as proposed) | Shown on the **simulated** clock; 120 s is a team proposal | Retain |
| B-41 | Six-step flow indicator | Task §11 (the six flows); §6(a) | derived | Supporting UI | Step 3 "Reviewer receives request" is assumed done the moment the request is queued | Retain |
| B-42 | **Reviewer response form** with six editable interface fields | §6(c) rows 3–4; **AC8, AC10, AC11** | interface-only fields mapped in §5 dictionary | Required | Fields are editable *on purpose* so mismatches can be shown | Retain |
| B-43 | **"Load:" scenario chips** (valid, empty, missing status, incomplete, guardian missing, wrong ref, wrong participant) | Task §11 failure paths | none | Demo-only | A real reviewer would not have shortcuts that fill failing payloads | Retain, labelled in the guide |
| B-44 | Reviewer and check-in staff on one screen, both played by Keisha | M2 §6 names *Check-in staff* and *Reservations reviewer* as separate actors | none | **Unapproved addition** (merge of two roles) | The prototype collapses two actors into one persona. Keisha "owns the business review" (§6(c) row 1), but check-in staff may be someone else | Retain; **Revise**: say so in the defense |
| B-45 | Rejection of `not_required` for a minor and of a mismatched `waiverRecordReference` | §6(c) row 4 ("not_required only after an affirmative applicability determination"; record reference must match) | `Waiver.guardian_consent_status`, `waiver_id` | Supporting UI | Extra validation inferred from the dictionary text, not an explicit rule | Retain |
| B-46 | "Activity on this review" log | Task §11 | `reviews[].submissions` (EXT) | **Unapproved addition** | Same extension as B-30 | Retain / Revise with B-30 |
| B-47 | Superseding: a fresh review invalidates the old one and prior clearance | **§6(c) row 6** "A new review invalidates any prior clearance" | `Waiver.waiver_status` → pending | Required | None | Retain |
| B-48 | Pseudo-references `NOT-QUEUED-n`, `WITHDRAWN-n` | AC12; B-32 | `reviews[]` (EXT) | **Unapproved addition** | Needed to keep one attempt row per event; not real review references | Retain; internal |

## 6. Reservations and Check-in (`/reservations`) — US13

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-49 | Booking table (ref, organiser, places held/named, booking status, payment badge, outstanding, check-in, boarding) | Task §12 | `Booking.*` | Required (payment, status) / Supporting | None | Retain |
| B-50 | Payment filter chips | Task §12 (not requested explicitly) | none | Supporting UI | Not a business requirement | Retain |
| B-51 | Payment badges: Paid in Full / Balance Owed / Invoiced / Refund Pending / Unknown | **US13-AC1–AC5** | `Booking.payment_status` | Required | `refunded`, `credited` are shown as "Refunded"/"Credited" (no AC). Label for `deposit_recorded` and `balance_due` is the same ("Balance Owed") per AC2 | Retain |
| B-52 | **Outstanding balance and deposit amounts** (`$316.00`, `$120.00`) | Task "where supported by the mock scenario"; D-01 shows $120/$316 | `Booking.balance_due_amount`, `deposit_amount` (EXT) | **Unapproved addition** (persistent fields) | The ERD has `payment_status` only, no amounts. Added fields are fixture numbers, not money handling | Retain; propose or drop (OQ) |
| B-53 | *Record balance payment* with a two-step "Confirm payment received" | **US13-AC2**; W6, W24 "staff record" | `Booking.payment_status` → `paid_in_full` | Required | "After an external payment outcome is confirmed". The prototype cannot verify that | Retain |
| B-54 | *Record confirmed status* select (for Unknown) | US13-AC5 "confirm it with the organiser" | `Booking.payment_status` | Supporting UI | Staff may set any status except unknown, including `refund_pending` | Retain; no policy exists |
| B-55 | Unknown payment **blocks** "Cleared to board" | AC5 says show unknown and tell staff to confirm; it does not say block | derived | **Unapproved addition** | The tool chose to block boarding. No payment policy is documented (OQ-15) | Retain; **Revise** after Keisha/Tom decide |
| B-56 | Invoiced and Refund Pending do **not** block | AC3, AC4 | derived | Supporting UI | "No undocumented collection rule" is the task's instruction; whether a refund-pending booking should block is open | Retain |
| B-57 | **Boarding clearance**: two gates (Payment, Participants) combined into "Cleared to board" | **AC2** "not shown as cleared to board"; C3 payment never clears a safety gap | derived | Supporting UI | The combined concept and its wording are the tool's | Retain |
| B-58 | **Check in group** button, `checked_in_at` timestamp, "Checked in" badge | AC2 mentions *cleared to board*, never an action or a check-in record. Task lists "check-in information" | `Booking.checked_in_at` (EXT) | **Unapproved addition (the clearest one)** | The ERD has **no check-in entity or field**. W16 says staff check in participants, but no stored result is specified | Retain for the demo of the gate; **Revise**: state as proposed extension or remove |
| B-59 | **Internal reservations note** (staff only) | **US10-AC6** "no internal notes", **E18** | `Booking.internal_note` (EXT) | **Unapproved addition** | There is no such field in the ERD. It exists so the guide projection can be *shown* to exclude it | Retain as test fixture; flag |
| B-60 | Participants list inside the booking drawer, linking to readiness | Task §12 "associated participants" | `Booking`→`Participant` | Supporting UI | None | Retain |
| B-61 | No refund can be completed here; no card fields | AC4; task | none | Supporting UI | Deliberate omission of W24 recording for now | Retain |

## 7. Participant Manifest (`/manifest`) — US10

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-62 | Header: activity, date/time, ref, guide, "Manifest Version N · Issued at …", ack status | US10 story; task §13 | `Departure.manifest_version`, `manifest_issued_at`, `manifest_ack_version` | Required | None | Retain |
| B-63 | Participant cards: name, waiver label, emergency contact | US10 story ("waiver status…"); E18 "names, emergency contacts, medical flags, whether the waiver's complete" | `Participant.name`, `emergency_contact`, `Waiver` | Required | **Guide-facing waiver vocabulary is invented** ("Verified complete", "Not verified", "Pending review"…) | Retain |
| B-64 | **Guardian consent badge** on a minor's card | US10 story names "waiver status"; E18 says "whether the waiver's complete" | `Waiver.guardian_consent_status` | Supporting UI | Assumes the guide should see consent separately | Retain; confirm with Jake/Erin |
| B-65 | **Medical flag / note** | US10 story "medical notes"; E18 "medical flags" | `Participant.medical_note` (EXT) | **Unapproved addition** (persistent field) | **No medical field exists in the dictionary**, although the story requires it. Free-text note invented | Retain; open question |
| B-66 | **Late changes** block ("Late changes in Version N") | US10 story "late changes" | derived by diffing snapshots | Supporting UI | The set of "relevant change" kinds (added, removed, waiver, guardian, contact, medical, unnamed count) is the tool's | Retain |
| B-67 | **Acknowledge Manifest Version N** | US10 story "record that I received it"; `manifest_ack_version/_at` | `Departure.manifest_ack_version`, `manifest_ack_at` | Required | The guide taps a button. M2's offline note says *staff* "record acknowledgement when received" | Retain |
| B-68 | Online/Offline chip and **offline snapshot banner** ("may not be current") | US10 story "no phone signal"; task §13; M2 offline handoff note | `connectivity`, `deviceCache` (EXT) | Supporting UI | None | Retain |
| B-69 | **Stored manifest content per version** (`manifestSnapshots`, `deviceCache`) | "Offline: last locally available issued manifest" | `manifestSnapshots[]`, `deviceCache` (EXT) | **Unapproved addition** | **Contradicts the dictionary**: `manifest_version` says "Only the number is stored, not the manifest content, so an old version cannot be reread. Limit of this model." The prototype stores content, so the model's stated limit does not apply | Retain; **Revise**: propose as the model extension needed for US10-offline |
| B-70 | **Pending acknowledgement on the phone** (`pendingAcks`) and "Operations has NOT received it" message | Task §13 | `pendingAcks`, `ackLog` (EXT) | Supporting UI | Queue-and-send-later behaviour is assumed | Retain |
| B-71 | *(Removed)* a "Simulation note" that told the offline phone "operations has since issued Version N" | none | derived | Demo-only | It **leaked server knowledge to an offline phone**, which the task forbids pretending. Found during this audit | **Removed** from the code. The offline view now shows only what the phone holds |
| B-72 | Version history (collapsible), "Outdated" and "You acknowledged" badges | Task §13 "previously acknowledged version can become outdated" | `manifestSnapshots[]` | Supporting UI | Offline view only lists versions up to the one on the phone | Retain |
| B-73 | Unnamed places shown to the guide as a count | US1-AC4 intent | derived | Supporting UI | The guide is told places exist without names | Retain |

## 8. Staff/Ops manifest panel and Manifest Monitoring — US10

| ID | UI element | Requirement / criterion | Model element | Class | Assumption introduced | Decision |
|---|---|---|---|---|---|---|
| B-74 | **Issue manifest vN+1** button (staff only) | **W15/W17**: "System issues manifest… notifies lead guide of changes" | `Departure.manifest_version`, `manifest_issued_at` | **Unapproved addition** (manual step) | M2 says the *system* issues and notifies. The prototype needs a human to press a button; nothing issues automatically when data changes | Retain; **Revise**: state this deviation |
| B-75 | "Changes since version N not yet issued" callout | W17 | derived | Supporting UI | None | Retain |
| B-76 | Staff view of "what the lead guide receives" | US10-AC6 inspection aid | projection | Supporting UI | None | Retain |
| B-77 | Monitoring summary tiles (4 states) | Task §15 | derived | Supporting UI | Counts exclude departed trips | Retain |
| B-78 | Monitoring table: departure, guide, latest, acknowledged, issued, ack time, elapsed, status, handoff | Task §15; US10-AC4/AC5 | `Departure.manifest_*` | Required | None | Retain |
| B-79 | Four statuses (Awaiting / Acknowledged / Not acknowledged / Older version acknowledged) | Task §15; AC4, AC5 | derived | Required | **Precedence rule**: after 15 min, "Not acknowledged" wins over "Older version acknowledged" | Retain |
| B-80 | **Recorded handoff incidents** list | **US10-AC7** | `handoffIncidents[]` (EXT) | Required (the event) / Unapproved (the stored structure) | M2 defines no entity for the recorded event. `DepartureDecision` could hold it but is out of scope | Retain; propose as an extension |
| B-81 | Departure drawer with ack record and notifications | Task §15 "selecting an issue must open…" | `ackLog` (EXT) | Supporting UI | Ack log is persisted | Retain |
| B-82 | "Simulate departure" never changes `Departure.status` | AC7 note: "not an automatic departure authorization policy" | `Departure.status` | Supporting UI | No go/no-go is invented | Retain |

## 9. Persistent data that is **not** in the approved ERD (summary)

| Item | Where | Why it exists | Contradicts the dictionary? | Proposed status |
|---|---|---|---|---|
| `ReviewAttempt[]` (+ submissions) | B-30, B-46, B-48 | Show history, deadlines, failure paths | **Yes**: "Review history is not kept" | Proposed extension or remove |
| `Booking.balance_due_amount`, `deposit_amount` | B-52 | Make Balance Owed concrete | No (not stored) | Proposed extension |
| `Booking.internal_note` | B-59 | Test US10-AC6 | No | Test fixture only |
| `Booking.checked_in_at` | B-58 | Demonstrate the boarding gate | No | Proposed extension or remove |
| `Participant.medical_note` | B-65 | US10 "medical notes" | **Gap**: story needs it, dictionary lacks it | Open question |
| `Waiver.paper_received`, `Waiver.signed_at = null` | US1-AC5, B-31 | Show "paper received"; allow a waiver row before a form is located | **Yes**: `signed_at` "Required" | Proposed extension / open question |
| `manifestSnapshots[]`, `deviceCache` | B-69 | Offline snapshot, late-change diff | **Yes**: "only the number is stored" | Proposed extension |
| `pendingAcks[]`, `ackLog[]` | B-70, B-81 | Offline ack queue and audit | No | Proposed extension |
| `handoffIncidents[]`, `departureEvents[]` | B-80 | US10-AC7 | No | Proposed extension |
| `notifications[]` | B-04, B-05 | AC4, extras | No | Prototype only |
| `clock`, `connectivity`, `queueFailureArmed`, `role` | B-03, B-08–B-11 | Simulation | No | Prototype only |
| Demo `S-001`…`S-004`, `P-nnnn`, `W-nnnn`, `R-nnnn`, `A-2nn` IDs | fixtures | Proposed ID formats in the dictionary | No | Proposed |

## 10. Genuine additions the tool made that nobody asked for (what to say in the defense)

1. **Check in group + `checked_in_at`** (B-58). The clearest invention: it assumes BRAT stores a check-in result per booking. *Decision: retain for the demo, list as a proposed extension.*
2. **Persisted review history and activity log** (B-30, B-46). It assumes history is kept, which the dictionary says it is not. *Decision: retain; resolve with the team.*
3. **Stored manifest content and the offline cache** (B-69). It silently overrides a stated model limitation. It is needed for the offline story. *Decision: retain; propose as an extension.*
4. **Medical note field** (B-65). The story requires medical notes, but the model has no field. The tool invented one. *Open question for Dr Walsh and Jake.*
5. **Manual manifest issuing** (B-74). W15/W17 say the system issues and notifies. *Revise or state as a deviation.*
6. **Unknown payment blocks boarding** (B-55) and **invoiced / refund-pending never block** (B-56). Both are payment policy, which the task said not to invent. *Revise after OQ-15.*
7. **Merging check-in staff and reservations reviewer** (B-44). *Disclose.*
8. **DOB-change safety guard** (B-32). A rule the tool added after noticing a bypass. *Retain; needs a team ruling.*
9. **Balance/deposit amounts** (B-52), **internal note** (B-59). Extra business fields.
10. **Five dashboard metrics with the tool's own definitions** (B-15), **search and filters** (B-23/B-24): usability features, no source requires them.
11. **Simulation note on the offline screen** (B-71). It contradicted the offline principle. *Found by this audit and removed from the code.*

Nothing in the list was invented to fill the audit: each is an actual behaviour of the delivered code.
