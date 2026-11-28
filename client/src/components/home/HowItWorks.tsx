import { Icon, IconName } from '../Icon';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'store', title: 'Cadastro do estabelecimento', text: 'Informe CNPJ, CEP e os dados do seu negócio. Preenchemos o que for possível automaticamente.' },
  { icon: 'fridge', title: 'Escolha dos equipamentos', text: 'Selecione no catálogo um ou mais equipamentos para o seu estabelecimento.' },
  { icon: 'shield', title: 'Análise cadastral', text: 'Sua solicitação é analisada e recebe um número de protocolo para acompanhamento.' },
  { icon: 'handshake', title: 'Continuidade do atendimento', text: 'Com o resultado, você recebe as orientações para seguir com a PRAX.' },
];

export function HowItWorks({ onRequest }: { onRequest: () => void }) {
  return (
    <section id="como-funciona" className="relative overflow-hidden bg-petroleo py-16 text-branco sm:py-20" aria-labelledby="como-title">
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-profundo/60 blur-3xl" aria-hidden="true" />
      <div className="container-prax relative">
        <Reveal><SectionHeading id="como-title" light eyebrow="Passo a passo" title="Como funciona" text="Quatro etapas simples, do cadastro ao atendimento." /></Reveal>
        <ol className="mt-12 grid gap-0 lg:grid-cols-4 lg:gap-6" data-testid="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex gap-5 pb-9 last:pb-0 lg:block lg:pb-0">
              {/* conectores: vertical no celular, horizontal no desktop */}
              {i < STEPS.length - 1 && <span className="absolute left-[1.6rem] top-14 h-[calc(100%-3.5rem)] w-0.5 bg-gradient-to-b from-cobre to-cobre/10 lg:left-16 lg:top-[1.6rem] lg:h-0.5 lg:w-[calc(100%-4rem)] lg:bg-gradient-to-r" aria-hidden="true" />}
              <Reveal delay={i * 90} className="flex gap-5 lg:block">
                <span className="relative z-10 flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center rounded-2xl bg-cobre font-display text-lg font-extrabold text-petroleo shadow-[0_8px_20px_-8px_rgba(197,139,85,.8)]">{String(i + 1).padStart(2, '0')}</span>
                <div className="lg:mt-5">
                  <Icon name={s.icon} size={22} className="hidden text-cobre lg:block" />
                  <h3 className="text-lg font-extrabold leading-snug lg:mt-3">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-branco/70">{s.text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Reveal className="mt-12"><button type="button" className="btn-primary w-full py-4 sm:w-auto sm:px-8" onClick={onRequest} data-track="cta_how">Solicitar comodato <Icon name="arrowRight" size={18} /></button></Reveal>
      </div>
    </section>
  );
}
