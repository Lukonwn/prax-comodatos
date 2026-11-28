import { Link } from 'react-router-dom';
import { Icon, IconName } from '../Icon';

const ITEMS: { id: string; href: string; label: string; icon: IconName }[] = [
  { id: 'inicio', href: '/#inicio', label: 'Início', icon: 'store' },
  { id: 'equipamentos', href: '/#equipamentos', label: 'Equipamentos', icon: 'fridge' },
  { id: 'como-funciona', href: '/#como-funciona', label: 'Como funciona', icon: 'list' },
];

/** Barra inferior (só em telas < lg). Respeita a área segura do aparelho; o layout reserva o espaço dela. */
export function MobileNavigation({ active, onRequest }: { active: string; onRequest: () => void }) {
  return (
    <nav aria-label="Acesso rápido" data-testid="bottom-nav"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-petroleo/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="mx-auto grid h-16 max-w-xl grid-cols-4 items-stretch px-2">
        {ITEMS.map((it) => {
          const on = active === it.id;
          return (
            <li key={it.id} className="flex">
              <Link to={it.href} aria-current={on ? 'location' : undefined}
                className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl text-[0.68rem] font-bold transition max-[359px]:text-[0.58rem] active:scale-95 ${on ? 'text-cobre' : 'text-branco/70'}`}>
                <span className={`absolute top-0 h-0.5 w-8 rounded-b bg-cobre transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
                <Icon name={it.icon} size={22} />{it.label}
              </Link>
            </li>
          );
        })}
        <li className="flex items-center justify-center">
          <button type="button" onClick={onRequest} data-track="cta_bottom_nav" data-testid="bottom-cta"
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-cobre px-2 text-[0.72rem] font-extrabold uppercase tracking-wide text-petroleo shadow-[0_6px_16px_-6px_rgba(197,139,85,.8)] transition active:scale-95">
            <Icon name="plus" size={16} strokeWidth={2.6} />Solicitar
          </button>
        </li>
      </ul>
    </nav>
  );
}
