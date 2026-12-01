import { useEffect, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCircle2, ClipboardList, FileCheck2, Gauge, Menu, Radar, Route, Ticket, Users, X, AlertTriangle, Info, XCircle, type LucideIcon } from 'lucide-react'
import { NAV, PERSONAS, canAccess } from '@/domain/roles'
import { useApp, useUi } from '@/store/store'
import { Wordmark } from '../Logo'
import { Breadcrumbs, cx } from '../ui'
import { fmtDate, fmtTime } from '@/domain/time'
import { advanceClock } from '@/domain/engine'
import { DemoPanel } from './DemoPanel'

const ICONS: Record<string, LucideIcon> = {
  gauge: Gauge, route: Route, users: Users, 'file-check': FileCheck2, ticket: Ticket, radar: Radar, 'clipboard-list': ClipboardList,
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const role = useApp((s) => s.app.role)
  const p = PERSONAS[role]
  return (
    <div className="topo flex h-full w-[248px] flex-col bg-forest text-canvas">
      <div className="px-5 pb-5 pt-6"><Wordmark /></div>
      <nav aria-label="Main" className="flex-1 space-y-0.5 px-3">
        {NAV[role].map((n) => {
          const Icon = ICONS[n.icon]
          return (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate}
              className={({ isActive }) => cx('flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors',
                isActive ? 'bg-canvas/12 text-canvas shadow-[inset_2px_0_0_#6fb797]' : 'text-canvas/70 hover:bg-canvas/8 hover:text-canvas')}>
              <Icon className="size-4 shrink-0" aria-hidden />{n.label}
            </NavLink>
          )
        })}
      </nav>
      <div className="m-3 rounded-lg border border-canvas/10 bg-canvas/6 p-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-full bg-evergreen text-[12px] font-bold">{p.initials}</div>
          <div className="min-w-0 leading-tight">
            <div className="truncate text-[13px] font-semibold">{p.name}</div>
            <div className="truncate text-[12px] text-canvas/60">{p.title}</div>
          </div>
        </div>
      </div>
      <div className="px-5 pb-4 text-[11px] leading-snug text-canvas/45">Academic prototype · CIS 3300 · Team 04<br />Demonstration data only</div>
    </div>
  )
}

const TITLES: Record<string, string> = {
  '': 'Operations Overview', departures: 'Departures', readiness: 'Participant Readiness', 'waiver-review': 'Waiver Review',
  reservations: 'Reservations & Check-in', manifest: 'Participant Manifest', monitoring: 'Manifest Monitoring',
}

function crumbs(path: string) {
  const [, first = '', second] = path.split('/')
  const items: { label: string; to?: string }[] = [{ label: 'BRAT', to: '/' }]
  if (first === 'departures' && second) { items.push({ label: 'Departures', to: '/departures' }, { label: second }); return items }
  items.push({ label: TITLES[first] ?? 'Not found' })
  return items
}

