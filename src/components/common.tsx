import { useSearchParams } from 'react-router-dom'
import { useApp } from '@/store/store'
import { Select } from './ui'
import { SegmentedBar } from './ui'
import type { DepartureReadiness } from '@/domain/types'
import { fmtDateShort, fmtTime } from '@/domain/time'

export function useDepartureParam(restrictTo?: (id: string) => boolean): [string, (id: string) => void] {
  const [sp, setSp] = useSearchParams()
  const departures = useApp((s) => s.app.departures)
  const events = useApp((s) => s.app.departureEvents)
  const eligible = departures.filter((d) => (restrictTo ? restrictTo(d.departure_id) : true))
  const firstUpcoming = eligible.find((d) => !events.some((e) => e.departure_id === d.departure_id)) ?? eligible[0]
  const cur = sp.get('departure')
  const id = eligible.some((d) => d.departure_id === cur) ? cur! : firstUpcoming?.departure_id ?? ''
  const set = (next: string) => {
    const n = new URLSearchParams(sp)
    n.set('departure', next)
    n.delete('participant'); n.delete('booking'); n.delete('review'); n.delete('filter')
    setSp(n, { replace: true })
  }
  return [id, set]
}

export function DepartureSelect({ value, onChange, restrictTo, label = 'Departure' }: { value: string; onChange: (id: string) => void; restrictTo?: (id: string) => boolean; label?: string }) {
  const departures = useApp((s) => s.app.departures)
  const events = useApp((s) => s.app.departureEvents)
  return (
    <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
      <label htmlFor="dep-select" className="text-[12.5px] font-medium text-muted">{label}</label>
      <Select id="dep-select" value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 max-w-full flex-1 sm:!w-auto sm:min-w-[260px] sm:flex-none">
        {departures.filter((d) => (restrictTo ? restrictTo(d.departure_id) : true)).map((d) => (
          <option key={d.departure_id} value={d.departure_id}>
            {d.departure_id} · {d.activity_name} · {fmtDateShort(d.start_at)} {fmtTime(d.start_at)}{events.some((e) => e.departure_id === d.departure_id) ? ' (departed)' : ''}
          </option>
        ))}
      </Select>
    </div>
  )
}

export const SEG = {
  ready: 'bg-evergreen',
  pending: 'bg-amber',
  notReady: 'bg-danger',
  unnamed: 'bg-[repeating-linear-gradient(135deg,#bb4141_0_3px,#ecc3c3_3px_6px)]',
}

export function ReadinessBar({ r, height }: { r: DepartureReadiness; height?: string }) {
  return (
    <SegmentedBar height={height} segments={[
      { key: 'ready', label: 'ready', value: r.ready, className: SEG.ready },
      { key: 'pending', label: 'pending review', value: r.pending, className: SEG.pending },
      { key: 'notReady', label: 'not ready', value: r.notReady, className: SEG.notReady },
      { key: 'unnamed', label: 'unnamed places', value: r.unnamed, className: SEG.unnamed },
    ]} />
  )
}

export function ReadinessLegend({ r }: { r: DepartureReadiness }) {
  const items = [
    { l: 'Ready', v: r.ready, c: 'bg-evergreen' }, { l: 'Pending review', v: r.pending, c: 'bg-amber' },
    { l: 'Not ready', v: r.notReady, c: 'bg-danger' }, { l: 'Unnamed places', v: r.unnamed, c: SEG.unnamed },
  ]
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
      {items.map((i) => <li key={i.l} className="flex items-center gap-2"><span className={`size-2.5 rounded-sm ${i.c}`} aria-hidden /><span className="text-muted">{i.l}</span><span className="tnum font-semibold">{i.v}</span></li>)}
    </ul>
  )
}
