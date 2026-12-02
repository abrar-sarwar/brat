/**
 * Business-rule engine. Every function is pure: (state, args) => { state, result }.
 * The Zustand store only wraps these; tests call them directly.
 */
import type {
  AppNotification, AppState, Booking, NotificationKind, PaymentCorrection, PaymentStatus, ReviewAttempt, Role, Waiver,
} from './types'
import { CURRENT_WAIVER_VERSION, computeDepartureReadiness, computeParticipantReadiness, latestAttempt, latestWaiver, parseWaiverStatus } from './readiness'
import { REVIEW_DEADLINE_SECONDS, addSeconds, fmtTime, ms } from './time'
import { draftManifest, latestSnapshot, ackDeadline } from './manifest'
import { DESK_CORRECTABLE, checkinDisplay, parsePaymentStatus, paymentView } from './payments'
import { PERSONAS } from './roles'

export interface Out<R> { state: AppState; result: R }
const clone = <T,>(v: T): T => structuredClone(v)
const out = <R,>(state: AppState, result: R): Out<R> => ({ state, result })

// ---------------------------------------------------------------- helpers

function notify(s: AppState, n: Omit<AppNotification, 'id' | 'at' | 'read'> & { id?: string }) {
  if (n.id && s.notifications.some((x) => x.id === n.id)) return
  s.seq.notification += 1
  s.notifications.unshift({ id: n.id ?? `N-${s.seq.notification}`, at: s.clock.now, read: false, ...n } as AppNotification)
}

function notifyKind(s: AppState, kind: NotificationKind, audience: Role, text: string, extra: Partial<AppNotification> = {}) {
  notify(s, { kind, audience, text, departure_id: null, ...extra })
}

/** Apply everything that depends on the passage of time. Idempotent. */
export function settle(s: AppState): void {
  const now = ms(s.clock.now)

  // US1-AC9: review deadline. No usable response within 120 s => participant unverified.
  for (const r of s.reviews) {
    if (r.status === 'open' && now >= ms(r.deadline_at)) {
      r.status = 'expired'
      const w = s.waivers.find((x) => x.waiver_id === r.waiver_id)
      if (w && w.review_reference === r.review_reference) w.waiver_status = 'unverified'
      const p = s.participants.find((x) => x.participant_id === r.participant_id)
      notifyKind(s, 'review_unverified', 'staff',
        `${p?.name ?? r.participant_id}: waiver review ${r.review_reference} timed out after ${REVIEW_DEADLINE_SECONDS} seconds. Marked unverified.`,
        { id: `expired-${r.review_reference}`, departure_id: r.departure_id, participant_id: r.participant_id })
    }
  }

  // US10-AC4: latest manifest version not acknowledged before the departure leaves => Operations Manager notified.
  for (const d of s.departures) {
    if (d.manifest_version === null || d.manifest_ack_version === d.manifest_version) continue
    if (d.status === 'Completed' || d.status === 'Cancelled') continue
    if (s.departureEvents.some((e) => e.departure_id === d.departure_id)) continue
    const deadline = ackDeadline(d)!
    if (now >= ms(deadline)) {
      const lead = s.staff.find((x) => x.staff_id === s.assignments.find((a) => a.departure_id === d.departure_id && a.role_type === 'lead')?.staff_id)
      notifyKind(s, 'manifest_unacknowledged', 'ops',
        `${d.departure_id} ${d.activity_name}: manifest version ${d.manifest_version} issued ${fmtTime(d.manifest_issued_at)} was not acknowledged by ${lead?.name ?? 'the lead guide'} before the scheduled departure at ${fmtTime(d.start_at)}.`,
        { id: `unack-${d.departure_id}-v${d.manifest_version}`, departure_id: d.departure_id })
    }
  }
}

function begin(state: AppState): AppState {
  const s = clone(state)
  settle(s)
  return s
}

// ---------------------------------------------------------------- clock

export function advanceClock(state: AppState, seconds: number): AppState {
  const s = clone(state)
  s.clock.now = addSeconds(s.clock.now, seconds)
  settle(s)
  return s
}

export function setClockRunning(state: AppState, running: boolean): AppState {
  const s = clone(state)
  s.clock.running = running
  return s
}

// ---------------------------------------------------------------- US1: review workflow

export interface RequestResult { ok: boolean; reference?: string; message: string }

