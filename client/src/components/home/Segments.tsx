import { Reveal } from '../ui/Reveal';
import { SectionHeading } from '../ui/SectionHeading';
import { SEGMENT_PHOTOS } from '../../utils/photos';

const SEGMENTS = [
  { key: 'mercados', title: 'Mercados', text: 'Refrigeração e exposição para o dia a dia da loja.' },
  { key: 'bares', title: 'Bares', text: 'Bebidas sempre à mão e atendimento ágil.' },
  { key: 'restaurantes', title: 'Restaurantes', text: 'Estrutura de salão para receber bem.' },
  { key: 'conveniencias', title: 'Conveniências', text: 'Equipamentos compactos para venda por impulso.' },
  { key: 'distribuidoras', title: 'Distribuidoras', text: 'Conservação em volume para operações maiores.' },
];

export function Segments() {
  return (
    <section className="bg-areia/60 py-16 sm:py-20" aria-labelledby="segmentos-title">
      <div className="container-prax">
        <Reveal><SectionHeading id="segmentos-title" eyebrow="Segmentos atendidos" title="Equipamentos para cada tipo de negócio" text="Atendemos diferentes estabelecimentos comerciais, com equipamentos pensados para cada rotina." /></Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5" data-testid="segments">
          {SEGMENTS.map((s, i) => (
            <li key={s.key} className={i === 4 ? 'col-span-2 lg:col-span-1' : ''}>
              <Reveal delay={i * 70} className="h-full">
                <article className="group relative flex h-full min-h-[15rem] flex-col justify-end overflow-hidden rounded-2xl bg-petroleo shadow-card lg:min-h-[22rem]">
                  <img src={SEGMENT_PHOTOS[s.key]} alt="" width={1200} height={900} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-petroleo via-petroleo/55 to-petroleo/10" aria-hidden="true" />
                  <div className="relative p-4 sm:p-5">
                    <span className="mb-2 block h-0.5 w-8 rounded bg-cobre" aria-hidden="true" />
                    <h3 className="text-lg font-extrabold text-branco">{s.title}</h3>
                    <p className="mt-1 text-sm leading-snug text-branco/80">{s.text}</p>
                  </div>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
