interface Props { variant?: 'light' | 'dark'; compact?: boolean; className?: string }

/** variant="light": para fundos claros (azul petróleo). variant="dark": para fundos escuros (branco). */
export function Logo({ variant = 'dark', compact = false, className = '' }: Props) {
  const onDark = variant === 'dark';
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <img src={onDark ? '/images/logo-symbol.svg' : '/images/logo-symbol-dark.svg'} alt="" className={compact ? 'h-8 w-9' : 'h-10 w-11'} />
      {!compact && (
        <span className="flex items-stretch gap-3">
          <span className="w-px bg-cobre" aria-hidden="true" />
          <span className="flex flex-col leading-none">
            <span className={`font-display text-2xl font-extrabold tracking-wide ${onDark ? 'text-branco' : 'text-petroleo'}`}>PRAX</span>
            <span className="mt-1 font-display text-[0.62rem] font-bold uppercase tracking-[0.42em] text-cobre">Comodatos</span>
          </span>
        </span>
      )}
      <span className="sr-only">PRAX COMODATOS</span>
    </span>
  );
}
