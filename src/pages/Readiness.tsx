import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, ShieldAlert, SlidersHorizontal, Users } from 'lucide-react'
import { useApp } from '@/store/store'
import { computeDepartureReadiness, matchesFilter, type RosterFilter } from '@/domain/readiness'
import type { ParticipantReadiness } from '@/domain/types'
import { Badge, Button, Callout, Card, EmptyState, Input, PageHeader, cx } from '@/components/ui'
import { CheckCell, ReadinessBadge } from '@/components/badges'
import { DepartureSelect, ReadinessBar, ReadinessLegend, useDepartureParam } from '@/components/common'
import { ParticipantDrawer } from '@/components/ParticipantDrawer'
import { fmtDateShort, fmtTime } from '@/domain/time'

const FILTERS: { id: RosterFilter; label: string }[] = [
  { id: 'all', label: 'All participants' }, { id: 'ready', label: 'Ready' }, { id: 'pending', label: 'Pending' }, { id: 'not_ready', label: 'Not ready' },
  { id: 'missing_waiver', label: 'Missing waiver' }, { id: 'missing_guardian', label: 'Missing guardian consent' },
  { id: 'emergency', label: 'Emergency contact issue' }, { id: 'unnamed', label: 'Unnamed places' }, { id: 'unverified', label: 'Unverified review' },
]

function actionLabel(e: ParticipantReadiness): string {
  if (e.unnamed) return 'Add name'
  const c = e.issues[0]?.code
  switch (c) {
    case undefined: return 'View'
    case 'waiver_missing': return 'Request review'
    case 'waiver_pending': return 'View review'
    case 'waiver_unverified': return 'Retry review'
    case 'waiver_unreadable': return 'Request review'
    case 'waiver_incomplete': return 'Correct, re-review'
    case 'guardian_missing': return 'Fix consent'
    case 'emergency_conflict': case 'emergency_missing': return 'Fix contact'
    default: return 'Resolve'
  }
}

