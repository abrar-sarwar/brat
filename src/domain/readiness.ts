import type {
  AppState, Booking, CheckState, DepartureReadiness, Participant, ParticipantReadiness,
  ReadinessIssue, ReviewAttempt, Waiver, WaiverStatus,
} from './types'
import { ageOn } from './time'

export const CURRENT_WAIVER_VERSION = '4.2'
const WAIVER_STATUSES: WaiverStatus[] = ['pending', 'complete', 'incomplete', 'missing', 'unverified']

/** US1-AC7: an unreadable status is its own value; it is never coerced to a good one. */
export function parseWaiverStatus(raw: string | null | undefined): WaiverStatus | 'unreadable' {
  const v = (raw ?? '').trim().toLowerCase()
  return (WAIVER_STATUSES as string[]).includes(v) ? (v as WaiverStatus) : 'unreadable'
}

/** Latest waiver for a participant (highest waiver_id; replacement waivers are kept). */
export function latestWaiver(s: AppState, participantId: string): Waiver | undefined {
  const mine = s.waivers.filter((w) => w.participant_id === participantId)
  return mine.sort((a, b) => a.waiver_id.localeCompare(b.waiver_id)).at(-1)
}

export function latestAttempt(s: AppState, participantId: string): ReviewAttempt | undefined {
  const mine = s.reviews.filter((r) => r.participant_id === participantId)
  return mine.at(-1)
}

export function emergencyContactName(ec: string | null): string {
  return (ec ?? '').split(',')[0].trim()
}

const norm = (n: string) => n.trim().toLowerCase().replace(/\s+/g, ' ')

/** Participants on the same departure (excluding cancelled bookings). */
export function departureParticipants(s: AppState, departureId: string): Participant[] {
  const bookingIds = new Set(
    s.bookings.filter((b) => b.departure_id === departureId && b.booking_status !== 'Cancelled').map((b) => b.booking_id),
  )
  return s.participants.filter((p) => bookingIds.has(p.booking_id))
}

function unverifiedReason(attempt: ReviewAttempt | undefined): string {
  if (!attempt) return 'No usable review result on record.'
  switch (attempt.status) {
    case 'expired':
      return 'Review timed out with no usable response within 120 seconds. Late responses are rejected.'
    case 'queue_failed':
      return 'The review request could not be queued. A fresh review is needed.'
    case 'open': {
      const last = attempt.submissions.at(-1)
      return last ? `Response rejected: ${last.message}` : 'Awaiting a usable response.'
    }
    case 'superseded':
      return attempt.submissions.at(-1)?.message ?? 'Review was superseded.'
    default:
      return 'Review result is not usable.'
  }
}

