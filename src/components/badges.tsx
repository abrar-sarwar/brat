import { CheckCircle2, CircleDashed, AlertTriangle, XCircle, Clock3, Minus } from 'lucide-react'
import { Badge, type Tone } from './ui'
import type { CheckState, ReadinessStatus } from '@/domain/types'
import { ACK_LABEL, type AckState } from '@/domain/manifest'
import { DISPLAY_LABEL, type CheckinDisplay } from '@/domain/payments'

export const READINESS_LABEL: Record<ReadinessStatus, string> = { ready: 'Ready', pending: 'Pending review', not_ready: 'Not ready' }
const READINESS_TONE: Record<ReadinessStatus, Tone> = { ready: 'green', pending: 'amber', not_ready: 'red' }

export function ReadinessBadge({ status }: { status: ReadinessStatus }) {
  return <Badge tone={READINESS_TONE[status]}>{READINESS_LABEL[status]}</Badge>
}

/** Compact inline check state: icon + label, never colour alone. */
export function CheckCell({ state, label }: { state: CheckState; label: string }) {
  const cfg = {
    ok: { Icon: CheckCircle2, cls: 'text-evergreen-ink' },
    pending: { Icon: Clock3, cls: 'text-amber-ink' },
    problem: { Icon: XCircle, cls: 'text-danger-ink' },
    na: { Icon: Minus, cls: 'text-muted' },
  }[state]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] ${cfg.cls}`}>
      <cfg.Icon className="size-3.5 shrink-0" aria-hidden />
      <span>{label}</span>
    </span>
  )
}

export function PaymentBadge({ display }: { display: CheckinDisplay }) {
  const tone: Record<CheckinDisplay, Tone> = { paid_in_full: 'green', balance_owed: 'amber', invoiced: 'blue', unknown: 'red' }
  return <Badge tone={tone[display]}>{DISPLAY_LABEL[display]}</Badge>
}

export function AckBadge({ state, version }: { state: AckState; version?: number | null }) {
  const tone: Record<AckState, Tone> = { none_issued: 'neutral', awaiting: 'amber', acknowledged: 'green', not_acknowledged: 'red', older_acknowledged: 'amber' }
  return <Badge tone={tone[state]}>{ACK_LABEL[state]}{version && state !== 'none_issued' ? ` · v${version}` : ''}</Badge>
}

export function StatusIcon({ status }: { status: ReadinessStatus }) {
  if (status === 'ready') return <CheckCircle2 className="size-4 text-evergreen" aria-hidden />
  if (status === 'pending') return <CircleDashed className="size-4 text-amber" aria-hidden />
  return <AlertTriangle className="size-4 text-danger" aria-hidden />
}
