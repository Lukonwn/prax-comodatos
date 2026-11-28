import { ReactNode, useEffect, useRef } from 'react';
import { Icon } from './Icon';

interface Props { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; hideClose?: boolean }

export function Modal({ open, onClose, title, children, wide, hideClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose muda a cada render do pai; guardar em ref evita reexecutar o efeito (que roubava o foco a cada tecla).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-petroleo/70 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={`flex max-h-[96dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-branco shadow-lift outline-none sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'}`}>
        {!hideClose && (
          <button type="button" onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3 z-10 rounded-full p-2 text-petroleo/70 hover:bg-petroleo/10">
            <Icon name="x" />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
