# Prototype overview

## System name
**BRAT Operations**, the prototype of the *BRAT Adventure Operations and Reservation Management System* for Blue Ridge Adventure Tours (Team 04, CIS 3300, Fall 2026).

## Purpose
To check, with a small working model, whether three Milestone 2 user stories hold together on one shared data set: finding missing or unverified participant information before departure (US1), showing payment status at check-in (US13), and giving the lead guide a versioned manifest with a record that it was received (US10). The deliverable is graded on the **audit** (docs/milestone3/forward-audit.md, docs/milestone3/backward-audit.md), not on polish.

## Selected user stories
| ID | Story (M2 wording) | Objective | Status of its criteria |
|---|---|---|---|
| **US1** | Reservations staff identify missing or unverified participant information before departure, so they can follow up and prevent delays. | O1 | AC1–AC12 evaluated against the rough draft's Section 4 (11 Met, 1 Partly Met). |
| **US10** | Lead guide gets the current manifest (waiver status, medical notes, late changes) with a version number and a record of receipt, even with no signal. | O3 | AC1–AC7 evaluated (6 Met, 1 Partly Met: AC7). |
| **US13** (revised) | Reservations staff see each booking's payment status at check-in, so that they collect any balance before the group boards. | O7 | AC1–AC6 evaluated. |

## Stakeholders (as simulated)
| Persona | Role in the prototype | Source |
|---|---|---|
| Keisha Williams | Reservations Staff: roster review, waiver review, payment recording, issues manifests | SI-4; M2 §6 "Reservations reviewer" |
| Maya Chen | Operations Manager: readiness monitoring, manifest acknowledgement, handoff incidents | SI-2 |
| Jake Morrison | Lead Guide: receives and acknowledges the manifest, including on a phone | SI-3 |
| Tom Bennett (GM), Dr Erin Walsh (Safety), Noah Patel (Equipment) | Not simulated. Their evidence shaped the rules (E1, E15, E18, E19, E21) | SI-1, SI-5, SI-6 |

## Scope
**In:** participant readiness (waiver, guardian consent, emergency contact, unnamed places, date of birth, rafting weight); the waiver review workflow and its failure paths; booking payment status (stored value kept separate from the check-in display), the balance/unknown gates, and payment status correction with history; manifest issue, versions, acknowledgement, offline snapshot, monitoring, missed-handoff record.

**Out (and not claimed):** the office exception record where refunds are handled (W24), guide qualifications (US5), scheduling conflicts (US6), equipment and vehicles (US8), approved exceptions (US12, US14), departure outcomes and go/no-go decisions (US15, `DepartureDecision`), real authentication, a payment gateway, SMS/e-mail/push, a backend. A fully "ready" roster is therefore **not** departure authorisation, and the UI says so.

## Prototype limitations
See `docs/assumptions-and-limitations.md`. Headlines: simulated roles, connectivity, clock and notifications; fixture data; LocalStorage only; the guide projection shows intended visibility, not production authorization; the 120 s review window is a proposed design value, not stakeholder policy.

## Screens
| # | Screen (route) | Roles | Supports |
|---|---|---|---|
| 1 | **Operations Overview** `/` | Staff, Ops | Derived metrics, upcoming departures, "Needs attention" panel with deep links |
| 2 | **Departures** `/departures`, **Departure Detail** `/departures/:id` (tabs: Overview, Participant Readiness, Reservations*, Manifest) | Staff, Ops (*Reservations: Staff only) | Readiness breakdown, bookings, manifest issuance and version history |
| 3 | **Participant Readiness** `/readiness` | Staff (actions), Ops (view only) | US1: roster, search/filters, participant drawer, corrections |
| 4 | **Waiver Review** `/waiver-review` | Staff | US1: request, reviewer response form, countdown, six-step flow, all failure paths |
| 5 | **Reservations and Check-in** `/reservations` | Staff | US13: payment display, balance gate, record payment, correct payment status and history, boarding clearance |
| 6 | **Participant Manifest** `/manifest` | Lead Guide | US10: mobile-first manifest, acknowledgement, offline snapshot |
| 7 | **Manifest Monitoring** `/monitoring` | Ops | US10: acknowledgement states, elapsed time, handoff incidents, notifications |

Plus the **Prototype Demo Controls** panel (not a BRAT feature).

## Reproduce the demonstration
1. `npm install && npm run dev`, open <http://localhost:5173>.
2. Follow **docs/demo-guide.md**, or open *Prototype Demo Controls → Guided scenario* and press **Go** on each step.
3. `npm test` and `npm run test:e2e` re-verify the behaviour. `npm run screenshots` regenerates `docs/milestone3/screenshots/`.
