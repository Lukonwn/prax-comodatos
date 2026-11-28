import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { Icon } from '../components/Icon';
import { useRegistration } from '../components/registration/RegistrationContext';
import { usePublicConfig } from '../contexts/ConfigContext';

const NAV = [
  { href: '/#inicio', label: 'Início' },
  { href: '/#equipamentos', label: 'Equipamentos' },
  { href: '/#como-funciona', label: 'Como funciona' },
  { href: '/#sobre', label: 'Sobre a PRAX' },
  { href: '/#contato', label: 'Contato' },
];

export function PublicLayout() {
  const [menu, setMenu] = useState(false);
  const { open } = useRegistration();
  const cfg = usePublicConfig();
  const loc = useLocation();

  useEffect(() => {
    setMenu(false);
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50);
    else window.scrollTo({ top: 0 });
  }, [loc.pathname, loc.hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-petroleo/95 text-branco backdrop-blur">
        <div className="container-prax flex h-16 items-center justify-between gap-4">
          <Link to="/" aria-label="PRAX COMODATOS — início"><Logo variant="dark" /></Link>
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Principal">
            {NAV.map((n) => <Link key={n.href} to={n.href} className="text-sm font-semibold text-branco/80 transition hover:text-cobre">{n.label}</Link>)}
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-primary btn-sm hidden sm:inline-flex" onClick={open}>Solicitar comodato</button>
            <button type="button" className="rounded-lg p-2 lg:hidden" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Abrir menu">
              <Icon name={menu ? 'x' : 'menu'} size={24} />
            </button>
          </div>
        </div>
        {menu && (
          <nav className="border-t border-white/10 bg-petroleo px-4 pb-5 pt-3 lg:hidden" aria-label="Menu móvel">
            <ul className="space-y-1">
              {NAV.map((n) => <li key={n.href}><Link to={n.href} className="block rounded-lg px-3 py-3 text-base font-semibold hover:bg-white/10">{n.label}</Link></li>)}
            </ul>
            <button type="button" className="btn-primary mt-3 w-full" onClick={() => { setMenu(false); open(); }}>Solicitar comodato</button>
          </nav>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="bg-petroleo text-branco">
        <div className="container-prax grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo variant="dark" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-branco/70">
              {cfg.businessName} — equipamentos para o seu negócio. Soluções em equipamentos comerciais em regime de comodato para estabelecimentos de diferentes segmentos.
            </p>
          </div>
          <nav aria-label="Rodapé">
            <h3 className="eyebrow">Navegação</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {NAV.map((n) => <li key={n.href}><Link to={n.href} className="text-branco/75 hover:text-cobre">{n.label}</Link></li>)}
              <li><Link to="/acompanhar" className="text-branco/75 hover:text-cobre">Acompanhar solicitação</Link></li>
            </ul>
          </nav>
          <div>
            <h3 className="eyebrow">Contato</h3>
            <ul className="mt-4 space-y-2 text-sm text-branco/75">
              {cfg.whatsappUrl ? (
                <li><a href={cfg.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 hover:text-cobre"><Icon name="phone" size={16} /> Falar pelo WhatsApp</a></li>
              ) : (
                <li>Solicite pelo formulário de cadastro e nossa equipe retornará.</li>
              )}
              <li><button type="button" onClick={open} className="font-semibold text-cobre hover:underline">Solicitar comodato</button></li>
              <li><Link to="/privacidade" className="hover:text-cobre">Política de Privacidade</Link></li>
              <li><Link to="/termos" className="hover:text-cobre">Termos de Uso</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-branco/50">
          © {new Date().getFullYear()} {cfg.businessName}. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
