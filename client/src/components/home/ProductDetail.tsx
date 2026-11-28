import { Icon } from '../Icon';
import { Modal } from '../Modal';
import { Photo } from '../Photo';
import { equipmentSources } from '../../utils/photos';
import type { EquipmentItem } from '../../types';

interface Props { item: EquipmentItem | null; label: string; selected: boolean; onClose: () => void; onToggle: () => void; onRequest: () => void }

export function ProductDetail({ item, label, selected, onClose, onToggle, onRequest }: Props) {
  return (
    <Modal open={!!item} onClose={onClose} title={item ? `Detalhes: ${item.name}` : 'Detalhes'}>
      {item && (
        <div className="overflow-y-auto" data-testid="product-detail">
          <div className="aspect-[4/3] w-full bg-gradient-to-b from-white to-areia"><Photo srcs={equipmentSources(item)} alt={item.name} eager sizes="(min-width: 640px) 576px, 100vw" /></div>
          <div className="p-5 sm:p-7">
            <span className="rounded-full bg-petroleo px-3 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-branco">{label}</span>
            <h2 className="mt-3 text-2xl font-extrabold">{item.name}</h2>
            <p className="mt-3 leading-relaxed text-petroleo/75">{item.description}</p>
            <p className="mt-4 rounded-xl bg-areia/60 p-3 text-xs leading-relaxed text-petroleo/70">A disponibilidade, o modelo e as condições do comodato são confirmados pela PRAX após a análise cadastral.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={onToggle} aria-pressed={selected} data-track={selected ? undefined : 'product_select_detail'} className={`btn ${selected ? 'border-2 border-cobre bg-cobre/15 text-petroleo' : 'btn-dark'}`}>
                {selected ? <><Icon name="check" size={16} strokeWidth={3} /> Selecionado (remover)</> : <><Icon name="plus" size={16} /> Selecionar equipamento</>}
              </button>
              <button type="button" onClick={() => { onClose(); onRequest(); }} data-track="cta_product_detail" className="btn-primary">Solicitar comodato <Icon name="arrowRight" size={16} /></button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
