# What the AI tool added that nobody asked for, and what each addition assumes about BRAT

This is the Section 7 "backward check" list in one place. Every item is an actual behaviour of the delivered code; none was added to satisfy the rubric. The full element-by-element trace (94 rows) is `backward-audit.md`; the formal write-up is Section 7.6 of `Section_7_Prototype_and_Audit.md`. All decisions below are the AI's **recommendations**; nobody on the team has reviewed them.

There are two tables:

* **Part 1** (sections A to E): additions *inside* the three stories (US1, US10, US13) that no requirement or criterion asked for.
* **Part 2** (section F): features and screens that are *not part of any of the three user stories at all*.

**Origin key.** *Prompt 1*: the original generation prompt asked for something of this kind, but the BRAT user stories and business requirements did not. *Implementation*: the AI added it on its own while building. *Revision*: the AI added it while applying the revised US13.

---

# Part 1. Additions inside the three stories

## A. Additions that change or extend the business model (the important ones)

| # | What the tool added | Origin | What it assumes about BRAT's business | Recommendation | Who must validate |
|---|---|---|---|---|---|
| 1 | **"Check in group" button and a stored `checked_in_at` timestamp** (B-58) | Implementation (Prompt 1 only listed "check-in information") | BRAT records a check-in result per booking. The data model has no check-in field, and the criteria say only "cleared to board" | Revise: label as a proposed model extension, or remove | Keisha |
| 2 | **Review history kept forever**, with every attempt and submission outcome (B-30, B-46) | Prompt 1 asked for "history or current details"; the persistence is Implementation | Waiver-review history is wanted and affordable to store. **The data dictionary says review history is not kept** | Revise: propose as an extension or collapse to the current review | Team (data model) |
| 3 | **Manifest content stored per version, plus the phone's offline cache** (B-69) | Implementation (Prompt 1 allowed a "cached snapshot") | Old manifest versions can be re-read. **The dictionary says only the version number is stored** | Revise: propose as the extension US10's offline story needs | Team (data model) |
| 4 | **`medical_note` free-text field** (B-65) | Implementation (the US10 story asks for medical notes) | One free-text note per participant is the right shape. The dictionary has no medical field | Revise: open question | Dr Walsh, Jake |
| 5 | **Unknown payment status blocks boarding** (B-55) | Implementation | An unconfirmed payment must stop check-in. This is payment policy, and nobody knows who processes payments (OQ-15). The criterion says only "show unknown and confirm with the organiser" | Revise after OQ-15 | Keisha, Maya |
| 6 | **`PaymentCorrection` structure and a payment-history screen** (B-83) | Revision (US13-AC5 asks only that the change be *kept*) | History belongs in its own entity, and every reservations user may read it. The M2 model has no element for it (OQ-24) | Accept the record; revise the screen; propose the entity | Maya (who may read raw history) |
| 7 | **Hidden `office_exception_note` field** holding refund detail (B-84) | Revision | Refund detail can sit on the booking until an office exception record exists. That record is not built | Fixture only; replace later | Maya |
| 8 | **History masking and an identical-refusal rule**: an earlier refund-pending shows as "Paid in Full" even in history; correcting to the displayed value is refused with the same message as a normal paid booking (B-85, B-86) | Revision | The desk must never learn of a refund, even through history. Derived from Tom's "office matter"; **Tom has not confirmed** | Accept; validate | Tom |
| 9 | **Only Reservations Staff can record or correct payments** (B-87) | Revision | Maya may not correct payments, although she is the likely OQ-15 owner | Retain; ask | Maya |
| 10 | **Payment corrections never create a manifest version** (B-88) | Revision | Only guide-relevant changes should version the manifest | Accept; confirm | Team |
| 11 | **Date-of-birth change guard**: correcting a date of birth that flips minor/adult withdraws clearance and needs a fresh review (B-32) | Implementation | A changed age invalidates a verified waiver. Found because editing a DOB could silently drop guardian consent | Accept with a team ruling | Dr Walsh, Keisha |
| 12 | **"Name this place" creates a real participant record** from just a name (B-28) | Implementation | Staff may create participants with minimal data and no audit trail | Retain; flag | Keisha |
| 13 | **Balance and deposit amounts** ($316.00, $120.00) as stored fields (B-52) | Prompt 1 ("where supported by the mock scenario") | The system stores money amounts. The model has `payment_status` only | Retain as fixtures; propose or drop | Maya, Tom |
| 14 | **Internal reservations note** field (B-59) | Prompt 1 (listed under "never show the guide") | Reservations keep free-text notes on bookings. It exists mainly so tests can prove the guide never sees it | Retain as test fixture | Keisha |
| 15 | **Manifest issued by pressing a button** (B-74) | Prompt 1 (an "issue an updated manifest" step) | A person issues each version. M2 says the *system* issues and notifies | Revise: state the deviation | Team |
| 16 | **One persona plays both check-in staff and reservations reviewer** (B-44) | Prompt 1 (three personas) | The two M2 actors are the same person. Keisha owns the review, but check-in staff may be someone else | Disclose | Keisha |

