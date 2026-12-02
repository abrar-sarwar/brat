# BRAT Operations — Blue Ridge Adventure Tours (academic prototype)

Clickable prototype for **CIS 3300 Systems Analysis, Fall 2026, Georgia State University — Team 04**
(Jaybe Penny, Abrar Sarwar, Katherine Marroquin, Jazmine Wells). Milestone 3: Final Package and Recorded Defense, §7 Prototype and audit.

It prototypes three user stories from Milestone 2 on one shared, deterministic dataset:

| Story | Objective | What it shows |
|---|---|---|
| **US1** Identify Missing Participant Information (primary) | O1 | Participant Readiness roster, waiver review workflow, every failure path |
| **US13** Show Payment Status at Check-in (revised) | O7 | Check-in payment display separate from the stored status, balance-owed gate, staff-recorded payment, payment status correction with history |
| **US10** Maintain Accurate Participant Manifests | O3 | Versioned guide manifest, acknowledgement, offline snapshot, monitoring |

This is **not** a production system: there is no backend, authentication, payment processor, SMS or e-mail. All people and bookings are fictional fixtures.

## Run it

Requires Node.js 20+ (developed on Node 26) and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Other commands:

```bash
npm test             # Vitest: business-rule tests (every available acceptance criterion)
npx tsc --noEmit     # type check (no linter is configured)
npm run test:e2e     # Playwright end-to-end scenario (needs: npx playwright install chromium, once)
npm run screenshots  # regenerates docs/milestone3/screenshots/*.png from the running app
npm run build        # type-check + production build into dist/
```

`npm run test:e2e` and `npm run screenshots` start the dev server themselves if it is not already running.

## Using the prototype

* Open **Prototype Demo Controls** (dashed dark button, bottom-left). It is *not* a BRAT feature. It switches the demonstration role, advances the simulation clock (+120 s, +15 min, +2 h), arms a queue failure, toggles the guide phone offline/online, simulates an older-version acknowledgement, a late change and a departure, and resets the data. It also contains a **Guided scenario** checklist.
* Roles: **Keisha Williams** (Reservations Staff), **Maya Chen** (Operations Manager), **Jake Morrison** (Lead Guide). Switching role changes the navigation, routes and data actually available. The Lead Guide has no route to reservations or payment screens, and the guide manifest is a separate projection with no payment, refund or internal-note fields.
* **Payments:** the desk sees *Paid in Full, Balance Owed, Invoiced* or *Payment Status Unknown*. The stored status is kept separately; a pending refund reads *Paid in Full* at the desk. *Correct payment status* (Keisha only) records the earlier status, new status, who and when.
* The simulation clock starts **paused** at Sun Jul 12, 2026, 6:30 AM so a review countdown does not expire unexpectedly. Use *Run clock live* or the advance buttons.
* State is kept in `localStorage` (key `brat-prototype-state`). **Reset demonstration data** restores the fixtures.

A step-by-step recorded-defense script is in [`docs/demo-guide.md`](docs/demo-guide.md).

## Project layout

```
src/domain/     pure business rules (readiness, review workflow, payments, manifest, engine) + fixtures + tests
src/store/      Zustand store (wraps the pure engine; LocalStorage persistence)
src/components/ design-system primitives, layout shell, demo panel, drawers
src/pages/      the seven screens
e2e/            Playwright scenario + screenshot capture
docs/milestone3/ Milestone 3 Section 7 deliverables (report, audits, traceability, prompts, screenshots)
docs/initial-build/ superseded first-build audits and screenshots (kept, not deleted)
```

All rules live in `src/domain/*` as pure functions `(state, args) => { state, result }`, so they are tested without a browser.

## Documentation

**Milestone 3 Section 7 deliverables (current):** all in [`docs/milestone3/`](docs/milestone3/)

* [`Section_7_Prototype_and_Audit.md`](docs/milestone3/Section_7_Prototype_and_Audit.md): the formal report (7.1 to 7.8, prompts in Appendix A)
* [`forward-audit.md`](docs/milestone3/forward-audit.md): each acceptance criterion met / partly met / missing, with computed summary
* [`backward-audit.md`](docs/milestone3/backward-audit.md): each UI element traced back; additions nobody asked for
* [`prototype-traceability.md`](docs/milestone3/prototype-traceability.md): objective, requirement, model element, criterion, evidence
* [`unrequested-additions.md`](docs/milestone3/unrequested-additions.md): what the tool added that nobody asked for (inside the stories, and outside them entirely), and what each assumes about BRAT
* [`prompt-history.md`](docs/milestone3/prompt-history.md) · [`ai-use-statement.md`](docs/milestone3/ai-use-statement.md) (draft) · [`prototype-defense-script.md`](docs/milestone3/prototype-defense-script.md)
* [`screenshot-index.md`](docs/milestone3/screenshot-index.md) and [`screenshots/`](docs/milestone3/screenshots/) (8 figures, 1440x1000 and 390x844)

**Supporting:** [`docs/prototype-overview.md`](docs/prototype-overview.md) · [`docs/demo-guide.md`](docs/demo-guide.md) · [`docs/assumptions-and-limitations.md`](docs/assumptions-and-limitations.md)

**Superseded first build** (before the revised US13): [`docs/initial-build/`](docs/initial-build/). Kept for history; do not cite for US13.

## Status of the source-document gaps

* Criteria come from Section 4 of the team's rough draft (`CIS3300_M3_Rough_Draft.pdf`), including US1 and US10 criteria 1-3, which are now rated in the forward audit (23 Met, 2 Partly Met, 0 Missing of 25). Re-check the ratings if the wording changes.
* US13 numbering follows the final US13: **criterion 5 is the correction history, criterion 6 is payment status unknown.**
* US10 criterion 4 ("before the departure leaves") is implemented: the acknowledgement deadline is the departure's scheduled start. The earlier fixed 15-minute window was removed. The forward audit rates it Met (22 → 23 Met, 2 Partly Met, 0 Missing of 25).
