import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, FilePenLine, FileText, Hourglass, Pencil, RefreshCw, Send, UserPlus } from 'lucide-react'
import type { ParticipantReadiness, ReviewAttempt } from '@/domain/types'
import { useApp, useUi } from '@/store/store'
import { latestAttempt, latestWaiver, parseWaiverStatus } from '@/domain/readiness'
import { fmtDateTime, fmtTimeSec, ageOn } from '@/domain/time'
import { Badge, Button, Callout, DefList, Drawer, Field, Input, Section, Textarea, cx, type Tone } from './ui'
import { ReadinessBadge } from './badges'
import { Countdown } from './Countdown'

const ATTEMPT_TONE: Record<ReviewAttempt['status'], { tone: Tone; label: string }> = {
  open: { tone: 'amber', label: 'Open' },
  expired: { tone: 'red', label: 'Expired' },
  completed: { tone: 'green', label: 'Completed' },
  superseded: { tone: 'neutral', label: 'Superseded' },
  queue_failed: { tone: 'red', label: 'Not queued' },
}

export function ParticipantDrawer({ entry, onClose, readOnly }: { entry: ParticipantReadiness | null; onClose: () => void; readOnly: boolean }) {
  return (
    <Drawer open={!!entry} onClose={onClose}
      title={entry?.name ?? ''}
      subtitle={entry && (entry.unnamed ? `Derived place · ${entry.booking_id}` : `${entry.participant_id} · ${entry.booking_id} · ${entry.departure_id}`)}>
      {entry && (entry.unnamed ? <UnnamedBody entry={entry} readOnly={readOnly} onDone={onClose} /> : <NamedBody entry={entry} readOnly={readOnly} />)}
    </Drawer>
  )
}

function UnnamedBody({ entry, readOnly, onDone }: { entry: ParticipantReadiness; readOnly: boolean; onDone: () => void }) {
  const addParticipant = useApp((s) => s.addParticipant)
  const booking = useApp((s) => s.app.bookings.find((b) => b.booking_id === entry.booking_id))!
  const toast = useUi((s) => s.toast)
  const [name, setName] = useState('')
  const [dob, setDob] = useState('')
  const [err, setErr] = useState('')
  return (
    <>
      <Section title="Readiness problems">
        <Callout tone="red" icon={<AlertTriangle className="size-4" />} title="Place held without a name">
          {entry.issues[0].detail} It stays counted as not ready until a person is named and cleared. This entry is derived from the booking and is not a participant record.
        </Callout>
      </Section>
      <Section title="Booking">
        <DefList items={[{ k: 'Booking', v: booking.booking_id }, { k: 'Organiser', v: booking.organiser_name }, { k: 'Places held', v: booking.places_held }]} />
      </Section>
      {!readOnly ? (
        <Section title="Name this place">
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) { setErr('Enter the participant’s full name as it appears on their waiver.'); return }
            const r = addParticipant(entry.booking_id, name, dob || null)
            if (!r.ok) { setErr(r.message); return }
            toast('success', 'Participant added', r.message); onDone()
          }}>
            <Field label="Full name" error={err} htmlFor="np-name"><Input id="np-name" value={name} onChange={(e) => { setName(e.target.value); setErr('') }} invalid={!!err} placeholder="e.g. Sam Doyle" /></Field>
            <Field label="Date of birth (optional now)" htmlFor="np-dob" hint="Needed before the participant can be ready: age decides if guardian consent is required."><Input id="np-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} /></Field>
            <Button type="submit" variant="primary"><UserPlus className="size-4" />Add participant</Button>
          </form>
        </Section>
      ) : <Section title="Actions"><p className="text-[13px] text-muted">View only for the Operations Manager. Reservations staff name unnamed places.</p></Section>}
    </>
  )
}

