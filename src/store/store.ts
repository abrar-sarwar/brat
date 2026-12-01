import { create } from 'zustand'
import type { AppState, PaymentStatus, Role } from '@/domain/types'
import { createInitialState, STATE_SCHEMA } from '@/domain/fixtures'
import * as E from '@/domain/engine'
import type { Out, ParticipantPatch, ReviewPayload } from '@/domain/engine'

const KEY = 'brat-prototype-state'

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.schema === STATE_SCHEMA) return s
    }
  } catch { /* fall through to fixtures */ }
  return createInitialState()
}

interface Store {
  app: AppState
  run: <R>(f: (s: AppState) => Out<R>) => R
  set: (f: (s: AppState) => AppState) => void
  reset: () => void
  setRole: (r: Role) => void
  advance: (seconds: number) => void
  setClockRunning: (r: boolean) => void
  requestReview: (pid: string) => E.RequestResult
  recordPaper: (pid: string) => E.RequestResult
  respond: (payload: ReviewPayload, target?: string) => E.ResponseResult
  correct: (pid: string, patch: ParticipantPatch) => E.CorrectResult
  addParticipant: (bookingId: string, name: string, dob?: string | null) => { ok: boolean; message: string; participant_id?: string }
  recordPayment: (bookingId: string) => { ok: boolean; message: string }
  correctPayment: (bookingId: string, status: PaymentStatus) => { ok: boolean; message: string }
  checkIn: (bookingId: string) => { ok: boolean; message: string }
  issueManifest: (depId: string) => { ok: boolean; version?: number; message: string }
  acknowledge: (depId: string, version: number) => { ok: boolean; queued: boolean; message: string }
}

export const useApp = create<Store>((set, get) => {
  const run = <R,>(f: (s: AppState) => Out<R>): R => {
    const { state, result } = f(get().app)
    set({ app: state })
    return result
  }
  return {
    app: load(),
    run,
    set: (f) => set({ app: f(get().app) }),
    reset: () => set({ app: createInitialState() }),
    setRole: (r) => set({ app: E.setRole(get().app, r) }),
    advance: (sec) => set({ app: E.advanceClock(get().app, sec) }),
    setClockRunning: (r) => set({ app: E.setClockRunning(get().app, r) }),
    requestReview: (pid) => run((s) => E.requestReview(s, pid)),
    recordPaper: (pid) => run((s) => E.recordPaperWaiver(s, pid)),
    respond: (payload, target) => run((s) => E.submitReviewResponse(s, payload, target)),
    correct: (pid, patch) => run((s) => E.correctParticipant(s, pid, patch)),
    addParticipant: (b, n, d) => run((s) => E.addParticipant(s, b, n, d)),
    recordPayment: (b) => run((s) => E.recordBalancePayment(s, b)),
    correctPayment: (b, st) => run((s) => E.correctPaymentStatus(s, b, st)),
    checkIn: (b) => run((s) => E.checkInBooking(s, b)),
    issueManifest: (d) => run((s) => E.issueManifest(s, d)),
    acknowledge: (d, v) => run((s) => E.acknowledgeManifest(s, d, v)),
  }
})

// LocalStorage persistence (prototype only). The loaded/initial state is written once so it is always inspectable.
try { localStorage.setItem(KEY, JSON.stringify(useApp.getState().app)) } catch { /* ignore */ }
useApp.subscribe((st, prev) => {
  if (st.app !== prev.app) {
    try { localStorage.setItem(KEY, JSON.stringify(st.app)) } catch { /* quota: ignore */ }
  }
})

// ---- ephemeral UI state (toasts, demo panel) — not business data ----
export interface Toast { id: number; tone: 'success' | 'error' | 'info' | 'warning'; title: string; message?: string }
interface UiStore {
  toasts: Toast[]
  toast: (tone: Toast['tone'], title: string, message?: string) => void
  dismiss: (id: number) => void
  demoOpen: boolean
  setDemoOpen: (o: boolean) => void
  mobileNav: boolean
  setMobileNav: (o: boolean) => void
  notifOpen: boolean
  setNotifOpen: (o: boolean) => void
}
let tid = 0
export const useUi = create<UiStore>((set, get) => ({
  toasts: [],
  toast: (tone, title, message) => {
    const id = ++tid
    set({ toasts: [...get().toasts.slice(-3), { id, tone, title, message }] })
    setTimeout(() => get().dismiss(id), tone === 'error' ? 8000 : 5000)
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  demoOpen: false,
  setDemoOpen: (o) => set({ demoOpen: o }),
  mobileNav: false,
  setMobileNav: (o) => set({ mobileNav: o }),
  notifOpen: false,
  setNotifOpen: (o) => set({ notifOpen: o }),
}))