function ensureWaiver(s: AppState, participantId: string): Waiver {
  let w = latestWaiver(s, participantId)
  if (!w) {
    s.seq.waiver += 1
    w = {
      waiver_id: `W-${String(s.seq.waiver).padStart(4, '0')}`,
      participant_id: participantId,
      version: CURRENT_WAIVER_VERSION,
      signed_at: null,
      guardian_name: null,
      guardian_relationship: null,
      waiver_status: 'missing',
      guardian_consent_status: null,
      review_reference: null,
      review_requested_at: null,
    }
    s.waivers.push(w)
  }
  return w
}

function queueReview(s: AppState, participantId: string): RequestResult {
  const p = s.participants.find((x) => x.participant_id === participantId)
  if (!p) return { ok: false, message: 'Unknown participant.' }
  const booking = s.bookings.find((b) => b.booking_id === p.booking_id)!
  const w = ensureWaiver(s, participantId)

  // A new review supersedes any open attempt and invalidates prior clearance (6(c) row 6).
  for (const r of s.reviews) if (r.participant_id === participantId && r.status === 'open') r.status = 'superseded'

  if (s.queueFailureArmed) {
    s.queueFailureArmed = false
    s.seq.review += 1
    const attempt: ReviewAttempt = {
      review_reference: `NOT-QUEUED-${s.seq.review}`,
      waiver_id: w.waiver_id, participant_id: participantId, departure_id: booking.departure_id,
      requested_at: s.clock.now, deadline_at: s.clock.now, status: 'queue_failed',
      submissions: [{ at: s.clock.now, outcome: 'queue_failed', message: 'Review queue unavailable. Nothing was sent.' }],
    }
    s.reviews.push(attempt)
    w.waiver_status = 'unverified'
    w.review_reference = null
    w.guardian_consent_status = null
    notifyKind(s, 'review_queue_failed', 'staff', `${p.name}: waiver review could not be queued. Participant shown as unverified; request a fresh review.`,
      { departure_id: booking.departure_id, participant_id: participantId })
    return { ok: false, message: 'The review could not be queued. Nothing was sent. The participant is shown as unverified. Request a fresh review.' }
  }

  s.seq.review += 1
  const ref = `R-${s.seq.review}`
  s.reviews.push({
    review_reference: ref, waiver_id: w.waiver_id, participant_id: participantId, departure_id: booking.departure_id,
    requested_at: s.clock.now, deadline_at: addSeconds(s.clock.now, REVIEW_DEADLINE_SECONDS), status: 'open', submissions: [],
  })
  w.waiver_status = 'pending'
  w.review_reference = ref
  w.review_requested_at = s.clock.now
  w.guardian_consent_status = null
  return { ok: true, reference: ref, message: `Review ${ref} queued. Deadline ${fmtTime(addSeconds(s.clock.now, REVIEW_DEADLINE_SECONDS))}.` }
}

export function requestReview(state: AppState, participantId: string): Out<RequestResult> {
  const s = begin(state)
  return out(s, queueReview(s, participantId))
}

/** US1-AC5: recording receipt of paper starts the review. It does NOT verify the waiver. */
export function recordPaperWaiver(state: AppState, participantId: string, signedAt?: string): Out<RequestResult> {
  const s = begin(state)
  const w = ensureWaiver(s, participantId)
  w.paper_received = true
  if (signedAt) w.signed_at = signedAt
  else if (!w.signed_at) w.signed_at = s.clock.now
  w.version = CURRENT_WAIVER_VERSION
  const res = queueReview(s, participantId)
  return out(s, { ...res, message: res.ok ? `Paper waiver recorded as received. ${res.message} It stays pending until verified.` : res.message })
}

export interface ReviewPayload {
  review_reference?: string
  participant_reference?: string
  departure_reference?: string
  waiver_status?: string
  guardian_consent_status?: string
  waiver_record_reference?: string
}

export type ResponseKind =
  | 'accepted_verified' | 'accepted_gap'
  | 'rejected_invalid' | 'rejected_late' | 'rejected_mismatch' | 'rejected_superseded' | 'duplicate'

export interface ResponseResult { kind: ResponseKind; message: string; errors?: string[] }

const blank = (v: string | undefined | null) => !v || !v.trim()

/**
 * Validate and apply a reviewer response (Section 6(c) rows 3-6, 6(d) failure table).
 * `target` is the review the reviewer has open in the workspace; it is used only to
 * find the review when the payload carries no usable review reference.
 */
