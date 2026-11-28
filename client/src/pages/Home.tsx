import { useMemo, useState } from 'react';
import { Icon, IconName } from '../components/Icon';
import { useRegistration } from '../components/registration/RegistrationContext';
import { useEquipment } from '../hooks/useEquipment';
import { usePublicConfig } from '../contexts/ConfigContext';

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'fridge', title: 'Equipamentos para seu estabelecimento', text: 'Refrigeração, exposição e mobiliário comercial para estruturar e desenvolver a sua operação.' },
  { icon: 'list', title: 'Solicitação simplificada', text: 'Cadastro online em poucas etapas, com preenchimento automático de dados a partir do CNPJ e do CEP.' },
  { icon: 'shield', title: 'Análise cadastral', text: 'Cada solicitação passa por análise cadastral, com protocolo para você acompanhar o resultado.' },
  { icon: 'headset', title: 'Atendimento comercial', text: 'Uma equipe preparada para orientar você nos próximos passos após a análise.' },
  { icon: 'store', title: 'Soluções para diferentes segmentos', text: 'Mercados, bares, restaurantes, conveniências, distribuidoras e outros estabelecimentos comerciais.' },
];

const STEPS = [
  'Preencha seu cadastro',
  'Informe os dados do estabelecimento',
  'Escolha os equipamentos',
  'Aguarde o resultado da análise',
  'Receba as orientações de continuidade',
];

