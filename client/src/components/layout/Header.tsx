import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Logo } from '../Logo';
import { Icon } from '../Icon';
import { NAV } from './nav';

interface Props { active: string; onRequest: () => void; whatsappUrl: string | null }

export function Header({ active, onRequest, whatsappUrl }: Props) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('keydown', onKey);
    panel.current?.querySelector<HTMLElement>('a,button')?.focus();
    return () => { document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
  }, [menu]);

  const close = () => setMenu(false);

  const drawer = (
      <div className={`fixed inset-0 z-50 overflow-hidden lg:hidden ${menu ? 'visible' : 'pointer-events-none invisible transition-[visibility] delay-300'}`} aria-hidden={!menu}>
        <div className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${menu ? 'opacity-100' : 'opacity-0'}`} onClick={close} />
        <nav ref={panel} id="mobile-menu" aria-label="Menu" inert={!menu}
          className={`absolute inset-y-0 right-0 flex w-[84%] max-w-sm flex-col bg-petroleo shadow-2xl transition-transform duration-300 ease-out ${menu ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="flex h-[3.75rem] items-center justify-between border-b border-white/10 px-5">
            <span className="eyebrow">Menu</span>
            <button type="button" onClick={close} aria-label="Fechar menu" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white/10" data-testid="menu-close"><Icon name="x" size={24} /></button>
          </div>
          <ul className="flex-1 overflow-y-auto px-3 py-4">
            {NAV.map((n, i) => (
              <li key={n.id}>
                <Link to={n.href} onClick={close} className={`flex items-center gap-4 rounded-xl px-3 py-3.5 text-lg font-bold transition active:bg-white/10 ${active === n.id ? 'bg-white/[0.06] text-cobre' : 'text-branco'}`}>
                  <span className="w-6 font-display text-sm text-cobre/80">{String(i + 1).padStart(2, '0')}</span>{n.label}
                </Link>
              </li>
            ))}
            <li><Link to="/acompanhar" onClick={close} className="mt-1 flex items-center gap-4 rounded-xl px-3 py-3.5 text-base font-semibold text-branco/75 active:bg-white/10"><Icon name="search" size={18} className="ml-1 w-6" />Acompanhar solicitação</Link></li>
          </ul>
          <div className="space-y-3 border-t border-white/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <button type="button" className="btn-primary w-full py-4" data-track="cta_menu" onClick={() => { close(); onRequest(); }}>Solicitar comodato <Icon name="arrowRight" size={18} /></button>
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn-ghost w-full"><Icon name="phone" size={18} /> Falar pelo WhatsApp</a>}
          </div>
        </nav>
      </div>
  );

  return (
    <>
    <header className={`sticky top-0 z-40 border-b text-branco backdrop-blur transition-all duration-300 ${scrolled ? 'border-white/10 bg-petroleo/95 shadow-[0_8px_24px_-12px_rgba(0,0,0,.6)]' : 'border-transparent bg-petroleo'}`}>
      <div className={`container-prax flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? 'h-14' : 'h-[3.75rem] lg:h-20'}`}>
        <Link to="/" aria-label="PRAX COMODATOS — início" onClick={close}><Logo variant="dark" /></Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.id} to={n.href} aria-current={active === n.id ? 'location' : undefined}
              className={`relative rounded-lg px-3.5 py-2 text-sm font-semibold transition hover:text-cobre ${active === n.id ? 'text-cobre' : 'text-branco/85'}`}>
              {n.label}
              <span className={`absolute inset-x-3.5 -bottom-0.5 h-0.5 origin-left rounded bg-cobre transition-transform duration-300 ${active === n.id ? 'scale-x-100' : 'scale-x-0'}`} />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button type="button" className="btn-primary btn-sm hidden lg:inline-flex" onClick={onRequest} data-track="cta_header" data-testid="header-cta">Solicitar comodato</button>
          <button type="button" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl transition hover:bg-white/10 active:scale-95 lg:hidden" onClick={() => setMenu(true)}
            aria-expanded={menu} aria-controls="mobile-menu" aria-label="Abrir menu" data-testid="menu-open">
            <Icon name="menu" size={26} />
          </button>
        </div>
      </div>

    </header>
    {createPortal(drawer, document.body)}
    </>
  );
}