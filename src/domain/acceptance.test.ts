import { describe, expect, it } from 'vitest'
import {
  acknowledgeManifest, addParticipant, advanceClock, boardingView, checkInBooking, correctParticipant, correctPaymentStatus,
  issueManifest, overviewMetrics, recordBalancePayment, recordPaperWaiver, requestReview, setConnectivity, setQueueFailureArmed,
  simulateDeparture, simulateLateChange, simulateOlderAck, submitReviewResponse, syncDevice, settle, setRole,
} from './engine'
import { createInitialState } from './fixtures'
import { computeDepartureReadiness, computeParticipantReadiness, latestWaiver, parseWaiverStatus } from './readiness'
import { deskHistoryLabel, paymentView, parsePaymentStatus } from './payments'
import { ackState, buildGuideEntries, latestSnapshot } from './manifest'
import type { AppState } from './types'

const clone = <T,>(x: T): T => structuredClone(x)
const pid = (s: AppState, name: string) => s.participants.find((p) => p.name === name)!.participant_id
const rd = (s: AppState, name: string) => computeParticipantReadiness(s, s.participants.find((p) => p.name === name)!)
const A = 'D-4471'
const B = 'D-4478'
const C = 'D-4485'

/** Open a review for `name`, return state + ref. */
function open(s: AppState, name: string) {
  const r = requestReview(s, pid(s, name))
  return { s: r.state, ref: r.result.reference! }
}
function validPayload(s: AppState, name: string, ref: string, over: Record<string, string> = {}) {
  const p = s.participants.find((x) => x.name === name)!
  const w = latestWaiver(s, p.participant_id)!
  const dep = s.bookings.find((b) => b.booking_id === p.booking_id)!.departure_id
  return {
    review_reference: ref, participant_reference: p.participant_id, departure_reference: dep,
    waiver_status: 'complete', guardian_consent_status: 'not_required', waiver_record_reference: w.waiver_id, ...over,
  }
}