export function submitReviewResponse(state: AppState, payload: ReviewPayload, target?: string): Out<ResponseResult> {
  const s = begin(state)
  const now = s.clock.now
  const ref = blank(payload.review_reference) ? target : payload.review_reference!.trim()
  const attempt = s.reviews.find((r) => r.review_reference === ref)
  const log = (a: ReviewAttempt | undefined, outcome: string, message: string) => a?.submissions.push({ at: now, outcome, message })

  // Row 4: "Mismatched" — unknown review, or scope that does not match the request. Preserve current outcome.
  if (!attempt || attempt.status === 'queue_failed') {
    return out(s, { kind: 'rejected_mismatch', message: `Rejected: review reference ${ref ?? '(blank)'} does not match any open review. Nothing was changed.` })
  }
  const refsGiven = !blank(payload.participant_reference) && !blank(payload.departure_reference)
  if (refsGiven && (payload.participant_reference!.trim() !== attempt.participant_id || payload.departure_reference!.trim() !== attempt.departure_id)) {
    log(attempt, 'rejected_mismatch', 'Participant or departure reference does not match the request.')
    return out(s, { kind: 'rejected_mismatch', message: `Rejected: participant/departure references do not match review ${attempt.review_reference}. The current outcome is preserved.` })
  }

  // Row 2 / US1-AC10: expired attempt. A late response can never clear the participant.
  if (attempt.status === 'expired' || (attempt.status === 'open' && ms(now) >= ms(attempt.deadline_at))) {
    log(attempt, 'rejected_late', 'Response arrived after the 120-second deadline.')
    return out(s, { kind: 'rejected_late', message: `Rejected: review ${attempt.review_reference} expired at ${fmtTime(attempt.deadline_at)}. The participant stays unverified. Request a fresh review.` })
  }
  if (attempt.status === 'superseded') {
    log(attempt, 'rejected_superseded', 'Review was superseded by a fresh review.')
    return out(s, { kind: 'rejected_superseded', message: `Rejected: review ${attempt.review_reference} was superseded by a fresh review. The current outcome is preserved.` })
  }
  if (attempt.status === 'completed') {
    const same = attempt.result && attempt.result.waiverStatus === payload.waiver_status && attempt.result.guardianConsentStatus === payload.guardian_consent_status
    log(attempt, same ? 'duplicate' : 'rejected_superseded', same ? 'Identical repeat.' : 'Different response for an already-completed review.')
    return out(s, same
      ? { kind: 'duplicate', message: `Already processed: review ${attempt.review_reference} was accepted earlier. The outcome is unchanged.` }
      : { kind: 'rejected_superseded', message: `Rejected: review ${attempt.review_reference} is already complete. The recorded outcome is preserved.` })
  }

  // ---- open attempt: validate required fields (Section 6(c) row 4) ----
  const w = s.waivers.find((x) => x.waiver_id === attempt.waiver_id)!
  const p = s.participants.find((x) => x.participant_id === attempt.participant_id)!
  const errors: string[] = []
  const ws = (payload.waiver_status ?? '').trim()
  const gs = (payload.guardian_consent_status ?? '').trim()
  if (!ws) errors.push('waiverStatus is required (complete, incomplete or missing)')
  else if (!['complete', 'incomplete', 'missing'].includes(ws)) errors.push(`waiverStatus "${ws}" is not one of complete, incomplete, missing`)
  if (!gs) errors.push('guardianConsentStatus is required (signed, missing or not_required)')
  else if (!['signed', 'missing', 'not_required'].includes(gs)) errors.push(`guardianConsentStatus "${gs}" is not one of signed, missing, not_required`)
  if ((ws === 'complete' || ws === 'incomplete') && blank(payload.waiver_record_reference)) errors.push('waiverRecordReference is required when waiverStatus is complete or incomplete')
  if ((ws === 'complete' || ws === 'incomplete') && !blank(payload.waiver_record_reference) && payload.waiver_record_reference!.trim() !== w.waiver_id) {
    errors.push(`waiverRecordReference does not match waiver ${w.waiver_id}`)
  }
  const dep = s.departures.find((d) => d.departure_id === attempt.departure_id)!
  const r = computeParticipantReadiness(s, p)
  if (gs === 'not_required' && r.isMinor === true) errors.push(`guardianConsentStatus "not_required" is not applicable: participant is ${r.age} on the departure date`)
  if (gs === 'not_required' && r.isMinor === null) errors.push('guardianConsentStatus "not_required" cannot be accepted while date of birth is unknown')
  void dep

  if (errors.length) {
    // Rows 3: reject at submission; participant stays uncleared and shows unverified on the next roster view.
    // The attempt stays open so a corrected reply can arrive within the original window (6(c) row 6).
    w.waiver_status = 'unverified'
    log(attempt, 'rejected_invalid', errors.join('; '))
    notifyKind(s, 'review_rejected', 'staff', `${p.name}: review response rejected (${errors[0]}). Participant shown as unverified.`,
      { departure_id: attempt.departure_id, participant_id: p.participant_id })
    return out(s, { kind: 'rejected_invalid', message: 'Rejected at submission. The waiver stays uncleared and the participant is shown as unverified.', errors })
  }

  // ---- valid response: record outcome ----
  attempt.status = 'completed'
  attempt.result = { waiverStatus: ws, guardianConsentStatus: gs }
  w.waiver_status = ws
  w.guardian_consent_status = gs
  log(attempt, 'accepted', `waiverStatus=${ws}, guardianConsentStatus=${gs}`)

  const after = computeParticipantReadiness(s, p)
  const gap = ws !== 'complete' || (r.isMinor === true && gs !== 'signed')
  const stillNotReady = after.status !== 'ready'
  if (gap) {
    const what = ws === 'missing' ? 'waiver missing' : ws === 'incomplete' ? 'waiver incomplete' : 'required guardian consent missing'
    notifyKind(s, 'review_completed', 'staff', `${p.name}: review ${attempt.review_reference} found a paperwork gap (${what}). Participant remains uncleared.`,
      { departure_id: attempt.departure_id, participant_id: p.participant_id })
    return out(s, { kind: 'accepted_gap', message: `Accepted. Gap recorded: ${what}. The participant remains uncleared. Request a fresh review after the gap is corrected.` })
  }
  notifyKind(s, 'review_completed', 'staff', `${p.name}: waiver verified by review ${attempt.review_reference}.`,
    { departure_id: attempt.departure_id, participant_id: p.participant_id })
  return out(s, {
    kind: 'accepted_verified',
    message: stillNotReady
      ? `Accepted. Waiver verified. The participant is still not ready: ${after.issues.map((i) => i.message.toLowerCase()).join('; ')}.`
      : 'Accepted. Waiver verified and the participant is now ready.',
  })
}

