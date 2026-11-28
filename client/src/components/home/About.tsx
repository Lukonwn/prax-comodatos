import { Icon, IconName } from '../Icon';
import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { ABOUT_PHOTOS } from '../../utils/photos';

const POINTS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'fridge', title: 'Refrigeração e exposição', text: 'Geladeiras, freezers, balcões e expositores.' },
  { icon: 'shelves', title: 'Estrutura para o salão', text: 'Mesas e cadeiras para acomodar clientes.' },
  { icon: 'shield', title: 'Análise com protocolo', text: 'Processo organizado e rastreável.' },
  { icon: 'headset', title: 'Atendimento comercial', text: 'Equipe para orientar os próximos passos.' },
];

export function About() {
  return (
    <section id="sobre" className="bg-branco py-16 sm:py-20" aria-labelledby="sobre-title">
      <div className="container-prax grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 lg:order-1">
          <Reveal>
            <SectionHeading id="sobre-title" eyebrow="Sobre a PRAX" title="Especialista em equipamentos comerciais e comodatos"
              text="A PRAX COMODATOS disponibiliza equipamentos comerciais em regime de comodato para mercados, bares, restaurantes, conveniências e distribuidoras. Nosso compromisso é um processo organizado, transparente e profissional, do primeiro cadastro à continuidade do atendimento." />
          </Reveal>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {POINTS.map((p, i) => (
              <li key={p.title}><Reveal delay={i * 60} className="h-full">
                <div className="flex h-full items-start gap-3 rounded-2xl border border-petroleo/10 bg-areia/40 p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-petroleo text-cobre"><Icon name={p.icon} size={22} /></span>
                  <span><span className="block text-sm font-extrabold">{p.title}</span><span className="mt-0.5 block text-sm text-petroleo/70">{p.text}</span></span>
                </div>
              </Reveal></li>
            ))}
          </ul>
        </div>
        <Reveal className="order-1 lg:order-2">
          <div className="relative grid grid-cols-2 gap-3 sm:gap-4">
            <div className="absolute -left-3 -top-3 h-1/2 w-1/2 rounded-3xl border-2 border-cobre/50" aria-hidden="true" />
            {ABOUT_PHOTOS.map((p, i) => (
              <img key={p} src={p} alt="Ambiente comercial com equipamentos PRAX" width={900} height={1200} loading="lazy" decoding="async"
                className={`relative aspect-[3/4] w-full rounded-2xl object-cover shadow-lift ${i === 1 ? 'mt-8' : ''}`} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
