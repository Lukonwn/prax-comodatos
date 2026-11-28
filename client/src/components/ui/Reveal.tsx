import { ReactNode, useEffect, useRef, useState } from 'react';

/** Entrada suave ao rolar. Sem IntersectionObserver ou com prefers-reduced-motion, aparece direto. */
export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} style={delay ? { transitionDelay: `${delay}ms` } : undefined} className={`reveal ${seen ? 'is-visible' : ''} ${className}`}>{children}</div>;
}
