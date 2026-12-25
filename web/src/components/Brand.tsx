import clsx from 'clsx';

export function BrandMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id="zudo-chrome" x1="8" y1="6" x2="42" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#c8cbd8" />
          <stop offset="62%" stopColor="#8f93a5" />
          <stop offset="100%" stopColor="#f6f7fb" />
        </linearGradient>
        <linearGradient id="zudo-violet" x1="10" y1="12" x2="40" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#d946ef" />
        </linearGradient>
        <radialGradient id="zudo-bloom" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="23" fill="url(#zudo-bloom)" />
      <path
        d="M14.5 15.5H34L15 32.5h19"
        stroke="url(#zudo-chrome)"
        strokeWidth="5.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path d="M34 15.5 15 32.5" stroke="url(#zudo-violet)" strokeWidth="1.6" strokeOpacity="0.75" />
      <circle cx="34.5" cy="14" r="1.9" fill="#f5f3ff" />
    </svg>
  );
}

export function BrandWord({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={clsx('flex items-baseline gap-2 select-none', className)}>
      <span className="font-display text-[1.05rem] font-semibold leading-none tracking-[0.3em] chrome-text">ZUDO</span>
      {!compact && <span className="text-[0.55rem] font-medium uppercase leading-none tracking-hud text-silver-500">music</span>}
    </div>
  );
}

export function BrandLockup({ className }: { className?: string }) {
  return (
    <div className={clsx('flex items-center gap-2.5', className)}>
      <BrandMark size={30} />
      <BrandWord />
    </div>
  );
}
