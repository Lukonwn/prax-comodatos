import { Icon, IconName } from '../components/Icon';
import { Photo, useImageAvailable } from '../components/Photo';
import { useRegistration } from '../components/registration/RegistrationContext';
import { useEquipment } from '../hooks/useEquipment';
import { usePublicConfig } from '../contexts/ConfigContext';
import { ABOUT_PHOTOS, equipmentSources, HERO_PHOTO } from '../utils/photos';
import type { EquipmentItem } from '../types';

const SEGMENTS = ['Mercados e supermercados', 'Bares', 'Restaurantes', 'Conveniências', 'Distribuidoras'];

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'store', title: 'Cadastro do estabelecimento', text: 'Informe o CNPJ e o CEP; preenchemos os dados disponíveis.' },
  { icon: 'list', title: 'Informações comerciais', text: 'Conte sobre o perfil e o funcionamento do seu negócio.' },
  { icon: 'fridge', title: 'Seleção dos equipamentos', text: 'Escolha um ou mais equipamentos do catálogo.' },
  { icon: 'shield', title: 'Análise cadastral', text: 'Sua solicitação é analisada e recebe um protocolo.' },
  { icon: 'handshake', title: 'Continuidade do atendimento', text: 'Receba as orientações para seguir com a PRAX.' },
];

