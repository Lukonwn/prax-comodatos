import { Icon } from '../Icon';
import { Reveal } from '../ui/Reveal';

export function FinalCTA({ onRequest, whatsappUrl }: { onRequest: () => void; whatsappUrl: string | null }) {
  return (
    <section id="contato" className="relative isolate overflow-hidden bg-gradient-to-br from-profundo to-petroleo py-16 text-branco sm:py-24" aria-labelledby="contato-title">
      <div className="pointer-events-none absolute -right-16 -top-16 -z-10 h-56 w-56 rotate-12 bg-cobre/90" style={{ clipPath: 'polygon(30% 0,100% 0,100% 100%,0 70%)' }} aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 -z-10 h-32 w-32 border-2 border-cobre/40" aria-hidden="true" />
      <div className="container-prax text-center">
        <Reveal>
          <p className="eyebrow flex items-center justify-center gap-3"><span className="h-0.5 w-8 rounded bg-cobre" aria-hidden="true" />Contato</p>
          <h2 id="contato-title" className="mx-auto mt-4 max-w-2xl text-[2rem] font-extrabold uppercase leading-[1.08] sm:text-5xl">Solicite seu <span className="text-cobre">comodato.</span></h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-branco/80 sm:text-lg">Faça sua solicitação online em poucos minutos. Nossa equipe analisa o cadastro e retorna com as orientações.</p>
          <div className="mx-auto mt-8 flex max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row">
            <button type="button" className="btn-primary py-4 sm:px-10" onClick={onRequest} data-track="cta_final" data-testid="final-cta">Solicitar comodato <Icon name="arrowRight" size={18} /></button>
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn-ghost sm:px-8"><Icon name="phone" size={18} /> Falar pelo WhatsApp</a>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
