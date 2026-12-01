export function MountainMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7" fill="#34785B" />
      <path d="M4.5 24.5 12.3 10.8l4.6 7.6 3-4.5L27.5 24.5z" fill="#F5F5EF" />
      <path d="M12.3 10.8l2.1 3.5-2.1-1-2.1 1z" fill="#34785B" />
      <path d="M4.5 24.5h23" stroke="#142E26" strokeWidth="1.2" opacity=".35" />
    </svg>
  )
}

export function Wordmark({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <MountainMark size={compact ? 28 : 34} />
      <div className="leading-none">
        <div className={`font-display text-[17px] font-extrabold tracking-[0.04em] ${dark ? 'text-forest' : 'text-canvas'}`}>BRAT <span className="font-semibold opacity-70">Operations</span></div>
        {!compact && <div className={`mt-1 text-[11px] ${dark ? 'text-muted' : 'text-canvas/60'}`}>Blue Ridge Adventure Tours</div>}
      </div>
    </div>
  )
}
