/**
 * BRAT domain types.
 *
 * Entities and field names follow the Milestone 2 logical ERD / data dictionary
 * (snake_case). Anything NOT in the approved ERD is marked `EXT` (prototype
 * extension) and is catalogued in docs/backward-audit.md.
 */

export type Role = 'staff' | 'ops' | 'guide'

// ---- ERD entities -------------------------------------------------------

export type DepartureStatus = 'Planned' | 'Authorized' | 'Completed' | 'Cancelled'

export interface Departure {
  departure_id: string
  activity_name: string
  required_qualification: string
  start_at: string // ISO, demo "BRAT local" time stored as Z
  return_at: string
  status: DepartureStatus
  capacity_limit: number
  manifest_version: number | null
  manifest_issued_at: string | null
  manifest_ack_version: number | null
  manifest_ack_at: string | null
}

export type BookingStatus = 'Held' | 'Confirmed' | 'Cancelled'

export interface Booking {
  booking_id: string
  departure_id: string
  organiser_name: string
  organiser_email: string
  places_held: number
  /** Raw stored value. May be blank or unreadable; always go through parsePaymentStatus(). */
  payment_status: string
  booking_status: BookingStatus
  /** EXT: amount outstanding, used only to make "Balance Owed" concrete (D-01 shows $316.00). */
  balance_due_amount?: number
  /** EXT: deposit amount recorded (D-01 shows $120.00). */
  deposit_amount?: number
  /** EXT: internal reservations note. Exists so the guide projection can be tested to exclude it (US10-AC6). */
  internal_note?: string
  /**
   * EXT: office-held note about a refund or exception. Stored with the booking so the underlying data is
   * preserved, but NOT rendered by any prototype screen (office exception handling is out of scope; W24).
   */
  office_exception_note?: string
  /** EXT: desk check-in timestamp. The ERD has no check-in field. */
  checked_in_at?: string | null
}

export interface Participant {
  participant_id: string
  booking_id: string
  name: string
  date_of_birth: string | null
  weight: number | null
  emergency_contact: string | null
  /** EXT: medical flag/note for the guide. US10 requires "medical notes" but the dictionary has no such field. */
  medical_note?: string | null
}

export type WaiverStatus = 'pending' | 'complete' | 'incomplete' | 'missing' | 'unverified'
export type GuardianConsentStatus = 'signed' | 'missing' | 'not_required'

export interface Waiver {
  waiver_id: string
  participant_id: string
  version: string
  /** Dictionary says required. EXT deviation: null when a review row is created before any signed form is located. */
  signed_at: string | null
  guardian_name: string | null
  guardian_relationship: string | null
  /** Raw stored value; may be unreadable. Use parseWaiverStatus(). */
  waiver_status: string
  guardian_consent_status: string | null
  review_reference: string | null
  review_requested_at: string | null
  /** EXT: staff recorded that a paper waiver was physically received (US1-AC5). */
  paper_received?: boolean
}

export interface Staff {
  staff_id: string
  name: string
  org_role: string
}

export interface StaffAssignment {
  assignment_id: string
  departure_id: string
  staff_id: string
  role_type: 'lead' | 'assistant' | 'shuttle driver'
  change_reason: string | null
}

// ---- Prototype-only structures (NOT in the approved ERD) -----------------

export type ReviewAttemptStatus = 'open' | 'expired' | 'completed' | 'superseded' | 'queue_failed'

export interface ReviewSubmissionLog {
  at: string
  outcome: string // short machine-ish tag, e.g. 'accepted', 'rejected_empty'
  message: string
}

/** EXT: one review attempt. The dictionary says review history is NOT kept; the prototype keeps it for demonstration. */
export interface ReviewAttempt {
  review_reference: string
  waiver_id: string
  participant_id: string
  departure_id: string
  requested_at: string
  deadline_at: string
  status: ReviewAttemptStatus
  /** Result recorded when status = completed */
  result?: { waiverStatus: string; guardianConsentStatus: string }
  submissions: ReviewSubmissionLog[]
}

export type GuideWaiverLabel =
  | 'Verified complete'
  | 'Pending review'
  | 'Not verified'
  | 'Missing'
  | 'Incomplete'
  | 'Status unreadable'

export interface GuideManifestEntry {
  participant_id: string
  name: string
  waiver: GuideWaiverLabel
  guardian_consent: 'Signed' | 'Missing' | 'Pending review' | 'Not required' | null
  emergency_contact: string | null
  medical_note: string | null
}

export interface LateChange {
  kind: 'added' | 'removed' | 'waiver' | 'guardian' | 'emergency' | 'medical' | 'unnamed'
  participant_name: string
  detail: string
}

