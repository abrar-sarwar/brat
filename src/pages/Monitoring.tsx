import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Radar, Siren } from 'lucide-react'
import { useApp } from '@/store/store'
import { ackDeadline, ackState, leadGuideOf, snapshotsFor, type AckState } from '@/domain/manifest'
import { fmtDateTime, fmtElapsed, fmtTime } from '@/domain/time'
import { Badge, Callout, Card, CardHeader, DefList, Drawer, EmptyState, PageHeader, Section, Stat, cx } from '@/components/ui'
import { AckBadge } from '@/components/badges'

export default function Monitoring() {
  const app = useApp((s) => s.app)
  const [sp, setSp] = useSearchParams()
  const selectedId = sp.get('departure')
  const select = (id: string | null) => { const n = new URLSearchParams(sp); id ? n.set('departure', id) : n.delete('departure'); setSp(n, { replace: true }) }
  const rows = useMemo(() => app.departures.filter((d) => d.manifest_version !== null || true).map((d) => {
    const left = app.departureEvents.find((e) => e.departure_id === d.departure_id)
    const incident = app.handoffIncidents.find((i) => i.departure_id === d.departure_id)
    const st = ackState(d, app.clock.now)
    return { d, st, left, incident, lead: leadGuideOf(app, d.departure_id) }
  }), [app])
  const count = (s: AckState) => rows.filter((r) => !r.left && r.st === s).length

  return (
    <div>
      <PageHeader title="Manifest Monitoring" description="See which lead guides have acknowledged the latest manifest version, and which departures left without it. Notifications are in-app only." />
      <section className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Acknowledgement summary">
        <Stat label="Acknowledged" value={count('acknowledged')} tone="green" hint="Latest version confirmed" />
        <Stat label="Awaiting acknowledgement" value={count('awaiting')} tone="amber" hint="Departure has not left yet" />
        <Stat label="Older version acknowledged" value={count('older_acknowledged')} tone="amber" hint="Latest still unconfirmed" />
        <Stat label="Not acknowledged" value={count('not_acknowledged')} tone="red" hint="Departure time passed" />
      </section>

      <Card>
        <CardHeader title="Departures" description="Select a row for its manifest versions and acknowledgement record." />
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1040px] text-left text-[13.5px]">
            <thead><tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
              {['Departure', 'Lead guide', 'Latest issued', 'Acknowledged', 'Issued', 'Ack. time', 'Elapsed', 'Status', 'Handoff'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ d, st, left, incident, lead }) => (
                <tr key={d.departure_id} tabIndex={0} data-testid={`mon-${d.departure_id}`} onClick={() => select(d.departure_id)} onKeyDown={(e) => e.key === 'Enter' && select(d.departure_id)}
                  className={cx('cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70', selectedId === d.departure_id && 'bg-evergreen-soft/50')}>
                  <td className="px-4 py-3"><div className="font-medium">{d.activity_name}</div><div className="tnum text-[12.5px] text-muted">{d.departure_id}</div></td>
                  <td className="whitespace-nowrap px-4 py-3">{lead?.name}</td>
                  <td className="tnum px-4 py-3">{d.manifest_version ? `v${d.manifest_version}` : '—'}</td>
                  <td className="tnum px-4 py-3">{d.manifest_ack_version ? `v${d.manifest_ack_version}` : '—'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{fmtDateTime(d.manifest_issued_at)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{fmtDateTime(d.manifest_ack_at)}</td>
                  <td className="tnum whitespace-nowrap px-4 py-3 text-muted">{d.manifest_issued_at ? fmtElapsed(d.manifest_issued_at, left?.at ?? app.clock.now) : '—'}</td>
                  <td className="px-4 py-3"><AckBadge state={st} /></td>
                  <td className="px-4 py-3">{incident ? <Badge tone="red">Missed handoff recorded</Badge> : left ? <Badge tone="green">Delivered before departure</Badge> : <Badge tone="neutral">Before departure</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-line md:hidden">
          {rows.map(({ d, st, left, incident }) => (
            <li key={d.departure_id}><button type="button" onClick={() => select(d.departure_id)} className="block w-full px-4 py-3.5 text-left">
              <div className="flex justify-between gap-2"><span className="font-medium">{d.activity_name}</span><span className="tnum text-[12.5px] text-muted">{d.departure_id}</span></div>
              <div className="mt-2 flex flex-wrap gap-2"><AckBadge state={st} version={d.manifest_version} />{incident ? <Badge tone="red">Missed handoff</Badge> : left ? <Badge tone="green">Delivered</Badge> : null}</div>
            </button></li>
          ))}
        </ul>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recorded handoff incidents" description="Departures that left without the latest manifest acknowledged." action={<Siren className="size-4 text-muted" aria-hidden />} />
          {app.handoffIncidents.length === 0 ? <EmptyState title="No incidents recorded">If a departure leaves without the latest version acknowledged, it is recorded here.</EmptyState> : (
            <ul className="divide-y divide-line">{app.handoffIncidents.map((i) => {
              const d = app.departures.find((x) => x.departure_id === i.departure_id)!
              return <li key={i.id}><button type="button" className="block w-full px-4 py-3.5 text-left hover:bg-canvas/70" onClick={() => select(i.departure_id)}>
                <div className="flex justify-between gap-2"><span className="font-medium">{d.activity_name} · {i.departure_id}</span><Badge tone="red">Recorded</Badge></div>
                <p className="mt-1 text-[13px] text-muted">{i.text}</p><div className="mt-1 text-[12px] text-muted">Recorded {fmtDateTime(i.recorded_at)}</div></button></li>
            })}</ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Operations notifications" description="In-app only. No SMS, email or push is assumed." />
          {app.notifications.filter((n) => n.audience === 'ops').length === 0 ? <EmptyState title="No notifications">Advance the simulation clock to a departure's start time to see an unacknowledged-manifest notice.</EmptyState> : (
            <ul className="scroll-thin max-h-[320px] divide-y divide-line overflow-y-auto">
              {app.notifications.filter((n) => n.audience === 'ops').map((n) => (
                <li key={n.id}><button type="button" onClick={() => n.departure_id && select(n.departure_id)} className="block w-full px-4 py-3 text-left hover:bg-canvas/70"><div className="text-[13.5px]">{n.text}</div><div className="mt-0.5 text-[12px] text-muted">{fmtDateTime(n.at)}</div></button></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <DepartureDrawer id={selectedId} onClose={() => select(null)} />
    </div>
  )
}

function DepartureDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const app = useApp((s) => s.app)
  const d = app.departures.find((x) => x.departure_id === id)
  return (
    <Drawer open={!!d} onClose={onClose} title={d ? d.activity_name : ''} subtitle={d && `${d.departure_id} · ${leadGuideOf(app, d.departure_id)?.name}`}>
      {d && (() => {
        const st = ackState(d, app.clock.now)
        const incident = app.handoffIncidents.find((i) => i.departure_id === d.departure_id)
        const log = app.ackLog.filter((l) => l.departure_id === d.departure_id)
        const notes = app.notifications.filter((n) => n.departure_id === d.departure_id && n.audience === 'ops')
        return (
          <>
            <Section title="Acknowledgement">
              <div className="mb-3"><AckBadge state={st} version={d.manifest_version} /></div>
              <DefList items={[
                { k: 'Latest issued', v: d.manifest_version ? `Version ${d.manifest_version} · ${fmtDateTime(d.manifest_issued_at)}` : 'None' },
                { k: 'Acknowledged', v: d.manifest_ack_version ? `Version ${d.manifest_ack_version} · ${fmtDateTime(d.manifest_ack_at)}` : 'None' },
                { k: 'Departure leaves', v: d.manifest_issued_at ? fmtTime(ackDeadline(d)) : '—' },
                { k: 'Elapsed', v: d.manifest_issued_at ? fmtElapsed(d.manifest_issued_at, app.clock.now) : '—' },
              ]} />
              {st === 'older_acknowledged' && <div className="mt-3"><Callout tone="amber">An earlier version was acknowledged. That does not count for version {d.manifest_version}.</Callout></div>}
              {st === 'not_acknowledged' && <div className="mt-3"><Callout tone="red">The departure time has passed without an acknowledgement of the latest version. The guide may be working from an outdated list.</Callout></div>}
            </Section>
            {incident && <Section title="Recorded incident"><Callout tone="red" icon={<Siren className="size-4" />} title="Missed handoff">{incident.text} Recorded {fmtDateTime(incident.recorded_at)}.</Callout></Section>}
            <Section title="Manifest versions">
              <ol className="space-y-2">{snapshotsFor(app, d.departure_id).map((v) => (
                <li key={v.version} className="rounded-md border border-line px-3 py-2 text-[13.5px]"><div className="flex justify-between"><b>Version {v.version}</b><span className="text-muted">{fmtDateTime(v.issued_at)}</span></div>
                  {v.changes.map((c, i) => <div key={i} className="text-[12.5px] text-muted">• {c.participant_name}: {c.detail}</div>)}</li>
              ))}</ol>
            </Section>
            <Section title="Acknowledgement record">
              {log.length === 0 ? <p className="text-[13.5px] text-muted">No acknowledgements received in this session.</p> : <ul className="space-y-2">{log.map((l, i) => <li key={i} className="text-[13px]"><b>v{l.version}</b> tapped {fmtTime(l.tapped_at)}, received {fmtTime(l.received_at)}<div className="text-muted">{l.note}</div></li>)}</ul>}
            </Section>
            {notes.length > 0 && <Section title="Notifications sent to Operations"><ul className="space-y-2 text-[13px]">{notes.map((n) => <li key={n.id}>{n.text}<div className="text-[12px] text-muted">{fmtDateTime(n.at)}</div></li>)}</ul></Section>}
            <Section title="Open"><Link to={`/departures/${d.departure_id}?tab=manifest`} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-evergreen-ink hover:underline"><Radar className="size-4" aria-hidden />Departure manifest and readiness</Link></Section>
          </>
        )
      })()}
    </Drawer>
  )
}
