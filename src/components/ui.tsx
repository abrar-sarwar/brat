import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { ChevronRight, X } from 'lucide-react'

export const cx = clsx

// ------------------------------------------------------------------ Button
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber'
const btnBase = 'inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:opacity-45 disabled:cursor-not-allowed select-none'
const btnVariants: Record<BtnVariant, string> = {
  primary: 'bg-forest text-canvas hover:bg-forest-2 active:bg-black',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-sand',
  ghost: 'text-muted hover:text-ink hover:bg-sand',
  danger: 'bg-surface text-danger-ink border border-danger/40 hover:bg-danger-soft',
  amber: 'bg-amber-soft text-amber-ink border border-amber/50 hover:bg-amber/20',
}
const btnSizes = { sm: 'h-8 px-3 text-[13px]', md: 'h-9 px-3.5 text-[13.5px]', lg: 'h-11 px-5 text-[15px]' }

export function Button({ variant = 'secondary', size = 'md', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: keyof typeof btnSizes }) {
  return <button type="button" className={cx(btnBase, btnVariants[variant], btnSizes[size], className)} {...p} />
}
export function LinkButton({ to, variant = 'secondary', size = 'md', className, children }: { to: string; variant?: BtnVariant; size?: keyof typeof btnSizes; className?: string; children: ReactNode }) {
  return <Link to={to} className={cx(btnBase, btnVariants[variant], btnSizes[size], className)}>{children}</Link>
}

// ------------------------------------------------------------------ Badge
export type Tone = 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'forest'
const tones: Record<Tone, string> = {
  neutral: 'bg-sand text-muted border-line',
  green: 'bg-evergreen-soft text-evergreen-ink border-evergreen/25',
  amber: 'bg-amber-soft text-amber-ink border-amber/45',
  red: 'bg-danger-soft text-danger-ink border-danger/30',
  blue: 'bg-info-soft text-info-ink border-info/30',
  forest: 'bg-forest text-canvas border-forest',
}
const dots: Record<Tone, string> = { neutral: 'bg-muted/60', green: 'bg-evergreen', amber: 'bg-amber', red: 'bg-danger', blue: 'bg-info', forest: 'bg-canvas' }

export function Badge({ tone = 'neutral', children, dot = true, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[12px] font-medium leading-5 whitespace-nowrap', tones[tone], className)}>
      {dot && <span className={cx('size-1.5 rounded-full', dots[tone])} aria-hidden />}
      {children}
    </span>
  )
}