describe('US1 — Identify Missing Participant Information (O1)', () => {
  it('US1-AC1: a booking with incomplete participant information has the missing information identified', () => {
    const s = createInitialState()
    const gaps = (name: string) => rd(s, name).issues.map((i) => i.code)
    expect(gaps('Luis Ortega')).toContain('waiver_missing')
    expect(gaps('Jordan Doyle')).toContain('guardian_missing')
    expect(gaps('Dev Raman')).toContain('emergency_conflict')
    const blank = clone(s)
    const p = blank.participants.find((x) => x.name === 'Casey Doyle')!
    p.emergency_contact = null
    p.date_of_birth = null
    expect(computeParticipantReadiness(blank, p).issues.map((i) => i.code)).toEqual(expect.arrayContaining(['emergency_missing', 'dob_missing']))
    expect(computeParticipantReadiness(blank, p).issues.every((i) => i.message.length > 0)).toBe(true)
    // every gap in a booking is reachable from the departure readiness list
    const dep = computeDepartureReadiness(s, A)
    expect(dep.entries.filter((e) => e.issues.length > 0).length).toBeGreaterThanOrEqual(dep.notReady)
  })

  it('US1-AC2: a minor without valid guardian consent is identified as not ready', () => {
    const s = createInitialState()
    const r = rd(s, 'Jordan Doyle')
    expect(r.isMinor).toBe(true)
    expect(r.guardian.required).toBe(true)
    expect(r.status).toBe('not_ready')
    expect(r.issues.map((i) => i.code)).toContain('guardian_missing')
  })

  it('US1-AC3: when missing information is provided and the booking is reviewed again, readiness reflects it', () => {
    let s = createInitialState()
    s = correctParticipant(s, pid(s, 'Priya Raman'), { weight: null }).state
    s.participants.find((p) => p.name === 'Priya Raman')!.weight = null
    expect(rd(s, 'Priya Raman').issues.map((i) => i.code)).toContain('weight_missing')
    expect(rd(s, 'Priya Raman').status).toBe('not_ready')
    const fixed = correctParticipant(s, pid(s, 'Priya Raman'), { weight: 68 })
    expect(fixed.result.ok).toBe(true)
    expect(rd(fixed.state, 'Priya Raman').issues.map((i) => i.code)).not.toContain('weight_missing')
    expect(rd(fixed.state, 'Priya Raman').status).toBe('ready')
    const before = computeDepartureReadiness(s, A)
    const after = computeDepartureReadiness(fixed.state, A)
    expect(after.ready).toBe(before.ready + 1)
  })

  it('US1-AC4: each unnamed place is listed as not ready and counted', () => {
    const s = createInitialState()
    const r = computeDepartureReadiness(s, A)
    const unnamed = r.entries.filter((e) => e.unnamed)
    expect(unnamed.map((e) => e.name)).toEqual(['Unnamed Place 1', 'Unnamed Place 2'])
    expect(unnamed.every((e) => e.status === 'not_ready')).toBe(true)
    expect(r.unnamed).toBe(2)
    expect(r.named + r.unnamed).toBe(r.totalPlaces)
    // derived representations: no Participant records invented
    expect(s.participants.filter((p) => p.name.startsWith('Unnamed'))).toHaveLength(0)
    // naming one place reduces the count; naming beyond places_held is rejected (test T1)
    const added = addParticipant(s, 'BRAT-248817', 'Sam Doyle')
    expect(computeDepartureReadiness(added.state, A).unnamed).toBe(1)
    const full = addParticipant(addParticipant(added.state, 'BRAT-248817', 'Lee Doyle').state, 'BRAT-248817', 'Fifth Person')
    expect(full.result.ok).toBe(false)
  })

  it('US1-AC5: a paper waiver that has been received is pending, not ready and not missing, and is not verified by receipt', () => {
    let s = createInitialState()
    expect(rd(s, 'Luis Ortega').waiver.label).toBe('Missing')
    const res = recordPaperWaiver(s, pid(s, 'Luis Ortega'))
    s = res.state
    const r = rd(s, 'Luis Ortega')
    expect(res.result.ok).toBe(true)
    expect(r.status).toBe('pending')
    expect(r.waiver.label).toBe('Paper received, pending review')
    expect(r.issues.some((i) => i.code === 'waiver_missing')).toBe(false)
    expect(parseWaiverStatus(latestWaiver(s, pid(s, 'Luis Ortega'))!.waiver_status)).toBe('pending')
    // seeded example
    expect(rd(createInitialState(), 'Hana Kim').status).toBe('pending')
  })

  it('US1-AC6: an emergency contact who is on the same departure is not ready, and correction recalculates', () => {
    let s = createInitialState()
    const before = rd(s, 'Dev Raman')
    expect(before.status).toBe('not_ready')
    expect(before.issues.map((i) => i.code)).toContain('emergency_conflict')
    expect(before.emergency.state).toBe('problem')
    const fixed = correctParticipant(s, pid(s, 'Dev Raman'), { emergency_contact: 'Arjun Raman, 404-555-0171' })
    expect(fixed.result.ok).toBe(true)
    s = fixed.state
    expect(rd(s, 'Dev Raman').status).toBe('ready')
    // invalid correction is rejected, state untouched
    const bad = correctParticipant(s, pid(s, 'Dev Raman'), { emergency_contact: 'no phone here' })
    expect(bad.result.ok).toBe(false)
  })

  it('US1-AC7: an unreadable waiver status is not ready, with the reason stated, never silently converted', () => {
    const s = createInitialState()
    const r = rd(s, 'Anika Raman')
    expect(r.status).toBe('not_ready')
    expect(r.issues[0].code).toBe('waiver_unreadable')
    expect(r.issues[0].detail).toMatch(/N\/A#err/)
    expect(r.waiver.label).toBe('Unreadable')
    expect(parseWaiverStatus('')).toBe('unreadable')
    expect(parseWaiverStatus(null)).toBe('unreadable')
  })

  it('US1-AC8: an empty or status-less review submission is rejected, participant is unverified, waiver not verified', () => {
    let { s, ref } = open(createInitialState(), 'Luis Ortega')
    expect(rd(s, 'Luis Ortega').status).toBe('pending')
    // totally empty payload
    const empty = submitReviewResponse(s, {}, ref)
    s = empty.state
    expect(empty.result.kind).toBe('rejected_invalid')
    expect(rd(s, 'Luis Ortega').status).toBe('not_ready')
    expect(rd(s, 'Luis Ortega').issues[0].code).toBe('waiver_unverified')
    // references present but a required status missing
    const noStatus = submitReviewResponse(s, validPayload(s, 'Luis Ortega', ref, { waiver_status: '' }))
    expect(noStatus.result.kind).toBe('rejected_invalid')
    expect(noStatus.result.errors?.join(' ')).toMatch(/waiverStatus is required/)
    expect(parseWaiverStatus(latestWaiver(noStatus.state, pid(s, 'Luis Ortega'))!.waiver_status)).toBe('unverified')
    const noConsent = submitReviewResponse(s, validPayload(s, 'Luis Ortega', ref, { guardian_consent_status: '' }))
    expect(noConsent.result.kind).toBe('rejected_invalid')
    // a corrected reply inside the original window can still succeed (6(c) row 6)
    const ok = submitReviewResponse(noStatus.state, validPayload(noStatus.state, 'Luis Ortega', ref))
    expect(ok.result.kind).toBe('accepted_verified')
    expect(rd(ok.state, 'Luis Ortega').status).toBe('ready')
  })

  it('US1-AC9: no usable response within 120 seconds marks the participant unverified and tells staff', () => {
    let s = createInitialState()
    const hana = rd(s, 'Hana Kim')
    expect(hana.status).toBe('pending')
    s = advanceClock(s, 119)
    expect(rd(s, 'Hana Kim').status).toBe('pending')
    s = advanceClock(s, 1)
    const r = rd(s, 'Hana Kim')
    expect(r.status).toBe('not_ready')
    expect(r.issues[0].code).toBe('waiver_unverified')
    expect(r.issues[0].detail).toMatch(/timed out/)
    expect(s.notifications.some((n) => n.kind === 'review_unverified' && n.audience === 'staff')).toBe(true)
  })

  it('US1-AC10: a late response for an expired review is rejected and the participant stays unverified', () => {
    let s = createInitialState()
    s = advanceClock(s, 121)
    const late = submitReviewResponse(s, validPayload(s, 'Hana Kim', 'R-1042'))
    expect(late.result.kind).toBe('rejected_late')
    expect(rd(late.state, 'Hana Kim').status).toBe('not_ready')
    expect(rd(late.state, 'Hana Kim').issues[0].code).toBe('waiver_unverified')
    // also rejected when the tick has not yet run (deadline passed between actions)
    const s2 = createInitialState()
    const s2late = { ...s2, clock: { ...s2.clock, now: '2026-07-12T06:40:00.000Z' } }
    expect(submitReviewResponse(s2late, validPayload(s2, 'Hana Kim', 'R-1042')).result.kind).toBe('rejected_late')
  })

  it('US1-AC11: missing/incomplete waiver or missing guardian consent shows the gap, stays uncleared, and a fresh review can follow', () => {
    // incomplete waiver
    let { s, ref } = open(createInitialState(), 'Luis Ortega')
    let r = submitReviewResponse(s, validPayload(s, 'Luis Ortega', ref, { waiver_status: 'incomplete' }))
    expect(r.result.kind).toBe('accepted_gap')
    expect(rd(r.state, 'Luis Ortega').status).toBe('not_ready')
    expect(rd(r.state, 'Luis Ortega').issues[0].code).toBe('waiver_incomplete')
    // missing waiver (blank record reference)
    ;({ s, ref } = open(createInitialState(), 'Luis Ortega'))
    r = submitReviewResponse(s, validPayload(s, 'Luis Ortega', ref, { waiver_status: 'missing', waiver_record_reference: '' }))
    expect(r.result.kind).toBe('accepted_gap')
    expect(rd(r.state, 'Luis Ortega').issues[0].code).toBe('waiver_missing')
    // minor: complete waiver but guardian consent missing => gap, still not ready
    ;({ s, ref } = open(createInitialState(), 'Jordan Doyle'))
    r = submitReviewResponse(s, validPayload(s, 'Jordan Doyle', ref, { guardian_consent_status: 'missing' }))
    expect(r.result.kind).toBe('accepted_gap')
    expect(rd(r.state, 'Jordan Doyle').status).toBe('not_ready')
    expect(rd(r.state, 'Jordan Doyle').issues.map((i) => i.code)).toContain('guardian_missing')
    // not_required is rejected for a minor (cannot be used to bypass guardian consent)
    const nr = submitReviewResponse(s, validPayload(s, 'Jordan Doyle', ref, { guardian_consent_status: 'not_required' }))
    expect(nr.result.kind).toBe('rejected_invalid')
    // after correcting the guardian details a fresh review verifies the minor
    let fixed = correctParticipant(r.state, pid(s, 'Jordan Doyle'), { guardian_name: 'Pat Doyle', guardian_relationship: 'parent' }).state
    const fresh = requestReview(fixed, pid(s, 'Jordan Doyle'))
    expect(fresh.result.ok).toBe(true)
    fixed = fresh.state
    expect(rd(fixed, 'Jordan Doyle').status).toBe('pending')
    const done = submitReviewResponse(fixed, validPayload(fixed, 'Jordan Doyle', fresh.result.reference!, { guardian_consent_status: 'signed' }))
    expect(done.result.kind).toBe('accepted_verified')
    expect(rd(done.state, 'Jordan Doyle').status).toBe('ready')
  })

  it('US1-AC11: an organiser-only guardian record does not clear a minor', () => {
    let s = createInitialState()
    s = correctParticipant(s, pid(s, 'Jordan Doyle'), { guardian_name: 'Margaret Doyle', guardian_relationship: 'aunt' }).state
    expect(computeParticipantReadiness(s, s.participants.find((p) => p.name === 'Jordan Doyle')!).status).toBe('not_ready')
  })

  it('US1-AC12: a review that cannot be queued shows unverified immediately and a fresh review is offered and works', () => {
    let s = setQueueFailureArmed(createInitialState(), true)
    const fail = requestReview(s, pid(s, 'Luis Ortega'))
    expect(fail.result.ok).toBe(false)
    expect(fail.result.message).toMatch(/could not be queued/)
    s = fail.state
    const r = rd(s, 'Luis Ortega')
    expect(r.status).toBe('not_ready')
    expect(r.issues[0].code).toBe('waiver_unverified')
    expect(r.issues[0].detail).toMatch(/could not be queued/)
    expect(s.queueFailureArmed).toBe(false) // one-shot
    const retry = requestReview(s, pid(s, 'Luis Ortega'))
    expect(retry.result.ok).toBe(true)
    expect(rd(retry.state, 'Luis Ortega').status).toBe('pending')
  })

  it('failure table: mismatched, superseded and duplicate responses preserve the current outcome', () => {
    let { s, ref } = open(createInitialState(), 'Luis Ortega')
    const wrongRef = submitReviewResponse(s, validPayload(s, 'Luis Ortega', 'R-9999'))
    expect(wrongRef.result.kind).toBe('rejected_mismatch')
    const wrongScope = submitReviewResponse(s, validPayload(s, 'Luis Ortega', ref, { participant_reference: 'P-0001' }))
    expect(wrongScope.result.kind).toBe('rejected_mismatch')
    expect(rd(wrongScope.state, 'Luis Ortega').status).toBe('pending') // unchanged
    // superseded by a fresh review
    const second = requestReview(s, pid(s, 'Luis Ortega'))
    const old = submitReviewResponse(second.state, validPayload(second.state, 'Luis Ortega', ref))
    expect(old.result.kind).toBe('rejected_superseded')
    expect(rd(old.state, 'Luis Ortega').status).toBe('pending')
    // duplicate after accept
    const ok = submitReviewResponse(second.state, validPayload(second.state, 'Luis Ortega', second.result.reference!))
    expect(ok.result.kind).toBe('accepted_verified')
    const dup = submitReviewResponse(ok.state, validPayload(ok.state, 'Luis Ortega', second.result.reference!))
    expect(dup.result.kind).toBe('duplicate')
    expect(rd(dup.state, 'Luis Ortega').status).toBe('ready')
    s = dup.state
  })

  it('a new review invalidates prior clearance', () => {
    const s = createInitialState()
    expect(rd(s, 'Priya Raman').status).toBe('ready')
    const r = requestReview(s, pid(s, 'Priya Raman'))
    expect(rd(r.state, 'Priya Raman').status).toBe('pending')
  })

  it('safety guard: correcting a date of birth so a minor becomes an adult withdraws clearance instead of dropping guardian consent', () => {
    let s = createInitialState()
    expect(rd(s, 'Caleb Carter').status).toBe('ready') // 9-year-old with signed guardian consent
    const r = correctParticipant(s, pid(s, 'Caleb Carter'), { date_of_birth: '1990-01-01' })
    expect(r.result.clearanceWithdrawn).toBe(true)
    s = r.state
    const after = rd(s, 'Caleb Carter')
    expect(after.status).toBe('not_ready')
    expect(after.issues[0].code).toBe('waiver_unverified')
    expect(after.issues[0].detail).toMatch(/guardian-consent requirements changed/)
    // a correction that does not change minor/adult status leaves clearance alone
    const same = correctParticipant(createInitialState(), pid(s, 'Caleb Carter'), { date_of_birth: '2016-09-01' })
    expect(same.result.clearanceWithdrawn).toBeUndefined()
    expect(rd(same.state, 'Caleb Carter').status).toBe('ready')
  })

  it('weight is required for rafting and a missing date of birth blocks readiness', () => {
    let s = createInitialState()
    s = correctParticipant(s, pid(s, 'Priya Raman'), { date_of_birth: null }).state
    // clearing via empty-string normalisation
    s.participants.find((p) => p.name === 'Priya Raman')!.date_of_birth = null
    s.participants.find((p) => p.name === 'Priya Raman')!.weight = null
    const r = rd(s, 'Priya Raman')
    expect(r.issues.map((i) => i.code)).toEqual(expect.arrayContaining(['dob_missing', 'weight_missing']))
    expect(r.status).toBe('not_ready')
  })
})

describe('US13 — Show Payment Status at Check-in (O7, revised)', () => {
  const REFUND = 'BRAT-260230'
  const find = (s: AppState, id: string) => s.bookings.find((b) => b.booking_id === id)!
  const view = (s: AppState, id: string) => paymentView(find(s, id))

  it('US13-AC1: paid in full shows Paid in Full with no payment step', () => {
    const s = createInitialState()
    const v = view(s, 'BRAT-260101')
    expect(v.label).toBe('Paid in Full')
    expect(v.gate).toBe('clear')
    expect(v.paymentCleared).toBe(true)
    expect(recordBalancePayment(s, 'BRAT-260101').result.ok).toBe(false) // no payment step exists
    expect(s.paymentCorrections).toHaveLength(0)
  })

  it('US13-AC2: deposit recorded or balance due shows Balance Owed and is not cleared until payment is recorded', () => {
    let s = createInitialState()
    for (const id of ['BRAT-260145', 'BRAT-260312']) {
      expect(view(s, id).label).toBe('Balance Owed')
      expect(view(s, id).paymentCleared).toBe(false)
    }
    expect(parsePaymentStatus(find(s, 'BRAT-260145').payment_status)).toBe('deposit_recorded')
    expect(parsePaymentStatus(find(s, 'BRAT-260312').payment_status)).toBe('balance_due')
    expect(checkInBooking(s, 'BRAT-260145').result.ok).toBe(false)
    expect(boardingView(s, 'BRAT-260145').clearedToBoard).toBe(false)
    const paid = recordBalancePayment(s, 'BRAT-260145')
    expect(paid.result.ok).toBe(true)
    s = paid.state
    expect(find(s, 'BRAT-260145').payment_status).toBe('paid_in_full')
    expect(view(s, 'BRAT-260145').label).toBe('Paid in Full')
  })

  it('US13-AC2: payment is independent of participant safety (paying never marks an unsafe participant ready)', () => {
    let s = createInitialState()
    const before = computeDepartureReadiness(s, A)
    s = recordBalancePayment(s, 'BRAT-251203').state
    const v = boardingView(s, 'BRAT-251203')
    expect(v.payment.paymentCleared).toBe(true)
    expect(v.participantsReady).toBe(false)
    expect(v.clearedToBoard).toBe(false)
    expect(checkInBooking(s, 'BRAT-251203').result.ok).toBe(false)
    expect(boardingView(s, 'BRAT-248817').unnamedInBooking).toBe(2)
    expect(boardingView(s, 'BRAT-248817').clearedToBoard).toBe(false)
    // a correction cannot bypass it either
    s = correctPaymentStatus(s, 'BRAT-248817', 'invoiced').state
    expect(boardingView(s, 'BRAT-248817').clearedToBoard).toBe(false)
    const after = computeDepartureReadiness(s, A)
    expect([after.ready, after.pending, after.notReady, after.unnamed]).toEqual([before.ready, before.pending, before.notReady, before.unnamed])
  })

  it('US13-AC3: a corporate invoiced booking shows Invoiced and never Paid in Full or Balance Owed', () => {
    const s = createInitialState()
    const v = view(s, 'BRAT-260188')
    expect(v.label).toBe('Invoiced')
    expect(v.label).not.toMatch(/Paid in Full|Balance Owed/)
    expect(recordBalancePayment(s, 'BRAT-260188').result.ok).toBe(false)
  })

  it('US13-AC4: refund pending displays Paid in Full; the stored value is preserved; the display carries no refund information', () => {
    const s = createInitialState()
    expect(parsePaymentStatus(find(s, REFUND).payment_status)).toBe('refund_pending') // stored value untouched
    const v = view(s, REFUND)
    expect(v.label).toBe('Paid in Full')
    expect(v.display).toBe('paid_in_full')
    expect(v.gate).toBe('clear')
    expect(v.paymentCleared).toBe(true)
    // identical to an ordinary fully paid booking, field for field
    expect(v).toEqual(view(s, 'BRAT-260101'))
    expect(JSON.stringify(v).toLowerCase()).not.toContain('refund')
    // not a payment step, not a boarding blocker
    expect(boardingView(s, REFUND).payment.paymentCleared).toBe(true)
    expect(JSON.stringify(boardingView(s, REFUND).blockers).toLowerCase()).not.toContain('refund')
    // refund detail is kept on the booking as office data, separate from the desk-visible internal note
    expect(find(s, REFUND).office_exception_note).toMatch(/refund/i)
    expect(find(s, REFUND).internal_note).toBeUndefined()
  })

  it('US13-AC4: the lead guide manifest contains no payment or refund information, including for the refund-pending booking', () => {
    let s = createInitialState()
    s = simulateLateChange(s, B).state
    const text = (JSON.stringify(s.manifestSnapshots) + JSON.stringify(s.deviceCache)).toLowerCase()
    for (const f of ['refund', 'payment', 'paid', 'balance', 'invoice', 'exception', 'deposit', 'brat-260230', 'brat-']) expect(text).not.toContain(f)
  })

  it('US13-AC4: the same mapping holds for every stored status in the table', () => {
    const table: [string, string][] = [
      ['paid_in_full', 'Paid in Full'], ['deposit_recorded', 'Balance Owed'], ['balance_due', 'Balance Owed'],
      ['invoiced', 'Invoiced'], ['refund_pending', 'Paid in Full'], ['', 'Payment Status Unknown'],
    ]
    for (const [stored, label] of table) expect(paymentView({ payment_status: stored }).label, stored || '(blank)').toBe(label)
    // statuses outside the revised table fall to the safe unknown display, never to Paid in Full
    for (const stored of ['refunded', 'credited']) expect(paymentView({ payment_status: stored }).label).toBe('Payment Status Unknown')
    for (const stored of ['refund_pending', 'refunded', 'credited']) expect(deskHistoryLabel(stored).toLowerCase()).not.toContain('refund')
  })

  it('US13-AC6: blank, missing or unreadable payment status is Payment Status Unknown with a confirm-with-organiser instruction', () => {
    let s = createInitialState()
    expect(view(s, 'BRAT-260275').label).toBe('Payment Status Unknown')
    for (const raw of ['', '   ', 'garbled', 'PAID??', '\u0000', 'N/A#err', 'paid']) {
      const v = paymentView({ payment_status: raw })
      expect(v.label, JSON.stringify(raw)).toBe('Payment Status Unknown')
      expect(v.label).not.toBe('Paid in Full')
      expect(v.guidance).toMatch(/Confirm it with the organiser/)
      expect(v.paymentCleared).toBe(false)
    }
    expect(paymentView({ payment_status: undefined as unknown as string }).label).toBe('Payment Status Unknown')
    expect(paymentView({ payment_status: null as unknown as string }).label).toBe('Payment Status Unknown')
    expect(parsePaymentStatus('PAID')).toBe('unknown')
    expect(checkInBooking(s, 'BRAT-260275').result.ok).toBe(false)
    // an unreadable stored value on a real booking behaves the same way
    s = clone(s)
    find(s, 'BRAT-260101').payment_status = 'N/A#err'
    expect(view(s, 'BRAT-260101').label).toBe('Payment Status Unknown')
    expect(find(s, 'BRAT-260101').payment_status).toBe('N/A#err') // stored value not silently rewritten
  })

  it('US13-AC5: a saved correction keeps the earlier status, new status, who and when; several corrections accumulate', () => {
    let s = createInitialState()
    const id = 'BRAT-260145' // stored deposit_recorded
    s = advanceClock(s, 60)
    const t1 = s.clock.now
    let r = correctPaymentStatus(s, id, 'paid_in_full')
    expect(r.result.ok).toBe(true)
    s = r.state
    expect(find(s, id).payment_status).toBe('paid_in_full')
    expect(view(s, id).label).toBe('Paid in Full')
    expect(s.paymentCorrections).toHaveLength(1)
    expect(s.paymentCorrections[0]).toMatchObject({
      booking_id: id, previous_status: 'deposit_recorded', new_status: 'paid_in_full',
      corrected_by_name: 'Keisha Williams', corrected_by_staff_id: 'S-001', corrected_at: t1, kind: 'correction',
    })
    s = advanceClock(s, 300)
    const t2 = s.clock.now
    r = correctPaymentStatus(s, id, 'balance_due')
    s = r.state
    expect(s.paymentCorrections).toHaveLength(2)
    expect(s.paymentCorrections[0].new_status).toBe('paid_in_full') // earlier record preserved untouched
    expect(s.paymentCorrections[1]).toMatchObject({ previous_status: 'paid_in_full', new_status: 'balance_due', corrected_at: t2 })
    expect(new Set(s.paymentCorrections.map((c) => c.correction_id)).size).toBe(2)
    // survives the persistence mechanism (JSON round trip through localStorage)
    expect(JSON.parse(JSON.stringify(s)).paymentCorrections).toEqual(s.paymentCorrections)
    // reset restores the deterministic dataset
    expect(createInitialState().paymentCorrections).toEqual([])
    expect(find(createInitialState(), id).payment_status).toBe('deposit_recorded')
  })

  it('US13-AC5: no history record for a refused, no-op or unauthorised correction (cancel never reaches the engine)', () => {
    const s = createInitialState()
    expect(correctPaymentStatus(s, 'BRAT-260101', 'paid_in_full').result.ok).toBe(false) // no change
    expect(correctPaymentStatus(s, 'BRAT-260101', 'refund_pending' as never).result.ok).toBe(false) // not a desk status
    expect(correctPaymentStatus(s, 'BRAT-260101', 'unknown' as never).result.ok).toBe(false)
    expect(correctPaymentStatus(s, 'NOPE', 'invoiced').result.ok).toBe(false)
    for (const role of ['ops', 'guide'] as const) {
      const r = correctPaymentStatus(setRole(s, role), 'BRAT-260101', 'invoiced')
      expect(r.result.ok).toBe(false)
      expect(r.state.paymentCorrections).toHaveLength(0)
    }
    expect(s.paymentCorrections).toHaveLength(0)
  })

  it('US13-AC5: correcting a refund-pending booking keeps the hidden previous value without revealing it to the desk', () => {
    let s = createInitialState()
    // correcting to the value the desk already sees is refused identically to an ordinary paid booking
    const refused = correctPaymentStatus(s, 'BRAT-260230', 'paid_in_full')
    expect(refused.result.ok).toBe(false)
    expect(refused.result.message).toBe(correctPaymentStatus(s, 'BRAT-260101', 'paid_in_full').result.message)
    s = correctPaymentStatus(s, 'BRAT-260230', 'balance_due').state
    expect(s.paymentCorrections[0].previous_status).toBe('refund_pending') // retained in the record
    expect(deskHistoryLabel(s.paymentCorrections[0].previous_status)).toBe('Paid in Full') // what a desk screen shows
  })

  it('US13-AC5 / unknown: confirming an unknown status is a recorded correction', () => {
    let s = createInitialState()
    s = correctPaymentStatus(s, 'BRAT-260275', 'paid_in_full').state
    expect(view(s, 'BRAT-260275').label).toBe('Paid in Full')
    expect(s.paymentCorrections[0]).toMatchObject({ previous_status: '', new_status: 'paid_in_full', corrected_by_name: 'Keisha Williams' })
    expect(deskHistoryLabel('')).toBe('Payment Status Unknown')
  })

  it('US10 regression: a payment correction creates no new manifest version and changes no guide-visible data', () => {
    let s = createInitialState()
    s = issueManifest(s, B, { allowEmpty: true }).state
    const v = latestSnapshot(s, B)!.version
    const guideBefore = JSON.stringify(latestSnapshot(s, B)!.participants)
    s = correctPaymentStatus(s, 'BRAT-260145', 'paid_in_full').state
    s = correctPaymentStatus(s, 'BRAT-260312', 'invoiced').state
    const r = issueManifest(s, B)
    expect(r.result.ok).toBe(false)
    expect(r.result.message).toMatch(/No changes/)
    expect(latestSnapshot(r.state, B)!.version).toBe(v)
    expect(JSON.stringify(latestSnapshot(r.state, B)!.participants)).toBe(guideBefore)
    expect(JSON.stringify(r.state.manifestSnapshots).toLowerCase()).not.toMatch(/payment|refund|paid|invoice/)
  })
})

describe('US10 — Maintain Accurate Participant Manifests (O3)', () => {
  it('US10-AC1: the guide manifest makes available participant information and outstanding requirements identifiable', () => {
    const s = simulateLateChange(createInitialState(), A).state
    const { entries, unnamed } = buildGuideEntries(s, A)
    const by = (n: string) => entries.find((e) => e.name === n)!
    expect(entries).toHaveLength(12)
    expect(unnamed).toBe(2) // places without names are identifiable as a count
    expect(by('Luis Ortega').waiver).toBe('Missing')
    expect(by('Hana Kim').waiver).toBe('Pending review')
    expect(by('Anika Raman').waiver).toBe('Status unreadable')
    expect(by('Jordan Doyle').guardian_consent).toBe('Missing')
    expect(by('Casey Doyle').emergency_contact).toMatch(/Pat Doyle/)
    expect(by('Casey Doyle').medical_note).toMatch(/asthma/i)
  })

  it('US10-AC2: a change after issue is identifiable, and whether the guide received it is identifiable', () => {
    let s = createInitialState()
    s = acknowledgeManifest(s, A, 1).state
    expect(ackState(s.departures.find((d) => d.departure_id === A)!, s.clock.now)).toBe('acknowledged')
    s = correctParticipant(s, pid(s, 'Dev Raman'), { emergency_contact: 'Arjun Raman, 404-555-0171' }).state
    s = issueManifest(s, A).state
    const snap = latestSnapshot(s, A)!
    expect(snap.version).toBe(2)
    expect(snap.changes.map((c) => `${c.kind}:${c.participant_name}`)).toContain('emergency:Dev Raman')
    // the guide has not received the change until the new version is acknowledged
    expect(ackState(s.departures.find((d) => d.departure_id === A)!, s.clock.now)).toBe('older_acknowledged')
    s = acknowledgeManifest(s, A, 2).state
    expect(ackState(s.departures.find((d) => d.departure_id === A)!, s.clock.now)).toBe('acknowledged')
  })

  it('US10-AC3: with no phone service, previously provided departure information remains accessible', () => {
    let s = createInitialState()
    s = syncDevice(s, A)
    const held = JSON.stringify(s.deviceCache[A])
    s = setConnectivity(s, 'offline').state
    expect(JSON.stringify(s.deviceCache[A])).toBe(held)
    expect(s.deviceCache[A].participants.length).toBe(12)
    expect(s.deviceCache[A].participants.every((p) => p.name && 'emergency_contact' in p && 'waiver' in p)).toBe(true)
    // changes made at base while offline do not alter what the phone holds
    s = simulateLateChange(s, A).state
    expect(syncDevice(s, A).deviceCache[A].version).toBe(1)
  })

  it('US10-AC4: a version not acknowledged before the departure leaves notifies the Operations Manager and is shown as not acknowledged', () => {
    let s = createInitialState()
    s = issueManifest(s, A, { allowEmpty: true }).state // v2; D-4471 leaves at 08:30, clock is 06:30
    const d = () => s.departures.find((x) => x.departure_id === A)!
    expect(d().manifest_version).toBe(2)
    expect(d().start_at).toBe('2026-07-12T08:30:00.000Z')
    expect(ackState(d(), s.clock.now)).toBe('older_acknowledged')
    // the superseded 15-minute rule no longer applies: nothing happens 15 minutes or even 2 hours later
    s = advanceClock(s, 15 * 60)
    expect(ackState(d(), s.clock.now)).toBe('older_acknowledged')
    expect(s.notifications.some((n) => n.id === 'unack-D-4471-v2')).toBe(false)
    s = advanceClock(s, 105 * 60 - 1) // 08:29:59
    expect(s.clock.now).toBe('2026-07-12T08:29:59.000Z')
    expect(s.notifications.some((n) => n.id === 'unack-D-4471-v2')).toBe(false)
    expect(ackState(d(), s.clock.now)).toBe('older_acknowledged')
    s = advanceClock(s, 1) // 08:30:00, the departure time
    expect(ackState(d(), s.clock.now)).toBe('not_acknowledged')
    const n = s.notifications.find((x) => x.id === 'unack-D-4471-v2')!
    expect(n.audience).toBe('ops')
    expect(n.text).toMatch(/not acknowledged .* before the scheduled departure/)
    // raised once only
    s = advanceClock(s, 600)
    expect(s.notifications.filter((x) => x.id === 'unack-D-4471-v2')).toHaveLength(1)
  })

  it('US10-AC4: an acknowledgement before the departure time means no notification and an acknowledged status', () => {
    let s = createInitialState()
    s = issueManifest(s, A, { allowEmpty: true }).state
    s = acknowledgeManifest(s, A, 2).state
    s = advanceClock(s, 3 * 3600)
    const d = s.departures.find((x) => x.departure_id === A)!
    expect(ackState(d, s.clock.now)).toBe('acknowledged')
    expect(s.notifications.some((n) => n.id === 'unack-D-4471-v2')).toBe(false)
  })

  it('US10-AC4: a version issued after the scheduled departure time is already unacknowledged', () => {
    let s = createInitialState()
    s = advanceClock(s, 2 * 3600 + 5 * 60) // 08:35, after D-4471's 08:30 start (no departure event recorded)
    s = issueManifest(s, A, { allowEmpty: true }).state
    const d = s.departures.find((x) => x.departure_id === A)!
    expect(ackState(d, s.clock.now)).toBe('not_acknowledged')
  })

  it('US10-AC5: an acknowledgement naming an older version leaves the latest unacknowledged (versions 1, 2, 3)', () => {
    let s = createInitialState()
    const d = () => s.departures.find((x) => x.departure_id === A)!
    s = simulateLateChange(s, A).state // v2
    expect(d().manifest_version).toBe(2)
    s = acknowledgeManifest(s, A, 2).state
    expect(ackState(d(), s.clock.now)).toBe('acknowledged')
    s = simulateLateChange(s, A).state // v3
    expect(d().manifest_version).toBe(3)
    expect(ackState(d(), s.clock.now)).toBe('older_acknowledged')
    const older = simulateOlderAck(s, A)
    s = older.state
    expect(older.result.message).toMatch(/remains unacknowledged|Version 2 was already recorded/)
    expect(d().manifest_ack_version).toBe(2)
    expect(d().manifest_version).toBe(3)
    expect(ackState(d(), s.clock.now)).toBe('older_acknowledged')
    // explicit older ack of v1 after v2 is recorded must not regress the record
    s = acknowledgeManifest(s, A, 1).state
    expect(d().manifest_ack_version).toBe(2)
    // only the latest version clears
    s = acknowledgeManifest(s, A, 3).state
    expect(ackState(d(), s.clock.now)).toBe('acknowledged')
    expect(d().manifest_ack_at).not.toBeNull()
    // a version that was never issued is refused
    expect(acknowledgeManifest(s, A, 9).result.ok).toBe(false)
  })

  it('US10-AC5 (C): demo fixture starts with v2 acknowledged and v3 awaiting, and a v2 ack stays "older"', () => {
    const s = createInitialState()
    const d = s.departures.find((x) => x.departure_id === C)!
    expect(d.manifest_version).toBe(3)
    expect(d.manifest_ack_version).toBe(2)
    expect(ackState(d, s.clock.now)).toBe('older_acknowledged')
  })

  it('US10-AC6: no manifest version contains payment status, refund, amounts or internal notes', () => {
    let s = createInitialState()
    s = simulateLateChange(s, A).state
    const forbidden = [
      'payment', 'balance', 'deposit', 'refund', 'invoice', 'internal', 'organiser', 'paid_in_full', 'deposit_recorded',
      'Customer rang twice', 'Partial refund requested', 'office exception', 'net-30', 'PO 88231', 'Asked whether a late balance', 'Aunt booked',
      'booking_id', 'BRAT-',
    ]
    for (const snap of s.manifestSnapshots) {
      const text = JSON.stringify(snap)
      for (const f of forbidden) expect(text.toLowerCase(), `v${snap.version} of ${snap.departure_id} leaks "${f}"`).not.toContain(f.toLowerCase())
    }
    const text = JSON.stringify(s.deviceCache)
    for (const f of forbidden) expect(text.toLowerCase()).not.toContain(f.toLowerCase())
    // the projection keys are an explicit whitelist
    const keys = new Set(Object.keys(buildGuideEntries(s, B).entries[0]))
    expect([...keys].sort()).toEqual(['emergency_contact', 'guardian_consent', 'medical_note', 'name', 'participant_id', 'waiver'])
  })

  it('US10-AC7: a departure that leaves without the latest acknowledged version records a missed handoff', () => {
    let s = createInitialState()
    // seeded: D-4466 left yesterday with v2 never acknowledged
    expect(s.handoffIncidents.map((i) => i.departure_id)).toContain('D-4466')
    // live: C has v3 unacknowledged
    const left = simulateDeparture(s, C)
    expect(left.result.incident).toBe(true)
    s = left.state
    const inc = s.handoffIncidents.find((i) => i.departure_id === C)!
    expect(inc.latest_version).toBe(3)
    expect(inc.acknowledged_version).toBe(2)
    expect(s.notifications.some((n) => n.kind === 'handoff_missed' && n.departure_id === C && n.audience === 'ops')).toBe(true)
    // departure status is not changed: no go decision is invented
    expect(s.departures.find((d) => d.departure_id === C)!.status).toBe('Planned')
    // A, with the latest acknowledged, leaves cleanly
    const clean = simulateDeparture(createInitialState(), A)
    expect(clean.result.incident).toBe(false)
    expect(clean.state.handoffIncidents.filter((i) => i.departure_id === A)).toHaveLength(0)
    // cannot issue after departure
    expect(issueManifest(s, C, { allowEmpty: true }).result.ok).toBe(false)
  })

  it('offline: acknowledgement is queued on the phone, not received by operations, until connectivity is restored', () => {
    let s = createInitialState()
    s = syncDevice(s, A)
    s = setConnectivity(s, 'offline').state
    const ack = acknowledgeManifest(s, C, 3)
    expect(ack.result.queued).toBe(true)
    s = ack.state
    expect(s.departures.find((d) => d.departure_id === C)!.manifest_ack_version).toBe(2) // ops has not received it
    expect(s.pendingAcks).toHaveLength(1)
    // a newer version issued while offline is not visible on the device
    s = issueManifest(s, A, { allowEmpty: true }).state
    expect(syncDevice(s, A).deviceCache[A]?.version).toBe(1)
    s = setConnectivity(s, 'online').state
    expect(s.pendingAcks).toHaveLength(0)
    expect(s.departures.find((d) => d.departure_id === C)!.manifest_ack_version).toBe(3)
    expect(s.deviceCache[A].version).toBe(2) // refreshed on restore
  })

  it('manifest version changes and late changes are reported without being carried over by an old acknowledgement', () => {
    let s = createInitialState()
    expect(issueManifest(s, A).result.ok).toBe(false) // nothing changed since v1
    s = correctParticipant(s, pid(s, 'Dev Raman'), { emergency_contact: 'Arjun Raman, 404-555-0171' }).state
    const r = issueManifest(s, A)
    expect(r.result.ok).toBe(true)
    s = r.state
    const snap = latestSnapshot(s, A)!
    expect(snap.version).toBe(2)
    expect(snap.changes.some((c) => c.kind === 'emergency' && c.participant_name === 'Dev Raman')).toBe(true)
    const d = s.departures.find((x) => x.departure_id === A)!
    expect(d.manifest_ack_version).toBe(1)
    expect(d.manifest_version).toBe(2)
    expect(d.manifest_issued_at).toBe(s.clock.now)
  })
})

describe('cross-cutting', () => {
  it('Lead guide projection is built from participants only; unnamed places appear as a count', () => {
    const s = createInitialState()
    const g = buildGuideEntries(s, A)
    expect(g.unnamed).toBe(2)
    expect(g.entries).toHaveLength(12)
    expect(g.entries.find((e) => e.name === 'Anika Raman')!.waiver).toBe('Status unreadable')
    expect(g.entries.find((e) => e.name === 'Hana Kim')!.waiver).toBe('Pending review')
    expect(g.entries.find((e) => e.name === 'Casey Doyle')!.medical_note).toMatch(/asthma/i)
  })

  it('readiness recalculation drives overview metrics', () => {
    let s = createInitialState()
    const m0 = overviewMetrics(s)
    expect(m0.upcomingDepartures).toBe(3)
    expect(m0.unacknowledgedManifests).toBe(2) // B (v1) and C (v3)
    const before = computeDepartureReadiness(s, A)
    expect(before).toMatchObject({ totalPlaces: 14, named: 12, ready: 7, pending: 1, notReady: 4, unnamed: 2 })
    expect(m0.waiversPending).toBe(1)
    // fix Dev's emergency contact: one fewer readiness issue
    s = correctParticipant(s, pid(s, 'Dev Raman'), { emergency_contact: 'Arjun Raman, 404-555-0171' }).state
    const m1 = overviewMetrics(s)
    expect(m1.readinessIssues).toBe(m0.readinessIssues - 1)
    // acknowledging the latest version reduces unacknowledged manifests
    s = acknowledgeManifest(s, C, 3).state
    expect(overviewMetrics(s).unacknowledgedManifests).toBe(1)
    // a pending review that completes reduces waivers pending
    s = submitReviewResponse(s, validPayload(s, 'Hana Kim', 'R-1042')).state
    expect(overviewMetrics(s).waiversPending).toBe(0)
  })

  it('simulation clock only moves forward by the requested seconds and settles state idempotently', () => {
    let s = createInitialState()
    s = advanceClock(s, 120)
    expect(s.clock.now).toBe('2026-07-12T06:32:00.000Z')
    const once = JSON.stringify(s)
    const twice = structuredClone(s)
    settle(twice)
    expect(JSON.stringify(twice)).toBe(once)
    s = advanceClock(s, 208 * 60) // to 10:00, D-4485's scheduled departure
    expect(s.clock.now).toBe('2026-07-12T10:00:00.000Z')
    expect(s.notifications.some((n) => n.id === 'unack-D-4485-v3')).toBe(true)
  })

  it('reset restores deterministic fixtures', () => {
    const a = createInitialState()
    const mutated = advanceClock(requestReview(a, pid(a, 'Luis Ortega')).state, 500)
    expect(JSON.stringify(mutated)).not.toBe(JSON.stringify(a))
    expect(JSON.stringify(createInitialState())).toBe(JSON.stringify(a))
  })

  it('role visibility: the guide-facing device cache never holds payment data, and bookings hold it for staff', () => {
    const s = createInitialState()
    expect(JSON.stringify(s.deviceCache).toLowerCase()).not.toMatch(/payment|balance|refund|deposit|internal/)
    expect(s.bookings.some((b) => 'payment_status' in b)).toBe(true)
  })
})