function NamedBody({ entry, readOnly }: { entry: ParticipantReadiness; readOnly: boolean }) {
  const app = useApp((s) => s.app)
  const { requestReview, recordPaper, correct } = useApp.getState()
  const toast = useUi((s) => s.toast)
  const p = app.participants.find((x) => x.participant_id === entry.participant_id)!
  const booking = app.bookings.find((b) => b.booking_id === p.booking_id)!
  const dep = app.departures.find((d) => d.departure_id === booking.departure_id)!
  const waiver = latestWaiver(app, p.participant_id)
  const attempt = latestAttempt(app, p.participant_id)
  const attempts = useMemo(() => app.reviews.filter((r) => r.participant_id === p.participant_id).slice().reverse(), [app.reviews, p.participant_id])
  const parsed = waiver ? parseWaiverStatus(waiver.waiver_status) : 'missing'
  const [editing, setEditing] = useState(false)

  const act = (r: { ok: boolean; message: string }) => toast(r.ok ? 'success' : 'error', r.ok ? 'Review requested' : 'Review not queued', r.message)

  const primaryAction = (() => {
    if (parsed === 'pending') return null
    if (attempt?.status === 'queue_failed') return { label: 'Retry failed review', icon: RefreshCw }
    if (parsed === 'unverified') return { label: 'Request fresh review', icon: RefreshCw }
    if (parsed === 'complete' && entry.status === 'ready') return null
    return { label: parsed === 'missing' && !waiver ? 'Request waiver review' : 'Request fresh review', icon: Send }
  })()

  return (
    <>
      <div className="flex items-center gap-2 border-b border-line bg-canvas/60 px-5 py-3">
        <ReadinessBadge status={entry.status} />
        <span className="text-[12.5px] text-muted">{entry.status === 'ready' ? 'All prototype participant checks pass' : `${entry.issues.length} outstanding ${entry.issues.length === 1 ? 'issue' : 'issues'}`}</span>
      </div>

      <Section title="Readiness problems">
        {entry.issues.length === 0 ? (
          <Callout tone="green" icon={<CheckCircle2 className="size-4" />} title="Participant requirements met">
            Verified waiver, valid emergency contact{entry.guardian.required ? ' and signed guardian consent' : ''}. This does not authorise the departure; other checks are outside this prototype.
          </Callout>
        ) : (
          <ul className="space-y-2">
            {entry.issues.map((i) => (
              <li key={i.code} className={cx('rounded-md border px-3 py-2.5', i.severity === 'pending' ? 'border-amber/45 bg-amber-soft' : 'border-danger/30 bg-danger-soft')}>
                <div className={cx('flex items-center gap-2 text-[13.5px] font-semibold', i.severity === 'pending' ? 'text-amber-ink' : 'text-danger-ink')}>
                  {i.severity === 'pending' ? <Hourglass className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}{i.message}
                </div>
                {i.detail && <p className={cx('mt-1 text-[13px]', i.severity === 'pending' ? 'text-amber-ink' : 'text-danger-ink')}>{i.detail}</p>}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Waiver review">
        <DefList items={[
          { k: 'Waiver status', v: entry.waiver.label },
          { k: 'Waiver record', v: waiver ? `${waiver.waiver_id} · version ${waiver.version}` : 'None on file' },
          { k: 'Signed', v: waiver?.signed_at ? fmtDateTime(waiver.signed_at) : '—' },
          ...(waiver?.paper_received ? [{ k: 'Paper form', v: 'Received by staff. Not verification.' }] : []),
          ...(attempt && attempt.status !== 'queue_failed' ? [{ k: 'Review reference', v: attempt.review_reference }] : []),
          ...(attempt?.status === 'open' ? [{ k: 'Deadline', v: <Countdown deadline={attempt.deadline_at} /> }] : []),
        ]} />
        {readOnly ? (
          <p className="mt-3 text-[13px] text-muted">View only for the Operations Manager. Reservations staff run waiver reviews.</p>
        ) : (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {primaryAction && (
              <Button variant="primary" onClick={() => act(requestReview(p.participant_id))}><primaryAction.icon className="size-4" />{primaryAction.label}</Button>
            )}
            {parsed !== 'pending' && !waiver?.paper_received && parsed !== 'complete' && (
              <Button onClick={() => { const r = recordPaper(p.participant_id); toast(r.ok ? 'success' : 'error', r.ok ? 'Paper waiver recorded as received' : 'Review not queued', r.message) }}>
                <FileText className="size-4" />Record paper waiver received
              </Button>
            )}
            {attempt?.status === 'open' && (
              <Link to={`/waiver-review?departure=${dep.departure_id}&review=${attempt.review_reference}`} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium hover:bg-sand">Open in Waiver Review</Link>
            )}
          </div>
        )}
        {!readOnly && parsed !== 'pending' && !waiver?.paper_received && parsed !== 'complete' && (
          <p className="mt-2 text-[12.5px] text-muted">Recording a paper waiver starts the same review. The participant stays pending until a reviewer verifies it.</p>
        )}
      </Section>

      <Section title="Guardian consent">
        {entry.guardian.required ? (
          <DefList items={[
            { k: 'Age on departure', v: `${entry.age} (minor)` },
            { k: 'Consent', v: entry.guardian.label },
            { k: 'Guardian', v: waiver?.guardian_name ?? 'Not recorded' },
            { k: 'Relationship', v: waiver?.guardian_relationship ?? '—' },
          ]} />
        ) : <p className="text-[13.5px] text-muted">{entry.isMinor === null ? 'Date of birth is missing, so guardian consent cannot be determined.' : `Not required. Age ${entry.age} on the departure date.`}</p>}
      </Section>

      <Section title="Participant information" action={!readOnly && !editing ? <Button size="sm" onClick={() => setEditing(true)}><Pencil className="size-3.5" />Correct participant information</Button> : undefined}>
        {editing ? (
          <CorrectionForm participantId={p.participant_id} requiresGuardian={entry.guardian.required} onClose={() => setEditing(false)} onSubmit={correct} />
        ) : (
          <DefList items={[
            { k: 'Name', v: p.name },
            { k: 'Date of birth', v: p.date_of_birth ? `${p.date_of_birth}${entry.age !== null ? ` (age ${ageOn(p.date_of_birth, dep.start_at)} on departure)` : ''}` : <span className="text-danger-ink">Not recorded</span> },
            { k: 'Weight', v: p.weight ? `${p.weight} lb` : dep.activity_name.toLowerCase().includes('rafting') ? <span className="text-danger-ink">Not supplied</span> : '—' },
            { k: 'Emergency contact', v: p.emergency_contact ?? <span className="text-danger-ink">Not recorded</span> },
            { k: 'Medical note', v: p.medical_note ?? '—' },
          ]} />
        )}
      </Section>

      <Section title="Review history">
        {attempts.length === 0 ? <p className="text-[13.5px] text-muted">No review has been requested for this participant.</p> : (
          <ol className="space-y-2.5">
            {attempts.map((a) => {
              const t = ATTEMPT_TONE[a.status]
              const last = a.submissions.at(-1)
              return (
                <li key={a.review_reference} className="rounded-md border border-line px-3 py-2.5 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{a.status === 'queue_failed' ? 'Review not queued' : a.review_reference}</span><Badge tone={t.tone}>{t.label}</Badge>
                  </div>
                  <div className="mt-1 text-muted">Requested {fmtTimeSec(a.requested_at)}{a.status !== 'queue_failed' && ` · deadline ${fmtTimeSec(a.deadline_at)}`}</div>
                  {last && <div className="mt-1 text-ink">{last.message}</div>}
                </li>
              )
            })}
          </ol>
        )}
      </Section>
    </>
  )
}

function CorrectionForm({ participantId, requiresGuardian, onClose, onSubmit }: {
  participantId: string; requiresGuardian: boolean; onClose: () => void
  onSubmit: (id: string, patch: import('@/domain/engine').ParticipantPatch) => import('@/domain/engine').CorrectResult
}) {
  const app = useApp((s) => s.app)
  const toast = useUi((s) => s.toast)
  const p = app.participants.find((x) => x.participant_id === participantId)!
  const w = latestWaiver(app, participantId)
  const [f, setF] = useState({
    name: p.name, dob: p.date_of_birth ?? '', weight: p.weight?.toString() ?? '', ec: p.emergency_contact ?? '', medical: p.medical_note ?? '',
    gname: w?.guardian_name ?? '', grel: w?.guardian_relationship ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => setErrors({}), [f])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const weight = f.weight.trim() === '' ? null : Number(f.weight)
    const res = onSubmit(participantId, {
      name: f.name, date_of_birth: f.dob || null, weight: Number.isNaN(weight) ? (-1 as number) : weight, emergency_contact: f.ec, medical_note: f.medical,
      ...(requiresGuardian || f.gname || f.grel ? { guardian_name: f.gname, guardian_relationship: f.grel } : {}),
    })
    if (!res.ok) { setErrors(res.errors); toast('error', 'Corrections not saved', 'Fix the highlighted fields.'); return }
    const guardianChanged = (w?.guardian_name ?? '') !== f.gname || (w?.guardian_relationship ?? '') !== f.grel
    if (res.clearanceWithdrawn) { toast('warning', 'Corrected information saved. Clearance withdrawn', 'The date of birth change alters guardian-consent rules, so the waiver is now unverified. Request a fresh review.'); onClose(); return }
    toast('success', 'Corrected information saved', guardianChanged ? 'Readiness recalculated. Guardian details changed: request a fresh waiver review to verify consent.' : 'Readiness recalculated.')
    onClose()
  }
  return (
    <form onSubmit={submit} className="space-y-3" aria-label="Correct participant information">
      <Field label="Full name" error={errors.name} htmlFor="c-name"><Input id="c-name" value={f.name} onChange={set('name')} invalid={!!errors.name} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date of birth" error={errors.date_of_birth} htmlFor="c-dob"><Input id="c-dob" type="date" value={f.dob} onChange={set('dob')} invalid={!!errors.date_of_birth} /></Field>
        <Field label="Weight (lb)" error={errors.weight} htmlFor="c-weight"><Input id="c-weight" inputMode="numeric" value={f.weight} onChange={set('weight')} invalid={!!errors.weight} /></Field>
      </div>
      <Field label="Emergency contact" error={errors.emergency_contact} htmlFor="c-ec" hint="Name and phone. Must not be another participant on this departure.">
        <Input id="c-ec" value={f.ec} onChange={set('ec')} invalid={!!errors.emergency_contact} placeholder="Pat Doyle, 706-555-0142" />
      </Field>
      {(requiresGuardian || f.gname || f.grel) && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Guardian name" htmlFor="c-gname"><Input id="c-gname" value={f.gname} onChange={set('gname')} placeholder="Pat Doyle" /></Field>
          <Field label="Relationship" error={errors.guardian_relationship} htmlFor="c-grel" hint="parent or legal guardian"><Input id="c-grel" value={f.grel} onChange={set('grel')} invalid={!!errors.guardian_relationship} placeholder="parent" /></Field>
        </div>
      )}
      <Field label="Medical note (shown to the lead guide)" htmlFor="c-med"><Textarea id="c-med" rows={2} value={f.medical} onChange={set('medical')} /></Field>
      <div className="flex gap-2">
        <Button type="submit" variant="primary"><FilePenLine className="size-4" />Submit corrected information</Button>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
