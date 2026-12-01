import type { AppState } from './types'
import { computeDepartureReadiness } from './readiness'
import { ackState, ACK_LABEL, leadGuideOf } from './manifest'
import { upcomingDepartures } from './engine'

export interface AttentionItem {
  id: string
  tone: 'red' | 'amber' | 'blue'
  kind: string
  title: string
  detail: string
  departure_id: string
  to: string
}

const KIND: Record<string, { kind: string; tone: 'red' | 'amber' }> = {
  guardian_missing: { kind: 'Missing guardian consent', tone: 'red' },
  waiver_unverified: { kind: 'Unverified waiver', tone: 'red' },
  waiver_unreadable: { kind: 'Unreadable waiver record', tone: 'red' },
  waiver_missing: { kind: 'Missing waiver', tone: 'red' },
  waiver_incomplete: { kind: 'Incomplete waiver', tone: 'red' },
  waiver_outdated: { kind: 'Outdated waiver version', tone: 'red' },
  emergency_conflict: { kind: 'Invalid emergency contact', tone: 'red' },
  emergency_missing: { kind: 'Emergency contact missing', tone: 'red' },
  dob_missing: { kind: 'Date of birth missing', tone: 'red' },
  weight_missing: { kind: 'Weight not supplied', tone: 'red' },
  waiver_pending: { kind: 'Waiver pending review', tone: 'amber' },
  guardian_pending: { kind: 'Guardian consent pending', tone: 'amber' },
}

/** Everything that needs a person, derived from the current state. */
export function attentionItems(s: AppState): AttentionItem[] {
  const items: AttentionItem[] = []
  for (const d of upcomingDepartures(s)) {
    const r = computeDepartureReadiness(s, d.departure_id)
    const unnamedByBooking = new Map<string, number>()
    for (const e of r.entries) {
      if (e.unnamed) { unnamedByBooking.set(e.booking_id, (unnamedByBooking.get(e.booking_id) ?? 0) + 1); continue }
      for (const i of e.issues) {
        const k = KIND[i.code]
        if (!k) continue
        if (i.code === 'guardian_pending') continue
        items.push({
          id: `${e.participant_id}:${i.code}`, tone: k.tone, kind: k.kind, title: e.name,
          detail: `${d.activity_name} · ${d.departure_id} · ${e.booking_id}`, departure_id: d.departure_id,
          to: `/readiness?departure=${d.departure_id}&participant=${e.participant_id}`,
        })
      }
    }
    for (const [bid, n] of unnamedByBooking) {
      items.push({ id: `unnamed:${bid}`, tone: 'red', kind: 'Unnamed booking places', title: `${n} unnamed place${n > 1 ? 's' : ''} on ${bid}`, detail: `${d.activity_name} · ${d.departure_id}`, departure_id: d.departure_id, to: `/readiness?departure=${d.departure_id}&filter=unnamed` })
    }
    if (d.manifest_version !== null && d.manifest_ack_version !== d.manifest_version) {
      const st = ackState(d, s.clock.now)
      items.push({
        id: `manifest:${d.departure_id}`, tone: st === 'not_acknowledged' ? 'red' : 'amber', kind: 'Manifest awaiting acknowledgement',
        title: `${d.activity_name} · version ${d.manifest_version}`,
        detail: `${d.departure_id} · ${leadGuideOf(s, d.departure_id)?.name ?? 'No lead guide'} · ${ACK_LABEL[st]}`,
        departure_id: d.departure_id, to: `/departures/${d.departure_id}?tab=manifest`,
      })
    }
  }
  const order = { red: 0, amber: 1, blue: 2 }
  return items.sort((a, b) => order[a.tone] - order[b.tone])
}
