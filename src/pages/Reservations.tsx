import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Banknote, CheckCircle2, CircleSlash, History, Lock, PencilLine, StickyNote, Ticket } from 'lucide-react'
import { useApp, useUi } from '@/store/store'
import { boardingView } from '@/domain/engine'
import { DESK_CORRECTABLE, deskHistoryLabel, paymentView } from '@/domain/payments'
import type { PaymentStatus } from '@/domain/types'
import { fmtDateTime, fmtTime } from '@/domain/time'
import { Badge, Button, Callout, Card, DefList, Drawer, EmptyState, Field, PageHeader, Section, Select, cx } from '@/components/ui'
import { PaymentBadge, ReadinessBadge } from '@/components/badges'
import { DepartureSelect, useDepartureParam } from '@/components/common'

const money = (n?: number) => (n === undefined ? '—' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }))
type PayFilter = 'all' | 'balance_owed' | 'paid_in_full' | 'invoiced' | 'unknown'
const PAY_FILTERS: { id: PayFilter; label: string }[] = [
  { id: 'all', label: 'All bookings' }, { id: 'balance_owed', label: 'Balance Owed' }, { id: 'paid_in_full', label: 'Paid in Full' },
  { id: 'invoiced', label: 'Invoiced' }, { id: 'unknown', label: 'Status Unknown' },
]

