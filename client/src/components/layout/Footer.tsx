import { Link } from 'react-router-dom';
import { Logo } from '../Logo';
import { Icon } from '../Icon';
import { NAV } from './nav';

export function Footer({ businessName, whatsappUrl, onRequest, cookiesLink, onCookies }: { businessName: string; whatsappUrl: string | null; onRequest: () => void; cookiesLink?: boolean; onCookies?: () => void }) {
  return (
    <footer className="relative overflow-hidden bg-petroleo text-branco">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cobre via-cobre/60 to-transparent" aria-hidden="true" />
      <div className="container-prax grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo variant="dark" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-branco/70">
            {businessName} — equipamentos para o seu negócio. Soluções em equipamentos comerciais em regime de comodato para estabelecimentos de diferentes segmentos.
          </p>
          <button type="button" onClick={onRequest} data-track="cta_footer" className="btn-primary mt-6">Solicitar comodato</button>
        </div>
        <nav aria-label="Rodapé">
          <h3 className="eyebrow">Navegação</h3>
          <ul className="mt-4 space-y-1 text-sm">
            {NAV.map((n) => <li key={n.id}><Link to={n.href} className="block py-1.5 text-branco/75 hover:text-cobre">{n.label}</Link></li>)}
            <li><Link to="/acompanhar" className="block py-1.5 text-branco/75 hover:text-cobre">Acompanhar solicitação</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="eyebrow">Contato</h3>
          <ul className="mt-4 space-y-1 text-sm text-branco/75">
            {whatsappUrl
              ? <li><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="inline-flex items-center gap-2 py-1.5 hover:text-cobre"><Icon name="phone" size={16} /> Falar pelo WhatsApp</a></li>
              : <li className="py-1.5">Solicite pelo formulário de cadastro e nossa equipe retornará.</li>}
            <li><Link to="/privacidade" className="block py-1.5 hover:text-cobre">Política de Privacidade</Link></li>
            <li><Link to="/termos" className="block py-1.5 hover:text-cobre">Termos de Uso</Link></li>
            {cookiesLink && <li><button type="button" onClick={onCookies} className="block py-1.5 text-left hover:text-cobre">Preferências de cookies</button></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-branco/50">© {new Date().getFullYear()} {businessName}. Todos os direitos reservados.</div>
    </footer>
  );
}
