# Prototype defense script (30-45 seconds)

Everything below is taken from the verified implementation and the backward audit (`backward-audit.md`, `forward-audit.md`). Read at a steady pace: about 110 words, roughly 40 seconds. Edit for your own voice; do not add claims the audit does not support.

## Script

"We prototyped three stories on one shared dataset: US1, finding missing participant information; US10, keeping the lead guide's manifest accurate; and US13, showing payment status at check-in.

The AI got one thing clearly right: the guide's manifest is built from its own six-field list, so payment and refund data cannot reach the lead guide. We tested that on every manifest version.

What it added that nobody asked for: a check-in record. Our model has no such field. The audit found 19 unrequested additions, including that one.

Under the revised US13, a refund-pending booking reads 'paid in full' at the desk, and every payment correction keeps the earlier status, who and when.

Still open: whether Tom agrees with that refund wording, who processes payments, and our missing Milestone 1 criteria."

## Screen-sharing sequence

| Time | Say | Show |
|---|---|---|
| 0:00 | "three stories, one dataset" | Operations Overview (Figure 1) |
| 0:08 | "guide's manifest ... cannot reach the lead guide" | Lead guide manifest at phone width (Figure 15), or open `/manifest` as Jake |
| 0:16 | "a check-in record ... 19 unrequested additions" | Reservations drawer showing *Check in group* (any of Figures 7 to 11), then `backward-audit.md` section 10 |
| 0:25 | "refund-pending reads 'paid in full'; every correction keeps ..." | Refund-pending booking (Figure 10), then correction history (Figure 13) |
| 0:35 | "still open" | `Section_7_Prototype_and_Audit.md`, 7.7 table |

## Facts to have ready if asked

* Results: 17 Met, 2 Partly Met (US1-AC11, US10-AC7), 0 Missing, of 19 criteria whose text we have; 6 more (US1 and US10 AC1-AC3) are pending source verification, so neither story is fully verified.
* Tests: 39 of 39 unit/acceptance and 11 of 11 browser tests passed; no linter is configured.
* "Met" for US13 means as written, not stakeholder-confirmed. The office exception record where refunds belong is not implemented.
* Figure 10 does not prove the status is refund pending, by design. The unit test and the browser test read the stored value (`screenshot-index.md`).
* The 120-second and 15-minute limits are our proposals, not stakeholder rules.
