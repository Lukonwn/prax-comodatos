import { Icon } from '../Icon';
import { Photo } from '../Photo';
import { equipmentSources } from '../../utils/photos';
import type { EquipmentItem } from '../../types';

interface Props { item: EquipmentItem; label: string; selected: boolean; onToggle: () => void; onDetails: () => void }

export function ProductCard({ item, label, selected, onToggle, onDetails }: Props) {
  return (
    <li className={`group flex flex-col overflow-hidden rounded-2xl border-2 bg-white transition duration-300 ${selected ? 'border-cobre shadow-lift' : 'border-transparent shadow-card hover:-translate-y-1 hover:shadow-lift'}`}>
      <button type="button" onClick={onDetails} data-track="product_details" aria-label={`Ver detalhes: ${item.name}`} className="relative block aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-white to-areia">
        <Photo srcs={equipmentSources(item)} alt={item.name} className="transition duration-700 group-hover:scale-[1.04]" sizes="(min-width: 1024px) 33vw, (min-width: 480px) 50vw, 100vw" />
        <span className="absolute left-3 top-3 rounded-full bg-petroleo/90 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-branco backdrop-blur">{label}</span>
        <span className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${selected ? 'scale-100 border-cobre bg-cobre text-petroleo' : 'scale-90 border-white/80 bg-white/70 text-transparent'}`} aria-hidden="true"><Icon name="check" size={17} strokeWidth={3} /></span>
      </button>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-lg font-extrabold leading-snug">{item.name}</h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-petroleo/70">{item.description}</p>
        <div className="mt-4 grid gap-2 min-[400px]:grid-cols-2">
          <button type="button" onClick={onDetails} data-track="product_details" className="btn-outline btn-sm !min-h-[2.75rem]" data-testid={`card-details-${item.id}`}>Conhecer equipamento</button>
          <button type="button" onClick={onToggle} aria-pressed={selected} data-track={selected ? undefined : 'product_select'} data-testid={`card-select-${item.id}`}
            className={`btn btn-sm !min-h-[2.75rem] ${selected ? 'bg-cobre text-petroleo' : 'bg-petroleo text-branco hover:bg-profundo'}`}>
            {selected ? <><Icon name="check" size={15} strokeWidth={3} /> Selecionado</> : <><Icon name="plus" size={15} /> Selecionar</>}
          </button>
        </div>
      </div>
    </li>
  );
}
