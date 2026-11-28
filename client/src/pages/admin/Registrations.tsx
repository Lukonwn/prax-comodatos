import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { api } from '../../services/api';
import type { Paged, RegistrationListItem } from '../../types';
import { formatCnpj, formatDate, formatDateTime, STATUS_LABEL, UFS } from '../../utils/format';

const COLS: { key: string; label: string; sort?: string }[] = [
  { key: 'protocol', label: 'Protocolo' }, { key: 'date', label: 'Data', sort: 'created_at' }, { key: 'cnpj', label: 'CNPJ' },
  { key: 'name', label: 'Estabelecimento', sort: 'trade_name' }, { key: 'city', label: 'Cidade', sort: 'city' }, { key: 'uf', label: 'UF' },
  { key: 'open', label: 'Abertura', sort: 'opening' }, { key: 'days', label: 'Dias', sort: 'days' }, { key: 'sit', label: 'Situação' },
  { key: 'eq', label: 'Equipamentos' }, { key: 'status', label: 'Status', sort: 'status' },
];

export function Registrations() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const status = sp.get('status') ?? '';
  const state = sp.get('state') ?? '';
  const sort = sp.get('sort') ?? 'created_at';
  const order = sp.get('order') ?? 'desc';
  const page = Number(sp.get('page') ?? 1);
  const [search, setSearch] = useState(q);
  const [data, setData] = useState<Paged<RegistrationListItem> | null>(null);
  const [error, setError] = useState('');

  const update = (patch: Record<string, string>) => {
    const n = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) (v ? n.set(k, v) : n.delete(k));
    if (!('page' in patch)) n.delete('page');
    setSp(n, { replace: true });
  };
  useEffect(() => { const t = setTimeout(() => search !== q && update({ q: search }), 350); return () => clearTimeout(t); }, [search]); // eslint-disable-line

  useEffect(() => {
    const p = new URLSearchParams({ sort, order, page: String(page), pageSize: '15' });
    if (q) p.set('q', q); if (status) p.set('status', status); if (state) p.set('state', state);
    setError('');
    api.get<Paged<RegistrationListItem>>(`/api/admin/registrations?${p}`).then(setData).catch((e) => setError(e.message));
  }, [q, status, state, sort, order, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div>
      <h1 className="text-2xl font-extrabold">Cadastros</h1>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative block"><span className="sr-only">Buscar</span>
          <Icon name="search" size={16} className="absolute left-3 top-3 text-petroleo/40" />
          <input className="field pl-9" placeholder="Buscar por protocolo, CNPJ, nome, cidade ou e-mail" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <select className="field" aria-label="Filtrar por status" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Todos os status</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="field" aria-label="Filtrar por estado" value={state} onChange={(e) => update({ state: e.target.value })}>
          <option value="">Todos os estados</option>{UFS.map((u) => <option key={u}>{u}</option>)}
        </select>
      </div>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm" data-testid="registrations-table">
          <thead className="bg-petroleo text-xs uppercase tracking-wider text-branco">
            <tr>{COLS.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-3 py-3 font-bold" aria-sort={c.sort && sort === c.sort ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                {c.sort ? <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-cobre" onClick={() => update({ sort: c.sort!, order: sort === c.sort && order === 'desc' ? 'asc' : 'desc' })}>
                  {c.label}{sort === c.sort && <Icon name={order === 'asc' ? 'up' : 'down'} size={12} />}</button> : c.label}
              </th>))}<th className="px-3" /></tr>
          </thead>
          <tbody className="divide-y divide-petroleo/10">
            {data?.items.map((r) => (
              <tr key={r.id} className="hover:bg-areia/40">
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs font-semibold">{r.protocol}</td>
                <td className="whitespace-nowrap px-3 py-3">{formatDateTime(r.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{formatCnpj(r.cnpj)}</td>
                <td className="max-w-[200px] truncate px-3 py-3 font-semibold" title={r.tradeName}>{r.tradeName}</td>
                <td className="px-3 py-3">{r.city}</td><td className="px-3 py-3">{r.state}</td>
                <td className="whitespace-nowrap px-3 py-3">{formatDate(r.openingDate)}</td>
                <td className="px-3 py-3 tabular-nums">{r.daysExisting ?? '—'}</td>
                <td className="px-3 py-3">{r.cnpjSituation ?? '—'}</td>
                <td className="max-w-[220px] px-3 py-3 text-xs">{r.equipment.join(', ')}</td>
                <td className="px-3 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-3 py-3"><Link to={`/admin/cadastros/${r.id}`} className="btn-outline btn-sm" aria-label={`Ver cadastro ${r.protocol}`}><Icon name="eye" size={14} /> Ver</Link></td>
              </tr>
            ))}
            {data && !data.items.length && <tr><td colSpan={12} className="px-3 py-10 text-center text-petroleo/60">Nenhum cadastro encontrado.</td></tr>}
            {!data && !error && <tr><td colSpan={12} className="px-3 py-10 text-center text-petroleo/60">Carregando…</td></tr>}
          </tbody>
        </table>
      </div>
      {data && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-petroleo/70">{data.total} cadastro(s)</span>
          <div className="flex items-center gap-2">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Anterior</button>
            <span className="tabular-nums">Página {page} de {totalPages}</span>
            <button className="btn-outline btn-sm" disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>Próxima</button>
          </div>
        </div>
      )}
    </div>
  );
}
