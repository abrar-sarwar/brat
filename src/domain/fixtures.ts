/**
 * Deterministic demonstration dataset. All people, bookings and values are fictional
 * prototype fixtures. They are NOT stakeholder evidence. Reference formats follow the
 * case documents (D-4471, BRAT-248817); other IDs are proposals (see data dictionary).
 */
import type { AppState, Booking, Departure, ManifestSnapshot, Participant, Waiver } from './types'
import { buildGuideEntries } from './manifest'
import { CURRENT_WAIVER_VERSION } from './readiness'

export const STATE_SCHEMA = 4
export const DEMO_START = '2026-07-12T06:30:00.000Z'

const D = (id: string, activity: string, qual: string, start: string, ret: string, cap: number, extra: Partial<Departure> = {}): Departure => ({
  departure_id: id, activity_name: activity, required_qualification: qual, start_at: start, return_at: ret,
  status: 'Planned', capacity_limit: cap, manifest_version: null, manifest_issued_at: null, manifest_ack_version: null, manifest_ack_at: null, ...extra,
})

export function createInitialState(): AppState {
  let pid = 0
  let wid = 0
  const participants: Participant[] = []
  const waivers: Waiver[] = []

  type WOpts = {
    status?: string | null // null = no waiver on file
    guardian?: { name: string; rel: string; consent: string } | null
    paper?: boolean
    review?: { ref: string; at: string } | null
    signedAt?: string | null
    version?: string
  }
  const person = (
    booking: string, name: string, dob: string | null, ec: string | null,
    w: WOpts = {}, opt: { weight?: number | null; medical?: string | null } = {},
  ) => {
    pid += 1
    const id = `P-${String(pid).padStart(4, '0')}`
    participants.push({
      participant_id: id, booking_id: booking, name, date_of_birth: dob,
      weight: opt.weight === undefined ? 160 + (pid % 7) * 8 : opt.weight, emergency_contact: ec, medical_note: opt.medical ?? null,
    })
    const status = w.status === undefined ? 'complete' : w.status
    if (status !== null) {
      wid += 1
      waivers.push({
        waiver_id: `W-${String(wid).padStart(4, '0')}`, participant_id: id, version: w.version ?? CURRENT_WAIVER_VERSION,
        signed_at: w.signedAt === undefined ? '2026-07-10T19:15:00.000Z' : w.signedAt,
        guardian_name: w.guardian?.name ?? null, guardian_relationship: w.guardian?.rel ?? null,
        waiver_status: status,
        guardian_consent_status: status === 'pending' ? null : w.guardian ? w.guardian.consent : 'not_required',
        review_reference: w.review?.ref ?? null, review_requested_at: w.review?.at ?? null, paper_received: w.paper,
      })
    }
    return id
  }
  const bk = (id: string, dep: string, org: string, places: number, pay: string, extra: Partial<Booking> = {}): Booking => ({
    booking_id: id, departure_id: dep, organiser_name: org,
    organiser_email: org.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '') + '@example.com',
    places_held: places, payment_status: pay, booking_status: 'Confirmed', ...extra,
  })

  // ===== Departure A: D-4471 Whitewater Rafting (US1 centrepiece) =====
  const A = 'D-4471'
  person('BRAT-248817', 'Casey Doyle', '1988-04-02', 'Pat Doyle, 706-555-0142', {}, { medical: 'Mild asthma. Carries inhaler.' })
  // Jordan: age 15, aunt booked. Waiver complete but no guardian recorded. Guardian consent missing.
  person('BRAT-248817', 'Jordan Doyle', '2011-03-14', 'Pat Doyle, 706-555-0142', { status: 'complete', guardian: null }, {})
  waivers[waivers.length - 1].guardian_consent_status = 'missing'
  person('BRAT-251203', 'Priya Raman', '1990-09-21', 'Arjun Raman, 404-555-0171')
  person('BRAT-251203', 'Dev Raman', '1992-01-30', 'Priya Raman, 404-555-0171') // emergency contact on same departure
  person('BRAT-251203', 'Anika Raman', '1994-06-11', 'Arjun Raman, 404-555-0171', { status: 'N/A#err' }) // unreadable status
  person('BRAT-253390', 'Thomas Greer', '1985-12-05', 'Marian Greer, 678-555-0133')
  person('BRAT-253390', 'Luis Ortega', '1991-02-18', 'Elena Ortega, 678-555-0190', { status: null }) // no waiver on file
  person('BRAT-253390', 'Hana Kim', '1996-07-07', 'Min Kim, 770-555-0114', {
    status: 'pending', paper: true, signedAt: '2026-07-12T06:10:00.000Z', review: { ref: 'R-1042', at: DEMO_START },
  })
  person('BRAT-254120', 'Denise Carter', '1983-03-03', 'Roy Carter, 404-555-0155')
  person('BRAT-254120', 'Caleb Carter', '2016-08-20', 'Roy Carter, 404-555-0155', { guardian: { name: 'Denise Carter', rel: 'parent', consent: 'signed' } })
  person('BRAT-256771', 'Elena Park', '1989-10-12', 'Sung Park, 404-555-0188', {}, { medical: 'Penicillin allergy.' })
  person('BRAT-256771', 'Josh Park', '1987-05-25', 'Sung Park, 404-555-0188')

  // ===== Departure B: D-4478 Guided Kayaking (US13 payment states) =====
  const B = 'D-4478'
  const adult = (b: string, n: string, ec: string, y: number) => person(b, n, `${y}-0${(pid % 9) + 1}-1${pid % 9}`, ec)
  adult('BRAT-260101', 'Naomi Fischer', 'Karl Fischer, 770-555-0201', 1984)
  adult('BRAT-260101', 'Karl Fischer', 'Naomi Fischer, 770-555-0201', 1982) // conflict-free? Naomi is on departure: see below
  adult('BRAT-260101', 'Ines Fischer', 'Hugo Weiss, 770-555-0209', 1986)
  adult('BRAT-260145', 'Grant Holloway', 'Beth Holloway, 404-555-0222', 1979)
  adult('BRAT-260145', 'Mia Holloway', 'Beth Holloway, 404-555-0222', 1981)
  adult('BRAT-260145', 'Noel Holloway', 'Beth Holloway, 404-555-0222', 1980)
  for (const [n, y] of [['Aisha Tomlinson', 1990], ['Brett Reed', 1988], ['Corinne Hale', 1993], ['Dmitri Volkov', 1987], ['Esther Lund', 1991]] as const) {
    adult('BRAT-260188', n, 'Tomlinson & Reed HR, 404-555-0300', y)
  }
  adult('BRAT-260230', 'Alicia Moreno', 'Rafael Moreno, 706-555-0240', 1985)
  adult('BRAT-260230', 'Sofia Moreno', 'Rafael Moreno, 706-555-0240', 1988)
  adult('BRAT-260275', 'Ben Okafor', 'Chidi Okafor, 678-555-0251', 1990)
  adult('BRAT-260275', 'Tunde Okafor', 'Chidi Okafor, 678-555-0251', 1992)
  adult('BRAT-260312', 'Rosa Delgado', 'Luz Delgado, 770-555-0262', 1983)
  adult('BRAT-260312', 'Pablo Delgado', 'Luz Delgado, 770-555-0262', 1984)
  // Naomi/Karl list each other as emergency contacts: demonstrate by correcting Karl's contact so B stays clean
  participants.find((p) => p.name === 'Karl Fischer')!.emergency_contact = 'Greta Fischer, 770-555-0201'
  participants.find((p) => p.name === 'Naomi Fischer')!.emergency_contact = 'Greta Fischer, 770-555-0201'

  // ===== Departure C: D-4485 Guided Mountain Adventure (manifest scenarios) =====
  const C = 'D-4485'
  person('BRAT-270014', 'Owen Prescott', '1980-02-14', 'Rachel Prescott, 423-555-0110')
  person('BRAT-270014', 'Mara Prescott', '1982-11-09', 'Rachel Prescott, 423-555-0110')
  person('BRAT-270014', 'Eli Prescott', '2012-05-03', 'Rachel Prescott, 423-555-0110', { guardian: { name: 'Owen Prescott', rel: 'parent', consent: 'signed' } })
  person('BRAT-270014', 'Theo Prescott', '1978-07-19', 'Rachel Prescott, 423-555-0110')
  person('BRAT-270098', 'Lena Haas', '1995-01-23', 'Mina Haas, 865-555-0170')
  person('BRAT-270098', 'Jonah Haas', '1993-08-30', 'Mina Haas, 865-555-0170', {}, { medical: 'Type 1 diabetes. Carries glucagon kit.' })
  person('BRAT-270098', 'Nadia Quinn', '1991-04-16', 'Tess Quinn, 865-555-0182')

  // ===== Departure E: D-4466 (yesterday, already left) — recorded missed handoff =====
  const E = 'D-4466'
  person('BRAT-241500', 'Gabe Whitlock', '1986-03-21', 'Amy Whitlock, 706-555-0290')
  person('BRAT-241500', 'Amy Whitlock', '1987-09-02', 'Gabe Whitlock, 706-555-0290')
  person('BRAT-241500', 'Ruth Calloway', '1975-12-14', 'Dale Calloway, 706-555-0301', {}, { medical: 'Knee brace. Slow on descents.' })
  // Gabe and Amy list each other: both are on D-4466. That departure has already left, so it is history, not a live check.
  participants.find((p) => p.name === 'Gabe Whitlock')!.emergency_contact = 'Linda Whitlock, 706-555-0290'
  participants.find((p) => p.name === 'Amy Whitlock')!.emergency_contact = 'Linda Whitlock, 706-555-0290'

  const departures: Departure[] = [
    D(A, 'Whitewater Rafting', 'Raft Guide III', '2026-07-12T08:30:00.000Z', '2026-07-12T14:30:00.000Z', 16),
    D(B, 'Guided Kayaking', 'Kayak Guide II', '2026-07-12T09:15:00.000Z', '2026-07-12T12:45:00.000Z', 20),
    D(C, 'Guided Mountain Adventure', 'Mountain Guide I', '2026-07-12T10:00:00.000Z', '2026-07-12T16:00:00.000Z', 12),
    D(E, 'Guided Mountain Adventure', 'Mountain Guide I', '2026-07-11T08:30:00.000Z', '2026-07-11T15:30:00.000Z', 12, { status: 'Completed' }),
  ]

  const bookings: Booking[] = [
    // A
    bk('BRAT-248817', A, 'Margaret Doyle', 4, 'paid_in_full', { internal_note: 'Aunt booked for niece and nephew. Parent Pat Doyle to sign at base.' }),
    bk('BRAT-251203', A, 'Priya Raman', 3, 'deposit_recorded', { deposit_amount: 120, balance_due_amount: 316, internal_note: 'Customer rang twice about parking. Pays balance by card at desk.' }),
    bk('BRAT-253390', A, 'Thomas Greer', 3, 'paid_in_full'),
    bk('BRAT-254120', A, 'Denise Carter', 2, 'paid_in_full'),
    bk('BRAT-256771', A, 'Elena Park', 2, 'balance_due', { balance_due_amount: 90, deposit_amount: 60 }),
    // B
    bk('BRAT-260101', B, 'Naomi Fischer', 3, 'paid_in_full'),
    bk('BRAT-260145', B, 'Grant Holloway', 3, 'deposit_recorded', { deposit_amount: 120, balance_due_amount: 316, internal_note: 'Asked whether a late balance is acceptable. Not agreed.' }),
    bk('BRAT-260188', B, 'Tomlinson & Reed LLC', 5, 'invoiced', { internal_note: 'Corporate. Invoice net-30, PO 88231.' }),
    bk('BRAT-260230', B, 'Alicia Moreno', 2, 'refund_pending', { office_exception_note: 'Partial refund requested after one cancellation. Not decided. Belongs to the office exception record (W24).' }),
    bk('BRAT-260275', B, 'Ben Okafor', 2, ''),
    bk('BRAT-260312', B, 'Rosa Delgado', 2, 'balance_due', { balance_due_amount: 96 }),
    // C
    bk('BRAT-270014', C, 'Owen Prescott', 4, 'paid_in_full'),
    bk('BRAT-270098', C, 'Lena Haas', 3, 'paid_in_full'),
    // E
    bk('BRAT-241500', E, 'Gabe Whitlock', 3, 'paid_in_full', { checked_in_at: '2026-07-11T08:05:00.000Z' }),
  ]

  const staff = [
    { staff_id: 'S-001', name: 'Keisha Williams', org_role: 'Reservations Staff' },
    { staff_id: 'S-002', name: 'Maya Chen', org_role: 'Operations Manager' },
    { staff_id: 'S-003', name: 'Jake Morrison', org_role: 'Senior Guide' },
    { staff_id: 'S-004', name: 'Marcus Webb', org_role: 'Guide' },
  ]
  const asg = (n: number, dep: string, sid: string) => ({ assignment_id: `A-${String(200 + n)}`, departure_id: dep, staff_id: sid, role_type: 'lead' as const, change_reason: null })
  const assignments = [asg(1, A, 'S-003'), asg(2, B, 'S-004'), asg(3, C, 'S-003'), asg(4, E, 'S-003')]

  const state: AppState = {
    schema: STATE_SCHEMA,
    role: 'staff',
    clock: { now: DEMO_START, running: false },
    connectivity: 'online',
    queueFailureArmed: false,
    departures, bookings, participants, waivers, staff, assignments,
    reviews: [{
      review_reference: 'R-1042', waiver_id: waivers.find((w) => w.review_reference === 'R-1042')!.waiver_id,
      participant_id: participants.find((p) => p.name === 'Hana Kim')!.participant_id, departure_id: A,
      requested_at: DEMO_START, deadline_at: '2026-07-12T06:32:00.000Z', status: 'open', submissions: [],
    }],
    manifestSnapshots: [], deviceCache: {}, pendingAcks: [], ackLog: [], paymentCorrections: [], notifications: [], handoffIncidents: [], departureEvents: [],
    seq: { review: 1042, waiver: wid, notification: 0, incident: 0, participant: pid, correction: 0 },
  }

  // ---- manifest history -------------------------------------------------
  const snap = (dep: string, version: number, issued: string, mutate?: (m: ManifestSnapshot) => void): ManifestSnapshot => {
    const { entries, unnamed } = buildGuideEntries(state, dep)
    const m: ManifestSnapshot = { departure_id: dep, version, issued_at: issued, participants: entries, unnamed_places: unnamed, changes: [] }
    mutate?.(m)
    state.manifestSnapshots.push(m)
    return m
  }
  const setDep = (id: string, v: number, issued: string, ackV: number | null, ackAt: string | null) => {
    const d = state.departures.find((x) => x.departure_id === id)!
    d.manifest_version = v; d.manifest_issued_at = issued; d.manifest_ack_version = ackV; d.manifest_ack_at = ackAt
  }

  // A: version 1 issued and acknowledged (latest acknowledged)
  snap(A, 1, '2026-07-12T05:50:00.000Z')
  setDep(A, 1, '2026-07-12T05:50:00.000Z', 1, '2026-07-12T05:58:00.000Z')

  // B: version 1 issued 06:00, never acknowledged => not acknowledged at the start
  snap(B, 1, '2026-07-12T06:00:00.000Z')
  setDep(B, 1, '2026-07-12T06:00:00.000Z', null, null)
  state.notifications.push({
    id: `unack-${B}-v1`, at: '2026-07-12T06:15:00.000Z', audience: 'ops', kind: 'manifest_unacknowledged', departure_id: B, read: false,
    text: `${B} Guided Kayaking: manifest version 1 issued 6:00 AM has not been acknowledged by Marcus Webb within 15 minutes.`,
  })

  // C: v1 -> v2 (acknowledged) -> v3 (awaiting). The phone cache holds v2 (offline snapshot scenario)
  const cLast = participants.find((p) => p.name === 'Nadia Quinn')!.participant_id
  snap(C, 1, '2026-07-12T05:20:00.000Z', (m) => {
    m.participants = m.participants.filter((p) => p.participant_id !== cLast)
    m.participants.forEach((p) => { if (p.name === 'Jonah Haas') p.medical_note = null })
  })
  const c2 = snap(C, 2, '2026-07-12T06:05:00.000Z', (m) => {
    m.participants.forEach((p) => { if (p.name === 'Jonah Haas') p.medical_note = null })
    m.changes = [{ kind: 'added', participant_name: 'Nadia Quinn', detail: 'Added to the manifest' }]
  })
  snap(C, 3, '2026-07-12T06:26:00.000Z', (m) => {
    m.changes = [{ kind: 'medical', participant_name: 'Jonah Haas', detail: 'Medical note changed' }]
  })
  setDep(C, 3, '2026-07-12T06:26:00.000Z', 2, '2026-07-12T06:09:00.000Z')
  state.deviceCache[C] = structuredClone(c2)

  // E: left yesterday. v1 acknowledged, v2 issued 07:10 and never acknowledged => recorded missed handoff
  snap(E, 1, '2026-07-11T06:40:00.000Z')
  snap(E, 2, '2026-07-11T07:10:00.000Z', (m) => {
    m.changes = [{ kind: 'medical', participant_name: 'Ruth Calloway', detail: 'Medical note changed' }]
  })
  setDep(E, 2, '2026-07-11T07:10:00.000Z', 1, '2026-07-11T06:48:00.000Z')
  state.departureEvents.push({ departure_id: E, at: '2026-07-11T08:30:00.000Z' })
  state.seq.incident = 1
  const txt = 'Departure left with manifest version 2 never acknowledged by the lead guide (last acknowledged: version 1).'
  state.handoffIncidents.push({ id: 'INC-1', departure_id: E, recorded_at: '2026-07-11T08:30:00.000Z', latest_version: 2, acknowledged_version: 1, text: txt })
  state.notifications.push({ id: 'N-seed-handoff', at: '2026-07-11T08:30:00.000Z', audience: 'ops', kind: 'handoff_missed', departure_id: E, read: true, text: `${E} Guided Mountain Adventure: ${txt}` })

  return state
}
