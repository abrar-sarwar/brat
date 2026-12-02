import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, FlaskConical, ListChecks, Pause, Play, RotateCcw, Wifi, WifiOff } from 'lucide-react'
import { useApp, useUi } from '@/store/store'
import { PERSONAS } from '@/domain/roles'
import type { Role } from '@/domain/types'
import * as E from '@/domain/engine'
import { Select, cx } from '../ui'
import { fmtTimeSec } from '@/domain/time'

const STEPS: { role: Role; to: string; text: string; ac: string }[] = [
  { role: 'staff', to: '/', text: 'Review the Operations Overview and open departure D-4471', ac: '' },
  { role: 'staff', to: '/readiness?departure=D-4471', text: 'Participant Readiness: see not-ready and unnamed places', ac: 'US1-AC4, AC6, AC7' },
  { role: 'staff', to: '/readiness?departure=D-4471&participant=P-0007', text: 'Open Luis Ortega (missing waiver) and request a review', ac: 'US1' },
  { role: 'staff', to: '/waiver-review?departure=D-4471', text: 'Waiver Review: submit an empty response, see the rejection', ac: 'US1-AC8' },
  { role: 'staff', to: '/waiver-review?departure=D-4471', text: 'Request a fresh review and submit a valid response', ac: 'US1-AC11' },
  { role: 'staff', to: '/readiness?departure=D-4471&participant=P-0008', text: 'Hana Kim (paper pending): advance +120 s for timeout, then late response', ac: 'US1-AC5, AC9, AC10' },
  { role: 'staff', to: '/reservations?departure=D-4471&booking=BRAT-251203', text: 'Booking with a balance: try check-in, record payment', ac: 'US13-AC2' },
  { role: 'staff', to: '/departures/D-4471?tab=manifest', text: 'Issue the updated manifest', ac: 'US10' },
  { role: 'guide', to: '/manifest?departure=D-4471', text: 'Jake: open the manifest on mobile, check no payment data, acknowledge', ac: 'US10-AC6' },
  { role: 'staff', to: '/departures/D-4471?tab=manifest', text: 'Issue another version (late change), then simulate an older-version ack', ac: 'US10-AC5' },
  { role: 'ops', to: '/monitoring?departure=D-4471', text: 'Advance +2 hours (past the 8:30 departure time). Maya sees the unacknowledged warning', ac: 'US10-AC4' },
  { role: 'guide', to: '/manifest?departure=D-4471', text: 'Jake acknowledges the latest version. Maya sees it update', ac: 'US10-AC5' },
]

