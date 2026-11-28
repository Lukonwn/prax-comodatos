import { ProductCard } from './ProductCard';
import type { Category, EquipmentItem } from '../../types';

interface Props { items: EquipmentItem[]; categories: Category[]; selected: number[]; onToggle: (id: number) => void; onDetails: (item: EquipmentItem) => void }

export function ProductGrid({ items, categories, selected, onToggle, onDetails }: Props) {
  if (!items.length) return <p className="py-10 text-center text-petroleo/60">Nenhum equipamento nesta categoria.</p>;
  return (
    <ul className="grid gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3 lg:gap-6" data-testid="catalog-grid">
      {items.map((it) => (
        <ProductCard key={it.id} item={it} label={categories.find((c) => c.slug === it.category)?.label ?? it.category}
          selected={selected.includes(it.id)} onToggle={() => onToggle(it.id)} onDetails={() => onDetails(it)} />
      ))}
    </ul>
  );
}