// ---- Participant correction ---------------------------------------------

export interface ParticipantPatch {
  name?: string
  date_of_birth?: string | null
  weight?: number | null
  emergency_contact?: string | null
  medical_note?: string | null
  guardian_name?: string | null
  guardian_relationship?: string | null
}

export interface CorrectResult { ok: boolean; errors: Record<string, string>; clearanceWithdrawn?: boolean }

export function validatePatch(patch: ParticipantPatch, nowIso: string): Record<string, string> {
  const e: Record<string, string> = {}
  if (patch.name !== undefined && !patch.name.trim()) e.name = 'Name is required.'
  if (patch.date_of_birth) {
    const t = Date.parse(patch.date_of_birth + 'T00:00:00Z')
    if (Number.isNaN(t)) e.date_of_birth = 'Enter a valid date (YYYY-MM-DD).'
    else if (t > ms(nowIso)) e.date_of_birth = 'Date of birth cannot be in the future.'
  }
  if (patch.weight !== undefined && patch.weight !== null && (!Number.isInteger(patch.weight) || patch.weight < 20 || patch.weight > 600)) e.weight = 'Weight must be a whole number of pounds (20–600).'
  if (patch.emergency_contact !== undefined && patch.emergency_contact !== null && patch.emergency_contact.trim()) {
    if (!/[A-Za-z]/.test(patch.emergency_contact)) e.emergency_contact = 'Include the contact’s name and phone, e.g. “Pat Doyle, 706-555-0142”.'
    else if (!/\d{3}[-.\s)]*\d{3,4}/.test(patch.emergency_contact)) e.emergency_contact = 'Include a phone number after the name.'
  }
  if (patch.guardian_relationship && !['parent', 'legal guardian'].includes(patch.guardian_relationship.toLowerCase())) e.guardian_relationship = 'Must be parent or legal guardian. Any other value does not count as consent.'
  return e
}

