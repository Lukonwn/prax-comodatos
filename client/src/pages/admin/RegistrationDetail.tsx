import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { StatusBadge } from '../../components/StatusBadge';
import { api } from '../../services/api';
import type { RegistrationDetail } from '../../types';
import { formatCnpj, formatDate, formatDateTime, formatPhone, STATUS_LABEL } from '../../utils/format';

const ACTION_LABEL: Record<string, string> = {
  'registration.created': 'Cadastro recebido', 'registration.approved_manual': 'Aprovado manualmente', 'registration.rejected': 'Recusado',
};

export function RegistrationDetailPage() {
  const { id } = useParams();
  const [r, setR] = useState<RegistrationDetail | null>(null);
  const [error, setError] = useState('');
  const [justification, setJustification] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => api.get<RegistrationDetail>(`/api/admin/registrations/${id}`).then(setR).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const act = async (status: 'approved_manual' | 'rejected') => {
    setBusy(true); setActionError('');
    try { await api.patch(`/api/admin/registrations/${id}/status`, { status, justification }); setJustification(''); await load(); }
    catch (e) { setActionError((e as Error).message); } finally { setBusy(false); }
  };

  if (error) return <p className="text-red-700">{error}</p>;
  if (!r) return <p className="text-petroleo/60">Carregando…</p>;
  const canApprove = r.status === 'pending_manual_review' || r.status === 'rejected';
  const canReject = r.status !== 'rejected';

  return (
    <div>
      <Link to="/admin/cadastros" className="inline-flex items-center gap-1 text-sm font-semibold text-petroleo/70 hover:text-petroleo"><Icon name="arrowLeft" size={14} /> Voltar</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{r.tradeName}</h1><StatusBadge status={r.status} />
      </div>
      <p className="mt-1 font-mono text-sm text-petroleo/60">{r.protocol} · recebido em {formatDateTime(r.createdAt)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Decisão">
            <p className="text-sm"><b>Origem:</b> {r.decisionSource === 'system' ? 'Sistema (regra automática)' : 'Administrador'} · {formatDateTime(r.decidedAt)}</p>
            <p className="mt-2 rounded-prax bg-areia/60 p-3 text-sm">{r.decisionReason}</p>
          </Section>
          <Section title="Consulta cadastral (BrasilAPI)">
            <Grid items={[['CNPJ', formatCnpj(r.cnpj)], ['Razão social', r.razaoSocial ?? '—'], ['Situação cadastral', r.cnpjSituation ?? '—'], ['Data de abertura', formatDate(r.openingDate)],
              ['Dias de existência', r.daysExisting != null ? String(r.daysExisting) : '—'], ['Data da consulta', formatDateTime(r.cnpjCheckedAt)]]} />
            {r.cnpjLookupError && <p className="mt-3 text-sm text-amber-800">Falha na consulta: {r.cnpjLookupError}</p>}
            <p className="mt-3 flex gap-2 text-xs text-petroleo/60"><Icon name="alert" size={14} className="mt-0.5 shrink-0" />A situação cadastral vem de fonte pública e pode estar defasada em relação à Receita Federal. Não é confirmação em tempo real.</p>
          </Section>
          <Section title="Estabelecimento e contato">
            <Grid items={[['Endereço', `${r.street}, ${r.number}${r.complement ? ` — ${r.complement}` : ''}`], ['Bairro', r.neighborhood], ['Cidade / UF', `${r.city} / ${r.state}`], ['CEP', r.cep.replace(/^(\d{5})(\d{3})$/, '$1-$2')],
              ['E-mail', r.email], ['Celular / WhatsApp', formatPhone(r.phone)], ['Já está aberto?', r.alreadyOpen ? 'Sim' : 'Não']]} />
          </Section>
          <Section title="Perfil comercial">
            <Grid items={[['Faturamento médio mensal', r.monthlyRevenueLabel], ['Horário de funcionamento', r.openingHours], ['Restrições para entregas', r.deliveryRestrictions ?? '—'], ['Observações', r.notes ?? '—'], ['Consentimento LGPD', formatDateTime(r.consentAt)]]} />
          </Section>
          <Section title={`Equipamentos solicitados (${r.equipmentItems.length})`}>
            <ul className="flex flex-wrap gap-2">{r.equipmentItems.map((e) => <li key={e.id} className="rounded-full bg-petroleo px-3 py-1 text-xs font-semibold text-branco">{e.name}</li>)}</ul>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Análise manual">
            {canApprove || canReject ? (
              <>
                <label className="field-label" htmlFor="just">Justificativa (obrigatória)</label>
                <textarea id="just" className="field min-h-[110px]" value={justification} onChange={(e) => setJustification(e.target.value)} maxLength={1000} placeholder="Descreva o motivo da decisão (mín. 10 caracteres)" />
                {actionError && <p role="alert" className="field-error">{actionError}</p>}
                <div className="mt-3 flex flex-col gap-2">
                  {canApprove && <button className="btn-dark" disabled={busy || justification.trim().length < 10} onClick={() => act('approved_manual')} data-testid="approve">Aprovar manualmente</button>}
                  {canReject && <button className="btn-outline border-red-700/40 text-red-800 hover:bg-red-50" disabled={busy || justification.trim().length < 10} onClick={() => act('rejected')} data-testid="reject">Recusar</button>}
                </div>
              </>
            ) : <p className="text-sm text-petroleo/60">Nenhuma ação disponível.</p>}
          </Section>
          <Section title="Histórico">
            <ol className="space-y-4 border-l-2 border-cobre/40 pl-4" data-testid="history">
              {r.history.map((h) => (
                <li key={h.id} className="relative text-sm">
                  <span className="absolute -left-[1.3rem] top-1.5 h-2.5 w-2.5 rounded-full bg-cobre" />
                  <p className="font-semibold">{ACTION_LABEL[h.action] ?? h.action}</p>
                  <p className="text-xs text-petroleo/60">{formatDateTime(h.createdAt)} · {h.actorLabel ?? h.actorType}</p>
                  {h.toStatus && <p className="mt-0.5 text-xs">{h.fromStatus ? `${STATUS_LABEL[h.fromStatus]} → ` : ''}{STATUS_LABEL[h.toStatus]}</p>}
                  {(h.details?.justification || h.details?.reason) && <p className="mt-1 rounded bg-areia/60 p-2 text-xs">{h.details.justification ?? h.details.reason}</p>}
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </div>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="card p-5"><h2 className="mb-3 text-base font-bold">{title}</h2>{children}</section>
);
const Grid = ({ items }: { items: [string, string][] }) => (
  <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{items.map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-wider text-petroleo/50">{k}</dt><dd className="mt-0.5 break-words font-medium">{v}</dd></div>)}</dl>
);
