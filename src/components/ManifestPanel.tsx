import { FilePlus2, History, ShieldCheck } from 'lucide-react'
import { useApp, useUi } from '@/store/store'
import { ackDeadline, ackState, draftManifest, latestSnapshot, leadGuideOf, snapshotsFor } from '@/domain/manifest'
import { fmtDateTime, fmtElapsed, fmtTime } from '@/domain/time'
import { Badge, Button, Callout, Card, CardHeader, DefList, EmptyState } from './ui'
import { AckBadge } from './badges'

/** Staff/ops view of manifest issuance for one departure. */
export function ManifestPanel({ departureId }: { departureId: string }) {
  const app = useApp((s) => s.app)
  const issue = useApp((s) => s.issueManifest)
  const toast = useUi((s) => s.toast)
  const d = app.departures.find((x) => x.departure_id === departureId)!
  const lead = leadGuideOf(app, departureId)
  const left = app.departureEvents.some((e) => e.departure_id === departureId)
  const latest = latestSnapshot(app, departureId)
  const draft = draftManifest(app, departureId)
  const unissued = latest ? draft.changes : []
  const st = ackState(d, app.clock.now)
  const canIssue = app.role === 'staff' && !left
  const versions = snapshotsFor(app, departureId)

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        <Card>
          <CardHeader title="Manifest issuance" description="Each issue creates a new version for the lead guide. An acknowledgement of an earlier version never counts for a later one."
            action={canIssue && <Button variant="primary" onClick={() => { const r = issue(departureId); toast(r.ok ? 'success' : 'warning', r.ok ? `Manifest version ${r.version} issued` : 'Nothing to issue', r.message) }}><FilePlus2 className="size-4" />Issue manifest v{(d.manifest_version ?? 0) + 1}</Button>} />
          <div className="space-y-4 p-4 sm:p-5">
            {left && <Callout tone="blue" title="Departure has left">No further manifest versions can be issued.</Callout>}
            {!left && unissued.length > 0 && (
              <Callout tone="amber" title={`${unissued.length} change${unissued.length > 1 ? 's' : ''} since version ${latest!.version} not yet issued`}>
                <ul className="mt-1 list-disc pl-4">{unissued.map((c, i) => <li key={i}><b>{c.participant_name}</b>: {c.detail}</li>)}</ul>
                {app.role === 'staff' ? 'Issue a new version so the lead guide is working from the current list.' : 'Reservations staff issue new manifest versions.'}
              </Callout>
            )}
            {!left && latest && unissued.length === 0 && <Callout tone="green" icon={<ShieldCheck className="size-4" />}>The issued version matches current participant data.</Callout>}
            {!latest && <EmptyState title="No manifest issued yet">Issue the first version once participant information is reviewed.</EmptyState>}
            {latest && (
              <DefList items={[
                { k: 'Lead guide', v: lead?.name ?? '—' },
                { k: 'Latest version', v: `Version ${d.manifest_version} · issued ${fmtDateTime(d.manifest_issued_at)}` },
                { k: 'Acknowledged version', v: d.manifest_ack_version ? `Version ${d.manifest_ack_version} · ${fmtDateTime(d.manifest_ack_at)}` : 'None' },
                { k: 'Status', v: <AckBadge state={st} version={d.manifest_version} /> },
                { k: 'Acknowledgement window', v: d.manifest_issued_at ? `Until ${fmtTime(ackDeadline(d))} (15 min, proposed)` : '—' },
                { k: 'Elapsed since issue', v: d.manifest_issued_at ? fmtElapsed(d.manifest_issued_at, app.clock.now) : '—' },
              ]} />
            )}
          </div>
        </Card>

        {latest && (
          <Card>
            <CardHeader title={`What the lead guide receives · version ${latest.version}`} description="Guide-facing projection. It contains no payment information, no office records and no internal notes." />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[13.5px]">
                <thead><tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">{['Participant', 'Waiver', 'Guardian consent', 'Emergency contact', 'Medical note'].map((h) => <th key={h} className="px-4 py-2.5">{h}</th>)}</tr></thead>
                <tbody>
                  {latest.participants.map((p) => (
                    <tr key={p.participant_id} className="border-b border-line last:border-0">
                      <td className="px-4 py-2.5 font-medium">{p.name}</td><td className="px-4 py-2.5">{p.waiver}</td>
                      <td className="px-4 py-2.5 text-muted">{p.guardian_consent ?? '—'}</td><td className="px-4 py-2.5 text-muted">{p.emergency_contact ?? '—'}</td><td className="px-4 py-2.5 text-muted">{p.medical_note ?? '—'}</td>
                    </tr>
                  ))}
                  {latest.unnamed_places > 0 && <tr><td colSpan={5} className="bg-danger-soft/60 px-4 py-2.5 text-[13px] text-danger-ink">{latest.unnamed_places} unnamed place{latest.unnamed_places > 1 ? 's' : ''} held. Names not provided.</td></tr>}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Card className="self-start">
        <CardHeader title="Version history" action={<History className="size-4 text-muted" aria-hidden />} />
        {versions.length === 0 ? <EmptyState title="No versions">Nothing has been issued.</EmptyState> : (
          <ol className="divide-y divide-line">
            {versions.map((v) => {
              const acked = d.manifest_ack_version === v.version
              const outdated = d.manifest_version !== null && v.version < d.manifest_version
              return (
                <li key={v.version} className="px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold">Version {v.version}</span>
                    <span className="flex gap-1.5">{outdated && <Badge tone="neutral">Outdated</Badge>}{acked ? <Badge tone="green">Acknowledged</Badge> : v.version === d.manifest_version ? <Badge tone="amber">Not acknowledged</Badge> : null}</span>
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-muted">Issued {fmtDateTime(v.issued_at)}{acked && d.manifest_ack_at ? ` · acknowledged ${fmtTime(d.manifest_ack_at)}` : ''}</div>
                  {v.changes.length > 0 && <ul className="mt-2 space-y-0.5 text-[12.5px] text-ink">{v.changes.map((c, i) => <li key={i}>• <b>{c.participant_name}</b>: {c.detail}</li>)}</ul>}
                </li>
              )
            })}
          </ol>
        )}
      </Card>
    </div>
  )
}
