import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, CheckCircle2, CircleDashed, ClipboardCheck, Inbox, Send, X } from 'lucide-react'
import { useApp, useUi } from '@/store/store'
import type { ReviewAttempt } from '@/domain/types'
import type { ResponseResult, ReviewPayload } from '@/domain/engine'
import { computeParticipantReadiness, latestWaiver } from '@/domain/readiness'
import { fmtTimeSec } from '@/domain/time'
import { Badge, Button, Callout, Card, CardHeader, DefList, EmptyState, Field, Input, PageHeader, Select, cx, type Tone } from '@/components/ui'
import { ReadinessBadge } from '@/components/badges'
import { Countdown } from '@/components/Countdown'
import { DepartureSelect, useDepartureParam } from '@/components/common'

const STATUS: Record<ReviewAttempt['status'], { tone: Tone; label: string }> = {
  open: { tone: 'amber', label: 'Open' }, expired: { tone: 'red', label: 'Expired' }, completed: { tone: 'green', label: 'Completed' },
  superseded: { tone: 'neutral', label: 'Superseded' }, queue_failed: { tone: 'red', label: 'Not queued' },
}

type StepState = 'done' | 'current' | 'failed' | 'idle'
function steps(a: ReviewAttempt, readiness: string): { label: string; state: StepState; note?: string }[] {
  const rejected = a.submissions.some((s) => s.outcome.startsWith('rejected_invalid'))
  const qf = a.status === 'queue_failed'
  return [
    { label: 'Review requested', state: 'done', note: fmtTimeSec(a.requested_at) },
    { label: 'Review queued', state: qf ? 'failed' : 'done', note: qf ? 'Queue unavailable' : undefined },
    { label: 'Reviewer receives request', state: qf ? 'idle' : a.status === 'superseded' ? 'done' : 'done' },
    { label: 'Reviewer submits response', state: qf ? 'idle' : a.status === 'completed' ? 'done' : a.status === 'expired' ? 'failed' : rejected ? 'done' : a.status === 'superseded' ? 'idle' : 'current', note: a.status === 'expired' ? 'None usable by deadline' : a.status === 'open' && !rejected ? 'Awaiting reviewer' : undefined },
    { label: 'Response validated', state: qf ? 'idle' : a.status === 'completed' ? 'done' : rejected && a.status === 'open' ? 'failed' : a.status === 'expired' ? 'failed' : 'idle', note: rejected && a.status === 'open' ? 'Rejected. Correct and resend' : a.status === 'expired' ? 'Late responses rejected' : undefined },
    { label: 'Readiness recalculated', state: a.status === 'completed' || a.status === 'expired' || qf || (rejected && a.status === 'open') ? 'done' : 'idle', note: a.status === 'open' && !rejected ? undefined : readiness },
  ]
}

