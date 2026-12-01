import { useEffect } from 'react'
import { AlertTriangle, CheckCheck, ChevronDown, Clock, HeartPulse, Phone, Signal, SignalZero, Smartphone, UserRound } from 'lucide-react'
import { useApp, useUi } from '@/store/store'
import { syncDevice } from '@/domain/engine'
import { ACK_LABEL, ackState, latestSnapshot, leadGuideOf, snapshotsFor } from '@/domain/manifest'
import { fmtDate, fmtDateTime, fmtTime } from '@/domain/time'
import { Badge, Button, Callout, Card, EmptyState, PageHeader, cx, type Tone } from '@/components/ui'
import { DepartureSelect, useDepartureParam } from '@/components/common'
import type { GuideManifestEntry } from '@/domain/types'

const WAIVER_TONE: Record<GuideManifestEntry['waiver'], Tone> = {
  'Verified complete': 'green', 'Pending review': 'amber', 'Not verified': 'red', Missing: 'red', Incomplete: 'red', 'Status unreadable': 'red',
}

export default function Manifest() {
  const app = useApp((s) => s.app)
  const { acknowledge } = useApp.getState()
  const toast = useUi((s) => s.toast)
  const mine = (id: string) => leadGuideOf(app, id)?.staff_id === 'S-003'
  const [dep, setDep] = useDepartureParam(mine)
  const d = app.departures.find((x) => x.departure_id === dep)
  const online = app.connectivity === 'online'
  const server = latestSnapshot(app, dep)

  // while online the phone keeps its local copy in step with what has been issued
  useEffect(() => {
    if (online && server && app.deviceCache[dep]?.version !== server.version) useApp.setState((st) => ({ app: syncDevice(st.app, dep) }))
  }, [online, server?.version, dep]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!d) return <Card><EmptyState title="No departures assigned">You have no departures on this prototype.</EmptyState></Card>
  const shown = online ? server : app.deviceCache[dep]
  const lead = leadGuideOf(app, dep)
  const left = app.departureEvents.some((e) => e.departure_id === dep)
  const st = ackState(d, app.clock.now)
  const pending = app.pendingAcks.find((a) => a.departure_id === dep && a.version === shown?.version)
  const ackedShown = shown && d.manifest_ack_version === shown.version && online
  const history = snapshotsFor(app, dep).filter((s) => online || (shown && s.version <= shown.version))

  const ack = () => {
    if (!shown) return
    const r = acknowledge(dep, shown.version)
    toast(r.queued ? 'warning' : 'success', r.queued ? 'Saved on this phone' : 'Acknowledged', r.message)
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <PageHeader title="Participant Manifest" description="The list you run the trip from. Check the version before you leave." actions={<DepartureSelect value={dep} onChange={setDep} restrictTo={mine} label="Trip" />} />

      <section className="topo overflow-hidden rounded-xl bg-forest text-canvas shadow-card" aria-label="Manifest header">
        <div className="px-5 pb-4 pt-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12px] font-medium uppercase tracking-[0.08em] text-canvas/60">{d.departure_id}</div>
              <h2 className="font-display text-[24px] font-bold leading-tight">{d.activity_name}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-canvas/80">
                <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5" aria-hidden />{fmtDate(d.start_at)} · {fmtTime(d.start_at)}</span>
                <span className="inline-flex items-center gap-1.5"><UserRound className="size-3.5" aria-hidden />{lead?.name}</span>
              </div>
            </div>
            <span className={cx('inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium', online ? 'border-canvas/30 text-canvas' : 'border-amber/70 bg-amber/20 text-amber')} data-testid="connectivity">
              {online ? <Signal className="size-3.5" aria-hidden /> : <SignalZero className="size-3.5" aria-hidden />}{online ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
        <div className="border-t border-canvas/15 bg-black/15 px-5 py-3.5">
          {shown ? (
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="font-display text-[22px] font-bold" data-testid="manifest-version">Manifest Version {shown.version}</div>
                <div className="text-[13px] text-canvas/80">Issued at {fmtTime(shown.issued_at)}{!online && ' · saved on this phone'}</div>
              </div>
              {online
                ? <span className={cx('rounded-full px-3 py-1 text-[12.5px] font-semibold', st === 'acknowledged' ? 'bg-evergreen text-white' : st === 'not_acknowledged' ? 'bg-danger text-white' : 'bg-amber text-forest')} data-testid="ack-status">{ACK_LABEL[st]}</span>
                : <span className="rounded-full bg-canvas/15 px-3 py-1 text-[12.5px] font-semibold" data-testid="ack-status">{pending ? 'Saved on phone, not sent' : 'Status unavailable offline'}</span>}
            </div>
          ) : <div className="text-[14px] text-canvas/80">No manifest is available on this phone.</div>}
        </div>
      </section>

      {!online && shown && (
        <div className="mt-4"><Callout tone="amber" icon={<AlertTriangle className="size-4" />} title="Offline snapshot. It may not be current.">
          You are viewing Version {shown.version}, the last copy saved on this phone (issued {fmtDateTime(shown.issued_at)}). It shows what was issued then, not whether anything has changed since. Reconnect to check for a newer version.
        </Callout></div>
      )}
      {!online && !shown && (
        <div className="mt-4"><Card><EmptyState icon={<SignalZero className="size-5" />} title="Nothing saved for offline use">This phone has no local copy of this manifest. Reconnect to download the current version.</EmptyState></Card></div>
      )}

      {shown && (
        <>
          <Card className="mt-4">
            <div className="p-4 sm:p-5">
              {left ? (
                <Callout tone="blue" title="This departure has left">Acknowledgement is closed. {d.manifest_ack_version !== d.manifest_version ? `Version ${d.manifest_version} was never acknowledged and has been recorded for operations.` : ''}</Callout>
              ) : ackedShown ? (
                <div className="flex items-center gap-3" data-testid="ack-done"><span className="grid size-10 place-items-center rounded-full bg-evergreen-soft text-evergreen"><CheckCheck className="size-5" aria-hidden /></span>
                  <div><div className="font-semibold text-evergreen-ink">You acknowledged Version {shown.version}</div><div className="text-[13px] text-muted">at {fmtTime(d.manifest_ack_at)} · received by operations</div></div></div>
              ) : pending ? (
                <Callout tone="amber" icon={<Smartphone className="size-4" />} title={`Version ${pending.version} acknowledged on this phone only`}>Operations has NOT received it yet. It will be sent when the connection is restored.</Callout>
              ) : (
                <>
                  {online && d.manifest_ack_version !== null && d.manifest_ack_version < shown.version && (
                    <p className="mb-3 text-[13.5px] text-amber-ink">You acknowledged Version {d.manifest_ack_version}. Version {shown.version} is newer and still needs your acknowledgement.</p>
                  )}
                  <Button variant="primary" size="lg" className="w-full" onClick={ack} data-testid="ack-button"><CheckCheck className="size-5" aria-hidden />Acknowledge Manifest Version {shown.version}</Button>
                  <p className="mt-2 text-center text-[12.5px] text-muted">{online ? 'Confirms you have received this version of the list.' : 'You are offline. The acknowledgement is saved on this phone and sent when you reconnect.'}</p>
                </>
              )}
            </div>
          </Card>

          {shown.changes.length > 0 && (
            <Card className="mt-4 border-amber/50">
              <div className="border-b border-amber/40 bg-amber-soft px-4 py-2.5 font-display text-[14px] font-semibold text-amber-ink sm:px-5">Late changes in Version {shown.version}</div>
              <ul className="divide-y divide-line">{shown.changes.map((c, i) => <li key={i} className="px-4 py-3 text-[13.5px] sm:px-5"><b>{c.participant_name}</b> · {c.detail}</li>)}</ul>
            </Card>
          )}

          <div className="mt-5 flex items-center justify-between"><h2 className="font-display text-[16px] font-bold">Participants <span className="tnum font-normal text-muted">({shown.participants.length})</span></h2></div>
          <ul className="mt-2.5 space-y-2.5" data-testid="manifest-list">
            {shown.participants.map((p) => (
              <li key={p.participant_id} className="rounded-lg border border-line bg-surface p-3.5 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-display text-[16px] font-semibold">{p.name}</div>
                  <Badge tone={WAIVER_TONE[p.waiver]}>Waiver: {p.waiver}</Badge>
                </div>
                {p.guardian_consent && p.guardian_consent !== 'Not required' && <div className="mt-1.5"><Badge tone={p.guardian_consent === 'Signed' ? 'green' : p.guardian_consent === 'Pending review' ? 'amber' : 'red'}>Guardian consent: {p.guardian_consent}</Badge></div>}
                <dl className="mt-2.5 space-y-1.5 text-[13.5px]">
                  <div className="flex gap-2"><dt className="mt-0.5 text-muted"><Phone className="size-3.5" aria-label="Emergency contact" /></dt><dd>{p.emergency_contact ?? <span className="text-danger-ink">No emergency contact</span>}</dd></div>
                  {p.medical_note && <div className="flex gap-2 rounded-md bg-amber-soft px-2.5 py-1.5 text-amber-ink"><dt className="mt-0.5"><HeartPulse className="size-3.5" aria-label="Medical flag" /></dt><dd>{p.medical_note}</dd></div>}
                </dl>
              </li>
            ))}
            {shown.unnamed_places > 0 && <li className="rounded-lg border border-danger/30 bg-danger-soft p-3.5 text-[13.5px] text-danger-ink"><b>{shown.unnamed_places} unnamed place{shown.unnamed_places > 1 ? 's' : ''}</b> held on this trip. Names have not been provided.</li>}
          </ul>

          <details className="group mt-5 rounded-lg border border-line bg-surface shadow-card">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[13.5px] font-medium">Version history<ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden /></summary>
            <ul className="divide-y divide-line border-t border-line">
              {history.map((v) => (
                <li key={v.version} className="flex items-center justify-between gap-2 px-4 py-2.5 text-[13.5px]">
                  <span>Version {v.version} <span className="text-muted">· {fmtTime(v.issued_at)}</span></span>
                  <span className="flex gap-1.5">{online && d.manifest_version !== null && v.version < d.manifest_version && <Badge tone="neutral">Outdated</Badge>}{online && d.manifest_ack_version === v.version && <Badge tone="green">You acknowledged</Badge>}{!online && shown.version === v.version && <Badge tone="amber">On this phone</Badge>}</span>
                </li>
              ))}
            </ul>
          </details>
          <p className="mt-4 text-center text-[12px] text-muted">This list contains participant safety information only.</p>
        </>
      )}
    </div>
  )
}