/**
 * EXT: guide-facing manifest projection. Built from a whitelist; it never
 * contains booking, payment, refund or internal-note data.
 */
export interface ManifestSnapshot {
  departure_id: string
  version: number
  issued_at: string
  participants: GuideManifestEntry[]
  unnamed_places: number
  changes: LateChange[]
}

export type NotificationKind =
  | 'manifest_unacknowledged'
  | 'manifest_acknowledged'
  | 'handoff_missed'
  | 'review_unverified'
  | 'review_queue_failed'
  | 'review_rejected'
  | 'review_completed'

export interface AppNotification {
  id: string
  at: string
  audience: Role
  kind: NotificationKind
  departure_id: string | null
  participant_id?: string | null
  text: string
  read: boolean
}

export interface HandoffIncident {
  id: string
  departure_id: string
  recorded_at: string
  latest_version: number
  acknowledged_version: number | null
  text: string
}

export interface PendingAck {
  departure_id: string
  version: number
  tapped_at: string
}

export interface AckLogEntry {
  departure_id: string
  version: number
  tapped_at: string
  received_at: string
  outcome: 'recorded' | 'older_than_recorded' | 'older_than_latest'
  note: string
}

/**
 * EXT (proposed, not in the M2 ERD): one saved change to Booking.payment_status (US13-AC5).
 * previous_status/new_status hold the STORED values (which may be office-held, e.g. refund_pending),
 * so any screen showing them must go through deskHistoryLabel().
 */
export interface PaymentCorrection {
  correction_id: string
  booking_id: string
  previous_status: string
  new_status: string
  corrected_by_staff_id: string
  corrected_by_name: string
  corrected_at: string
  kind: 'correction' | 'balance_payment_recorded'
}

export interface AppState {
  schema: number
  role: Role
  clock: { now: string; running: boolean }
  connectivity: 'online' | 'offline'
  /** One-shot: the next review request fails to queue (US1-AC12 demo). */
  queueFailureArmed: boolean

  departures: Departure[]
  bookings: Booking[]
  participants: Participant[]
  waivers: Waiver[]
  staff: Staff[]
  assignments: StaffAssignment[]

  reviews: ReviewAttempt[]
  manifestSnapshots: ManifestSnapshot[]
  /** Guide phone local copy, keyed by departure. Only updated while online. */
  deviceCache: Record<string, ManifestSnapshot>
  pendingAcks: PendingAck[]
  ackLog: AckLogEntry[]
  /** EXT: payment status change history (US13-AC5). */
  paymentCorrections: PaymentCorrection[]
  notifications: AppNotification[]
  handoffIncidents: HandoffIncident[]
  departureEvents: { departure_id: string; at: string }[]

  seq: { review: number; waiver: number; notification: number; incident: number; participant: number; correction: number }
}

// ---- Derived readiness ---------------------------------------------------

export type ReadinessStatus = 'ready' | 'pending' | 'not_ready'

export type IssueCode =
  | 'waiver_missing'
  | 'waiver_pending'
  | 'waiver_unverified'
  | 'waiver_incomplete'
  | 'waiver_unreadable'
  | 'waiver_outdated'
  | 'guardian_missing'
  | 'guardian_pending'
  | 'emergency_missing'
  | 'emergency_conflict'
  | 'dob_missing'
  | 'weight_missing'
  | 'unnamed_place'

export interface ReadinessIssue {
  code: IssueCode
  category: 'waiver' | 'guardian' | 'emergency' | 'info' | 'place'
  severity: 'not_ready' | 'pending'
  message: string
  detail?: string
}

export type CheckState = 'ok' | 'pending' | 'problem' | 'na'

export interface ParticipantReadiness {
  participant_id: string
  name: string
  booking_id: string
  departure_id: string
  unnamed: boolean
  /** Unnamed places are derived representations, not Participant records. */
  placeIndex?: number
  status: ReadinessStatus
  issues: ReadinessIssue[]
  waiver: { state: CheckState; label: string }
  guardian: { state: CheckState; label: string; required: boolean }
  emergency: { state: CheckState; label: string }
  isMinor: boolean | null
  age: number | null
}

export interface DepartureReadiness {
  departure_id: string
  totalPlaces: number
  named: number
  ready: number
  pending: number
  notReady: number
  unnamed: number
  entries: ParticipantReadiness[]
}

export type PaymentStatus =
  | 'deposit_recorded'
  | 'paid_in_full'
  | 'balance_due'
  | 'invoiced'
  | 'refund_pending'
  | 'refunded'
  | 'credited'
  | 'unknown'
