import { useMemo, useState } from 'react';
import { Icon } from '../components/Icon';
import { About } from '../components/home/About';
import { CategoryFilter } from '../components/home/CategoryFilter';
import { FinalCTA } from '../components/home/FinalCTA';
import { Hero } from '../components/home/Hero';
import { HowItWorks } from '../components/home/HowItWorks';
import { ProductDetail } from '../components/home/ProductDetail';
import { ProductGrid } from '../components/home/ProductGrid';
import { Segments } from '../components/home/Segments';
import { Reveal } from '../components/ui/Reveal';
import { SectionHeading } from '../components/ui/SectionHeading';
import { useRegistration } from '../components/registration/RegistrationContext';
import { usePublicConfig } from '../contexts/ConfigContext';
import { useEquipment } from '../hooks/useEquipment';
import type { EquipmentItem } from '../types';

export function Home() {
  const { open, selected, toggle } = useRegistration();
  const cfg = usePublicConfig();
  const { items, categories, groups, loading, error } = useEquipment();
  const [filter, setFilter] = useState('todos');
  const [detail, setDetail] = useState<EquipmentItem | null>(null);

  const groupOf = (slug: string) => categories.find((c) => c.slug === slug)?.group;
  const counts = useMemo(() => items.reduce<Record<string, number>>((m, i) => { const g = groupOf(i.category); if (g) m[g] = (m[g] ?? 0) + 1; return m; }, {}), [items, categories]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = filter === 'todos' ? items : items.filter((i) => groupOf(i.category) === filter);
  const label = (slug: string) => categories.find((c) => c.slug === slug)?.label ?? slug;

  return (
    <>
      <Hero onRequest={open} />

      <section id="equipamentos" className="bg-branco py-14 sm:py-20" aria-labelledby="equip-title">
        <div className="container-prax">
          <Reveal><SectionHeading id="equip-title" eyebrow="Catálogo de equipamentos" title="Conheça os equipamentos" text="Escolha os que fazem sentido para o seu estabelecimento e solicite o comodato. A disponibilidade é confirmada na análise." /></Reveal>
          <div className="mt-8">
            <CategoryFilter groups={groups} counts={counts} total={items.length} value={filter} onChange={setFilter} />
          </div>
          {loading && <p className="mt-10 text-petroleo/60">Carregando equipamentos…</p>}
          {error && <p className="mt-10 font-semibold text-red-700">Não foi possível carregar o catálogo agora. Tente novamente em instantes.</p>}
          <div data-testid="catalog" className="mt-6">
            <ProductGrid items={visible} categories={categories} selected={selected} onToggle={toggle} onDetails={setDetail} />
          </div>
        </div>
      </section>

      <Segments />
      <HowItWorks onRequest={open} />
      <About />
      <FinalCTA onRequest={open} whatsappUrl={cfg.whatsappUrl} />

      <ProductDetail item={detail} label={detail ? label(detail.category) : ''} selected={!!detail && selected.includes(detail.id)}
        onClose={() => setDetail(null)} onToggle={() => detail && toggle(detail.id)} onRequest={open} />

      {/* Barra de seleção: no celular fica logo acima da barra inferior */}
      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 px-3 pb-2 lg:bottom-0 lg:px-0 lg:pb-0" role="region" aria-label="Equipamentos selecionados" data-testid="selection-bar">
          <div className="fade-enter mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-cobre/50 bg-petroleo px-4 py-3 text-branco shadow-lift lg:max-w-none lg:rounded-none lg:border-x-0 lg:border-b-0">
            <p className="text-sm font-semibold"><span className="mr-2 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-cobre px-2 text-xs font-extrabold text-petroleo">{selected.length}</span>{selected.length === 1 ? 'selecionado' : 'selecionados'}</p>
            <button type="button" className="btn-primary btn-sm" onClick={open} data-track="cta_selection_bar" data-testid="selection-cta">Solicitar <Icon name="arrowRight" size={15} /></button>
          </div>
        </div>
      )}
    </>
  );
}
