import { Timer } from 'lucide-react'
import { ms } from '@/domain/time'
import { useApp } from '@/store/store'

/** Shows time left until the review deadline on the SIMULATED clock. */
export function Countdown({ deadline, expiredLabel = 'Deadline passed' }: { deadline: string; expiredLabel?: string }) {
  const { now, running } = useApp((s) => s.app.clock)
  const left = Math.ceil((ms(deadline) - ms(now)) / 1000)
  if (left <= 0) return <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-danger-ink"><Timer className="size-3.5" aria-hidden />{expiredLabel}</span>
  const m = Math.floor(left / 60)
  const s = left % 60
  return (
    <span className="tnum inline-flex items-center gap-1 text-[12.5px] font-medium text-amber-ink" title={running ? 'Simulated clock is running' : 'Simulated clock is paused. Use Prototype Demo Controls to advance it'}>
      <Timer className="size-3.5" aria-hidden />{m}:{String(s).padStart(2, '0')} left{!running && <span className="font-normal text-muted"> · clock paused</span>}
    </span>
  )
}