export function computeParticipantReadiness(s: AppState, p: Participant): ParticipantReadiness {
  const booking = s.bookings.find((b) => b.booking_id === p.booking_id) as Booking
  const dep = s.departures.find((d) => d.departure_id === booking.departure_id)!
  const issues: ReadinessIssue[] = []
  const waiver = latestWaiver(s, p.participant_id)
  const attempt = latestAttempt(s, p.participant_id)

  const age = p.date_of_birth ? ageOn(p.date_of_birth, dep.start_at) : null
  const isMinor = age === null ? null : age < 18

  // ---- Waiver (C2) ----
  let waiverState: CheckState = 'ok'
  let waiverLabel = 'Verified complete'
  const parsed = waiver ? parseWaiverStatus(waiver.waiver_status) : 'missing'
  if (!waiver || parsed === 'missing') {
    waiverState = 'problem'
    waiverLabel = 'Missing'
    issues.push({ code: 'waiver_missing', category: 'waiver', severity: 'not_ready', message: 'No completed waiver on file', detail: 'A participant cannot take part without a completed waiver (BR1). Request a review or record a paper waiver.' })
  } else if (parsed === 'unreadable') {
    waiverState = 'problem'
    waiverLabel = 'Unreadable'
    issues.push({ code: 'waiver_unreadable', category: 'waiver', severity: 'not_ready', message: 'Waiver status cannot be read', detail: `Stored value "${waiver.waiver_status || '(blank)'}" is not a valid waiver status, so it is treated as not ready, never as complete.` })
  } else if (parsed === 'pending') {
    waiverState = 'pending'
    waiverLabel = waiver.paper_received ? 'Paper received, pending review' : 'Pending review'
    issues.push({ code: 'waiver_pending', category: 'waiver', severity: 'pending', message: waiver.paper_received ? 'Paper waiver received, awaiting verification' : 'Waiver review in progress', detail: 'Not ready until a reviewer verifies the waiver. Receipt of paper is not verification.' })
  } else if (parsed === 'unverified') {
    waiverState = 'problem'
    waiverLabel = 'Unverified'
    issues.push({ code: 'waiver_unverified', category: 'waiver', severity: 'not_ready', message: 'Waiver unverified', detail: unverifiedReason(attempt) })
  } else if (parsed === 'incomplete') {
    waiverState = 'problem'
    waiverLabel = 'Incomplete'
    issues.push({ code: 'waiver_incomplete', category: 'waiver', severity: 'not_ready', message: 'Waiver incomplete', detail: 'The reviewer reported missing or incomplete paperwork. Correct it, then request a fresh review.' })
  } else if (waiver.version !== CURRENT_WAIVER_VERSION) {
    waiverState = 'problem'
    waiverLabel = `Version ${waiver.version} (outdated)`
    issues.push({ code: 'waiver_outdated', category: 'waiver', severity: 'not_ready', message: `Waiver version ${waiver.version} does not count`, detail: `Only the version in effect (${CURRENT_WAIVER_VERSION}) counts.` })
  }

  // ---- Guardian consent (C2) ----
  let guardianState: CheckState = 'na'
  let guardianLabel = 'Not required'
  let guardianRequired = false
  if (isMinor === null) {
    guardianState = 'problem'
    guardianLabel = 'Cannot determine'
    issues.push({ code: 'dob_missing', category: 'info', severity: 'not_ready', message: 'Date of birth missing', detail: 'Age on the departure date decides whether guardian consent is needed.' })
  } else if (isMinor) {
    guardianRequired = true
    const gOk =
      !!waiver &&
      parsed === 'complete' &&
      !!waiver.guardian_name?.trim() &&
      ['parent', 'legal guardian'].includes((waiver.guardian_relationship ?? '').toLowerCase()) &&
      waiver.guardian_consent_status === 'signed'
    if (gOk) {
      guardianState = 'ok'
      guardianLabel = 'Signed'
    } else if (waiver && parsed === 'pending') {
      guardianState = 'pending'
      guardianLabel = 'Pending review'
      issues.push({ code: 'guardian_pending', category: 'guardian', severity: 'pending', message: 'Guardian consent awaiting review' })
    } else {
      guardianState = 'problem'
      guardianLabel = 'Missing'
      issues.push({ code: 'guardian_missing', category: 'guardian', severity: 'not_ready', message: 'Required guardian consent missing', detail: `Age ${age}: a parent or legal guardian must be named and consent verified. The booking organiser does not count unless recorded as the guardian.` })
    }
  }

  // ---- Emergency contact (C2) ----
  let emergencyState: CheckState = 'ok'
  let emergencyLabel = 'Valid'
  const ecName = emergencyContactName(p.emergency_contact)
  if (!ecName) {
    emergencyState = 'problem'
    emergencyLabel = 'Missing'
    issues.push({ code: 'emergency_missing', category: 'emergency', severity: 'not_ready', message: 'Emergency contact missing' })
  } else {
    const clash = departureParticipants(s, dep.departure_id).find(
      (o) => o.participant_id !== p.participant_id && norm(o.name) === norm(ecName),
    )
    if (clash) {
      emergencyState = 'problem'
      emergencyLabel = 'On this departure'
      issues.push({ code: 'emergency_conflict', category: 'emergency', severity: 'not_ready', message: 'Emergency contact is on the same departure', detail: `${clash.name} is travelling on ${dep.departure_id}, so they cannot be reached if the group is in difficulty. Provide a contact who is not on this departure.` })
    }
  }

  // ---- Weight (dictionary: needed for ready on rafting) ----
  if (dep.activity_name.toLowerCase().includes('rafting') && (p.weight === null || p.weight === undefined)) {
    issues.push({ code: 'weight_missing', category: 'info', severity: 'not_ready', message: 'Weight not supplied', detail: 'Needed to fit buoyancy aids for rafting.' })
  }

  const status = issues.some((i) => i.severity === 'not_ready') ? 'not_ready' : issues.length ? 'pending' : 'ready'
  return {
    participant_id: p.participant_id,
    name: p.name,
    booking_id: p.booking_id,
    departure_id: dep.departure_id,
    unnamed: false,
    status,
    issues,
    waiver: { state: waiverState, label: waiverLabel },
    guardian: { state: guardianState, label: guardianLabel, required: guardianRequired },
    emergency: { state: emergencyState, label: emergencyLabel },
    isMinor,
    age,
  }
}