## B. Supporting features nobody required (usability and presentation)

| # | What the tool added | Origin | What it assumes | Recommendation |
|---|---|---|---|---|
| 17 | **Search and filter chips** on readiness and payment lists (B-23, B-24, B-50). The refund chip from the first build was removed | Prompt 1 (it labelled these "proposed usability features") | Staff scanning 60-80 people at peak want to narrow lists | Accept; not a business requirement |
| 18 | **Five dashboard count tiles with the tool's own definitions** (B-15), e.g. "readiness issues = not ready + unnamed, excluding pending" | Prompt 1 asked for metrics; the definitions are Implementation | Those definitions match what Maya means. No baseline or target exists | Accept; state the definitions |
| 19 | **Extra in-app notification kinds** beyond the one US10-AC4 requires (B-05) | Implementation | Staff and ops want pushed notices as well as roster status | Retain as demo support |
| 20 | **Guide-facing wording** ("Verified complete", "Not verified", "Pending review") and a **guardian-consent badge** (B-63, B-64) | Implementation | The guide should see consent separately, in these words | Retain; confirm with Jake |
| 21 | **Combined "Cleared to board" status** from separate payment and participant gates (B-57) | Implementation | A booking is "cleared" only when both are clear | Retain |
| 22 | **Pseudo review references** `NOT-QUEUED-n`, `WITHDRAWN-n` (B-48) | Implementation | One history row per event is needed; they are not real references | Retain (internal) |
| 23 | **`refunded` and `credited` display as "Payment Status Unknown"** | Revision | These dictionary values, absent from the revised mapping, must not be shown as paid | Open: the team must decide |

## C. Demonstration-only utilities (not BRAT features)

