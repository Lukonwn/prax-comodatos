import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Modal } from '../../components/Modal';
import { api } from '../../services/api';
import type { AdminEquipmentItem, Category } from '../../types';

const CATEGORIES: Category[] = [
  { slug: 'geladeira-1-porta', label: 'Geladeira vertical de uma porta' }, { slug: 'geladeira-2-portas', label: 'Geladeira vertical de duas portas' },
  { slug: 'geladeira-3-portas', label: 'Geladeira vertical de três portas' }, { slug: 'balcao-refrigerado', label: 'Balcão refrigerado' },
  { slug: 'expositor', label: 'Expositor' }, { slug: 'cooler', label: 'Cooler' }, { slug: 'post-mix', label: 'Post-Mix' },
  { slug: 'mesa', label: 'Mesa' }, { slug: 'cadeira', label: 'Cadeira' },
];

export function EquipmentAdmin() {
  const [items, setItems] = useState<AdminEquipmentItem[] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<AdminEquipmentItem | 'new' | null>(null);
  const load = useCallback(() => api.get<{ items: AdminEquipmentItem[] }>('/api/admin/equipment').then((r) => setItems(r.items)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const run = async (fn: () => Promise<unknown>) => { setError(''); try { await fn(); await load(); } catch (e) { setError((e as Error).message); } };
  const move = (idx: number, dir: -1 | 1) => {
    if (!items) return;
    const ids = items.map((i) => i.id); const j = idx + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    run(() => api.post('/api/admin/equipment/reorder', { ids }));
  };
  const remove = (it: AdminEquipmentItem) => {
    const msg = it.requests > 0 ? `“${it.name}” já foi solicitado ${it.requests}x. Ele será apenas desativado para preservar o histórico. Continuar?` : `Excluir “${it.name}” definitivamente?`;
    if (confirm(msg)) run(() => api.del(`/api/admin/equipment/${it.id}`));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">Equipamentos</h1><p className="mt-1 text-sm text-petroleo/60">As alterações aparecem automaticamente no site público.</p></div>
        <button className="btn-primary" onClick={() => setEditing('new')} data-testid="new-equipment"><Icon name="plus" size={16} /> Novo equipamento</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-prax bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{error}</p>}
      <ul className="mt-6 space-y-3" data-testid="equipment-list">
        {items?.map((it, idx) => (
          <li key={it.id} className={`card flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap ${it.active ? '' : 'opacity-60'}`}>
            <img src={it.imageUrl ?? ''} alt="" className="h-16 w-24 shrink-0 rounded-lg bg-areia object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{it.name}</p>
              <p className="truncate text-xs text-petroleo/60">{CATEGORIES.find((c) => c.slug === it.category)?.label} · {it.requests} solicitação(ões)</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#C58B55]" checked={it.active} onChange={(e) => run(() => api.patch(`/api/admin/equipment/${it.id}`, { active: e.target.checked }))} /> Ativo</label>
            <div className="flex items-center gap-1">
              <button className="btn-outline btn-sm" aria-label="Subir" disabled={idx === 0} onClick={() => move(idx, -1)}><Icon name="up" size={14} /></button>
              <button className="btn-outline btn-sm" aria-label="Descer" disabled={idx === items.length - 1} onClick={() => move(idx, 1)}><Icon name="down" size={14} /></button>
              <button className="btn-outline btn-sm" aria-label={`Editar ${it.name}`} onClick={() => setEditing(it)}><Icon name="edit" size={14} /></button>
              <button className="btn-outline btn-sm text-red-800" aria-label={`Excluir ${it.name}`} onClick={() => remove(it)}><Icon name="trash" size={14} /></button>
            </div>
          </li>
        ))}
        {!items && !error && <li className="text-petroleo/60">Carregando…</li>}
      </ul>
      <EquipmentForm item={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />
    </div>
  );
}

function EquipmentForm({ item, onClose, onSaved }: { item: AdminEquipmentItem | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(''); const [description, setDescription] = useState(''); const [category, setCategory] = useState(CATEGORIES[0].slug);
  const [active, setActive] = useState(true); const [file, setFile] = useState<File | null>(null); const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const isNew = item === 'new';

  useEffect(() => {
    if (!item) return;
    const e = item === 'new' ? null : item;
    setName(e?.name ?? ''); setDescription(e?.description ?? ''); setCategory(e?.category ?? CATEGORIES[0].slug); setActive(e?.active ?? true);
    setFile(null); setPreview(e?.imageUrl ?? null); setError('');
  }, [item]);
  useEffect(() => { if (!file) return; const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); setBusy(true); setError('');
    const fd = new FormData();
    fd.set('name', name); fd.set('description', description); fd.set('category', category); fd.set('active', String(active));
    if (file) fd.set('image', file);
    try {
      if (isNew) await api.postForm('/api/admin/equipment', fd); else await api.patchForm(`/api/admin/equipment/${(item as AdminEquipmentItem).id}`, fd);
      onSaved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <Modal open={!!item} onClose={onClose} title={isNew ? 'Novo equipamento' : 'Editar equipamento'}>
      <form onSubmit={submit} className="space-y-4 overflow-y-auto p-6">
        <h2 className="text-xl font-extrabold">{isNew ? 'Novo equipamento' : 'Editar equipamento'}</h2>
        <label className="block"><span className="field-label">Nome</span><input className="field" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block"><span className="field-label">Descrição</span><textarea className="field min-h-[90px]" maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <label className="block"><span className="field-label">Categoria</span>
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select></label>
        <div>
          <span className="field-label">Imagem (PNG, JPG ou WebP — até 2 MB)</span>
          <div className="flex items-center gap-4">
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-areia">{preview && <img src={preview} alt="Pré-visualização" className="h-full w-full object-cover" />}</div>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" data-testid="image-input" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#C58B55]" checked={active} onChange={(e) => setActive(e.target.checked)} /> Visível no site</label>
        {error && <p role="alert" className="rounded-prax bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-outline" onClick={onClose}>Cancelar</button><button className="btn-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button></div>
      </form>
    </Modal>
  );
}