export function correctParticipant(state: AppState, participantId: string, patch: ParticipantPatch): Out<CorrectResult> {
  const s = begin(state)
  const errors = validatePatch(patch, s.clock.now)
  if (Object.keys(errors).length) return out(state, { ok: false, errors })
  const p = s.participants.find((x) => x.participant_id === participantId)
  if (!p) return out(state, { ok: false, errors: { _: 'Unknown participant.' } })
  const { guardian_name, guardian_relationship, ...rest } = patch
  const before = computeParticipantReadiness(s, p).isMinor
  Object.assign(p, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? null : v])))
  if (guardian_name !== undefined || guardian_relationship !== undefined) {
    const w = ensureWaiver(s, participantId)
    if (guardian_name !== undefined) w.guardian_name = guardian_name?.trim() || null
    if (guardian_relationship !== undefined) w.guardian_relationship = guardian_relationship?.trim().toLowerCase() || null
  }
  // Safety guard: a date-of-birth correction that changes minor/adult status cannot silently drop the
  // guardian-consent requirement. Clearance is withdrawn and a fresh review is needed.
  const after = computeParticipantReadiness(s, p).isMinor
  const w = latestWaiver(s, participantId)
  if (before !== after && w && patch.date_of_birth !== undefined && parseWaiverStatus(w.waiver_status) !== 'missing') {
    for (const r of s.reviews) if (r.participant_id === participantId && r.status === 'open') r.status = 'superseded'
    s.seq.review += 1
    s.reviews.push({
      review_reference: `WITHDRAWN-${s.seq.review}`, waiver_id: w.waiver_id, participant_id: participantId,
      departure_id: s.bookings.find((b) => b.booking_id === p.booking_id)!.departure_id,
      requested_at: s.clock.now, deadline_at: s.clock.now, status: 'superseded',
      submissions: [{ at: s.clock.now, outcome: 'clearance_withdrawn', message: 'Date of birth was corrected and guardian-consent requirements changed. Earlier clearance withdrawn. Request a fresh review.' }],
    })
    w.waiver_status = 'unverified'
    w.guardian_consent_status = null
    return out(s, { ok: true, errors: {}, clearanceWithdrawn: true })
  }
  return out(s, { ok: true, errors: {} })
}

/** Name an unnamed place (C4(a): named participants may never exceed places_held; see test T1). */
export function addParticipant(state: AppState, bookingId: string, name: string, dob?: string | null): Out<{ ok: boolean; message: string; participant_id?: string }> {
  const s = begin(state)
  const b = s.bookings.find((x) => x.booking_id === bookingId)
  if (!b) return out(state, { ok: false, message: 'Unknown booking.' })
  if (!name.trim()) return out(state, { ok: false, message: 'Name is required.' })
  const named = s.participants.filter((p) => p.booking_id === bookingId).length
  if (named >= b.places_held) return out(state, { ok: false, message: `Rejected: ${bookingId} holds ${b.places_held} places and all are named.` })
  s.seq.participant += 1
  const id = `P-${String(s.seq.participant).padStart(4, '0')}`
  s.participants.push({ participant_id: id, booking_id: bookingId, name: name.trim(), date_of_birth: dob || null, weight: null, emergency_contact: null, medical_note: null })
  return out(s, { ok: true, message: `${name.trim()} added to ${bookingId}. Complete their details and request waiver review.`, participant_id: id })
}

// ---------------------------------------------------------------- US13: payments and check-in

function logPaymentChange(s: AppState, bookingId: string, previous: string, next: string, kind: PaymentCorrection['kind']) {
  const who = PERSONAS[s.role]
  s.seq.correction += 1
  s.paymentCorrections.push({
    correction_id: `PC-${String(s.seq.correction).padStart(4, '0')}`,
    booking_id: bookingId,
    previous_status: previous,
    new_status: next,
    corrected_by_staff_id: who.staffId,
    corrected_by_name: who.name,
    corrected_at: s.clock.now,
    kind,
  })
}

export function recordBalancePayment(state: AppState, bookingId: string): Out<{ ok: boolean; message: string }> {
  const s = begin(state)
  const b = s.bookings.find((x) => x.booking_id === bookingId)
  if (!b) return out(state, { ok: false, message: 'Unknown booking.' })
  if (s.role !== 'staff') return out(state, { ok: false, message: 'Only reservations staff record payments.' })
  const v = paymentView(b)
  if (v.gate !== 'balance_owed') return out(state, { ok: false, message: `Cannot record a balance payment: status is ${v.label}.` })
  logPaymentChange(s, bookingId, b.payment_status, 'paid_in_full', 'balance_payment_recorded')
  b.payment_status = 'paid_in_full'
  b.balance_due_amount = 0
  return out(s, { ok: true, message: `Payment recorded for ${bookingId}. Status is now Paid in Full. Participant readiness is unaffected.` })
}

/**
 * US13-AC5: correct a booking's stored payment status. A history record is written only when the
 * change is actually saved. The previous STORED value is kept, so an office-held value such as
 * refund_pending survives in history even though the desk only ever saw "Paid in Full".
 */