| # | What the tool added | Origin | What it assumes | Recommendation |
|---|---|---|---|---|
| 24 | **Role switcher** (B-08) | Prompt 1 | A single prototype can simulate three roles with no real authentication; the route guard is client-side only | Retain for the prototype only |
| 25 | **Simulation clock** (+120 s, +15 min, +2 h, run/pause) and **reset** (B-03, B-09, B-12) | Prompt 1 | Time-based failures can be reproduced on demand | Retain for demonstration |
| 26 | **Queue-failure, offline, older-acknowledgement, late-change and departure simulators**, plus a **guided scenario** (B-10 to B-13) | Prompt 1 (except "Issue next version (adds a late change)", which edits a medical note and was the AI's own choice) | Failures can be triggered on demand | Retain; excluded from product scope |

## D. Additions that were found and then fixed or removed

| # | What the tool added | What happened |
|---|---|---|
| 27 | **"Refund Pending" shown to the desk** (badge, filter chip, drawer note, guidance text, internal note) | Followed the earlier US13-AC4 wording. Removed when US13 was revised. The chip and drawer note were the AI's own elaborations |
| 28 | **Fixed 15-minute acknowledgement window** (B-89) | From M2's assumption A3, which was disproved on Dec 1. Replaced by a check against the departure's scheduled start (US10-AC4), with new tests |
| 29 | **"Simulation note" on the offline manifest screen** (B-71) | It leaked server knowledge to an offline phone. Found by the first audit and removed |

## E. Things that were checked for and are **not** present

A readiness *percentage*, export or download functions, a payment provider or card fields, any office exception or refund workflow, and manually invented departure categories do not exist in the application and are not claimed.

---

# Part 2. Features and screens that are not part of any of the three user stories

US1, US10 and US13 describe three things: finding missing participant information, giving the lead guide a versioned manifest, and showing payment status at check-in. The items below serve none of those stories directly. Most of them came from **Prompt 1's screen list and design brief**, not from the user stories, so the "Origin" column says which. "Closest story" names the story each loosely supports, or "none".

## F. Outside-the-stories table

| # | What the tool added | Where | Closest story | Origin | What it assumes about BRAT's business | Recommendation | Who must validate |
|---|---|---|---|---|---|---|---|
| F1 | **Operations Overview dashboard**: greeting, one-line status sentence, five count tiles (upcoming departures, participants expected, with readiness issues, waivers pending review, unacknowledged manifests) (B-14, B-15) | `/` | none (loosely O1, O3) | Prompt 1 (screen 1) | Operations wants a morning summary page. "Expected" = places held on non-cancelled bookings; "readiness issues" = not ready + unnamed, excluding pending. No baseline or target exists | Retain; state the definitions | Maya |
| F2 | **Upcoming-departures table** with a readiness bar, "needs attention" count and manifest status per departure (B-16) | `/` | none (loosely US1, US10) | Prompt 1 | Staff manage by departure and want all departures side by side | Retain | Maya |
| F3 | **"Needs attention" list** with deep links to the participant, booking or departure (B-17) | `/` | US1 (the list of gaps) | Prompt 1 | Severity order (red before amber) and wording are the tool's. M2's W13 asks only that gaps be listed by name to staff | Retain | Keisha |
| F4 | **Departures list and Departure Detail** with tabs (Overview, Participant Readiness, Reservations, Manifest), departure facts and a segmented readiness bar (B-18 to B-22) | `/departures`, `/departures/:id` | none (a container for US1, US10, US13) | Prompt 1 (screens 2) | Work is organised per departure. Includes already-departed trips. **`capacity_limit`, status and planned return are shown but capacity is not enforced** | Retain; note the capacity limit is display only | Maya |
| F5 | **"Prototype readiness is not departure authorisation" callout** (B-21) | Detail, Readiness | none | Prompt 1 | A fully ready roster must not imply a go decision; that belongs to other stories (US5, US8, US15) | Retain; it prevents a false impression | Team |
| F6 | **Notification bell and panel** per role, with unread badge (B-04) | top bar | US10-AC4 only | Prompt 1 ("notifications") | In-app notices are the delivery channel. No SMS, e-mail or push | Retain | Maya |
| F7 | **Role-based navigation and route guard** (staff 5 screens, ops 4, guide 1) (B-01, B-02) | sidebar, router | none (loosely US10-AC6, US13-AC4) | Prompt 1 (roles) | Which role sees which screen is the tool's design. **No permission list exists (E20).** Maya can see readiness but not payments | Retain, labelled; real permissions are future work | Maya, Tom |
| F8 | **Persona chip, avatar initials and invented staff ids** `S-001`…`S-004` (B-06) | top bar, sidebar | none | Prompt 1 | Staff id formats are proposed in the dictionary; the personas stand in for real accounts | Retain | none |
| F9 | **Simulated clock chip** in the top bar ("paused / live") (B-03) | top bar | none (supports US1-AC9, US10-AC4) | Prompt 1 | The app has its own "now". Real BRAT would use real time | Retain for the prototype only | none |
| F10 | **Brand and visual design system**: forest-green identity, logo, typography, cards, drawers, toasts, badges | all screens | none | Prompt 1 (design brief) | Look and feel is the tool's; polish is not graded | Retain; no business meaning | none |
| F11 | **Browser storage persistence** (`localStorage`), so data survives a reload | all | none | Prompt 1 | State lives on one device; nothing is shared between users | Retain for the prototype only | none |
| F12 | **Fixture data beyond the stories**: a Kayaking departure (D-4478, lead Marcus Webb), a Mountain Adventure departure (D-4485), and a departed trip D-4466 with a seeded missed-handoff incident; 39 invented participants and 14 bookings | data | none (they exercise the stories) | Prompt 1 (mock scenario) | These activities, guide names and numbers are plausible, not BRAT's real data | Retain; all fictional | none |
| F13 | **Waiver Review as its own screen** with a six-step flow indicator, a reviewer response form with editable interface fields, and "Load: scenario" shortcut chips (B-37 to B-45) | `/waiver-review` | US1 (AC8 to AC12) | Prompt 1 (screen 4) | Staff and reviewer work on one screen. The scenario chips exist only to demonstrate failure paths; a real reviewer would not have them | Retain; demo chips are labelled | Keisha |
| F14 | **Manifest Monitoring screen**: four summary tiles, a table of departures with elapsed time, a departure drawer with the acknowledgement record and notifications sent (B-77 to B-82) | `/monitoring` | US10 (AC4, AC5, AC7) | Prompt 1 (screen 7) | Operations wants one monitoring page. The screen itself is not named in US10 | Retain | Maya |
| F15 | **Participant drawer with a full "correct participant information" form** (name, date of birth, weight, emergency contact, medical note, guardian name and relationship) (B-29, B-31) | `/readiness` | US1-AC3, AC6 | Prompt 1 | Staff may edit any of these fields freely. **Edits are not logged**; M2's append-only rule covers decisions, not participant edits | Retain; edit audit is an open question | Keisha, Dr Walsh |
| F16 | **Booking drawer extras**: organiser email, places held vs named, participants list linking to readiness (B-49, B-60) | `/reservations` | US13 (context) | Prompt 1 | Desk staff want booking context beside the payment status | Retain | Keisha |

## What the stories needed but the tool did **not** build

Not added, and not claimed: guide qualification checks (US5), scheduling conflicts (US6), equipment and vehicle seats (US8), approved exceptions and who-was-told (US12, US14), departure outcomes and the go/no-go decision (US15), near-miss reports (US16), real authentication, a payment provider, a backend, and real notification channels.

## Summary

- **Counts.** `backward-audit.md` classifies 94 interface elements as 30 Required, 36 Supporting UI, 9 Demo-only and 19 Unapproved additions. Part 1 groups the unapproved and related findings by what they assume; Part 2 lists the features that sit outside the three stories entirely.
- **Strongest examples to cite:** #1 (no check-in field exists), #2 (contradicts the data dictionary), #5 (invented payment policy), #6 (an entity the M2 model lacks), F7 (a permission design no source defines) and F15 (participant edits are not audited).
- **Not yet validated by anyone:** every recommendation above. Items needing a stakeholder are named in the last column.