export default function Reservations() {
  const [dep, setDep] = useDepartureParam()
  const app = useApp((s) => s.app)
  const [sp, setSp] = useSearchParams()
  const [filter, setFilter] = useState<PayFilter>('all')
  const bookings = app.bookings.filter((b) => b.departure_id === dep)
  const selectedId = sp.get('booking')
  const select = (id: string | null) => { const n = new URLSearchParams(sp); id ? n.set('booking', id) : n.delete('booking'); setSp(n, { replace: true }) }
  const kindOf = (bid: string): PayFilter => paymentView(app.bookings.find((b) => b.booking_id === bid)!).display
  const rows = bookings.filter((b) => filter === 'all' || kindOf(b.booking_id) === filter)
  const dpt = app.departures.find((d) => d.departure_id === dep)

  return (
    <div>
      <PageHeader title="Reservations and Check-in" description="Open a booking at check-in to see what is owed before the group boards. Payments are recorded here after they are confirmed outside the system."
        actions={<DepartureSelect value={dep} onChange={setDep} />} />
      <Card>
        <div className="scroll-thin flex gap-1.5 overflow-x-auto border-b border-line p-3 sm:p-4" role="group" aria-label="Filter by payment status">
          {PAY_FILTERS.map((f) => {
            const n = f.id === 'all' ? bookings.length : bookings.filter((b) => kindOf(b.booking_id) === f.id).length
            return (
              <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
                className={cx('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] font-medium', filter === f.id ? 'border-forest bg-forest text-canvas' : 'border-line-strong bg-surface text-muted hover:text-ink')}>
                {f.label}<span className={cx('tnum rounded-full px-1.5 text-[11px]', filter === f.id ? 'bg-canvas/20' : 'bg-sand')}>{n}</span>
              </button>
            )
          })}
        </div>
        {rows.length === 0 ? <EmptyState icon={<Ticket className="size-5" />} title="No bookings match">Try another payment filter, or pick a different departure.</EmptyState> : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[960px] text-left text-[13.5px]">
                <thead><tr className="border-b border-line bg-canvas/60 text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
                  {['Booking', 'Organiser', 'Places held', 'Booking status', 'Payment status', 'Outstanding', 'Check-in', 'Boarding'].map((h) => <th key={h} className="whitespace-nowrap px-4 py-2.5">{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((b) => {
                    const v = boardingView(app, b.booking_id)
                    const named = v.participants.length
                    return (
                      <tr key={b.booking_id} tabIndex={0} data-testid={`booking-${b.booking_id}`} className={cx('cursor-pointer border-b border-line last:border-0 hover:bg-canvas/70', selectedId === b.booking_id && 'bg-evergreen-soft/50')}
                        onClick={() => select(b.booking_id)} onKeyDown={(e) => e.key === 'Enter' && select(b.booking_id)}>
                        <td className="tnum px-4 py-3 font-medium">{b.booking_id}</td>
                        <td className="px-4 py-3">{b.organiser_name}</td>
                        <td className="tnum px-4 py-3">{b.places_held} <span className="text-muted">({named} named)</span></td>
                        <td className="px-4 py-3 text-muted">{b.booking_status}</td>
                        <td className="px-4 py-3"><PaymentBadge display={v.payment.display} /></td>
                        <td className="tnum px-4 py-3">{v.payment.gate === 'balance_owed' && b.balance_due_amount ? money(b.balance_due_amount) : <span className="text-muted">—</span>}</td>
                        <td className="px-4 py-3 text-[13px] text-muted">{b.checked_in_at ? `Checked in ${fmtTime(b.checked_in_at)}` : 'Not checked in'}</td>
                        <td className="px-4 py-3">{b.checked_in_at ? <Badge tone="green">Checked in</Badge> : v.clearedToBoard ? <Badge tone="green">Cleared to board</Badge> : <Badge tone="amber">Not cleared</Badge>}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {rows.map((b) => {
                const v = boardingView(app, b.booking_id)
                return (
                  <li key={b.booking_id}><button type="button" className="block w-full px-4 py-3.5 text-left" onClick={() => select(b.booking_id)}>
                    <div className="flex items-center justify-between gap-2"><span className="font-medium">{b.organiser_name}</span><span className="tnum text-[12.5px] text-muted">{b.booking_id}</span></div>
                    <div className="mt-2 flex flex-wrap items-center gap-2"><PaymentBadge display={v.payment.display} />{b.checked_in_at ? <Badge tone="green">Checked in</Badge> : v.clearedToBoard ? <Badge tone="green">Cleared to board</Badge> : <Badge tone="amber">Not cleared</Badge>}</div>
                  </button></li>
                )
              })}
            </ul>
          </>
        )}
        <div className="border-t border-line px-4 py-2.5 text-[12.5px] text-muted sm:px-5">{dpt?.activity_name} · who processes payments is an open question (OQ-15). Nothing here takes card details.</div>
      </Card>
      <BookingDrawer bookingId={selectedId} onClose={() => select(null)} />
    </div>
  )
}

function BookingDrawer({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  return (
    <Drawer open={!!bookingId} onClose={onClose} width="max-w-[560px]" title={bookingId ?? ''} subtitle={bookingId && <BookingSubtitle id={bookingId} />}>
      {bookingId && <BookingBody id={bookingId} />}
    </Drawer>
  )
}
function BookingSubtitle({ id }: { id: string }) {
  const b = useApp((s) => s.app.bookings.find((x) => x.booking_id === id))
  return <>{b?.organiser_name} · {b?.departure_id}</>
}

function BookingBody({ id }: { id: string }) {
  const app = useApp((s) => s.app)
  const { recordPayment, correctPayment, checkIn } = useApp.getState()
  const toast = useUi((s) => s.toast)
  const [confirming, setConfirming] = useState(false)
  const [correcting, setCorrecting] = useState(false)
  const [picked, setPicked] = useState<PaymentStatus | ''>('')
  const [blocked, setBlocked] = useState<string | null>(null)
  const v = useMemo(() => boardingView(app, id), [app, id])
  const b = v.booking
  const p = v.payment

  const tone = p.gate === 'clear' ? 'green' : p.gate === 'balance_owed' || p.gate === 'confirm_status' ? 'amber' : 'blue'
  return (
    <>
      <Section title="Payment status">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="scale-110 origin-left"><PaymentBadge display={p.display} /></div>
          {p.gate === 'balance_owed' && b.balance_due_amount ? <span className="tnum font-display text-[22px] font-bold">{money(b.balance_due_amount)} <span className="text-[13px] font-normal text-muted">owed</span></span> : null}
        </div>
        <Callout tone={tone === 'green' ? 'green' : tone === 'amber' ? 'amber' : 'blue'} icon={p.gate === 'clear' ? <CheckCircle2 className="size-4" /> : <Banknote className="size-4" />}>{p.guidance}</Callout>
        {(b.deposit_amount || b.balance_due_amount !== undefined) && p.gate !== 'clear' && (
          <div className="mt-3"><DefList items={[{ k: 'Deposit recorded', v: money(b.deposit_amount) }, ...(p.gate === 'balance_owed' ? [{ k: 'Balance to collect', v: money(b.balance_due_amount) }] : [])]} /></div>
        )}

        {p.gate === 'balance_owed' && (
          <div className="mt-4 rounded-md border border-line bg-canvas/60 p-3">
            {!confirming ? (
              <Button variant="primary" onClick={() => setConfirming(true)}><Banknote className="size-4" />Record balance payment</Button>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[13px]">Record only after the payment has been confirmed outside this system. No card details are entered here, and recording payment does not clear participant safety checks.</p>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => { const r = recordPayment(id); toast(r.ok ? 'success' : 'error', r.ok ? 'Payment recorded' : 'Not recorded', r.message); setConfirming(false); setBlocked(null) }}>Confirm payment received</Button>
                  <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </div>
        )}
        {!correcting ? (
          <div className="mt-3"><Button variant="secondary" onClick={() => { setCorrecting(true); setPicked('') }}><PencilLine className="size-4" />Correct payment status</Button></div>
        ) : (
          <form aria-label="Correct payment status" className="mt-4 space-y-3 rounded-md border border-line bg-canvas/60 p-3.5"
            onSubmit={(e) => { e.preventDefault(); if (!picked) return; const r = correctPayment(id, picked); toast(r.ok ? 'success' : 'warning', r.ok ? 'Payment status corrected' : 'Not changed', r.message); if (r.ok) { setCorrecting(false); setPicked('') } }}>
            <DefList items={[{ k: 'Booking', v: id }, { k: 'Current check-in status', v: p.label }]} />
            <Field label="Corrected status" htmlFor="pay-pick" hint={p.gate === 'confirm_status' ? 'Choose the status confirmed with the organiser.' : undefined}>
              <Select id="pay-pick" value={picked} onChange={(e) => setPicked(e.target.value as PaymentStatus)}>
                <option value="">Choose a status…</option>
                {DESK_CORRECTABLE.map((s) => <option key={s} value={s}>{deskHistoryLabel(s)}</option>)}
              </Select>
            </Field>
            <p className="text-[12.5px] text-muted">The earlier status, your name and the time are kept. A correction does not change any participant safety check.</p>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={!picked}>Save correction</Button>
              <Button type="button" variant="ghost" onClick={() => { setCorrecting(false); setPicked('') }}>Cancel</Button>
            </div>
          </form>
        )}
      </Section>

      <PaymentHistory bookingId={id} />

      <Section title="Boarding clearance">
        <ul className="space-y-2">
          <Gate ok={p.paymentCleared} label="Payment" detail={p.paymentCleared ? p.label : p.gate === 'balance_owed' ? 'Balance owed' : 'Status unknown'} />
          <Gate ok={v.participantsReady} label="Participants" detail={v.participantsReady ? 'All named and ready' : `${v.participants.filter((x) => x.status !== 'ready').length} not cleared${v.unnamedInBooking ? `, ${v.unnamedInBooking} unnamed` : ''}`} />
        </ul>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-line px-3.5 py-3">
          <div>
            {b.checked_in_at ? <div className="font-semibold text-evergreen-ink">Checked in at {fmtTime(b.checked_in_at)}</div>
              : v.clearedToBoard ? <div className="font-semibold text-evergreen-ink">Cleared to board</div> : <div className="font-semibold text-amber-ink">Not cleared to board</div>}
            <div className="text-[12.5px] text-muted">Prototype checks only. Guides, equipment and the go decision are separate.</div>
          </div>
          {!b.checked_in_at && <Button variant="primary" onClick={() => { const r = checkIn(id); if (r.ok) { toast('success', 'Group checked in', r.message); setBlocked(null) } else { setBlocked(r.message); toast('warning', 'Check-in blocked', r.message) } }}>Check in group</Button>}
        </div>
        {blocked && <div className="mt-2"><Callout tone="red" title="Check-in blocked">{blocked}</Callout></div>}
        {p.paymentCleared && !v.participantsReady && <p className="mt-2 text-[12.5px] text-muted">Payment is settled, but payment never overrides safety requirements. Resolve the participant issues first.</p>}
      </Section>

      <Section title="Participants" action={<Link to={`/readiness?departure=${b.departure_id}`} className="text-[12.5px] font-medium text-evergreen-ink hover:underline">Open readiness</Link>}>
        <ul className="divide-y divide-line">
          {v.participants.map((x) => (
            <li key={x.participant_id}><Link to={`/readiness?departure=${b.departure_id}&participant=${x.participant_id}`} className="flex items-center justify-between gap-2 py-2.5 hover:text-evergreen-ink">
              <span className="font-medium">{x.name}</span><ReadinessBadge status={x.status} /></Link></li>
          ))}
          {v.unnamedInBooking > 0 && <li className="flex items-center justify-between py-2.5 text-danger-ink"><span>{v.unnamedInBooking} unnamed place{v.unnamedInBooking > 1 ? 's' : ''}</span><Badge tone="red">Not ready</Badge></li>}
        </ul>
      </Section>

      <Section title="Booking details">
        <DefList items={[{ k: 'Organiser', v: b.organiser_name }, { k: 'Email', v: b.organiser_email }, { k: 'Places held', v: b.places_held }, { k: 'Booking status', v: b.booking_status }, { k: 'Checked in', v: b.checked_in_at ? fmtDateTime(b.checked_in_at) : 'No' }]} />
      </Section>
      {b.internal_note && (
        <Section title="Internal reservations note">
          <div className="flex gap-2 rounded-md border border-amber/45 bg-amber-soft px-3 py-2.5 text-[13px] text-amber-ink"><StickyNote className="mt-0.5 size-4 shrink-0" aria-hidden /><div>{b.internal_note}<div className="mt-1 flex items-center gap-1 text-[12px] opacity-80"><Lock className="size-3" aria-hidden />Never included in the lead guide manifest.</div></div></div>
        </Section>
      )}
    </>
  )
}

function Gate({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-center justify-between rounded-md border border-line px-3.5 py-2.5">
      <span className="flex items-center gap-2 font-medium">{ok ? <CheckCircle2 className="size-4 text-evergreen" aria-hidden /> : <CircleSlash className="size-4 text-amber" aria-hidden />}{label}</span>
      <span className={cx('text-[13px]', ok ? 'text-evergreen-ink' : 'text-amber-ink')}>{detail}</span>
    </li>
  )
}

function PaymentHistory({ bookingId }: { bookingId: string }) {
  const all = useApp((s) => s.app.paymentCorrections)
  const items = all.filter((c) => c.booking_id === bookingId).slice().reverse()
  if (items.length === 0) return null
  return (
    <Section title="Payment status history">
      <ol className="space-y-2" aria-label="Payment status history, newest first">
        {items.map((c) => (
          <li key={c.correction_id} data-testid="payment-history-item" className="flex gap-2.5 rounded-md border border-line px-3 py-2.5 text-[13px]">
            <History className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <div>
              <div className="font-medium">{deskHistoryLabel(c.previous_status)} <span className="text-muted">to</span> {deskHistoryLabel(c.new_status)}</div>
              <div className="text-[12.5px] text-muted">{c.kind === 'balance_payment_recorded' ? 'Balance payment recorded' : 'Corrected'} by {c.corrected_by_name} · {fmtDateTime(c.corrected_at)}</div>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  )
}