// ------------------------------------------------------------------ Layout bits
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('rounded-lg border border-line bg-surface shadow-card', className)} {...rest}>{children}</div>
}
export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-[12px] font-medium uppercase tracking-[0.08em] text-evergreen-ink">{eyebrow}</div>}
        <h1 className="font-display text-[26px] font-bold leading-tight text-ink sm:text-[30px]">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-[14px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-[13px] text-muted">
      {items.map((it, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1">
          {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-line-strong" aria-hidden />}
          {it.to ? <Link to={it.to} className="truncate hover:text-ink">{it.label}</Link> : <span aria-current="page" className="truncate font-medium text-ink">{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function Stat({ label, value, hint, tone = 'neutral', to }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'neutral' | 'red' | 'amber' | 'green' | 'blue'; to?: string }) {
  const bar = { neutral: 'bg-line-strong', red: 'bg-danger', amber: 'bg-amber', green: 'bg-evergreen', blue: 'bg-info' }[tone]
  const inner = (
    <>
      <div className={cx('absolute inset-x-0 top-0 h-0.5', bar)} />
      <div className="text-[12.5px] font-medium text-muted">{label}</div>
      <div className="tnum mt-1 font-display text-[30px] font-bold leading-none text-ink">{value}</div>
      {hint && <div className="mt-2 text-[12.5px] text-muted">{hint}</div>}
    </>
  )
  const cls = 'relative block overflow-hidden rounded-lg border border-line bg-surface p-4 shadow-card'
  return to ? <Link to={to} className={cx(cls, 'transition-colors hover:border-line-strong')}>{inner}</Link> : <div className={cls}>{inner}</div>
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid size-11 place-items-center rounded-full bg-sand text-muted">{icon}</div>}
      <h3 className="font-display text-[15px] font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-[13.5px] text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Callout({ tone = 'blue', title, children, icon }: { tone?: 'blue' | 'amber' | 'red' | 'green'; title?: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  const c = {
    blue: 'border-info/30 bg-info-soft text-info-ink', amber: 'border-amber/50 bg-amber-soft text-amber-ink',
    red: 'border-danger/30 bg-danger-soft text-danger-ink', green: 'border-evergreen/25 bg-evergreen-soft text-evergreen-ink',
  }[tone]
  return (
    <div role={tone === 'red' ? 'alert' : 'status'} className={cx('flex gap-2.5 rounded-md border px-3.5 py-2.5 text-[13.5px]', c)}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">{title && <div className="font-semibold">{title}</div>}{children && <div className={cx(title && 'mt-0.5', 'opacity-95')}>{children}</div>}</div>
    </div>
  )
}

// ------------------------------------------------------------------ Segmented bar
export interface Seg { key: string; label: string; value: number; className: string }
export function SegmentedBar({ segments, height = 'h-2.5' }: { segments: Seg[]; height?: string }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  return (
    <div className={cx('flex w-full gap-0.5 overflow-hidden rounded-full bg-sand', height)} role="img"
      aria-label={segments.map((s) => `${s.value} ${s.label}`).join(', ')}>
      {segments.filter((s) => s.value > 0).map((s) => (
        <motion.div key={s.key} layout className={cx('h-full first:rounded-l-full last:rounded-r-full', s.className)} style={{ width: `${(s.value / total) * 100}%` }}
          initial={false} animate={{ width: `${(s.value / total) * 100}%` }} transition={{ duration: 0.4, ease: 'easeOut' }} />
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ Form controls
const inputCls = 'w-full rounded-md border border-line-strong bg-surface px-3 text-[14px] text-ink placeholder:text-muted/70 focus:border-evergreen disabled:bg-sand disabled:text-muted'
export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-[12.5px] font-medium text-ink">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1 text-[12.5px] text-danger-ink">{error}</p> : hint ? <p className="mt-1 text-[12.5px] text-muted">{hint}</p> : null}
    </div>
  )
}
export function Input({ className, invalid, ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cx(inputCls, 'h-9', invalid && 'border-danger', className)} aria-invalid={invalid || undefined} {...p} />
}
export function Select({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(inputCls, 'h-9 pr-8', className)} {...p} />
}
export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputCls, 'py-2', className)} {...p} />
}

// ------------------------------------------------------------------ Tabs (controlled)
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="scroll-thin flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.id} role="tab" type="button" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cx('relative -mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13.5px] font-medium transition-colors',
            value === t.id ? 'border-forest text-ink' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}{t.count !== undefined && <span className="tnum ml-1.5 rounded-full bg-sand px-1.5 py-0.5 text-[11.5px] text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// ------------------------------------------------------------------ Drawer
export function Drawer({ open, onClose, title, subtitle, children, footer, width = 'max-w-[520px]' }: {
  open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    document.addEventListener('keydown', onKey)
    const t = setTimeout(() => ref.current?.focus(), 30)
    return () => { document.removeEventListener('keydown', onKey); clearTimeout(t); prev?.focus?.() }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40">
          <motion.div className="absolute inset-0 bg-forest/35" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} aria-hidden />
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
            className={cx('absolute inset-y-0 right-0 flex w-full flex-col bg-surface shadow-pop outline-none', width)}
            initial={{ x: 48, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 48, opacity: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="truncate font-display text-[19px] font-bold">{title}</h2>
                {subtitle && <div className="mt-0.5 text-[13px] text-muted">{subtitle}</div>}
              </div>
              <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close panel" className="-mr-2 shrink-0 !px-2"><X className="size-4" /></Button>
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="border-t border-line bg-canvas/60 px-5 py-3">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function DefList({ items }: { items: { k: string; v: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-[minmax(110px,38%)_1fr] gap-x-4 gap-y-2.5 text-[13.5px]">
      {items.map((it) => (
        <div key={it.k} className="contents"><dt className="text-muted">{it.k}</dt><dd className="min-w-0 break-words text-ink">{it.v}</dd></div>
      ))}
    </dl>
  )
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="border-b border-line px-5 py-4 last:border-b-0">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.07em] text-muted">{title}</h3>{action}
      </div>
      {children}
    </section>
  )
}
