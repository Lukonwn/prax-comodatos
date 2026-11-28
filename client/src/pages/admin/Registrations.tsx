import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { api } from '../../services/api';
import type { Paged, RegistrationListItem } from '../../types';
import { formatCnpj, formatDate, formatDateTime, STATUS_LABEL, UFS } from '../../utils/format';

const SORTS = [
  { v: 'created_at', l: 'Mais recentes' }, { v: 'trade_name', l: 'Nome' }, { v: 'city', l: 'Cidade' },
  { v: 'opening', l: 'Abertura' }, { v: 'days', l: 'Dias' }, { v: 'status', l: 'Status' },
];
const COLS: { key: string; label: string; sort?: string }[] = [
  { key: 'protocol', label: 'Protocolo' }, { key: 'date', label: 'Data', sort: 'created_at' }, { key: 'cnpj', label: 'CNPJ' },
  { key: 'name', label: 'Estabelecimento', sort: 'trade_name' }, { key: 'city', label: 'Cidade/UF', sort: 'city' },
  { key: 'open', label: 'Abertura · dias', sort: 'opening' }, { key: 'eq', label: 'Equipamentos' }, { key: 'status', label: 'Status', sort: 'status' },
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
      <h1 className="text-2xl font-extrabold sm:text-3xl">Cadastros</h1>

      <div className="card mt-5 space-y-3 p-3 sm:p-4">
        <label className="relative block"><span className="sr-only">Buscar</span>
          <Icon name="search" size={18} className="absolute left-3.5 top-3.5 text-petroleo/40" />
          <input className="field pl-10" type="search" enterKeyHint="search" placeholder="Protocolo, CNPJ, nome, cidade ou e-mail" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por status">
          {[{ v: '', l: 'Todos' }, ...Object.entries(STATUS_LABEL).map(([v, l]) => ({ v, l }))].map((o) => (
            <button key={o.v} type="button" aria-pressed={status === o.v} onClick={() => update({ status: o.v })}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${status === o.v ? 'bg-petroleo text-branco' : 'bg-white text-petroleo ring-1 ring-petroleo/15 hover:ring-petroleo/40'}`}>{o.l}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <select className="field" aria-label="Filtrar por estado" value={state} onChange={(e) => update({ state: e.target.value })}>
            <option value="">Todas as UFs</option>{UFS.map((u) => <option key={u}>{u}</option>)}
          </select>
          <select className="field" aria-label="Ordenar por" value={sort} onChange={(e) => update({ sort: e.target.value })}>{SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
          <button type="button" className="btn-outline col-span-2 sm:col-span-1" onClick={() => update({ order: order === 'desc' ? 'asc' : 'desc' })} aria-label="Inverter ordem"><Icon name={order === 'desc' ? 'down' : 'up'} size={16} /> {order === 'desc' ? 'Decrescente' : 'Crescente'}</button>
        </div>
      </div>

      {error && <p className="mt-4 text-red-700">{error}</p>}
      {!data && !error && <p className="mt-6 text-petroleo/60">Carregando…</p>}
      {data && !data.items.length && <p className="card mt-4 p-10 text-center text-petroleo/60">Nenhum cadastro encontrado.</p>}

      {/* Celular e tablet: cartões (sem rolagem horizontal) */}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:hidden" data-testid="registrations-cards">
        {data?.items.map((r) => (
          <li key={r.id}>
            <Link to={`/admin/cadastros/${r.id}`} aria-label={`Ver cadastro ${r.protocol}`} className="card block p-4 transition hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.99]">
              <div className="flex items-start justify-between gap-2"><span className="font-mono text-xs font-bold text-petroleo/70">{r.protocol}</span><StatusBadge status={r.status} /></div>
              <p className="mt-2 text-base font-extrabold leading-snug">{r.tradeName}</p>
              <p className="mt-0.5 font-mono text-xs text-petroleo/60">{formatCnpj(r.cnpj)}</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div><dt className="font-bold uppercase tracking-wider text-petroleo/45">Cidade</dt><dd className="font-semibold">{r.city} / {r.state}</dd></div>
                <div><dt className="font-bold uppercase tracking-wider text-petroleo/45">Cadastro</dt><dd className="font-semibold">{formatDateTime(r.createdAt)}</dd></div>
                <div><dt className="font-bold uppercase tracking-wider text-petroleo/45">Abertura</dt><dd className="font-semibold">{formatDate(r.openingDate)}{r.daysExisting != null ? ` · ${r.daysExisting} d` : ''}</dd></div>
                <div><dt className="font-bold uppercase tracking-wider text-petroleo/45">Situação</dt><dd className="font-semibold">{r.cnpjSituation ?? '—'}</dd></div>
              </dl>
              <p className="mt-3 line-clamp-2 text-xs text-petroleo/70">{r.equipment.join(' · ')}</p>
            </Link>
          </li>
        ))}
      </ul>

      {/* Telas largas: tabela */}
      {data && data.items.length > 0 && (
        <div className="card mt-4 hidden overflow-x-auto 2xl:block">
          <table className="w-full text-left text-xs" data-testid="registrations-table">
            <thead className="bg-petroleo text-[0.68rem] uppercase tracking-wider text-branco">
              <tr>{COLS.map((c) => (
                <th key={c.key} className="whitespace-nowrap px-2.5 py-3 font-bold" aria-sort={c.sort && sort === c.sort ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.sort ? <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-cobre" onClick={() => update({ sort: c.sort!, order: sort === c.sort && order === 'desc' ? 'asc' : 'desc' })}>{c.label}{sort === c.sort && <Icon name={order === 'asc' ? 'up' : 'down'} size={12} />}</button> : c.label}
                </th>))}<th className="px-2.5" /></tr>
            </thead>
            <tbody className="divide-y divide-petroleo/10">
              {data.items.map((r) => (
                <tr key={r.id} className="hover:bg-areia/40">
                  <td className="whitespace-nowrap px-2.5 py-3 font-mono font-semibold">{r.protocol}</td>
                  <td className="whitespace-nowrap px-2.5 py-3">{formatDate(r.createdAt)}</td>
                  <td className="whitespace-nowrap px-2.5 py-3 font-mono">{formatCnpj(r.cnpj)}</td>
                  <td className="max-w-[170px] truncate px-2.5 py-3 font-bold" title={r.tradeName}>{r.tradeName}</td>
                  <td className="whitespace-nowrap px-2.5 py-3">{r.city}/{r.state}</td>
                  <td className="whitespace-nowrap px-2.5 py-3">{formatDate(r.openingDate)}{r.daysExisting != null ? ` · ${r.daysExisting} d` : ''}</td>
                  <td className="max-w-[150px] truncate px-2.5 py-3" title={r.equipment.join(', ')}>{r.equipment.join(', ')}</td>
                  <td className="px-2.5 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-2.5 py-3"><Link to={`/admin/cadastros/${r.id}`} className="btn-outline btn-sm" aria-label={`Ver cadastro ${r.protocol}`}><Icon name="eye" size={14} /></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-petroleo/70">{data.total} cadastro(s)</span>
          <div className="flex items-center gap-2">
            <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Anterior</button>
            <span className="tabular-nums">{page} / {totalPages}</span>
            <button className="btn-outline btn-sm" disabled={page >= totalPages} onClick={() => update({ page: String(page + 1) })}>Próxima</button>
          </div>
        </div>
      )}
    </div>
  );
}