export default function WaiverReview() {
  const [dep, setDep] = useDepartureParam()
  const app = useApp((s) => s.app)
  const { requestReview, respond } = useApp.getState()
  const toast = useUi((s) => s.toast)
  const [sp, setSp] = useSearchParams()
  const [reqPid, setReqPid] = useState('')
  const [reqNote, setReqNote] = useState<{ ok: boolean; message: string } | null>(null)

  const attempts = useMemo(() => app.reviews.filter((r) => r.departure_id === dep).slice().reverse(), [app.reviews, dep])
  const wanted = sp.get('review')
  const selected = attempts.find((a) => a.review_reference === wanted) ?? attempts.find((a) => a.status === 'open') ?? attempts[0]
  const select = (ref: string) => { const n = new URLSearchParams(sp); n.set('review', ref); setSp(n, { replace: true }) }
  const people = app.participants.filter((p) => app.bookings.find((b) => b.booking_id === p.booking_id)?.departure_id === dep)
  useEffect(() => { if (!people.some((p) => p.participant_id === reqPid)) setReqPid(people[0]?.participant_id ?? '') }, [dep]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHeader title="Waiver Review" description="Request a review at the check-in desk, then act as the Reservations reviewer to submit a response. Each review has a unique reference and a 120-second deadline (proposed)."
        actions={<DepartureSelect value={dep} onChange={setDep} />} />
      <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Request a review" description="Check-in staff" />
            <form className="space-y-3 p-4" onSubmit={(e) => {
              e.preventDefault()
              if (!reqPid) return
              const r = requestReview(reqPid)
              setReqNote(r); toast(r.ok ? 'success' : 'error', r.ok ? 'Review queued' : 'Review not queued', r.message)
              if (r.ok && r.reference) select(r.reference); else { const a = useApp.getState().app.reviews.filter((x) => x.participant_id === reqPid).at(-1); if (a) select(a.review_reference) }
            }}>
              <Field label="Participant" htmlFor="req-pid">
                <Select id="req-pid" value={reqPid} onChange={(e) => setReqPid(e.target.value)}>
                  {people.map((p) => { const r = computeParticipantReadiness(app, p); return <option key={p.participant_id} value={p.participant_id}>{p.name} · {r.waiver.label}</option> })}
                </Select>
              </Field>
              <Button type="submit" variant="primary" className="w-full" disabled={!reqPid}><Send className="size-4" />Request waiver review</Button>
              {app.queueFailureArmed && <Callout tone="amber">Demo: the queue is set to fail. The next request will not be queued.</Callout>}
              {reqNote && <Callout tone={reqNote.ok ? 'green' : 'red'} title={reqNote.ok ? 'Queued' : 'Not queued'}>{reqNote.message}</Callout>}
            </form>
          </Card>
          <Card>
            <CardHeader title="Reviews" description={`${attempts.length} on this departure`} />
            {attempts.length === 0 ? <EmptyState icon={<Inbox className="size-5" />} title="No reviews yet">Request a review for a participant to start the workflow.</EmptyState> : (
              <ul className="scroll-thin max-h-[420px] divide-y divide-line overflow-y-auto">
                {attempts.map((a) => {
                  const name = app.participants.find((p) => p.participant_id === a.participant_id)?.name
                  const s = STATUS[a.status]
                  return (
                    <li key={a.review_reference + a.requested_at}><button type="button" onClick={() => select(a.review_reference)} aria-current={selected === a ? 'true' : undefined}
                      className={cx('block w-full px-4 py-3 text-left hover:bg-canvas/70', selected === a && 'bg-evergreen-soft/50')}>
                      <div className="flex items-center justify-between gap-2"><span className="font-medium">{name}</span><Badge tone={s.tone}>{s.label}</Badge></div>
                      <div className="mt-0.5 flex items-center justify-between text-[12.5px] text-muted"><span className="tnum">{a.status === 'queue_failed' ? 'Not queued' : a.review_reference}</span>{a.status === 'open' && <Countdown deadline={a.deadline_at} />}</div>
                    </button></li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>

        {selected ? <ReviewDetail key={selected.review_reference + selected.requested_at} attempt={selected} onRespond={respond} /> : (
          <Card><EmptyState icon={<ClipboardCheck className="size-5" />} title="Select or request a review">The workspace shows the review reference, deadline and the reviewer’s response form.</EmptyState></Card>
        )}
      </div>
    </div>
  )
}

const SCENARIOS = [
  { id: 'valid', label: 'Valid response' }, { id: 'empty', label: 'Empty response' }, { id: 'nostatus', label: 'Missing required status' },
  { id: 'incomplete', label: 'Waiver incomplete' }, { id: 'noguardian', label: 'Guardian consent missing' },
  { id: 'wrongref', label: 'Wrong review reference' }, { id: 'wrongscope', label: 'Wrong participant' },
] as const

function ReviewDetail({ attempt: a, onRespond }: { attempt: ReviewAttempt; onRespond: (p: ReviewPayload, target?: string) => ResponseResult }) {
  const app = useApp((s) => s.app)
  const toast = useUi((s) => s.toast)
  const p = app.participants.find((x) => x.participant_id === a.participant_id)!
  const w = latestWaiver(app, p.participant_id)
  const r = computeParticipantReadiness(app, p)
  const queued = a.status !== 'queue_failed'
  const [form, setForm] = useState<ReviewPayload>({ review_reference: a.review_reference, participant_reference: a.participant_id, departure_reference: a.departure_id, waiver_status: '', guardian_consent_status: '', waiver_record_reference: a.waiver_id })
  const [result, setResult] = useState<ResponseResult | null>(null)
  const set = (k: keyof ReviewPayload) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value })

  const preset = (id: (typeof SCENARIOS)[number]['id']) => {
    const consent = r.isMinor ? 'signed' : 'not_required'
    const base: ReviewPayload = { review_reference: a.review_reference, participant_reference: a.participant_id, departure_reference: a.departure_id, waiver_status: 'complete', guardian_consent_status: consent, waiver_record_reference: a.waiver_id }
    const m: Record<string, ReviewPayload> = {
      valid: base,
      empty: { review_reference: '', participant_reference: '', departure_reference: '', waiver_status: '', guardian_consent_status: '', waiver_record_reference: '' },
      nostatus: { ...base, waiver_status: '' },
      incomplete: { ...base, waiver_status: 'incomplete' },
      noguardian: { ...base, guardian_consent_status: 'missing' },
      wrongref: { ...base, review_reference: 'R-9999' },
      wrongscope: { ...base, participant_reference: 'P-0001' },
    }
    setForm(m[id]); setResult(null)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const res = onRespond(form, a.review_reference)
    setResult(res)
    const ok = res.kind === 'accepted_verified' || res.kind === 'duplicate'
    toast(ok ? 'success' : res.kind === 'accepted_gap' ? 'warning' : 'error', ok ? 'Response accepted' : res.kind === 'accepted_gap' ? 'Gap recorded' : 'Response rejected', res.message)
  }

  const st = STATUS[a.status]
  const flow = steps(a, r.status === 'ready' ? 'Ready' : r.status === 'pending' ? 'Pending' : `Not ready · ${r.issues[0]?.message ?? ''}`)
  const live = app.reviews.find((x) => x.review_reference === a.review_reference && x.requested_at === a.requested_at) ?? a

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader title={<span className="flex flex-wrap items-center gap-2">{p.name} <span className="tnum text-[13px] font-normal text-muted">{queued ? a.review_reference : 'Not queued'}</span></span>}
          description={`${a.departure_id} · ${a.participant_id}`}
          action={<div className="flex flex-col items-end gap-1"><Badge tone={st.tone}>{st.label}</Badge>{live.status === 'open' && <Countdown deadline={live.deadline_at} />}</div>} />
        <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-2">
          <DefList items={[
            { k: 'Review reference', v: <span className="tnum">{queued ? a.review_reference : '—'}</span> },
            { k: 'Participant reference', v: <span className="tnum">{a.participant_id}</span> },
            { k: 'Departure reference', v: <span className="tnum">{a.departure_id}</span> },
            { k: 'Requested', v: fmtTimeSec(a.requested_at) },
            { k: 'Review deadline', v: queued ? fmtTimeSec(a.deadline_at) : '—' },
            { k: 'Waiver record', v: w ? <span className="tnum">{w.waiver_id}</span> : '—' },
            { k: 'Waiver status', v: <span>{w?.waiver_status || '—'}{r.waiver.state === 'problem' && w && !['missing', 'incomplete', 'unverified'].includes(w.waiver_status) ? ' (unreadable)' : ''}</span> },
            { k: 'Guardian consent', v: w?.guardian_consent_status ?? (r.isMinor ? 'blank while pending' : '—') },
            { k: 'Participant readiness', v: <ReadinessBadge status={r.status} /> },
          ]} />
          <ol className="space-y-0.5" aria-label="Review workflow">
            {flow.map((s, i) => (
              <li key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className={cx('grid size-6 place-items-center rounded-full border text-[11px]', s.state === 'done' && 'border-evergreen bg-evergreen text-white', s.state === 'current' && 'border-amber bg-amber-soft text-amber-ink', s.state === 'failed' && 'border-danger bg-danger text-white', s.state === 'idle' && 'border-line-strong bg-surface text-muted')}>
                    {s.state === 'done' ? <Check className="size-3.5" aria-hidden /> : s.state === 'failed' ? <X className="size-3.5" aria-hidden /> : s.state === 'current' ? <CircleDashed className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  {i < flow.length - 1 && <span className="h-5 w-px bg-line-strong" />}
                </div>
                <div className="pb-2 text-[13.5px]"><div className={cx('font-medium', s.state === 'idle' && 'text-muted')}>{s.label}</div>{s.note && <div className="text-[12.5px] text-muted">{s.note}</div>}</div>
              </li>
            ))}
          </ol>
        </div>
      </Card>

      {a.status === 'expired' && <Callout tone="red" icon={<AlertTriangle className="size-4" />} title="Deadline passed: participant unverified">No usable response arrived within 120 seconds. Any response to this review is now rejected. Request a fresh review from the participant panel or the left column.</Callout>}
      {a.status === 'queue_failed' && <Callout tone="red" icon={<AlertTriangle className="size-4" />} title="This review was never queued">Nothing was sent. The participant is unverified. Request a fresh review.</Callout>}
      {a.status === 'superseded' && <Callout tone="blue" title="Superseded by a fresh review">Responses to this reference are rejected and the current outcome is preserved.</Callout>}

      {queued && (
        <Card>
          <CardHeader title="Reservations reviewer response" description="Reconcile the booking record and paper evidence, then submit the interface message. Edit fields or load a scenario to exercise the failure paths." />
          <form onSubmit={submit} className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Load scenario">
              <span className="mr-1 self-center text-[12.5px] text-muted">Load:</span>
              {SCENARIOS.map((s) => <button key={s.id} type="button" onClick={() => preset(s.id)} className="rounded-full border border-line-strong bg-surface px-2.5 py-1 text-[12.5px] font-medium text-muted hover:border-evergreen hover:text-ink">{s.label}</button>)}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="reviewReference" htmlFor="f-ref"><Input id="f-ref" value={form.review_reference ?? ''} onChange={set('review_reference')} className="tnum" /></Field>
              <Field label="participantReference" htmlFor="f-pr"><Input id="f-pr" value={form.participant_reference ?? ''} onChange={set('participant_reference')} className="tnum" /></Field>
              <Field label="departureReference" htmlFor="f-dr"><Input id="f-dr" value={form.departure_reference ?? ''} onChange={set('departure_reference')} className="tnum" /></Field>
              <Field label="waiverStatus" htmlFor="f-ws"><Select id="f-ws" value={form.waiver_status ?? ''} onChange={set('waiver_status')}><option value="">(not provided)</option><option value="complete">complete</option><option value="incomplete">incomplete</option><option value="missing">missing</option></Select></Field>
              <Field label="guardianConsentStatus" htmlFor="f-gc"><Select id="f-gc" value={form.guardian_consent_status ?? ''} onChange={set('guardian_consent_status')}><option value="">(not provided)</option><option value="signed">signed</option><option value="missing">missing</option><option value="not_required">not_required</option></Select></Field>
              <Field label="waiverRecordReference" htmlFor="f-wr" hint="Required for complete or incomplete"><Input id="f-wr" value={form.waiver_record_reference ?? ''} onChange={set('waiver_record_reference')} className="tnum" /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" variant="primary"><Send className="size-4" />Submit response</Button>
              <span className="text-[12.5px] text-muted">{r.isMinor ? `Participant is a minor (${r.age}). not_required is not accepted.` : r.isMinor === false ? 'Participant is an adult.' : ''}</span>
            </div>
            {result && (
              <div aria-live="polite">
                <Callout tone={result.kind === 'accepted_verified' || result.kind === 'duplicate' ? 'green' : result.kind === 'accepted_gap' ? 'amber' : 'red'}
                  icon={result.kind.startsWith('accepted') ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
                  title={{ accepted_verified: 'Accepted: waiver verified', accepted_gap: 'Accepted: paperwork gap recorded', rejected_invalid: 'Rejected at submission', rejected_late: 'Rejected: response is late', rejected_mismatch: 'Rejected: references do not match', rejected_superseded: 'Rejected: review no longer current', duplicate: 'Already processed' }[result.kind]}>
                  {result.message}
                  {result.errors && <ul className="mt-1 list-disc pl-4">{result.errors.map((er) => <li key={er}>{er}</li>)}</ul>}
                </Callout>
              </div>
            )}
          </form>
        </Card>
      )}

      <Card>
        <CardHeader title="Activity on this review" />
        {live.submissions.length === 0 ? <div className="px-5 py-5 text-[13.5px] text-muted">No responses received yet.</div> : (
          <ul className="divide-y divide-line">{live.submissions.map((s, i) => (
            <li key={i} className="flex gap-3 px-5 py-3 text-[13.5px]"><span className="tnum w-20 shrink-0 text-muted">{fmtTimeSec(s.at)}</span><span>{s.message}</span></li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}