export function correctPaymentStatus(state: AppState, bookingId: string, status: PaymentStatus): Out<{ ok: boolean; message: string }> {
  const s = begin(state)
  const b = s.bookings.find((x) => x.booking_id === bookingId)
  if (!b) return out(state, { ok: false, message: 'Unknown booking.' })
  if (s.role !== 'staff') return out(state, { ok: false, message: 'Only reservations staff can correct a payment status.' })
  if (!DESK_CORRECTABLE.includes(status)) return out(state, { ok: false, message: 'Choose one of the statuses available at the desk.' })
  const prev = parsePaymentStatus(b.payment_status)
  // No-op detection uses what the desk can see, so a hidden office-held value is never revealed by a refusal.
  const sameStored = prev === status
  const hiddenEquivalent = status === 'paid_in_full' && checkinDisplay(b.payment_status) === 'paid_in_full'
  if (sameStored || hiddenEquivalent) return out(state, { ok: false, message: 'That is already the current status. Nothing was changed.' })
  logPaymentChange(s, bookingId, b.payment_status, status, 'correction')
  b.payment_status = status
  // Amounts are fixture data and are deliberately not touched by a status correction.
  return out(s, { ok: true, message: `Payment status corrected to ${paymentView(b).label}. The earlier status and who made the change are kept.` })
}

export interface BoardingView {
  booking: Booking
  payment: ReturnType<typeof paymentView>
  participants: ReturnType<typeof computeParticipantReadiness>[]
  unnamedInBooking: number
  participantsReady: boolean
  clearedToBoard: boolean
  blockers: string[]
}

/** Payment and participant safety are separate gates; payment can never clear the participant gate. */
export function boardingView(s: AppState, bookingId: string): BoardingView {
  const booking = s.bookings.find((b) => b.booking_id === bookingId)!
  const payment = paymentView(booking)
  const participants = s.participants.filter((p) => p.booking_id === bookingId).map((p) => computeParticipantReadiness(s, p))
  const unnamedInBooking = Math.max(0, booking.places_held - participants.length)
  const participantsReady = participants.every((p) => p.status === 'ready') && unnamedInBooking === 0
  const blockers: string[] = []
  if (!payment.paymentCleared) blockers.push(payment.gate === 'balance_owed' ? 'Balance owed. Record payment first.' : 'Payment status unknown. Confirm with the organiser.')
  const bad = participants.filter((p) => p.status !== 'ready').length
  if (bad) blockers.push(`${bad} participant${bad > 1 ? 's' : ''} not cleared`)
  if (unnamedInBooking) blockers.push(`${unnamedInBooking} unnamed place${unnamedInBooking > 1 ? 's' : ''}`)
  return { booking, payment, participants, unnamedInBooking, participantsReady, clearedToBoard: payment.paymentCleared && participantsReady, blockers }
}

export function checkInBooking(state: AppState, bookingId: string): Out<{ ok: boolean; message: string }> {
  const s = begin(state)
  const v = boardingView(s, bookingId)
  if (!v.clearedToBoard) return out(state, { ok: false, message: `Not cleared to board: ${v.blockers.join('; ')}.` })
  const b = s.bookings.find((x) => x.booking_id === bookingId)!
  b.checked_in_at = s.clock.now
  return out(s, { ok: true, message: `${bookingId} checked in. Prototype checks passed. Other operational readiness checks remain outside this prototype.` })
}

// ---------------------------------------------------------------- US10: manifest

export function issueManifest(state: AppState, departureId: string, opts: { allowEmpty?: boolean } = {}): Out<{ ok: boolean; version?: number; message: string }> {
  const s = begin(state)
  const d = s.departures.find((x) => x.departure_id === departureId)
  if (!d) return out(state, { ok: false, message: 'Unknown departure.' })
  if (s.departureEvents.some((e) => e.departure_id === departureId)) return out(state, { ok: false, message: 'This departure has already left. A new manifest cannot be issued.' })
  const prev = latestSnapshot(s, departureId)
  const draft = draftManifest(s, departureId)
  if (prev && draft.changes.length === 0 && !opts.allowEmpty) return out(state, { ok: false, message: `No changes since version ${prev.version}. Nothing to issue.` })
  draft.issued_at = s.clock.now
  s.manifestSnapshots.push(draft)
  d.manifest_version = draft.version
  d.manifest_issued_at = s.clock.now
  // Acknowledgement fields are deliberately untouched: an earlier ack never carries over (US10-AC5).
  return out(s, { ok: true, version: draft.version, message: `Manifest version ${draft.version} issued at ${fmtTime(s.clock.now)}. It is awaiting acknowledgement.` })
}

