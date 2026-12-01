# Screenshot index

All images were captured from the running prototype by `e2e/screenshots.spec.ts` (Playwright, Chromium headless shell). Desktop 1440x1000; mobile 390x844. All data is fictional demonstration data. Regenerate with `npm run screenshots` (the dev server must be running or Playwright will start it).

| Figure | Filename | Screen | User story | Acceptance criterion | What it demonstrates |
|---|---|---|---|---|---|
| 1 | `screenshots/fig01_US1-US10-US13_operations-overview.png` | Operations Overview (Keisha) | US1, US10, US13 | context | Landing view: five count tiles, upcoming departures with readiness bars, "needs attention" list |
| 2 | `screenshots/fig02_US1-AC4-AC7_participant-readiness.png` | Participant Readiness, D-4471 | US1 | AC4, AC6, AC7 | Roster with unnamed places listed as not ready, an emergency-contact conflict, an unreadable waiver status |
| 3 | `screenshots/fig03_US1-AC11_missing-waiver.png` | Participant drawer (Luis Ortega) | US1 | AC11 (gap shown) | Missing waiver shown with reason; request-review action |
| 4 | `screenshots/fig04_US1-AC5_pending-paper-waiver.png` | Participant drawer (Hana Kim) | US1 | AC5 | Paper waiver received: pending, not ready, not missing; open review R-1042 |
| 5 | `screenshots/fig05_US1-AC9-AC10_review-timeout-late-response.png` | Waiver Review | US1 | AC9, AC10 | After +120 s the review expired; the late response is rejected and the participant stays unverified |
| 6 | `screenshots/fig06_US1-AC11_corrected-participant-readiness.png` | Participant Readiness | US1 | AC11 | After a fresh review and a valid response Luis Ortega is Ready (8 ready, was 7); Hana Kim, whose review expired, is now unverified, so pending is 0 and not ready is 4 |
| 7 | `screenshots/fig07_US13-AC1_paid-in-full.png` | Reservations and Check-in, BRAT-260101 | US13 | AC1 | Paid in Full, no payment step, cleared to board |
| 8 | `screenshots/fig08_US13-AC2_balance-owed.png` | Reservations and Check-in, BRAT-260145 | US13 | AC2 | Balance Owed, amounts, "Not cleared to board" until payment is recorded |
| 9 | `screenshots/fig09_US13-AC3_invoiced-corporate.png` | Reservations and Check-in, BRAT-260188 | US13 | AC3 | Corporate booking reads Invoiced, not Paid in Full or Balance Owed |
| 10 | `screenshots/fig10_US13-AC4_refund-pending-fixture-shows-paid-in-full.png` | Reservations and Check-in, BRAT-260230 | US13 | AC4 | The refund-pending fixture reads Paid in Full, with no refund badge, warning or note. **The image deliberately does not prove the stored status**; see the evidence below |
| 11 | `screenshots/fig11_US13-AC5_payment-status-unknown.png` | Reservations and Check-in, BRAT-260275 | US13 | AC5 | Blank status reads Payment Status Unknown with "Confirm it with the organiser" |
| 12 | `screenshots/fig12_US13-AC6_payment-correction-form.png` | Correction form (inside booking drawer) | US13 | AC6 | Booking id, current check-in status, permitted corrected statuses, Save correction, Cancel |
| 13 | `screenshots/fig13_US13-AC6_payment-correction-history.png` | Payment status history | US13 | AC6 | Two saved corrections, newest first, with previous to new status, Keisha Williams and time. Shows desk-safe labels only |
| 14 | `screenshots/fig14_US10-AC6_lead-guide-manifest-no-payment-data.png` | Participant Manifest (Jake, desktop) | US10 | AC6 | Guide sees names, waiver labels, contacts, medical notes, late changes, version; no payment, refund or booking reference |
| 15 | `screenshots/fig15_US10-AC6_mobile-lead-guide-manifest.png` | Participant Manifest (Jake, 390 px) | US10 | AC6 | Same manifest on a phone-sized viewport |
| 16 | `screenshots/fig16_US10-AC4-AC5_unacknowledged-outdated-manifest.png` | Manifest Monitoring (Maya) | US10 | AC4, AC5 | After 15 minutes the latest version is Not acknowledged; an older version was acknowledged |
| 17 | `screenshots/fig17_US10-AC5_latest-version-acknowledged.png` | Participant Manifest (Jake, 390 px) | US10 | AC5 | Acknowledging the latest version succeeds |

## Separate evidence that Figure 10's booking is really refund pending

The check-in interface must not show the stored status, so it cannot be proven from the screenshot. It is proven by:

1. **Fixture:** `src/domain/fixtures.ts`, booking `BRAT-260230`, stored `payment_status: 'refund_pending'`, with the refund detail in `office_exception_note`.
2. **Unit test:** `src/domain/acceptance.test.ts`, "US13-AC4: refund pending displays Paid in Full; the stored value is preserved..." asserts `parsePaymentStatus(stored) === 'refund_pending'`, that the view equals the view of an ordinary paid booking field for field, and that the serialised view contains no "refund".
3. **Browser test:** `e2e/us13.spec.ts`, "AC4: a refund-pending booking renders exactly like a paid booking..." reads the persisted state from localStorage (not the UI) to confirm `refund_pending`, and asserts the page text **and the page HTML** contain no "refund" and that the badge class equals that of a paid booking.

Figure 13 was checked for the same rule: a correction of the refund-pending booking is covered by a separate test, and the history shows "Paid in Full" for the hidden earlier status.
