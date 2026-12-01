import type { Role } from './types'

export const PERSONAS: Record<Role, { name: string; title: string; staffId: string; initials: string; home: string; blurb: string }> = {
  staff: { name: 'Keisha Williams', title: 'Reservations Staff', staffId: 'S-001', initials: 'KW', home: '/', blurb: 'Reviews participant information, waivers and payments at check-in.' },
  ops: { name: 'Maya Chen', title: 'Operations Manager', staffId: 'S-002', initials: 'MC', home: '/', blurb: 'Monitors departure readiness and manifest acknowledgement.' },
  guide: { name: 'Jake Morrison', title: 'Lead Guide', staffId: 'S-003', initials: 'JM', home: '/manifest', blurb: 'Receives and acknowledges the current manifest.' },
}

export interface NavItem { to: string; label: string; icon: string; end?: boolean }

export const NAV: Record<Role, NavItem[]> = {
  staff: [
    { to: '/', label: 'Operations Overview', icon: 'gauge', end: true },
    { to: '/departures', label: 'Departures', icon: 'route' },
    { to: '/readiness', label: 'Participant Readiness', icon: 'users' },
    { to: '/waiver-review', label: 'Waiver Review', icon: 'file-check' },
    { to: '/reservations', label: 'Reservations & Check-in', icon: 'ticket' },
  ],
  ops: [
    { to: '/', label: 'Operations Overview', icon: 'gauge', end: true },
    { to: '/departures', label: 'Departures', icon: 'route' },
    { to: '/readiness', label: 'Participant Readiness', icon: 'users' },
    { to: '/monitoring', label: 'Manifest Monitoring', icon: 'radar' },
  ],
  guide: [{ to: '/manifest', label: 'Participant Manifest', icon: 'clipboard-list' }],
}

/** Route access per role. The Lead Guide never reaches reservations/payment screens. */
export function canAccess(role: Role, path: string): boolean {
  const base = '/' + (path.split('/')[1] ?? '')
  if (role === 'guide') return base === '/manifest'
  if (role === 'ops') return ['/', '/departures', '/readiness', '/monitoring'].includes(base)
  return ['/', '/departures', '/readiness', '/waiver-review', '/reservations'].includes(base)
}
