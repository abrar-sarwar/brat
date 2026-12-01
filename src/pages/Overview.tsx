import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight, CalendarClock, CheckCircle2, Clock3 } from 'lucide-react'
import { useApp } from '@/store/store'
import { PERSONAS } from '@/domain/roles'
import { overviewMetrics, upcomingDepartures } from '@/domain/engine'
import { attentionItems } from '@/domain/selectors'
import { fmtDate, fmtTime } from '@/domain/time'
import { Badge, Card, CardHeader, EmptyState, Stat, cx } from '@/components/ui'
import { DepartureTable } from '@/components/DepartureTable'

export default function Overview() {
  const app = useApp((s) => s.app)
  const p = PERSONAS[app.role]
  const m = overviewMetrics(app)
  const items = attentionItems(app)
  const ups = upcomingDepartures(app)
  const hour = new Date(app.clock.now).getUTCHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const red = items.filter((i) => i.tone === 'red').length
  const summary = red === 0 && items.length === 0
    ? 'All upcoming departures are clear on the prototype checks.'
    : `${m.readinessIssues} participant ${m.readinessIssues === 1 ? 'place needs' : 'places need'} action across ${m.upcomingDepartures} upcoming departures${m.unacknowledgedManifests ? `, and ${m.unacknowledgedManifests} manifest${m.unacknowledgedManifests > 1 ? 's are' : ' is'} awaiting a guide.` : '.'}`

  return (
    <div className="space-y-6">
      <section className="topo relative overflow-hidden rounded-xl bg-forest px-5 py-6 text-canvas sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-canvas/65">
              <span className="rounded-full border border-canvas/25 px-2.5 py-0.5 font-medium">{p.title}</span>
              <span className="inline-flex items-center gap-1.5"><CalendarClock className="size-3.5" aria-hidden />{fmtDate(app.clock.now)} · {fmtTime(app.clock.now)}</span>
            </div>
            <h1 className="mt-3 font-display text-[28px] font-bold leading-tight sm:text-[34px]">{greet}, {p.name.split(' ')[0]}.</h1>
            <p className="mt-1.5 max-w-2xl text-[14.5px] text-canvas/80" data-testid="overview-summary">{summary}</p>
          </div>
          <div className="text-right text-[12.5px] text-canvas/60"><div>Signed in as</div><div className="text-[14px] font-semibold text-canvas">{p.name}</div></div>
        </div>
      </section>

      <section aria-label="Summary metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Upcoming departures" value={m.upcomingDepartures} hint="Planned, not yet left" to="/departures" />
        <Stat label="Participants expected" value={m.participantsExpected} hint="Places held, excl. cancelled" />
        <Stat label="With readiness issues" value={m.readinessIssues} tone={m.readinessIssues ? 'red' : 'green'} hint="Not ready + unnamed places" to="/readiness" />
        <Stat label="Waivers pending review" value={m.waiversPending} tone={m.waiversPending ? 'amber' : 'green'} hint="Open review in progress" to={app.role === 'staff' ? '/waiver-review' : '/readiness'} />
        <Stat label="Unacknowledged manifests" value={m.unacknowledgedManifests} tone={m.unacknowledgedManifests ? 'amber' : 'green'} hint="Latest version not confirmed" to={app.role === 'ops' ? '/monitoring' : '/departures'} />
      </section>

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="min-w-0">
          <CardHeader title="Upcoming departures" description="Select a departure to open its readiness, reservations and manifest." />
          {ups.length ? <DepartureTable app={app} departures={ups} /> : <EmptyState title="No upcoming departures">Departures that have not left will appear here.</EmptyState>}
        </Card>

        <Card className="self-start">
          <CardHeader title="Needs attention" description="Unresolved items. Select one to jump to it." action={<Badge tone={items.length ? 'red' : 'green'}>{items.length}</Badge>} />
          {items.length === 0 ? (
            <EmptyState icon={<CheckCircle2 className="size-5 text-evergreen" />} title="Nothing unresolved">Every participant check and manifest acknowledgement in this prototype is clear. Other operational checks are not modelled here.</EmptyState>
          ) : (
            <ul className="scroll-thin max-h-[560px] divide-y divide-line overflow-y-auto" data-testid="attention-list">
              {items.map((i) => (
                <li key={i.id}>
                  <Link to={i.to} className="group flex items-start gap-3 px-4 py-3 hover:bg-canvas/70">
                    <span className={cx('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full', i.tone === 'red' ? 'bg-danger-soft text-danger' : 'bg-amber-soft text-amber-ink')}>
                      {i.kind.startsWith('Manifest') || i.kind.includes('pending') ? <Clock3 className="size-3.5" aria-hidden /> : <AlertTriangle className="size-3.5" aria-hidden />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cx('block text-[12px] font-semibold uppercase tracking-wide', i.tone === 'red' ? 'text-danger-ink' : 'text-amber-ink')}>{i.kind}</span>
                      <span className="block truncate text-[13.5px] font-medium text-ink">{i.title}</span>
                      <span className="block truncate text-[12.5px] text-muted">{i.detail}</span>
                    </span>
                    <ArrowUpRight className="mt-1 size-4 shrink-0 text-line-strong group-hover:text-ink" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}
