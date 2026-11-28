import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import type { AuditItem, Paged } from '../../types';
import { formatDateTime } from '../../utils/format';

export function AuditPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paged<AuditItem> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get<Paged<AuditItem>>(`/api/admin/audit-logs?page=${page}&pageSize=30`).then(setData).catch((e) => setError(e.message)); }, [page]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return (
    <div>
      <h1 className="text-2xl font-extrabold">Auditoria</h1>
      <p className="mt-1 text-sm text-petroleo/60">Registro de decisões e alterações administrativas.</p>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      <ul className="mt-5 space-y-3 md:hidden" data-testid="audit-cards">
        {data?.items.map((l) => (
          <li key={l.id} className="card p-4 text-sm">
            <div className="flex items-start justify-between gap-2"><span className="font-mono text-xs font-bold">{l.action}</span><span className="shrink-0 text-xs text-petroleo/60">{formatDateTime(l.createdAt)}</span></div>
            <p className="mt-1.5 text-petroleo/80">{l.actorLabel ?? l.actorType}{l.toStatus ? ` · ${l.fromStatus ?? '—'} → ${l.toStatus}` : ''}</p>
            {l.registrationId && <Link className="mt-2 inline-block font-mono text-xs font-bold underline" to={`/admin/cadastros/${l.registrationId}`}>{l.protocol}</Link>}
          </li>
        ))}
      </ul>
      <div className="card mt-5 hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-petroleo text-xs uppercase tracking-wider text-branco"><tr>{['Data', 'Ação', 'Responsável', 'Cadastro', 'Detalhes'].map((h) => <th key={h} className="px-3 py-3">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-petroleo/10">
            {data?.items.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap px-3 py-2.5">{formatDateTime(l.createdAt)}</td>
                <td className="px-3 py-2.5 font-mono text-xs font-semibold">{l.action}</td>
                <td className="px-3 py-2.5">{l.actorLabel ?? l.actorType}</td>
                <td className="px-3 py-2.5">{l.registrationId ? <Link className="font-mono text-xs underline" to={`/admin/cadastros/${l.registrationId}`}>{l.protocol}</Link> : '—'}</td>
                <td className="max-w-xs truncate px-3 py-2.5 text-xs text-petroleo/70" title={JSON.stringify(l.details)}>{l.toStatus ? `${l.fromStatus ?? '—'} → ${l.toStatus}` : Object.keys(l.details).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <div className="mt-4 flex items-center justify-end gap-2 text-sm">
        <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button><span>Página {page} de {pages}</span>
        <button className="btn-outline btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima</button></div>}
    </div>
  );
}
