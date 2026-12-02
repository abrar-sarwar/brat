# Screenshot index

Eight figures, captured from the running prototype by `e2e/screenshots.spec.ts` (Playwright, Chromium headless shell). Desktop 1440x1000; mobile 390x844. All data is fictional. Regenerate with `npm run screenshots`. US13 numbering follows the team's final US13: **criterion 5 is the correction history; criterion 6 is payment status unknown.**

| Figure | Filename | Screen | User story | Acceptance criterion | What it demonstrates |
|---|---|---|---|---|---|
| 1 | `screenshots/fig01_US1-AC4-AC7_participant-readiness.png` | Participant Readiness, D-4471 | US1 | AC4, AC6, AC7 | Roster with unnamed places listed as not ready, an emergency-contact conflict, an unreadable waiver status |
| 2 | `screenshots/fig02_US1-AC9-AC10_review-timeout-late-response.png` | Waiver Review | US1 | AC9, AC10 | After +120 s the review expired; the late response is rejected and the participant stays unverified |
| 3 | `screenshots/fig03_US13-AC2_balance-owed.png` | Reservations and Check-in, BRAT-260145 | US13 | AC2 | Balance Owed, amounts, "Not cleared to board" until payment is recorded |
| 4 | `screenshots/fig04_US13-AC4_refund-pending-fixture-shows-paid-in-full.png` | Reservations and Check-in, BRAT-260230 | US13 | AC4 | The refund-pending fixture reads Paid in Full, with no refund badge, warning or note. **The image deliberately does not prove the stored status**; see the evidence below |
| 5 | `screenshots/fig05_US13-AC6_payment-status-unknown.png` | Reservations and Check-in, BRAT-260275 | US13 | AC6 | Blank status reads Payment Status Unknown with "Confirm it with the organiser" |
| 6 | `screenshots/fig06_US13-AC5_payment-correction-history.png` | Payment status history | US13 | AC5 | Two saved corrections, newest first, with previous to new status, Keisha Williams and time. Desk-safe labels only |
| 7 | `screenshots/fig07_US10-AC6_mobile-lead-guide-manifest.png` | Participant Manifest (Jake, 390 px) | US10 | AC6 | Guide sees names, waiver labels, contacts and late changes; no payment, refund or booking reference |
| 8 | `screenshots/fig08_US10-AC4_unacknowledged-manifest-version.png` | Manifest Monitoring (Maya) | US10 | AC4, AC5 | After the 8:30 AM departure time passed without an acknowledgement of version 3, the latest version is **Not acknowledged** ("Departure leaves 8:30 AM"), the Operations Manager has been notified, and version 2 had been acknowledged (so an older acknowledgement does not clear the latest) |

## What is no longer pictured
The earlier 17-figure set was cut to eight. Behaviours without a figure are still verified by tests: paid in full (US13-AC1), invoiced (AC3), the correction form (AC5), the desktop manifest, the readiness corrections and acknowledgement of the latest version. See `forward-audit.md`.

## Separate evidence that Figure 4's booking is really refund pending

The check-in interface must not show the stored status, so it cannot be proven from the screenshot. It is proven by:

1. **Fixture:** `src/domain/fixtures.ts`, booking `BRAT-260230`, stored `payment_status: 'refund_pending'`, with the refund detail in `office_exception_note`.
2. **Unit test:** `src/domain/acceptance.test.ts`, "US13-AC4: refund pending displays Paid in Full; the stored value is preserved..." asserts `parsePaymentStatus(stored) === 'refund_pending'`, that the view equals the view of an ordinary paid booking field for field, and that the serialised view contains no "refund".
3. **Browser test:** `e2e/us13.spec.ts`, "AC4: a refund-pending booking renders exactly like a paid booking..." reads the persisted state from localStorage (not the UI) to confirm `refund_pending`, and asserts the page text **and the page HTML** contain no "refund" and that the badge class equals that of a paid booking.

Figure 6 follows the same rule: a correction of the refund-pending booking is covered by a separate test, and the history shows "Paid in Full" for the hidden earlier status.