function NotificationBell() {
  const role = useApp((s) => s.app.role)
  const notifs = useApp((s) => s.app.notifications).filter((n) => n.audience === role)
  const set = useApp((s) => s.set)
  const { notifOpen, setNotifOpen } = useUi()
  const nav = useNavigate()
  const unread = notifs.filter((n) => !n.read).length
  const target = (n: (typeof notifs)[number]) => {
    if (role === 'ops') return `/monitoring?departure=${n.departure_id ?? ''}`
    if (n.participant_id) return `/readiness?departure=${n.departure_id}&participant=${n.participant_id}`
    return `/readiness?departure=${n.departure_id ?? ''}`
  }
  return (
    <div className="relative">
      <button type="button" aria-label={`Notifications, ${unread} unread`} aria-expanded={notifOpen}
        onClick={() => { setNotifOpen(!notifOpen) }}
        className="relative grid size-9 place-items-center rounded-md text-muted hover:bg-sand hover:text-ink">
        <Bell className="size-[18px]" aria-hidden />
        {unread > 0 && <span className="tnum absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {notifOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} aria-hidden />
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.12 }}
              className="absolute right-0 z-40 mt-2 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-lg border border-line bg-surface shadow-pop" role="dialog" aria-label="Notifications">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <div className="font-display text-[14px] font-semibold">Notifications</div>
                <button type="button" className="text-[12.5px] text-evergreen-ink hover:underline disabled:opacity-40" disabled={!unread}
                  onClick={() => set((s) => ({ ...s, notifications: s.notifications.map((n) => (n.audience === role ? { ...n, read: true } : n)) }))}>Mark all read</button>
              </div>
              <div className="scroll-thin max-h-[60vh] overflow-y-auto">
                {notifs.length === 0 && <div className="px-4 py-8 text-center text-[13px] text-muted">No in-app notifications for this role yet. (Prototype notifications are in-app only; no SMS, email or push is assumed.)</div>}
                {notifs.map((n) => (
                  <button key={n.id} type="button" onClick={() => { setNotifOpen(false); set((s) => ({ ...s, notifications: s.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)) })); if (role !== 'guide') nav(target(n)) }}
                    className="flex w-full gap-2.5 border-b border-line px-4 py-3 text-left last:border-0 hover:bg-canvas">
                    <span className={cx('mt-1 size-2 shrink-0 rounded-full', n.read ? 'bg-line-strong' : n.kind.includes('acknowledged') && !n.kind.includes('un') ? 'bg-evergreen' : 'bg-danger')} aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-snug text-ink">{n.text}</span>
                      <span className="mt-0.5 block text-[12px] text-muted">{fmtDate(n.at)} · {fmtTime(n.at)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function TopBar() {
  const loc = useLocation()
  const clock = useApp((s) => s.app.clock)
  const role = useApp((s) => s.app.role)
  const { setMobileNav } = useUi()
  const p = PERSONAS[role]
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/90 px-3 backdrop-blur sm:px-6">
      <button type="button" aria-label="Open navigation" className="grid size-9 place-items-center rounded-md text-muted hover:bg-sand lg:hidden" onClick={() => setMobileNav(true)}>
        <Menu className="size-5" aria-hidden />
      </button>
      <div className="hidden min-w-0 flex-1 sm:block"><Breadcrumbs items={crumbs(loc.pathname)} /></div>
      <div className="flex-1 sm:hidden"><span className="font-display text-[15px] font-bold">BRAT</span></div>
      <div className="flex items-center gap-1.5 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1 text-[12.5px] md:flex" title="Simulated demonstration clock">
          <span className={cx('size-1.5 rounded-full', clock.running ? 'bg-evergreen' : 'bg-amber')} aria-hidden />
          <span className="tnum text-ink">{fmtDate(clock.now)} · {fmtTime(clock.now)}</span>
          <span className="text-muted">{clock.running ? 'live' : 'paused'}</span>
        </div>
        <NotificationBell />
        <div className="hidden items-center gap-2 border-l border-line pl-3 sm:flex">
          <div className="grid size-8 place-items-center rounded-full bg-forest text-[11.5px] font-bold text-canvas">{p.initials}</div>
          <div className="hidden leading-tight xl:block"><div className="text-[13px] font-medium">{p.name}</div><div className="text-[12px] text-muted">{p.title}</div></div>
        </div>
      </div>
    </header>
  )
}

export function Toaster() {
  const { toasts, dismiss } = useUi()
  const cfg = { success: { Icon: CheckCircle2, c: 'text-evergreen' }, error: { Icon: XCircle, c: 'text-danger' }, warning: { Icon: AlertTriangle, c: 'text-amber' }, info: { Icon: Info, c: 'text-info' } }
  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-20 z-[60] flex flex-col items-end gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => {
          const { Icon, c } = cfg[t.tone]
          return (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.18 }}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex w-full max-w-[400px] gap-3 rounded-lg border border-line bg-surface p-3.5 shadow-pop">
              <Icon className={cx('mt-0.5 size-[18px] shrink-0', c)} aria-hidden />
              <div className="min-w-0 flex-1"><div className="text-[13.5px] font-semibold">{t.title}</div>{t.message && <div className="mt-0.5 text-[13px] text-muted">{t.message}</div>}</div>
              <button type="button" aria-label="Dismiss" className="-mr-1 -mt-1 grid size-7 shrink-0 place-items-center rounded text-muted hover:bg-sand" onClick={() => dismiss(t.id)}><X className="size-3.5" /></button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

export function Shell({ children }: { children?: ReactNode }) {
  const role = useApp((s) => s.app.role)
  const running = useApp((s) => s.app.clock.running)
  const loc = useLocation()
  const nav = useNavigate()
  const { mobileNav, setMobileNav } = useUi()

  // simulated clock: advances 1 simulated second per real second only while "live" is on
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => useApp.setState((st) => ({ app: advanceClock(st.app, 1) })), 1000)
    return () => clearInterval(t)
  }, [running])

  // role-based route guard: a role can only reach its own screens
  useEffect(() => {
    if (!canAccess(role, loc.pathname)) nav(PERSONAS[role].home, { replace: true })
  }, [role, loc.pathname, nav])
  useEffect(() => { setMobileNav(false); window.scrollTo(0, 0) }, [loc.pathname, setMobileNav])

  return (
    <div className="flex h-full">
      <aside className="fixed inset-y-0 left-0 z-30 hidden lg:block"><Sidebar /></aside>
      <AnimatePresence>
        {mobileNav && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-forest/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileNav(false)} />
            <motion.div className="absolute inset-y-0 left-0" initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
              <Sidebar onNavigate={() => setMobileNav(false)} />
              <button type="button" aria-label="Close navigation" className="absolute right-[-44px] top-3 grid size-9 place-items-center rounded-full bg-surface" onClick={() => setMobileNav(false)}><X className="size-4" /></button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[248px]">
        <TopBar />
        <main id="main" className="mx-auto w-full max-w-[1320px] flex-1 px-3 pb-24 pt-5 sm:px-6 sm:pt-7">
          {children ?? <Outlet />}
        </main>
      </div>
      <DemoPanel />
      <Toaster />
    </div>
  )
}

export { Link }