/** Demo helper: apply a deterministic late participant change and issue the next version. */
export function simulateLateChange(state: AppState, departureId: string): Out<{ ok: boolean; message: string }> {
  const s = begin(state)
  const named = s.participants.filter((p) => s.bookings.find((b) => b.booking_id === p.booking_id)?.departure_id === departureId)
  if (!named.length) return out(state, { ok: false, message: 'No participants on this departure.' })
  const target = named[named.length - 1]
  const v = (latestSnapshot(s, departureId)?.version ?? 0) + 1
  target.medical_note = `Late note (v${v}): recent wrist sprain reported at base`
  const res = issueManifest(s, departureId)
  return out(res.state, { ok: res.result.ok, message: res.result.ok ? `Late change for ${target.name}. ${res.result.message}` : res.result.message })
}

function processAck(s: AppState, departureId: string, version: number, tappedAt: string): { ok: boolean; message: string } {
  const d = s.departures.find((x) => x.departure_id === departureId)
  if (!d || d.manifest_version === null) return { ok: false, message: 'No manifest has been issued.' }
  if (version > d.manifest_version) return { ok: false, message: `Version ${version} has not been issued.` }
  const received = s.clock.now
  const log = (outcome: 'recorded' | 'older_than_recorded' | 'older_than_latest', note: string) =>
    s.ackLog.unshift({ departure_id: departureId, version, tapped_at: tappedAt, received_at: received, outcome, note })
  if (d.manifest_ack_version !== null && version <= d.manifest_ack_version) {
    log('older_than_recorded', `Version ${version} is not newer than recorded version ${d.manifest_ack_version}. Ignored.`)
    return { ok: true, message: `Acknowledgement of version ${version} received. Version ${d.manifest_ack_version} was already recorded. Latest is version ${d.manifest_version}.` }
  }
  d.manifest_ack_version = version
  d.manifest_ack_at = tappedAt
  const lead = s.staff.find((x) => x.staff_id === s.assignments.find((a) => a.departure_id === departureId && a.role_type === 'lead')?.staff_id)
  if (version === d.manifest_version) {
    log('recorded', `Latest version ${version} acknowledged.`)
    notifyKind(s, 'manifest_acknowledged', 'ops', `${departureId}: ${lead?.name ?? 'Lead guide'} acknowledged manifest version ${version} (tapped ${fmtTime(tappedAt)}).`, { departure_id: departureId })
    return { ok: true, message: `Version ${version} acknowledged. This is the latest version.` }
  }
  log('older_than_latest', `Acknowledged version ${version} is older than latest version ${d.manifest_version}. Latest remains unacknowledged.`)
  return { ok: true, message: `Acknowledgement names version ${version}, but the latest is version ${d.manifest_version}. The latest version remains unacknowledged.` }
}

/** Guide taps "Acknowledge". Offline taps are queued on the phone and are NOT known to operations. */
export function acknowledgeManifest(state: AppState, departureId: string, version: number): Out<{ ok: boolean; queued: boolean; message: string }> {
  const s = begin(state)
  if (s.connectivity === 'offline') {
    if (!s.pendingAcks.some((a) => a.departure_id === departureId && a.version === version)) s.pendingAcks.push({ departure_id: departureId, version, tapped_at: s.clock.now })
    return out(s, { ok: true, queued: true, message: `Acknowledgement of version ${version} is saved on this phone. Operations has NOT received it. It will be sent when the connection is restored.` })
  }
  const r = processAck(s, departureId, version, s.clock.now)
  return out(s, { ...r, queued: false })
}

export function simulateOlderAck(state: AppState, departureId: string): Out<{ ok: boolean; message: string }> {
  const s = begin(state)
  const d = s.departures.find((x) => x.departure_id === departureId)
  if (!d || d.manifest_version === null || d.manifest_version < 2) return out(state, { ok: false, message: 'Needs a departure with at least two issued manifest versions.' })
  const r = processAck(s, departureId, d.manifest_version - 1, s.clock.now)
  return out(s, r)
}

/** Refresh the guide phone's local copy. Only possible while online. */
export function syncDevice(state: AppState, departureId: string): AppState {
  if (state.connectivity !== 'online') return state
  const snap = latestSnapshot(state, departureId)
  if (!snap) return state
  if (state.deviceCache[departureId]?.version === snap.version) return state
  const s = clone(state)
  s.deviceCache[departureId] = clone(snap)
  return s
}

