import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DailyBars, DonutChart, HBars } from '../../components/admin/Charts';
import { Icon, IconName } from '../../components/Icon';
import { api } from '../../services/api';
import type { DashboardData } from '../../types';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get<DashboardData>('/api/admin/dashboard').then(setData).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="text-red-700">{error}</p>;
  if (!data) return <p className="text-petroleo/60">Carregando indicadores…</p>;
  const t = data.totals;
  const cards: { label: string; value: number; icon: IconName; to: string; tone: string }[] = [
    { label: 'Total de cadastros', value: t.total, icon: 'list', to: '/admin/cadastros', tone: 'bg-petroleo text-branco' },
    { label: 'Cadastros de hoje', value: t.today, icon: 'clock', to: '/admin/cadastros', tone: 'bg-white' },
    { label: 'Aprovados automaticamente', value: t.approvedAutomatic, icon: 'check', to: '/admin/cadastros?status=approved_automatic', tone: 'bg-white' },
    { label: 'Aguardando análise', value: t.pendingManualReview, icon: 'alert', to: '/admin/cadastros?status=pending_manual_review', tone: 'bg-cobre-100 ring-1 ring-cobre/50' },
    { label: 'Aprovados manualmente', value: t.approvedManual, icon: 'shield', to: '/admin/cadastros?status=approved_manual', tone: 'bg-white' },
    { label: 'Recusados', value: t.rejected, icon: 'x', to: '/admin/cadastros?status=rejected', tone: 'bg-white' },
  ];
  const slices = [
    { label: 'Aprovados (automático)', value: t.approvedAutomatic, color: '#059669' },
    { label: 'Aprovados (manual)', value: t.approvedManual, color: '#204858' },
    { label: 'Aguardando análise', value: t.pendingManualReview, color: '#C58B55' },
    { label: 'Recusados', value: t.rejected, color: '#B91C1C' },
  ];
  return (
    <div>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Dashboard</h1>
      <p className="mt-1 text-sm text-petroleo/60">Visão geral dos cadastros recebidos.</p>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3" data-testid="kpis">
        {cards.map((c) => (
          <li key={c.label}>
            <Link to={c.to} className={`card group relative block h-full overflow-hidden p-4 transition hover:-translate-y-0.5 hover:shadow-lift sm:p-5 ${c.tone}`}>
              <Icon name={c.icon} size={22} className="mb-3 text-cobre" />
              <p className="font-display text-3xl font-extrabold sm:text-4xl">{c.value}</p>
              <p className="mt-1 text-[0.7rem] font-bold uppercase leading-tight tracking-wider opacity-70 sm:text-xs">{c.label}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold">Situação dos cadastros</h2><div className="mt-5"><DonutChart slices={slices} centerLabel="cadastros" /></div></section>
        <section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold">Cadastros nos últimos 14 dias</h2><div className="mt-4"><DailyBars data={data.daily} /></div></section>
      </div>

      <section className="card mt-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Equipamentos mais solicitados</h2>
        {data.topEquipment.every((e) => e.requests === 0)
          ? <p className="mt-3 text-sm text-petroleo/60">Ainda não há solicitações.</p>
          : <div className="mt-5"><HBars rows={data.topEquipment.map((e) => ({ id: e.id, label: e.name, value: e.requests }))} /></div>}
      </section>
    </div>
  );
}
