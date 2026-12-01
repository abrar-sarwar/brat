import { useNavigate } from 'react-router-dom'
import type { AppState, Departure } from '@/domain/types'
import { computeDepartureReadiness } from '@/domain/readiness'
import { ackState, leadGuideOf } from '@/domain/manifest'
import { fmtDateShort, fmtTime } from '@/domain/time'
import { AckBadge } from './badges'
import { Badge } from './ui'
import { ReadinessBar } from './common'

export function DepartureTable({ app, departures }: { app: AppState; departures: Departure[] }) {
  const nav = useNavigate()
  const left = (d: Departure) => app.departureEvents.some((e) => e.departure_id === d.departure_id)
  const data = departures.map((d) => {
    const r = computeDepartureReadiness(app, d.departure_id)
    return { d, r, attention: r.pending + r.notReady + r.unnamed, ack: ackState(d, app.clock.now), lead: leadGuideOf(app, d.departure_id) }
  })
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[920px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
              {['Departure', 'Activity', 'Date', 'Time', 'Lead guide', 'Expected', 'Ready', 'Needs attention', 'Manifest'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.map(({ d, r, attention, ack, lead }) => (
              <tr key={d.departure_id} tabIndex={0} role="link" aria-label={`Open departure ${d.departure_id}`} data-testid={`dep-${d.departure_id}`}
                onClick={() => nav(`/departures/${d.departure_id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/departures/${d.departure_id}`)}
                className="cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70">
                <td className="tnum px-4 py-3.5 font-medium">{d.departure_id}{left(d) && <Badge tone="neutral" className="ml-2" dot={false}>Departed</Badge>}</td>
                <td className="px-4 py-3.5 font-medium text-ink">{d.activity_name}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-muted">{fmtDateShort(d.start_at)}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-muted">{fmtTime(d.start_at)}</td>
                <td className="whitespace-nowrap px-4 py-3.5">{lead?.name ?? '—'}</td>
                <td className="tnum px-4 py-3.5">{r.totalPlaces}</td>
                <td className="px-4 py-3.5"><div className="flex items-center gap-2.5"><span className="tnum w-5 font-semibold text-evergreen-ink">{r.ready}</span><div className="w-24"><ReadinessBar r={r} height="h-1.5" /></div></div></td>
                <td className="px-4 py-3.5">{attention ? <Badge tone={r.notReady + r.unnamed ? 'red' : 'amber'}>{attention} need attention</Badge> : <Badge tone="green">None</Badge>}</td>
                <td className="px-4 py-3.5"><AckBadge state={ack} version={d.manifest_version} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-line md:hidden">
        {data.map(({ d, r, attention, ack, lead }) => (
          <li key={d.departure_id}>
            <button type="button" className="block w-full px-4 py-4 text-left" onClick={() => nav(`/departures/${d.departure_id}`)}>
              <div className="flex items-start justify-between gap-2"><div className="font-medium">{d.activity_name}</div><span className="tnum text-[12.5px] text-muted">{d.departure_id}</span></div>
              <div className="mt-0.5 text-[13px] text-muted">{fmtDateShort(d.start_at)}, {fmtTime(d.start_at)} · {lead?.name}</div>
              <div className="mt-2.5"><ReadinessBar r={r} height="h-1.5" /></div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]"><span className="tnum">{r.ready}/{r.totalPlaces} ready</span>
                {attention > 0 && <Badge tone={r.notReady + r.unnamed ? 'red' : 'amber'}>{attention} need attention</Badge>}<AckBadge state={ack} version={d.manifest_version} /></div>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