/** US1-AC4: unnamed places are derived entries listed as not ready and counted. Not Participant records. */
export function unnamedPlaceEntries(s: AppState, departureId: string): ParticipantReadiness[] {
  const out: ParticipantReadiness[] = []
  let n = 0
  for (const b of s.bookings.filter((x) => x.departure_id === departureId && x.booking_status !== 'Cancelled')) {
    const named = s.participants.filter((p) => p.booking_id === b.booking_id).length
    const missing = Math.max(0, b.places_held - named)
    for (let i = 0; i < missing; i++) {
      n++
      out.push({
        participant_id: `unnamed:${b.booking_id}:${i + 1}`,
        name: `Unnamed Place ${n}`,
        booking_id: b.booking_id,
        departure_id: departureId,
        unnamed: true,
        placeIndex: n,
        status: 'not_ready',
        issues: [{ code: 'unnamed_place', category: 'place', severity: 'not_ready', message: 'Place held without a name', detail: `Booking ${b.booking_id} holds ${b.places_held} places but only ${named} ${named === 1 ? 'person is' : 'people are'} named. Ask the organiser (${b.organiser_name}) for the remaining names.` }],
        waiver: { state: 'problem', label: 'No participant' },
        guardian: { state: 'na', label: '—', required: false },
        emergency: { state: 'na', label: '—' },
        isMinor: null,
        age: null,
      })
    }
  }
  return out
}

export function computeDepartureReadiness(s: AppState, departureId: string): DepartureReadiness {
  const named = departureParticipants(s, departureId).map((p) => computeParticipantReadiness(s, p))
  const unnamed = unnamedPlaceEntries(s, departureId)
  const entries = [...named, ...unnamed]
  const count = (st: string) => named.filter((e) => e.status === st).length
  const totalPlaces = s.bookings
    .filter((b) => b.departure_id === departureId && b.booking_status !== 'Cancelled')
    .reduce((a, b) => a + b.places_held, 0)
  return {
    departure_id: departureId,
    totalPlaces,
    named: named.length,
    ready: count('ready'),
    pending: count('pending'),
    notReady: count('not_ready'),
    unnamed: unnamed.length,
    entries,
  }
}

export type RosterFilter =
  | 'all' | 'ready' | 'pending' | 'not_ready'
  | 'missing_waiver' | 'missing_guardian' | 'emergency' | 'unnamed' | 'unverified'

export function matchesFilter(e: ParticipantReadiness, f: RosterFilter): boolean {
  const has = (...codes: string[]) => e.issues.some((i) => codes.includes(i.code))
  switch (f) {
    case 'all': return true
    case 'ready': return e.status === 'ready'
    case 'pending': return e.status === 'pending'
    case 'not_ready': return e.status === 'not_ready'
    case 'missing_waiver': return has('waiver_missing')
    case 'missing_guardian': return has('guardian_missing')
    case 'emergency': return has('emergency_missing', 'emergency_conflict')
    case 'unnamed': return e.unnamed
    case 'unverified': return has('waiver_unverified')
  }
}