export function Home() {
  const { open } = useRegistration();
  const cfg = usePublicConfig();
  const { items, categories, loading, error } = useEquipment();
  const [cat, setCat] = useState('todas');
  const visible = useMemo(() => (cat === 'todas' ? items : items.filter((i) => i.category === cat)), [items, cat]);
  const usedCats = categories.filter((c) => items.some((i) => i.category === c.slug));

  return (
    <>
      {/* HERO */}
      <section id="inicio" className="relative overflow-hidden bg-petroleo text-branco">
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="pointer-events-none absolute -right-24 top-0 hidden h-full w-[42%] -skew-x-12 bg-gradient-to-b from-cobre/90 to-cobre/30 lg:block" style={{ clipPath: 'polygon(30% 0,100% 0,100% 100%,0 100%)' }} />
        <div className="container-prax relative grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow">Equipamentos para o seu negócio</p>
            <h1 className="mt-4 text-4xl font-extrabold uppercase leading-[1.05] sm:text-5xl lg:text-6xl">
              Equipamentos que impulsionam o seu <span className="text-cobre">negócio.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-branco/80">
              A PRAX oferece soluções em equipamentos comerciais por meio de comodato, ajudando estabelecimentos a estruturar e desenvolver suas operações.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn-primary px-7 py-4" onClick={open} data-testid="hero-cta">Solicitar meu comodato <Icon name="arrowRight" size={18} /></button>
              <a href="#equipamentos" className="btn-ghost px-7 py-4 text-branco">Conhecer equipamentos</a>
            </div>
            <p className="mt-6 text-xs text-branco/50">Sujeito à análise cadastral. As condições comerciais são informadas após a análise.</p>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-4 rounded-3xl bg-white/5 ring-1 ring-white/10" />
            <img src="/images/equipment/geladeira-3-portas.svg" alt="Geladeira vertical de três portas PRAX" className="relative w-full rounded-2xl shadow-lift" />
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-xl bg-branco px-4 py-3 text-petroleo shadow-lift sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cobre text-petroleo"><Icon name="check" size={18} strokeWidth={3} /></span>
              <span className="text-sm font-bold leading-tight">Solicitação 100% online<br /><span className="text-xs font-medium text-petroleo/60">com protocolo de acompanhamento</span></span>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFÍCIOS */}
      <section className="bg-branco py-20" aria-labelledby="beneficios">
        <div className="container-prax">
          <p className="eyebrow">Por que a PRAX</p>
          <h2 id="beneficios" className="mt-3 max-w-2xl text-3xl font-extrabold sm:text-4xl">Estrutura para o seu estabelecimento crescer</h2>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((b) => (
              <li key={b.title} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-petroleo text-cobre"><Icon name={b.icon} size={24} /></span>
                <h3 className="mt-5 text-lg font-bold">{b.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-petroleo/70">{b.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* EQUIPAMENTOS */}
      <section id="equipamentos" className="bg-areia/60 py-20" aria-labelledby="equip-title">
        <div className="container-prax">
          <p className="eyebrow">Catálogo</p>
          <h2 id="equip-title" className="mt-3 text-3xl font-extrabold sm:text-4xl">Equipamentos disponíveis</h2>
          <p className="mt-3 max-w-2xl text-petroleo/70">Conheça as categorias de equipamentos que você pode solicitar. A disponibilidade é confirmada na análise.</p>

          {usedCats.length > 1 && (
            <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Categorias">
              {[{ slug: 'todas', label: 'Todos' }, ...usedCats].map((c) => (
                <button key={c.slug} type="button" role="tab" aria-selected={cat === c.slug} onClick={() => setCat(c.slug)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${cat === c.slug ? 'bg-petroleo text-branco' : 'bg-white text-petroleo ring-1 ring-petroleo/15 hover:ring-petroleo/40'}`}>
                  {c.label}
                </button>
              ))}
            </div>
          )}

          {loading && <p className="mt-10 text-petroleo/60">Carregando equipamentos…</p>}
          {error && <p className="mt-10 font-medium text-red-700">Não foi possível carregar o catálogo agora. Tente novamente em instantes.</p>}
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="catalog">
            {visible.map((it) => (
              <li key={it.id} className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
                <div className="aspect-[4/3] overflow-hidden bg-areia/40">
                  {it.imageUrl && <img src={it.imageUrl} alt={it.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                </div>
                <div className="p-5">
                  <span className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-cobre-600">{categories.find((c) => c.slug === it.category)?.label ?? it.category}</span>
                  <h3 className="mt-1.5 text-lg font-bold">{it.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-petroleo/70">{it.description}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-12 text-center"><button type="button" className="btn-dark px-7 py-4" onClick={open}>Solicitar comodato <Icon name="arrowRight" size={18} /></button></div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="bg-petroleo py-20 text-branco" aria-labelledby="como">
        <div className="container-prax">
          <p className="eyebrow">Passo a passo</p>
          <h2 id="como" className="mt-3 text-3xl font-extrabold sm:text-4xl">Como funciona</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s} className="relative rounded-xl bg-white/5 p-5 ring-1 ring-white/10">
                <span className="font-display text-4xl font-extrabold text-cobre">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 text-sm font-semibold leading-snug">{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SOBRE */}
      <section id="sobre" className="bg-branco py-20" aria-labelledby="sobre-title">
        <div className="container-prax grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Sobre a PRAX</p>
            <h2 id="sobre-title" className="mt-3 text-3xl font-extrabold sm:text-4xl">Uma empresa estruturada, pensada para o seu comércio</h2>
            <p className="mt-5 leading-relaxed text-petroleo/75">
              A PRAX COMODATOS é especializada em disponibilizar equipamentos comerciais em regime de comodato. Nosso compromisso é oferecer um processo organizado, transparente e profissional — do primeiro cadastro à continuidade do atendimento.
            </p>
            <p className="mt-4 leading-relaxed text-petroleo/75">
              Atendemos mercados, supermercados, bares, restaurantes, conveniências, distribuidoras e demais estabelecimentos comerciais.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-4">
            {[{ i: 'shield' as IconName, t: 'Confiança', d: 'Processo claro e rastreável por protocolo.' }, { i: 'layers' as IconName, t: 'Organização', d: 'Cadastro e análise estruturados.' }, { i: 'handshake' as IconName, t: 'Parceria', d: 'Foco no desenvolvimento do seu negócio.' }, { i: 'headset' as IconName, t: 'Atendimento', d: 'Equipe comercial para orientar você.' }].map((v) => (
              <li key={v.t} className="rounded-xl border border-petroleo/10 bg-areia/40 p-5">
                <Icon name={v.i} size={26} className="text-cobre-600" />
                <h3 className="mt-3 font-bold">{v.t}</h3>
                <p className="mt-1 text-sm text-petroleo/70">{v.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CONTATO */}
      <section id="contato" className="bg-gradient-to-br from-petroleo to-profundo py-20 text-branco" aria-labelledby="contato-title">
        <div className="container-prax text-center">
          <p className="eyebrow">Contato</p>
          <h2 id="contato-title" className="mx-auto mt-3 max-w-2xl text-3xl font-extrabold sm:text-4xl">Pronto para estruturar o seu estabelecimento?</h2>
          <p className="mx-auto mt-4 max-w-xl text-branco/75">Faça sua solicitação online. Nossa equipe analisa o cadastro e entra em contato com as orientações.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button type="button" className="btn-primary px-7 py-4" onClick={open}>Solicitar comodato <Icon name="arrowRight" size={18} /></button>
            {cfg.whatsappUrl && <a href={cfg.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost px-7 py-4 text-branco"><Icon name="phone" size={18} /> Falar pelo WhatsApp</a>}
          </div>
        </div>
      </section>
    </>
  );
}
