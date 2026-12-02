# Demonstration guide (recorded defense, ~5 minutes of screen time)

**Start state:** click *Prototype Demo Controls → Reset demonstration data*. Clock is paused at **Sun Jul 12, 2026, 6:30 AM**.
**Starting role:** Keisha Williams (Reservations Staff). **Main departure:** `D-4471` Whitewater Rafting (lead guide Jake Morrison).
Seeded review `R-1042` (Hana Kim, paper waiver) opens at 6:30:00 with a 6:32:00 deadline, so keep the clock paused until step 6.

The 'Shot' column in this table uses the numbering of the superseded first build (`docs/initial-build/screenshots/`). Current figures (8) are in `docs/milestone3/screenshots/`, listed in `docs/milestone3/screenshot-index.md`. Steps 15 to 15c were updated for the revised US13, whose criteria follow the final numbering: AC5 correction history, AC6 payment status unknown.

| # | Do | Expect | Criteria | Shot |
|---|---|---|---|---|
| 1 | **Overview.** Read the header and five metrics. | "Good morning, Keisha." 3 upcoming departures, 38 expected, **6** with readiness issues, **1** waiver pending, **2** unacknowledged manifests. "Needs attention" lists 8 items. | metrics derived | 01 |
| 2 | Click row **D-4471**. | Departure Detail: segmented bar (7 ready, 1 pending, 4 not ready, 2 unnamed of 14), plus a callout that prototype readiness is not departure authorisation. | US1, AC4 | 02 |
| 3 | Tab **Participant Readiness**, or sidebar → *Participant Readiness*. | Roster of 14: Unnamed Place 1 and 2 listed as not ready; Dev Raman "On this departure"; Anika Raman "Unreadable"; Jordan Doyle guardian "Missing". Try filter chips and search "Raman". | AC4, AC6, AC7; filters | 03 |
| 4 | Click **Luis Ortega**. | Drawer: "No completed waiver on file". Buttons: *Request waiver review*, *Record paper waiver received*. | US1 | 04 |
| 5 | Click **Request waiver review**, then **Open in Waiver Review**. | Review `R-1043`, countdown 2:00, six-step flow at "Reviewer submits response". | AC8 (setup) | |
| 6 | Press **Empty response** chip then **Submit response**. | Red "Rejected at submission" naming both missing fields. Step 5 shows ✗. Participant is **Unverified** on the roster. | **AC8** | 06 |
| 7 | Back in the drawer: *Correct participant information* → change the emergency contact phone → *Submit corrected information*. | Toast "Corrected information saved"; readiness recalculated. | AC6 (correction) | |
| 8 | **Request fresh review** (drawer), then in Waiver Review press **Valid response** → **Submit response**. | Green "Accepted: waiver verified". Roster shows Luis **Ready**; summary becomes 8 ready / 3 not ready. | AC11 (fresh review), AC8 | 08, 09 |
| 9 | *(Optional AC9/AC10)* Waiver Review → `R-1042` (Hana Kim). Demo panel → **+120 seconds**. Press **Valid response** → **Submit**. | Hana becomes **Unverified**; the late response is **Rejected: response is late** and she stays unverified. | **AC9, AC10** | 07 |
| 10 | *(Optional AC11)* Drawer for Jordan Doyle → fresh review → chip **Guardian consent missing**. | "Accepted: paperwork gap recorded"; participant stays not ready. | **AC11** | |
| 11 | *(Optional AC12)* Demo panel → **Simulate queue failure**, then request a review. | "The review could not be queued." Participant Unverified; **Retry failed review** works. | **AC12** | |
| 12 | Sidebar → *Reservations & Check-in*, open **BRAT-251203**. | **Balance Owed** $316.00, boarding "Not cleared". | **US13-AC2** | 10 |
| 13 | Click **Check in group**. | Red "Check-in blocked: Balance owed…". | US13-AC2 | |
| 14 | **Record balance payment → Confirm payment received.** | Status **Paid in Full**. Check in again: still blocked ("2 not cleared") because payment never overrides participant safety. | US13-AC2, C3 | 11 |
| 15 | Switch departure to **D-4478** (Kayaking). Open each booking. | Paid in Full (no step); Balance Owed; **Invoiced** (never paid/balance); BRAT-260230 reads **Paid in Full**, identical to an ordinary paid booking, with no refund badge, filter or note; **Payment Status Unknown** (blank, never defaulted to paid, with "Confirm it with the organiser"). | **US13-AC1 to AC4, AC6** | Fig 3 to 5 |
| 15a | Open **BRAT-260145**, press **Correct payment status**, choose *Paid in Full*, press **Cancel**. | No history appears; nothing changed. | **US13-AC5** | |
| 15b | Press **Correct payment status** again, choose *Paid in Full*, **Save correction**. | Toast; status Paid in Full; *Payment status history* shows "Deposit Recorded to Paid in Full, corrected by Keisha Williams" and the time. Correct again to *Balance Due*: two entries, newest first. Reload the page: both remain. | **US13-AC5** | Fig 6 |
| 15c | Role **Jake** → manifest for D-4478. | Nothing about payment, refund or the correction appears; no new manifest version was created by payment changes. | **US13-AC4, US10-AC6** | Fig 7 |
| 16 | Departures → D-4471 → **Manifest** tab → **Issue manifest v2**. | "Manifest version 2 issued", awaiting acknowledgement; changes since v1 listed. | US10 | |
| 17 | Demo panel → role **Jake**. Resize to phone width (390 px) if you like. | Manifest Version 2, "Awaiting acknowledgement". No payment, balance, refund or booking reference anywhere on the page. | **US10-AC6** | 12, 13 |
| 18 | Tap **Acknowledge Manifest Version 2**. | "You acknowledged Version 2" confirmation. | US10 | |
| 19 | Demo panel → **Go offline**. | "Offline snapshot. It may not be current." Version 2 "saved on this phone"; status "unavailable offline". Acknowledging offline says it is saved on the phone and **not** received by operations. **Restore**. | US10 offline | 14 |
| 20 | Role **Keisha** → D-4471 Manifest → demo panel **Issue next version (adds a late change)** → **Simulate acknowledgement of older version**. | v3 issued; the older ack arrives; latest v3 **still not acknowledged**. | **US10-AC5** | |
| 21 | Role **Maya** → Manifest Monitoring. Demo panel → **+15 minutes** (nothing changes: the departure has not left), then **+2 hours** (past D-4471's 8:30 AM departure time). | D-4471 row: v3 issued / v2 acknowledged → **Not acknowledged**; panel shows "Departure leaves 8:30 AM"; bell shows the unacknowledged notice. D-4466 shows the recorded **missed handoff**. | **US10-AC4, AC7** | Fig 8 |
| 22 | Role **Jake** → **Acknowledge Manifest Version 3**. | "You acknowledged Version 3". | US10-AC5 | 16 |
| 23 | Role **Maya** → Monitoring. | D-4471 row **Acknowledged**, version 3 / version 3. | US10 | |
| 24 | *(Optional AC7 live)* Demo panel, target `D-4485`, **Simulate departure event**. | Latest v3 was never acknowledged: a handoff incident is recorded and shown to Maya. | **US10-AC7** | |

## Suggested short explanation for the defense
> "The prototype is one dataset and three stories. US1 is the centre: the roster never lets a participant look ready unless the waiver was **verified** by a review that matches its reference and arrived inside the deadline. Unnamed places, unreadable statuses, timeouts and late responses all stay not-ready, and the reason is shown. US13 reuses the same bookings: the desk sees one clear payment status, a balance blocks boarding until staff record payment, payment can never clear a participant, unknown payment is never assumed paid, and every correction keeps the earlier status, who and when. US10 issues versioned manifests from a guide-only projection with no money fields, and an acknowledgement of an older version never clears the latest one. The audit found things the tool added that nobody asked for, for example a check-in button, medical notes and persisted review history, and we list each one with a keep/revise/remove decision."

Pointers for the audit talk: *one thing it got right*: failure-path handling mirrors the §6(d) failure table. *One thing it invented*: the **Check in group** action and its stored `checked_in_at` timestamp (no check-in field exists in the ERD); runner-up: the manual "Issue manifest" button, where W15 says the *system* issues it.

## If something looks wrong
Press **Reset demonstration data** (demo panel). To restart a role, switch it from the demo panel. State is in `localStorage` key `brat-prototype-state`.
