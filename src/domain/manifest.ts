import type {
  AppState, Departure, GuideManifestEntry, GuideWaiverLabel, LateChange, ManifestSnapshot, ParticipantReadiness,
} from './types'
import { computeDepartureReadiness } from './readiness'
import { ms } from './time'

function guideWaiverLabel(r: ParticipantReadiness): GuideWaiverLabel {
  const code = r.issues.find((i) => i.category === 'waiver')?.code
  switch (code) {
    case undefined: return 'Verified complete'
    case 'waiver_pending': return 'Pending review'
    case 'waiver_unverified': return 'Not verified'
    case 'waiver_missing': return 'Missing'
    case 'waiver_incomplete': return 'Incomplete'
    case 'waiver_unreadable': return 'Status unreadable'
    default: return 'Not verified' // outdated version
  }
}

function guardianLabel(r: ParticipantReadiness): GuideManifestEntry['guardian_consent'] {
  if (r.isMinor === null) return null
  if (!r.guardian.required) return 'Not required'
  return r.guardian.state === 'ok' ? 'Signed' : r.guardian.state === 'pending' ? 'Pending review' : 'Missing'
}

/**
 * Guide-facing data projection (US10-AC6). It is assembled field by field from an
 * explicit whitelist. Booking records, payment fields and internal notes are never
 * read here, so they cannot leak by styling mistakes. Demonstrates intended
 * information visibility only; it is not production-grade authorization.
 */
export function buildGuideEntries(s: AppState, departureId: string): { entries: GuideManifestEntry[]; unnamed: number } {
  const r = computeDepartureReadiness(s, departureId)
  const entries = r.entries
    .filter((e) => !e.unnamed)
    .map((e): GuideManifestEntry => {
      const p = s.participants.find((x) => x.participant_id === e.participant_id)!
      return {
        participant_id: p.participant_id,
        name: p.name,
        waiver: guideWaiverLabel(e),
        guardian_consent: guardianLabel(e),
        emergency_contact: p.emergency_contact,
        medical_note: p.medical_note ?? null,
      }
    })
  return { entries, unnamed: r.unnamed }
}

export function diffManifest(prev: ManifestSnapshot | undefined, entries: GuideManifestEntry[], unnamed: number): LateChange[] {
  if (!prev) return []
  const changes: LateChange[] = []
  const before = new Map(prev.participants.map((p) => [p.participant_id, p]))
  const after = new Map(entries.map((p) => [p.participant_id, p]))
  for (const e of entries) {
    const b = before.get(e.participant_id)
    if (!b) { changes.push({ kind: 'added', participant_name: e.name, detail: 'Added to the manifest' }); continue }
    if (b.waiver !== e.waiver) changes.push({ kind: 'waiver', participant_name: e.name, detail: `Waiver: ${b.waiver} → ${e.waiver}` })
    if (b.guardian_consent !== e.guardian_consent) changes.push({ kind: 'guardian', participant_name: e.name, detail: `Guardian consent: ${b.guardian_consent ?? '—'} → ${e.guardian_consent ?? '—'}` })
    if ((b.emergency_contact ?? '') !== (e.emergency_contact ?? '')) changes.push({ kind: 'emergency', participant_name: e.name, detail: 'Emergency contact changed' })
    if ((b.medical_note ?? '') !== (e.medical_note ?? '')) changes.push({ kind: 'medical', participant_name: e.name, detail: 'Medical note changed' })
  }
  for (const b of prev.participants) if (!after.has(b.participant_id)) changes.push({ kind: 'removed', participant_name: b.name, detail: 'Removed from the manifest' })
  if (prev.unnamed_places !== unnamed) changes.push({ kind: 'unnamed', participant_name: 'Unnamed places', detail: `${prev.unnamed_places} → ${unnamed} unnamed places` })
  return changes
}

export function latestSnapshot(s: AppState, departureId: string): ManifestSnapshot | undefined {
  return s.manifestSnapshots.filter((m) => m.departure_id === departureId).sort((a, b) => a.version - b.version).at(-1)
}

export function snapshotsFor(s: AppState, departureId: string): ManifestSnapshot[] {
  return s.manifestSnapshots.filter((m) => m.departure_id === departureId).sort((a, b) => b.version - a.version)
}

/** Draft = what the manifest would say if issued now. Used for "unissued changes". */
export function draftManifest(s: AppState, departureId: string): ManifestSnapshot {
  const prev = latestSnapshot(s, departureId)
  const { entries, unnamed } = buildGuideEntries(s, departureId)
  return {
    departure_id: departureId,
    version: (prev?.version ?? 0) + 1,
    issued_at: s.clock.now,
    participants: entries,
    unnamed_places: unnamed,
    changes: diffManifest(prev, entries, unnamed),
  }
}

export type AckState = 'none_issued' | 'awaiting' | 'acknowledged' | 'not_acknowledged' | 'older_acknowledged'

export const ACK_LABEL: Record<AckState, string> = {
  none_issued: 'Not yet issued',
  awaiting: 'Awaiting acknowledgement',
  acknowledged: 'Acknowledged',
  not_acknowledged: 'Not acknowledged',
  older_acknowledged: 'Older version acknowledged',
}

/**
 * US10-AC4 (final wording): a version must be acknowledged BEFORE THE DEPARTURE LEAVES. The deadline is the
 * departure's scheduled start. A version issued after the scheduled start is already late, so its deadline is
 * the moment it was issued. (Replaces the superseded fixed 15-minute window, assumption A3.)
 */
export function ackDeadline(d: Departure): string | null {
  if (!d.manifest_issued_at) return null
  return ms(d.manifest_issued_at) > ms(d.start_at) ? d.manifest_issued_at : d.start_at
}

/**
 * Acknowledgement state of the LATEST issued version. An acknowledgement of an
 * older version never counts for the latest one (US10-AC5).
 */
export function ackState(d: Departure, nowIso: string): AckState {
  if (d.manifest_version === null) return 'none_issued'
  if (d.manifest_ack_version === d.manifest_version) return 'acknowledged'
  const deadline = ackDeadline(d)!
  if (ms(nowIso) >= ms(deadline)) return 'not_acknowledged'
  if (d.manifest_ack_version !== null && d.manifest_ack_version < d.manifest_version) return 'older_acknowledged'
  return 'awaiting'
}

/** True when the latest issued version has not been acknowledged (any non-acknowledged state). */
export function isLatestUnacknowledged(d: Departure): boolean {
  return d.manifest_version !== null && d.manifest_ack_version !== d.manifest_version
}

export function leadGuideOf(s: AppState, departureId: string) {
  const a = s.assignments.find((x) => x.departure_id === departureId && x.role_type === 'lead')
  return a ? s.staff.find((x) => x.staff_id === a.staff_id) : undefined
}
