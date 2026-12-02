# Prototype defense script (30-45 seconds)

Everything below is taken from the verified implementation and the backward audit (`backward-audit.md`, `forward-audit.md`). Read at a steady pace: about 110 words, roughly 40 seconds. Edit for your own voice; do not add claims the audit does not support.

## Script

"We prototyped three stories on one shared dataset: US1, finding missing participant information; US10, keeping the lead guide's manifest accurate; and US13, showing payment status at check-in.

The AI got one thing clearly right: the guide's manifest is built from its own six-field list, so payment and refund data cannot reach the lead guide. We tested that on every manifest version.

What it added that nobody asked for: a check-in record. Our model has no such field. The audit found 19 unrequested additions, including that one.

Under the revised US13, a refund-pending booking reads 'paid in full' at the desk, and every payment correction keeps the earlier status, who and when.

Still open: whether Tom agrees with that refund wording, who processes payments, and and moving US10 acknowledgement to the "before the departure leaves" rule."

## Screen-sharing sequence

| Time | Say | Show |
|---|---|---|
| 0:00 | "three stories, one dataset" | Participant Readiness (Figure 1) |
| 0:08 | "guide's manifest ... cannot reach the lead guide" | Lead guide manifest at phone width (Figure 7), or open `/manifest` as Jake |
| 0:16 | "a check-in record ... 19 unrequested additions" | Reservations drawer showing *Check in group* (Figure 3 or 4), then `backward-audit.md` section 10 |
| 0:25 | "refund-pending reads 'paid in full'; every correction keeps ..." | Refund-pending booking (Figure 4), then correction history (Figure 6) |
| 0:35 | "still open" | `Section_7_Prototype_and_Audit.md`, 7.7 table |

## Facts to have ready if asked

* Results: 23 Met, 2 Partly Met (US1-AC11, US10-AC7), 0 Missing, of 25 criteria in Section 4 of the rough draft. Nothing is human-reviewed.
* US10 criterion 4 ("before the departure leaves") was a gap, then fixed: the acknowledgement deadline is now the departure's scheduled start. Figure 8 shows the result after the 8:30 departure time.
* Tests: 47 of 47 unit/acceptance and 11 of 11 browser tests passed; no linter is configured.
* "Met" for US13 means as written, not stakeholder-confirmed. The office exception record where refunds belong is not implemented.
* Figure 4 does not prove the status is refund pending, by design. The unit test and the browser test read the stored value (`screenshot-index.md`).
* The 120-second review window is our proposal (partly validated with Keisha). The 15-minute acknowledgement window was disproved on Dec 1 and has been removed.