export function ReadinessWorkspace({ departureId }: { departureId: string; embedded?: boolean }) {
  const app = useApp((s) => s.app)
  const role = app.role
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const filter = (FILTERS.find((f) => f.id === sp.get('filter'))?.id ?? 'all') as RosterFilter
  const setFilter = (f: RosterFilter) => { const n = new URLSearchParams(sp); f === 'all' ? n.delete('filter') : n.set('filter', f); setSp(n, { replace: true }) }
  const r = useMemo(() => computeDepartureReadiness(app, departureId), [app, departureId])
  const dep = app.departures.find((d) => d.departure_id === departureId)!
  const selectedId = sp.get('participant')
  const selected = r.entries.find((e) => e.participant_id === selectedId) ?? null
  const select = (id: string | null) => { const n = new URLSearchParams(sp); id ? n.set('participant', id) : n.delete('participant'); setSp(n, { replace: true }) }

  const rows = r.entries.filter((e) => matchesFilter(e, filter) && (!q.trim() || (e.name + ' ' + e.booking_id).toLowerCase().includes(q.trim().toLowerCase())))
  const counts = (f: RosterFilter) => r.entries.filter((e) => matchesFilter(e, f)).length
  const left = dep.status === 'Completed' || app.departureEvents.some((e) => e.departure_id === departureId)

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-[17px] font-bold">{dep.activity_name}</h2>
              <span className="text-[13px] text-muted">{dep.departure_id} · {fmtDateShort(dep.start_at)}, {fmtTime(dep.start_at)}–{fmtTime(dep.return_at)}</span>
            </div>
            <div className="mt-3.5"><ReadinessBar r={r} height="h-3" /></div>
            <div className="mt-3"><ReadinessLegend r={r} /></div>
          </div>
          <dl className="grid grid-cols-3 gap-x-6 gap-y-2 border-t border-line pt-4 text-center lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            {[['Places held', r.totalPlaces], ['Named', r.named], ['Unnamed', r.unnamed], ['Ready', r.ready], ['Pending', r.pending], ['Not ready', r.notReady]].map(([l, v]) => (
              <div key={l as string}><dd className="tnum font-display text-[24px] font-bold leading-none">{v}</dd><dt className="mt-1 text-[12px] text-muted">{l}</dt></div>
            ))}
          </dl>
        </div>
        <div className="flex items-start gap-2 border-t border-line bg-canvas/70 px-4 py-2.5 text-[12.5px] text-muted sm:px-5">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>Participant readiness only. A departure is not fully authorised by these checks: guide qualifications, equipment and vehicle availability are outside this prototype.</span>
        </div>
      </Card>

      {left && <Callout tone="blue" title="This departure has already left">Readiness is shown for the record. Review actions no longer affect this trip.</Callout>}

      <Card>
        <div className="space-y-3 border-b border-line p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input aria-label="Search participants" placeholder="Search name or booking reference" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
            </div>
            <div className="flex items-center gap-1.5 text-[12.5px] text-muted"><SlidersHorizontal className="size-3.5" aria-hidden />{rows.length} of {r.entries.length} shown</div>
          </div>
          <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5" role="group" aria-label="Filter roster">
            {FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
                className={cx('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors',
                  filter === f.id ? 'border-forest bg-forest text-canvas' : 'border-line-strong bg-surface text-muted hover:text-ink')}>
                {f.label}<span className={cx('tnum rounded-full px-1.5 text-[11px]', filter === f.id ? 'bg-canvas/20' : 'bg-sand')}>{counts(f.id)}</span>
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState icon={<Users className="size-5" />} title="No participants match" action={<Button onClick={() => { setQ(''); setFilter('all') }}>Clear search and filters</Button>}>
            {filter === 'all' ? 'No one matches that search.' : `Nobody on this departure currently has the “${FILTERS.find((f) => f.id === filter)!.label}” condition.`}
          </EmptyState>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[980px] border-collapse text-left text-[13.5px]">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
                    {['Participant', 'Booking', 'Waiver', 'Guardian consent', 'Emergency contact', 'Readiness', 'Outstanding issue', ''].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.participant_id} data-testid={`row-${e.participant_id}`} className={cx('cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70', selectedId === e.participant_id && 'bg-evergreen-soft/50')} onClick={() => select(e.participant_id)}>
                      <td className="px-4 py-3"><button type="button" onClick={(ev) => { ev.stopPropagation(); select(e.participant_id) }} className="text-left font-medium text-ink hover:underline">{e.name}</button>
                        {e.unnamed && <div className="text-[12px] text-muted">Derived from places held</div>}
                        {!e.unnamed && e.isMinor && <div className="text-[12px] text-muted">Minor · age {e.age}</div>}</td>
                      <td className="tnum whitespace-nowrap px-4 py-3 text-muted">{e.booking_id}</td>
                      <td className="px-4 py-3"><CheckCell state={e.waiver.state} label={e.waiver.label} /></td>
                      <td className="px-4 py-3">{e.unnamed ? <span className="text-muted">—</span> : <CheckCell state={e.guardian.state} label={e.guardian.label} />}</td>
                      <td className="px-4 py-3">{e.unnamed ? <span className="text-muted">—</span> : <CheckCell state={e.emergency.state} label={e.emergency.label} />}</td>
                      <td className="px-4 py-3"><ReadinessBadge status={e.status} /></td>
                      <td className="max-w-[260px] px-4 py-3 text-[13px] text-ink">{e.issues.length ? e.issues[0].message : <span className="text-muted">None</span>}{e.issues.length > 1 && <span className="ml-1 text-muted">+{e.issues.length - 1}</span>}</td>
                      <td className="px-4 py-3 text-right"><Button size="sm" onClick={(ev) => { ev.stopPropagation(); select(e.participant_id) }} aria-label={`${actionLabel(e)}: ${e.name}`}>{actionLabel(e)}</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {rows.map((e) => (
                <li key={e.participant_id}>
                  <button type="button" onClick={() => select(e.participant_id)} className="block w-full px-4 py-3.5 text-left">
                    <div className="flex items-start justify-between gap-2"><span className="font-medium">{e.name}</span><ReadinessBadge status={e.status} /></div>
                    <div className="tnum mt-0.5 text-[12.5px] text-muted">{e.booking_id}</div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                      <CheckCell state={e.waiver.state} label={e.waiver.label} />
                      {!e.unnamed && e.guardian.required && <CheckCell state={e.guardian.state} label={`Consent: ${e.guardian.label}`} />}
                      {!e.unnamed && <CheckCell state={e.emergency.state} label={`Contact: ${e.emergency.label}`} />}
                    </div>
                    {e.issues[0] && <div className="mt-2 text-[13px] text-ink">{e.issues[0].message}</div>}
                    <div className="mt-2 text-[12.5px] font-medium text-evergreen-ink">{actionLabel(e)} →</div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      
      <ParticipantDrawer entry={selected} readOnly={role !== 'staff' || left} onClose={() => select(null)} />
    </div>
  )
}

export default function ReadinessPage() {
  const [dep, setDep] = useDepartureParam()
  const role = useApp((s) => s.app.role)
  return (
    <div>
      <PageHeader title="Participant Readiness" description="Review participant information and resolve outstanding requirements before departure."
        actions={<>{role === 'ops' && <Badge tone="blue">View only</Badge>}<DepartureSelect value={dep} onChange={setDep} /></>} />
      <ReadinessWorkspace departureId={dep} />
    </div>
  )
}
