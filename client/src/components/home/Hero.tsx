import { useState } from 'react';
import { Icon } from '../Icon';
import { HERO_PHOTO, HERO_SRCSET } from '../../utils/photos';

export function Hero({ onRequest }: { onRequest: () => void }) {
  const [photoOk, setPhotoOk] = useState(true);
  return (
    <section id="inicio" className="relative isolate overflow-hidden bg-petroleo text-branco">
      {/* detalhes em cobre (discretos) */}
      <div className="pointer-events-none absolute -right-24 top-0 -z-10 hidden h-full w-[46%] bg-gradient-to-b from-profundo to-petroleo lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute left-0 top-0 -z-10 h-1 w-full bg-gradient-to-r from-cobre via-cobre/40 to-transparent" aria-hidden="true" />

      <div className="container-prax grid max-w-7xl items-center gap-8 pb-0 pt-9 sm:pt-14 lg:grid-cols-[0.78fr_1.22fr] lg:gap-12 lg:py-16 xl:gap-16">
        <div>
          <p className="eyebrow flex items-center gap-3"><span className="h-0.5 w-8 rounded bg-cobre" aria-hidden="true" />PRAX Comodatos · Equipamentos comerciais</p>
          <h1 className="mt-4 text-[2.15rem] font-extrabold uppercase leading-[1.04] sm:text-5xl xl:text-[3.4rem]">
            Equipamentos que movimentam o seu <span className="text-cobre">negócio.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-branco/85 sm:mt-6 sm:text-lg">
            Soluções em equipamentos comerciais para mercados, bares, restaurantes e conveniências.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row lg:flex-col lg:items-start 2xl:flex-row">
            <button type="button" className="btn-primary w-full py-4 sm:w-auto sm:px-8" onClick={onRequest} data-track="cta_hero" data-testid="hero-cta">Solicitar comodato <Icon name="arrowRight" size={18} /></button>
            <a href="#equipamentos" className="btn-ghost w-full sm:w-auto sm:px-8" data-track="hero_explore" data-testid="hero-explore">Explorar equipamentos</a>
          </div>
          <p className="mt-5 hidden text-xs text-branco/55 sm:block">Sujeito à análise cadastral. As condições comerciais são informadas após a análise.</p>
        </div>

        {photoOk && (
          <div className="relative -mx-4 mt-2 sm:mx-0 lg:mt-0">
            <div className="absolute -bottom-3 -right-3 hidden h-2/3 w-2/3 rounded-3xl border-2 border-cobre/50 lg:block" aria-hidden="true" />
            <div className="relative overflow-hidden shadow-lift ring-1 ring-white/10 sm:rounded-2xl">
              <img src={HERO_PHOTO} srcSet={HERO_SRCSET} sizes="(min-width: 1280px) 760px, (min-width: 1024px) 58vw, 100vw" width={1920} height={1080}
                alt="Showroom PRAX com geladeiras expositoras de uma, duas e três portas, cooler, Post-Mix, balcão refrigerado, freezers, mesa e cadeiras"
                fetchPriority="high" decoding="async" onError={() => setPhotoOk(false)} className="hero-photo aspect-[16/10] w-full object-cover sm:aspect-video" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-petroleo/50 to-transparent lg:hidden" aria-hidden="true" />
            </div>
          </div>
        )}
      </div>

      <ul className="mt-8 border-t border-white/10 bg-petroleo/60 lg:mt-0" aria-label="Segmentos atendidos">
        <li className="no-scrollbar container-prax flex gap-6 overflow-x-auto py-3.5 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-branco/75 lg:justify-center">
          {['Mercados', 'Bares', 'Restaurantes', 'Conveniências', 'Distribuidoras'].map((s) => (
            <span key={s} className="flex shrink-0 items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cobre" />{s}</span>
          ))}
        </li>
      </ul>
    </section>
  );
}