export function DemoPanel() {
  const { demoOpen, setDemoOpen, toast } = useUi()
  const app = useApp((s) => s.app)
  const { reset, setRole, advance, setClockRunning, run, set } = useApp.getState()
  const nav = useNavigate()
  const loc = useLocation()
  const [target, setTarget] = useState('D-4471')
  const [tab, setTab] = useState<'controls' | 'scenario'>('controls')
  const [done, setDone] = useState<Record<number, boolean>>({})
  const upcoming = app.departures

  const ctl = 'flex h-8 items-center justify-center gap-1.5 rounded-md border border-canvas/20 bg-canvas/8 px-2.5 text-[12.5px] font-medium text-canvas hover:bg-canvas/16 disabled:opacity-40'
  const tell = (res: { ok: boolean; message: string }) => toast(res.ok ? 'info' : 'warning', res.message)

  return (
    <div className="fixed bottom-3 left-3 z-[55] lg:left-[260px]" data-testid="demo-panel">
      <AnimatePresence>
        {demoOpen && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.15 }}
            className="mb-2 w-[min(352px,calc(100vw-24px))] overflow-hidden rounded-lg border-2 border-dashed border-amber/70 bg-[#1b1b17] text-canvas shadow-pop" role="region" aria-label="Prototype Demo Controls">
            <div className="flex items-center justify-between border-b border-canvas/10 px-3.5 py-2.5">
              <div>
                <div className="flex items-center gap-2 font-display text-[13.5px] font-bold"><FlaskConical className="size-4 text-amber" aria-hidden />Prototype Demo Controls</div>
                <div className="text-[11.5px] text-canvas/55">Not a BRAT feature · exists only to demonstrate criteria</div>
              </div>
              <button type="button" aria-label="Collapse demo controls" onClick={() => setDemoOpen(false)} className="grid size-7 place-items-center rounded hover:bg-canvas/10"><ChevronDown className="size-4" /></button>
            </div>
            <div className="flex border-b border-canvas/10 text-[12.5px]" role="tablist">
              {(['controls', 'scenario'] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
                  className={cx('flex-1 py-2 font-medium', tab === t ? 'bg-canvas/10 text-canvas' : 'text-canvas/55 hover:text-canvas')}>{t === 'controls' ? 'Controls' : 'Guided scenario'}</button>
              ))}
            </div>
            <div className="scroll-thin max-h-[62vh] space-y-4 overflow-y-auto p-3.5">
              {tab === 'controls' ? (
                <>
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-canvas/50">Switch user role</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['staff', 'ops', 'guide'] as Role[]).map((r) => (
                        <button key={r} type="button" aria-pressed={app.role === r} onClick={() => setRole(r)}
                          className={cx('rounded-md border px-2 py-1.5 text-left text-[12px] leading-tight', app.role === r ? 'border-amber bg-amber/20' : 'border-canvas/20 bg-canvas/6 hover:bg-canvas/14')}>
                          <div className="font-semibold">{PERSONAS[r].name.split(' ')[0]}</div><div className="text-canvas/60">{PERSONAS[r].title.replace('Reservations ', 'Reserv. ')}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold uppercase tracking-wider text-canvas/50"><span>Simulation clock</span><span className="tnum font-normal normal-case text-canvas/70">{fmtTimeSec(app.clock.now)}</span></div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" className={ctl} onClick={() => { advance(120); toast('info', 'Clock advanced 120 seconds') }}>+120 seconds</button>
                      <button type="button" className={ctl} onClick={() => { advance(900); toast('info', 'Clock advanced 15 minutes') }}>+15 minutes</button>
                      <button type="button" className={cx(ctl, 'col-span-2')} onClick={() => { advance(7200); toast('info', 'Clock advanced 2 hours') }}>+2 hours</button>
                      <button type="button" className={cx(ctl, 'col-span-2')} onClick={() => setClockRunning(!app.clock.running)}>
                        {app.clock.running ? <><Pause className="size-3.5" />Pause clock</> : <><Play className="size-3.5" />Run clock live (1×)</>}
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-canvas/50">Waiver review</div>
                    <button type="button" aria-pressed={app.queueFailureArmed} className={cx(ctl, 'w-full', app.queueFailureArmed && '!border-amber !bg-amber/25')}
                      onClick={() => { set((s) => E.setQueueFailureArmed(s, !app.queueFailureArmed)); toast('info', app.queueFailureArmed ? 'Queue failure disarmed' : 'Next review request will fail to queue') }}>
                      {app.queueFailureArmed ? 'Queue failure ARMED · next request fails' : 'Simulate queue failure (next request)'}
                    </button>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-canvas/50">Guide phone connectivity · {app.connectivity}</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" className={ctl} disabled={app.connectivity === 'offline'} onClick={() => tell({ ok: true, message: run((s) => E.setConnectivity(s, 'offline')).message })}><WifiOff className="size-3.5" />Go offline</button>
                      <button type="button" className={ctl} disabled={app.connectivity === 'online'} onClick={() => tell({ ok: true, message: run((s) => E.setConnectivity(s, 'online')).message })}><Wifi className="size-3.5" />Restore</button>
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-canvas/50">Manifest and departure events</div>
                    <Select aria-label="Target departure" value={target} onChange={(e) => setTarget(e.target.value)} className="mb-1.5 !h-8 !border-canvas/20 !bg-canvas/10 !text-[12.5px] !text-canvas">
                      {upcoming.map((d) => <option key={d.departure_id} value={d.departure_id} className="text-ink">{d.departure_id} · {d.activity_name}{app.departureEvents.some((e) => e.departure_id === d.departure_id) ? ' (left)' : ''}</option>)}
                    </Select>
                    <div className="grid gap-1.5">
                      <button type="button" className={ctl} onClick={() => tell(run((s) => E.simulateLateChange(s, target)))}>Issue next version (adds a late change)</button>
                      <button type="button" className={ctl} onClick={() => tell(run((s) => E.simulateOlderAck(s, target)))}>Simulate acknowledgement of older version</button>
                      <button type="button" className={ctl} onClick={() => tell(run((s) => E.simulateDeparture(s, target)))}>Simulate departure event</button>
                    </div>
                  </div>
                  <button type="button" className={cx(ctl, 'w-full !border-danger/60 !text-[#f0b3b3]')}
                    onClick={() => { reset(); setDone({}); toast('success', 'Demonstration data reset', 'Fixtures restored. Clock set to 6:30 AM, July 12, 2026.') }}>
                    <RotateCcw className="size-3.5" />Reset demonstration data
                  </button>
                </>
              ) : (
                <ol className="space-y-1.5">
                  {STEPS.map((st, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-md bg-canvas/6 p-2">
                      <input type="checkbox" aria-label={`Step ${i + 1} done`} checked={!!done[i]} onChange={(e) => setDone({ ...done, [i]: e.target.checked })} className="mt-1 accent-[#34785b]" />
                      <div className="min-w-0 flex-1 text-[12.5px] leading-snug">
                        <div className={cx(done[i] && 'text-canvas/45 line-through')}>{i + 1}. {st.text}</div>
                        <div className="mt-0.5 text-[11.5px] text-canvas/50">{PERSONAS[st.role].name}{st.ac && ` · ${st.ac}`}</div>
                      </div>
                      <button type="button" className="rounded border border-canvas/25 px-2 py-0.5 text-[11.5px] hover:bg-canvas/15" onClick={() => { setRole(st.role); nav(st.to); setDemoOpen(false) }}>Go</button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" onClick={() => setDemoOpen(!demoOpen)} aria-expanded={demoOpen}
        className="flex h-10 items-center gap-2 rounded-full border-2 border-dashed border-amber/70 bg-[#1b1b17] px-3.5 text-[12.5px] font-semibold text-canvas shadow-pop hover:bg-black">
        <ListChecks className="size-4 text-amber" aria-hidden />Prototype Demo Controls
        <span className="rounded bg-amber/25 px-1.5 text-[10.5px] font-bold uppercase tracking-wide text-amber">{PERSONAS[app.role].name.split(' ')[0]}</span>
      </button>
      <span className="sr-only">{loc.pathname}</span>
    </div>
  )
}
