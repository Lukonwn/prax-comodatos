import { useEffect, useState } from 'react';

/** Retorna o id da seção visível no centro da tela (para destacar o item ativo da navegação). */
export function useScrollSpy(ids: string[], enabled = true): string {
  const [active, setActive] = useState(ids[0] ?? '');
  const key = ids.join('|');
  useEffect(() => {
    if (!enabled || !('IntersectionObserver' in window)) return;
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: '-45% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}
