/** Demo times are stored as ISO strings with Z and rendered in UTC so the fixtures read as BRAT local time. */
export const REVIEW_DEADLINE_SECONDS = 120 // A2 — proposed, not stakeholder-confirmed
export const MANIFEST_ACK_MINUTES = 15 // A3 — proposed, not stakeholder-confirmed

export const ms = (iso: string) => Date.parse(iso)
export const addSeconds = (iso: string, s: number) => new Date(ms(iso) + s * 1000).toISOString()
export const addMinutes = (iso: string, m: number) => addSeconds(iso, m * 60)

const tz = { timeZone: 'UTC' } as const
export const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...tz }) : '—'
export const fmtTimeSec = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', ...tz }) : '—'
export const fmtDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', ...tz }) : '—'
export const fmtDateShort = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...tz }) : '—'
export const fmtDateTime = (iso: string | null | undefined) =>
  iso ? `${fmtDateShort(iso)}, ${fmtTime(iso)}` : '—'

export function fmtElapsed(fromIso: string, toIso: string): string {
  const s = Math.max(0, Math.floor((ms(toIso) - ms(fromIso)) / 1000))
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}h ${m % 60}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}

/** Age in whole years on the given date (YYYY-MM-DD or ISO). */
export function ageOn(dob: string, onIso: string): number {
  const d = new Date(dob + 'T00:00:00Z')
  const o = new Date(onIso)
  let age = o.getUTCFullYear() - d.getUTCFullYear()
  const m = o.getUTCMonth() - d.getUTCMonth()
  if (m < 0 || (m === 0 && o.getUTCDate() < d.getUTCDate())) age--
  return age
}
