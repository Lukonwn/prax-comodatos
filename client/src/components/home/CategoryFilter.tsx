import type { CategoryGroup } from '../../types';

interface Props { groups: CategoryGroup[]; counts: Record<string, number>; total: number; value: string; onChange: (slug: string) => void }

/** Filtros por categoria: faixa horizontal com rolagem (sem barra), fixa logo abaixo do cabeçalho. */
export function CategoryFilter({ groups, counts, total, value, onChange }: Props) {
  const all = [{ slug: 'todos', label: 'Todos', n: total }, ...groups.filter((g) => counts[g.slug]).map((g) => ({ slug: g.slug, label: g.label.replace('Refrigeração ', 'Refrig. '), n: counts[g.slug] }))];
  return (
    <div className="sticky top-[3.75rem] z-20 -mx-4 border-y border-petroleo/10 bg-branco/95 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border lg:top-20" data-testid="category-filter">
      <div role="tablist" aria-label="Categorias de equipamentos" className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-4 py-3">
        {all.map((c) => {
          const on = value === c.slug;
          return (
            <button key={c.slug} type="button" role="tab" aria-selected={on} onClick={() => onChange(c.slug)} data-testid={`filter-${c.slug}`}
              className={`flex shrink-0 snap-start items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${on ? 'bg-petroleo text-branco shadow-card' : 'bg-white text-petroleo ring-1 ring-petroleo/15 hover:ring-petroleo/40'}`}>
              {c.label}
              <span className={`rounded-full px-1.5 text-[0.7rem] font-extrabold ${on ? 'bg-cobre text-petroleo' : 'bg-areia text-petroleo/70'}`}>{c.n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