export function setConnectivity(state: AppState, mode: 'online' | 'offline'): Out<{ message: string }> {
  const s = begin(state)
  if (s.connectivity === mode) return out(state, { message: `Already ${mode}.` })
  s.connectivity = mode
  if (mode === 'offline') return out(s, { message: 'Guide phone is now offline. It will show only its local copy of the manifest.' })
  const processed = s.pendingAcks.length
  for (const a of s.pendingAcks) processAck(s, a.departure_id, a.version, a.tapped_at)
  s.pendingAcks = []
  for (const d of s.departures) {
    const snap = latestSnapshot(s, d.departure_id)
    if (snap && s.deviceCache[d.departure_id]) s.deviceCache[d.departure_id] = clone(snap)
  }
  return out(s, { message: processed ? `Connection restored. ${processed} queued acknowledgement${processed > 1 ? 's' : ''} sent and processed. Local manifest refreshed.` : 'Connection restored. Local manifest refreshed.' })
}

/** US10-AC7: a departure leaving without the latest manifest acknowledged is recorded. */
export function simulateDeparture(state: AppState, departureId: string): Out<{ ok: boolean; message: string; incident: boolean }> {
  const s = begin(state)
  const d = s.departures.find((x) => x.departure_id === departureId)
  if (!d) return out(state, { ok: false, message: 'Unknown departure.', incident: false })
  if (s.departureEvents.some((e) => e.departure_id === departureId)) return out(state, { ok: false, message: 'Departure already left.', incident: false })
  s.departureEvents.push({ departure_id: departureId, at: s.clock.now })
  // Departure.status is deliberately NOT changed: authorizing/starting a trip needs a go decision (DepartureDecision), outside this prototype.
  const missed = d.manifest_version === null || d.manifest_ack_version !== d.manifest_version
  if (!missed) return out(s, { ok: true, message: `${departureId} left. Latest manifest version ${d.manifest_version} had been acknowledged.`, incident: false })
  s.seq.incident += 1
  const text = d.manifest_version === null
    ? 'Departure left and no manifest had ever been issued to the lead guide.'
    : `Departure left with manifest version ${d.manifest_version} never acknowledged by the lead guide (last acknowledged: ${d.manifest_ack_version === null ? 'none' : 'version ' + d.manifest_ack_version}).`
  s.handoffIncidents.unshift({ id: `INC-${s.seq.incident}`, departure_id: departureId, recorded_at: s.clock.now, latest_version: d.manifest_version ?? 0, acknowledged_version: d.manifest_ack_version, text })
  notifyKind(s, 'handoff_missed', 'ops', `${departureId} ${d.activity_name}: ${text}`, { departure_id: departureId })
  return out(s, { ok: true, message: `${departureId} left. A missed handoff was recorded for operations.`, incident: true })
}

// ---------------------------------------------------------------- misc

export function setQueueFailureArmed(state: AppState, armed: boolean): AppState {
  const s = clone(state); s.queueFailureArmed = armed; return s
}
export function setRole(state: AppState, role: Role): AppState {
  const s = clone(state); s.role = role; return s
}
export function markNotificationsRead(state: AppState, role: Role): AppState {
  const s = clone(state)
  for (const n of s.notifications) if (n.audience === role) n.read = true
  return s
}

// ---------------------------------------------------------------- derived: overview

export interface OverviewMetrics {
  upcomingDepartures: number
  participantsExpected: number
  readinessIssues: number
  waiversPending: number
  unacknowledgedManifests: number
}

export function upcomingDepartures(s: AppState) {
  return s.departures.filter((d) => (d.status === 'Planned' || d.status === 'Authorized') && !s.departureEvents.some((e) => e.departure_id === d.departure_id))
}

export function overviewMetrics(s: AppState): OverviewMetrics {
  const ups = upcomingDepartures(s)
  let expected = 0, issues = 0, pending = 0, unack = 0
  for (const d of ups) {
    const r = computeDepartureReadiness(s, d.departure_id)
    expected += r.totalPlaces
    issues += r.notReady + r.unnamed
    pending += r.entries.filter((e) => !e.unnamed && e.issues.some((i) => i.code === 'waiver_pending')).length
    if (d.manifest_version !== null && d.manifest_ack_version !== d.manifest_version) unack++
  }
  return { upcomingDepartures: ups.length, participantsExpected: expected, readinessIssues: issues, waiversPending: pending, unacknowledgedManifests: unack }
}

export { latestAttempt }