export function Home() {
  const { open, selected, toggle } = useRegistration();
  const cfg = usePublicConfig();
  const { items, categories, groups, loading, error } = useEquipment();
  const heroOk = useImageAvailable(HERO_PHOTO);
  const aboutOk = ABOUT_PHOTOS.map((p) => useImageAvailable(p)); // eslint-disable-line react-hooks/rules-of-hooks
  const catLabel = (slug: string) => categories.find((c) => c.slug === slug)?.label ?? slug;

  return (
    <>
      {/* HERO */}
      <section id="inicio" className="relative isolate overflow-hidden bg-gradient-to-br from-petroleo to-profundo text-branco">
        <div className={`container-prax grid items-center gap-10 py-14 sm:py-20 ${heroOk ? 'lg:grid-cols-[0.9fr_1.1fr] lg:gap-12' : ''}`}>
          <div className="max-w-2xl">
            <p className="eyebrow">Equipamentos e comodatos</p>
            <h1 className="mt-4 text-4xl font-extrabold uppercase leading-[1.05] sm:text-5xl">
              Equipamentos para impulsionar o seu <span className="text-cobre">negócio.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-branco/85">
              Soluções em equipamentos comerciais para mercados, bares, restaurantes e conveniências.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row [&>*]:whitespace-nowrap">
              <button type="button" className="btn-primary px-7 py-4" onClick={open} data-testid="hero-cta">Solicitar comodato <Icon name="arrowRight" size={18} /></button>
              <a href="#equipamentos" className="btn-ghost px-7 py-4 text-branco">Conhecer equipamentos</a>
            </div>
            <p className="mt-6 text-xs text-branco/60">Sujeito à análise cadastral. As condições comerciais são informadas após a análise.</p>
          </div>
          {heroOk && (
            <div className="relative">
              <div className="absolute -inset-3 rounded-2xl bg-cobre/25 blur-2xl" aria-hidden="true" />
              <img src={HERO_PHOTO} width={1920} height={1080} fetchPriority="high" decoding="async"
                alt="Showroom PRAX com geladeiras expositoras de uma, duas e três portas, cooler, Post-Mix, balcão refrigerado, freezers, mesa e cadeiras"
                className="relative aspect-video w-full rounded-2xl object-cover shadow-lift ring-1 ring-white/15" />
            </div>
          )}
        </div>
        <div className="border-t border-white/10 bg-petroleo/80">
          <ul className="container-prax flex flex-wrap items-center justify-center gap-x-8 gap-y-2 py-4 text-xs font-bold uppercase tracking-[0.16em] text-branco/75">
            {SEGMENTS.map((s) => <li key={s} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cobre" />{s}</li>)}
          </ul>
        </div>
      </section>

      {/* CATÁLOGO */}
      <section id="equipamentos" className="bg-branco py-20" aria-labelledby="equip-title">
        <div className="container-prax">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Catálogo de equipamentos</p>
              <h2 id="equip-title" className="mt-3 text-3xl font-extrabold sm:text-4xl">Conheça os equipamentos</h2>
              <p className="mt-3 max-w-2xl text-petroleo/70">Selecione os que fazem sentido para o seu estabelecimento e solicite o comodato. A disponibilidade é confirmada na análise.</p>
            </div>
          </div>

          {loading && <p className="mt-10 text-petroleo/60">Carregando equipamentos…</p>}
          {error && <p className="mt-10 font-medium text-red-700">Não foi possível carregar o catálogo agora. Tente novamente em instantes.</p>}

          <div data-testid="catalog" className="mt-4">
            {groups.map((g) => {
              const list = items.filter((i) => categories.find((c) => c.slug === i.category)?.group === g.slug);
              if (!list.length) return null;
              return (
                <div key={g.slug} className="mt-14">
                  <div className="flex items-center gap-4 border-b border-petroleo/15 pb-3">
                    <span className="h-8 w-1.5 rounded bg-cobre" />
                    <div><h3 className="text-xl font-extrabold">{g.label}</h3><p className="text-sm text-petroleo/60">{g.text}</p></div>
                  </div>
                  <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((it) => <Card key={it.id} item={it} label={catLabel(it.category)} on={selected.includes(it.id)} onToggle={() => toggle(it.id)} />)}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* INSTITUCIONAL */}
      <section id="sobre" className="bg-areia/60 py-20" aria-labelledby="sobre-title">
        <div className={`container-prax grid items-center gap-12 ${aboutOk.some(Boolean) ? 'lg:grid-cols-2' : 'lg:grid-cols-[1.2fr_1fr]'}`}>
          <div>
            <p className="eyebrow">Sobre a PRAX</p>
            <h2 id="sobre-title" className="mt-3 text-3xl font-extrabold sm:text-4xl">Especialista em equipamentos comerciais e comodatos</h2>
            <p className="mt-5 leading-relaxed text-petroleo/80">
              A PRAX COMODATOS disponibiliza equipamentos comerciais em regime de comodato para estabelecimentos de diferentes segmentos. Nosso compromisso é oferecer um processo organizado, transparente e profissional, do primeiro cadastro à continuidade do atendimento.
            </p>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {[{ i: 'fridge' as IconName, t: 'Refrigeração e exposição' }, { i: 'shelves' as IconName, t: 'Estrutura para o salão' }, { i: 'shield' as IconName, t: 'Análise cadastral com protocolo' }, { i: 'headset' as IconName, t: 'Atendimento comercial' }].map((v) => (
                <li key={v.t} className="flex items-center gap-3 rounded-prax bg-white p-3.5 shadow-card"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-petroleo text-cobre"><Icon name={v.i} size={20} /></span><span className="text-sm font-bold">{v.t}</span></li>
              ))}
            </ul>
          </div>
          {aboutOk.some(Boolean) && (
            <div className="grid grid-cols-2 gap-4">
              {ABOUT_PHOTOS.map((p, i) => aboutOk[i] && (
                <img key={p} src={p} alt="Estabelecimento comercial com equipamentos" loading="lazy" className={`aspect-[3/4] w-full rounded-xl object-cover shadow-lift ${i === 1 ? 'mt-8' : ''}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="bg-petroleo py-20 text-branco" aria-labelledby="como">
        <div className="container-prax">
          <p className="eyebrow">Passo a passo</p>
          <h2 id="como" className="mt-3 text-3xl font-extrabold sm:text-4xl">Como funciona</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-xl bg-white/[0.06] p-6 ring-1 ring-white/10">
                <div className="flex items-center justify-between">
                  <span className="font-display text-4xl font-extrabold text-cobre">{String(i + 1).padStart(2, '0')}</span>
                  <Icon name={s.icon} size={26} className="text-branco/70" />
                </div>
                <h3 className="mt-4 text-base font-bold leading-snug">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-branco/70">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10"><button type="button" className="btn-primary px-7 py-4" onClick={open}>Solicitar comodato <Icon name="arrowRight" size={18} /></button></div>
        </div>
      </section>

      {/* CONTATO */}
      <section id="contato" className="bg-gradient-to-br from-profundo to-petroleo py-20 text-branco" aria-labelledby="contato-title">
        <div className="container-prax text-center">
          <p className="eyebrow">Contato</p>
          <h2 id="contato-title" className="mx-auto mt-3 max-w-2xl text-3xl font-extrabold sm:text-4xl">Pronto para equipar o seu estabelecimento?</h2>
          <p className="mx-auto mt-4 max-w-xl text-branco/75">Faça sua solicitação online. Nossa equipe analisa o cadastro e entra em contato com as orientações.</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button type="button" className="btn-primary px-7 py-4" onClick={open}>Solicitar comodato <Icon name="arrowRight" size={18} /></button>
            {cfg.whatsappUrl && <a href={cfg.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost px-7 py-4 text-branco"><Icon name="phone" size={18} /> Falar pelo WhatsApp</a>}
          </div>
        </div>
      </section>

      {/* BARRA DE SELEÇÃO */}
      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-cobre/40 bg-petroleo text-branco shadow-lift" role="region" aria-label="Equipamentos selecionados" data-testid="selection-bar">
          <div className="container-prax flex items-center justify-between gap-3 py-3">
            <p className="text-sm font-semibold"><span className="mr-2 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-cobre px-2 text-xs font-extrabold text-petroleo">{selected.length}</span>{selected.length === 1 ? 'equipamento selecionado' : 'equipamentos selecionados'}</p>
            <button type="button" className="btn-primary btn-sm sm:px-5 sm:py-3 sm:text-sm" onClick={open} data-testid="selection-cta">Solicitar comodato</button>
          </div>
        </div>
      )}
    </>
  );
}

function Card({ item, label, on, onToggle }: { item: EquipmentItem; label: string; on: boolean; onToggle: () => void }) {
  return (
    <li className={`group flex flex-col overflow-hidden rounded-xl border-2 bg-white transition ${on ? 'border-cobre shadow-lift' : 'border-petroleo/10 shadow-card hover:-translate-y-0.5 hover:shadow-lift'}`}>
      <div className="aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-white to-areia/70 p-3">
        <Photo srcs={equipmentSources(item)} alt={`${item.name}`} className="transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="flex flex-1 flex-col border-t border-petroleo/10 p-5">
        <span className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-cobre-600">{label}</span>
        <h4 className="mt-1.5 text-lg font-bold">{item.name}</h4>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-petroleo/70">{item.description}</p>
        <button type="button" onClick={onToggle} aria-pressed={on} data-testid={`card-select-${item.id}`}
          className={`mt-5 w-full ${on ? 'btn bg-cobre text-petroleo' : 'btn-dark'}`}>
          {on ? <><Icon name="check" size={16} strokeWidth={3} /> Selecionado</> : <><Icon name="plus" size={16} /> Selecionar</>}
        </button>
      </div>
    </li>
  );
}
