import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import type { DashboardData } from '../../types';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get<DashboardData>('/api/admin/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="text-red-700">{error}</p>;
  if (!data) return <p className="text-petroleo/60">Carregando indicadores…</p>;
  const t = data.totals;
  const cards = [
    { label: 'Total de cadastros', value: t.total, tone: 'bg-petroleo text-branco', to: '/admin/cadastros' },
    { label: 'Cadastros de hoje', value: t.today, tone: 'bg-white', to: '/admin/cadastros' },
    { label: 'Aprovados automaticamente', value: t.approvedAutomatic, tone: 'bg-white', to: '/admin/cadastros?status=approved_automatic' },
    { label: 'Aguardando análise', value: t.pendingManualReview, tone: 'bg-cobre-100 ring-1 ring-cobre/40', to: '/admin/cadastros?status=pending_manual_review' },
    { label: 'Aprovados manualmente', value: t.approvedManual, tone: 'bg-white', to: '/admin/cadastros?status=approved_manual' },
    { label: 'Recusados', value: t.rejected, tone: 'bg-white', to: '/admin/cadastros?status=rejected' },
  ];
  const max = Math.max(1, ...data.topEquipment.map((e) => e.requests));
  return (
    <div>
      <h1 className="text-2xl font-extrabold">Dashboard</h1>
      <p className="mt-1 text-sm text-petroleo/60">Visão geral dos cadastros recebidos.</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="kpis">
        {cards.map((c) => (
          <li key={c.label}><Link to={c.to} className={`card block p-5 transition hover:-translate-y-0.5 hover:shadow-lift ${c.tone}`}>
            <p className="text-xs font-bold uppercase tracking-wider opacity-70">{c.label}</p>
            <p className="mt-2 font-display text-4xl font-extrabold">{c.value}</p>
          </Link></li>
        ))}
      </ul>
      <section className="card mt-8 p-6">
        <h2 className="text-lg font-bold">Equipamentos mais solicitados</h2>
        {data.topEquipment.every((e) => e.requests === 0) ? <p className="mt-3 text-sm text-petroleo/60">Ainda não há solicitações.</p> : (
          <ul className="mt-4 space-y-3">
            {data.topEquipment.map((e) => (
              <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 text-sm">
                <span className="truncate font-semibold">{e.name}</span><span className="font-bold tabular-nums">{e.requests}</span>
                <span className="col-span-2 h-2 overflow-hidden rounded-full bg-areia"><span className="block h-full rounded-full bg-cobre" style={{ width: `${(e.requests / max) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
