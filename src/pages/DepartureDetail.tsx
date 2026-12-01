import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, ShieldAlert, UserRound, Users2 } from 'lucide-react'
import { useApp } from '@/store/store'
import { computeDepartureReadiness } from '@/domain/readiness'
import { ackState, leadGuideOf } from '@/domain/manifest'
import { fmtDate, fmtDateTime, fmtTime } from '@/domain/time'
import { Badge, Callout, Card, CardHeader, DefList, EmptyState, PageHeader, Tabs } from '@/components/ui'
import { ReadinessWorkspace } from './Readiness'
import { ManifestPanel } from '@/components/ManifestPanel'
import { AckBadge, PaymentBadge } from '@/components/badges'
import { ReadinessBar, ReadinessLegend } from '@/components/common'
import { paymentView } from '@/domain/payments'

type Tab = 'overview' | 'readiness' | 'reservations' | 'manifest'

export default function DepartureDetail() {
  const { id = '' } = useParams()
  const app = useApp((s) => s.app)
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const d = app.departures.find((x) => x.departure_id === id)
  if (!d) return <Card><EmptyState title="Departure not found" action={<Link className="underline" to="/departures">Back to departures</Link>}>No departure has the reference {id}.</EmptyState></Card>

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' }, { id: 'readiness', label: 'Participant Readiness' },
    ...(app.role === 'staff' ? [{ id: 'reservations' as Tab, label: 'Reservations' }] : []), { id: 'manifest', label: 'Manifest' },
  ]
  const requested = sp.get('tab') as Tab | null
  const tab: Tab = tabs.some((t) => t.id === requested) ? requested! : 'overview'
  const setTab = (t: Tab) => { const n = new URLSearchParams(sp); n.set('tab', t); n.delete('participant'); n.delete('filter'); setSp(n, { replace: true }) }

  const r = computeDepartureReadiness(app, id)
  const lead = leadGuideOf(app, id)
  const left = app.departureEvents.find((e) => e.departure_id === id)
  const st = ackState(d, app.clock.now)
  const bookings = app.bookings.filter((b) => b.departure_id === id)

  return (
    <div>
      <PageHeader eyebrow={`${d.departure_id} · ${d.status}${left ? ' · departed' : ''}`} title={d.activity_name}
        description={<span className="flex flex-wrap items-center gap-x-4 gap-y-1"><span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{fmtDate(d.start_at)} · {fmtTime(d.start_at)} start · {fmtTime(d.return_at)} return (planned)</span><span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5" aria-hidden />Lead guide {lead?.name ?? 'unassigned'}</span></span>} />
      <div className="mb-5"><Tabs label="Departure sections" tabs={tabs} value={tab} onChange={setTab} /></div>

      {tab === 'overview' && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <Card>
              <CardHeader title="Participant readiness" description="Places held on this departure, by current participant status." action={<Link to={`/departures/${id}?tab=readiness`} className="inline-flex items-center gap-1 text-[13px] font-medium text-evergreen-ink hover:underline">Open roster <ArrowRight className="size-3.5" aria-hidden /></Link>} />
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex items-end gap-6">
                  <div><div className="tnum font-display text-[40px] font-bold leading-none">{r.ready}<span className="text-[22px] text-muted">/{r.totalPlaces}</span></div><div className="mt-1 text-[12.5px] text-muted">places ready</div></div>
                  <div className="min-w-0 flex-1 pb-1.5"><ReadinessBar r={r} height="h-3.5" /></div>
                </div>
                <ReadinessLegend r={r} />
                <div className="grid gap-3 sm:grid-cols-4">
                  {[['Ready', r.ready, 'text-evergreen-ink'], ['Pending review', r.pending, 'text-amber-ink'], ['Not ready', r.notReady, 'text-danger-ink'], ['Unnamed places', r.unnamed, 'text-danger-ink']].map(([l, v, c]) => (
                    <div key={l as string} className="rounded-md border border-line bg-canvas/50 px-3 py-2.5"><div className={`tnum font-display text-[22px] font-bold ${c}`}>{v}</div><div className="text-[12.5px] text-muted">{l}</div></div>
                  ))}
                </div>
              </div>
            </Card>
            <Callout tone="amber" icon={<ShieldAlert className="size-4" />} title="Prototype readiness is not departure authorisation">
              This view checks participant waivers, guardian consent, emergency contacts and unnamed places only. Guide qualifications, equipment, vehicle seats and the go/no-go decision are outside this prototype, so a fully ready roster does not mean the departure is cleared.
            </Callout>
          </div>
          <div className="space-y-5">
            <Card>
              <CardHeader title="Departure details" />
              <div className="p-4 sm:p-5"><DefList items={[
                { k: 'Reference', v: d.departure_id }, { k: 'Activity', v: d.activity_name },
                { k: 'Starts', v: fmtDateTime(d.start_at) }, { k: 'Planned return', v: fmtDateTime(d.return_at) },
                { k: 'Lead guide', v: lead?.name ?? '—' }, { k: 'Capacity limit', v: d.capacity_limit },
                { k: 'Places held', v: `${r.totalPlaces} across ${bookings.length} bookings` }, { k: 'Status', v: d.status },
              ]} /></div>
            </Card>
            <Card>
              <CardHeader title="Manifest" action={<Link to={`/departures/${id}?tab=manifest`} className="text-[13px] font-medium text-evergreen-ink hover:underline">Open</Link>} />
              <div className="p-4 sm:p-5"><DefList items={[
                { k: 'Version', v: d.manifest_version ? `Version ${d.manifest_version}` : 'Not issued' },
                { k: 'Issued', v: fmtDateTime(d.manifest_issued_at) },
                { k: 'Acknowledged', v: d.manifest_ack_version ? `Version ${d.manifest_ack_version} · ${fmtDateTime(d.manifest_ack_at)}` : 'None' },
                { k: 'State', v: <AckBadge state={st} version={d.manifest_version} /> },
              ]} /></div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'readiness' && <ReadinessWorkspace departureId={id} />}

      {tab === 'reservations' && (
        <Card>
          <CardHeader title="Reservations" description="Bookings holding places on this departure. Open one at check-in to see its payment status." action={<Badge tone="neutral" dot={false}><Users2 className="mr-1 size-3.5" aria-hidden />{bookings.length} bookings</Badge>} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13.5px]">
              <thead><tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">{['Booking', 'Organiser', 'Places', 'Named', 'Payment', ''].map((h) => <th key={h} className="px-4 py-2.5">{h}</th>)}</tr></thead>
              <tbody>
                {bookings.map((b) => {
                  const named = app.participants.filter((p) => p.booking_id === b.booking_id).length
                  return (
                    <tr key={b.booking_id} className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70" onClick={() => nav(`/reservations?departure=${id}&booking=${b.booking_id}`)}>
                      <td className="tnum px-4 py-3 font-medium">{b.booking_id}</td><td className="px-4 py-3">{b.organiser_name}</td>
                      <td className="tnum px-4 py-3">{b.places_held}</td><td className="tnum px-4 py-3">{named}</td>
                      <td className="px-4 py-3"><PaymentBadge display={paymentView(b).display} /></td>
                      <td className="px-4 py-3 text-right text-[13px] font-medium text-evergreen-ink">Open at check-in →</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-1.5 border-t border-line px-4 py-2.5 text-[12.5px] text-muted"><MapPin className="size-3.5" aria-hidden />Payment details are visible to Reservations staff only.</div>
        </Card>
      )}

      {tab === 'manifest' && <ManifestPanel departureId={id} />}
    </div>
  )
}
