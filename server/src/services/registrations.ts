import { z } from 'zod';
import { query, withTransaction } from '../database/pool';
import { ApiError } from '../utils/errors';
import { isValidCnpj, normalizeCnpj } from '../utils/cnpj';
import { isValidCep, normalizeCep } from '../utils/cep';
import { generateProtocol } from '../utils/protocol';
import { CnpjData, lookupCnpj } from './brasilapi';
import { decide, RegistrationStatus } from './approval';
import { writeAudit } from './audit';

export const REVENUE_OPTIONS = [
  'ate_20k',
  '20k_50k',
  '50k_100k',
  '100k_300k',
  'acima_300k',
] as const;
export const REVENUE_LABELS: Record<(typeof REVENUE_OPTIONS)[number], string> = {
  ate_20k: 'Até R$ 20 mil',
  '20k_50k': 'De R$ 20 mil a R$ 50 mil',
  '50k_100k': 'De R$ 50 mil a R$ 100 mil',
  '100k_300k': 'De R$ 100 mil a R$ 300 mil',
  acima_300k: 'Acima de R$ 300 mil',
};

const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'] as const;
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));

export const registrationSchema = z.object({
  cnpj: z.string().refine(isValidCnpj, 'CNPJ inválido').transform(normalizeCnpj),
  cep: z.string().refine(isValidCep, 'CEP inválido').transform(normalizeCep),
  tradeName: z.string().trim().min(2, 'Informe o nome do estabelecimento').max(150),
  street: z.string().trim().min(2).max(200),
  number: z.string().trim().min(1).max(20),
  complement: optionalText(100),
  neighborhood: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().toUpperCase().pipe(z.enum(UFS)),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => /^[1-9]{2}9?\d{8}$/.test(v), 'Telefone inválido'),
  alreadyOpen: z.boolean(),
  monthlyRevenue: z.enum(REVENUE_OPTIONS),
  openingHours: z.string().trim().min(3).max(200),
  deliveryRestrictions: optionalText(500),
  notes: optionalText(1000),
  equipmentIds: z.array(z.number().int().positive()).min(1, 'Selecione ao menos um equipamento').max(30),
  consent: z.literal(true, { error: 'É necessário aceitar a Política de Privacidade' }),
});
export type RegistrationInput = z.infer<typeof registrationSchema>;

export async function createRegistration(input: RegistrationInput) {
  // A decisão é sempre tomada aqui, com consulta feita pelo backend.
  let lookup: CnpjData | null = null;
  let lookupError: string | null = null;
  try {
    lookup = await lookupCnpj(input.cnpj, { fresh: true });
  } catch (err) {
    lookupError = (err as Error).message;
  }
  const decision = decide(lookup);
  const equipmentIds = [...new Set(input.equipmentIds)];

  return withTransaction(async (client) => {
    const dup = await client.query(
      `SELECT 1 FROM registrations WHERE cnpj = $1 AND status IN ('approved_automatic','approved_manual','pending_manual_review') LIMIT 1`,
      [input.cnpj],
    );
    if (dup.rowCount) {
      throw new ApiError(409, 'duplicate', 'Já existe uma solicitação em andamento ou aprovada para este CNPJ. Entre em contato com a PRAX.');
    }
    const eq = await client.query('SELECT id FROM equipment WHERE id = ANY($1::bigint[]) AND active', [equipmentIds]);
    if (eq.rowCount !== equipmentIds.length) throw new ApiError(400, 'invalid_equipment', 'Um ou mais equipamentos selecionados não estão disponíveis.');

    for (let attempt = 0; attempt < 5; attempt++) {
      const protocol = generateProtocol();
      const ins = await client.query(
        `INSERT INTO registrations (
           protocol, cnpj, razao_social, trade_name, cep, street, number, complement, neighborhood, city, state,
           email, phone, already_open, monthly_revenue, opening_hours, delivery_restrictions, notes, consent_at,
           cnpj_opening_date, cnpj_situation, cnpj_days_existing, cnpj_checked_at, cnpj_lookup_error,
           status, decision_reason, decision_source)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18, now(),
                 $19,$20,$21,$22,$23,$24,$25,$26)
         ON CONFLICT (protocol) DO NOTHING RETURNING id`,
        [
          protocol, input.cnpj, lookup?.razaoSocial ?? null, input.tradeName, input.cep, input.street, input.number,
          input.complement, input.neighborhood, input.city, input.state, input.email, input.phone, input.alreadyOpen,
          input.monthlyRevenue, input.openingHours, input.deliveryRestrictions, input.notes,
          lookup?.openingDate ?? null, lookup?.situation ?? null, decision.daysExisting,
          lookup ? lookup.checkedAt : new Date().toISOString(), lookupError,
          decision.status, decision.reason, decision.source,
        ],
      );
      if (!ins.rowCount) continue;
      const id = Number(ins.rows[0].id);
      for (const eid of equipmentIds) {
        await client.query('INSERT INTO registration_equipment (registration_id, equipment_id) VALUES ($1,$2)', [id, eid]);
      }
      await writeAudit(
        {
          registrationId: id,
          entityId: id,
          action: 'registration.created',
          actorType: 'system',
          actorLabel: 'sistema',
          toStatus: decision.status,
          details: {
            reason: decision.reason,
            daysExisting: decision.daysExisting,
            cnpjSituation: lookup?.situation ?? null,
            cnpjOpeningDate: lookup?.openingDate ?? null,
            lookupError,
            equipmentIds,
          },
        },
        client,
      );
      return { protocol, status: decision.status as RegistrationStatus };
    }
    throw new ApiError(500, 'protocol_failed', 'Não foi possível gerar o protocolo. Tente novamente.');
  });
}

/** Dados mínimos para o público: nunca expõe dados pessoais. */
export async function getPublicByProtocol(protocol: string) {
  const { rows } = await query('SELECT protocol, status, created_at FROM registrations WHERE protocol = $1', [protocol]);
  const r = rows[0];
  if (!r) return null;
  return { protocol: r.protocol, status: r.status as RegistrationStatus, createdAt: r.created_at };
}

// ---------------- Administração ----------------

const SORTABLE: Record<string, string> = {
  created_at: 'r.created_at',
  trade_name: 'lower(r.trade_name)',
  status: 'r.status',
  days: 'r.cnpj_days_existing',
  opening: 'r.cnpj_opening_date',
  city: 'lower(r.city)',
};

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(['approved_automatic', 'pending_manual_review', 'approved_manual', 'rejected']).optional(),
  state: z.string().trim().toUpperCase().length(2).optional(),
  sort: z.enum(Object.keys(SORTABLE) as [string, ...string[]]).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20),
});

const listRow = (r: any) => ({
  id: Number(r.id),
  protocol: r.protocol,
  createdAt: r.created_at,
  cnpj: r.cnpj,
  tradeName: r.trade_name,
  city: r.city,
  state: r.state,
  openingDate: r.cnpj_opening_date,
  daysExisting: r.cnpj_days_existing,
  cnpjSituation: r.cnpj_situation,
  status: r.status,
  equipment: r.equipment ?? [],
});

export async function listRegistrations(q: z.infer<typeof listQuerySchema>) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (q.q) {
    params.push(`%${q.q.replace(/[%_\\]/g, '\\$&')}%`);
    const p = `$${params.length}`;
    where.push(`(r.trade_name ILIKE ${p} OR r.razao_social ILIKE ${p} OR r.protocol ILIKE ${p} OR r.cnpj ILIKE ${p} OR r.city ILIKE ${p} OR r.email ILIKE ${p})`);
  }
  if (q.status) { params.push(q.status); where.push(`r.status = $${params.length}`); }
  if (q.state) { params.push(q.state); where.push(`r.state = $${params.length}`); }
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = Number((await query(`SELECT count(*) FROM registrations r ${w}`, params)).rows[0].count);
  params.push(q.pageSize, (q.page - 1) * q.pageSize);
  const { rows } = await query(
    `SELECT r.*, COALESCE((SELECT array_agg(e.name ORDER BY e.sort_order)
                             FROM registration_equipment re JOIN equipment e ON e.id = re.equipment_id
                            WHERE re.registration_id = r.id), '{}') AS equipment
       FROM registrations r ${w}
      ORDER BY ${SORTABLE[q.sort]} ${q.order === 'asc' ? 'ASC' : 'DESC'} NULLS LAST, r.id DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { items: rows.map(listRow), total, page: q.page, pageSize: q.pageSize };
}

export async function getRegistrationDetail(id: number) {
  const { rows } = await query('SELECT * FROM registrations WHERE id = $1', [id]);
  const r = rows[0];
  if (!r) return null;
  const eq = await query(
    `SELECT e.id, e.name, e.category FROM registration_equipment re JOIN equipment e ON e.id = re.equipment_id
      WHERE re.registration_id = $1 ORDER BY e.sort_order`,
    [id],
  );
  const logs = await query(
    `SELECT l.id, l.action, l.actor_type, l.actor_label, l.from_status, l.to_status, l.details, l.created_at
       FROM registration_audit_logs l WHERE l.registration_id = $1 ORDER BY l.created_at DESC, l.id DESC`,
    [id],
  );
  return {
    ...listRow({ ...r, equipment: eq.rows.map((e) => e.name) }),
    razaoSocial: r.razao_social,
    cep: r.cep,
    street: r.street,
    number: r.number,
    complement: r.complement,
    neighborhood: r.neighborhood,
    email: r.email,
    phone: r.phone,
    alreadyOpen: r.already_open,
    monthlyRevenue: r.monthly_revenue,
    monthlyRevenueLabel: REVENUE_LABELS[r.monthly_revenue as keyof typeof REVENUE_LABELS] ?? r.monthly_revenue,
    openingHours: r.opening_hours,
    deliveryRestrictions: r.delivery_restrictions,
    notes: r.notes,
    consentAt: r.consent_at,
    cnpjCheckedAt: r.cnpj_checked_at,
    cnpjLookupError: r.cnpj_lookup_error,
    decisionReason: r.decision_reason,
    decisionSource: r.decision_source,
    decidedAt: r.decided_at,
    equipmentItems: eq.rows.map((e) => ({ id: Number(e.id), name: e.name, category: e.category })),
    history: logs.rows.map((l) => ({
      id: Number(l.id), action: l.action, actorType: l.actor_type, actorLabel: l.actor_label,
      fromStatus: l.from_status, toStatus: l.to_status, details: l.details, createdAt: l.created_at,
    })),
  };
}

export const statusChangeSchema = z.object({
  status: z.enum(['approved_manual', 'rejected']),
  justification: z.string().trim().min(10, 'Informe uma justificativa (mínimo de 10 caracteres)').max(1000),
});

const ALLOWED_FROM: Record<'approved_manual' | 'rejected', RegistrationStatus[]> = {
  approved_manual: ['pending_manual_review', 'rejected'],
  rejected: ['pending_manual_review', 'approved_automatic', 'approved_manual'],
};

export async function changeStatus(id: number, input: z.infer<typeof statusChangeSchema>, admin: { adminId: number; email: string }) {
  return withTransaction(async (client) => {
    const cur = await client.query('SELECT status FROM registrations WHERE id = $1 FOR UPDATE', [id]);
    if (!cur.rowCount) throw new ApiError(404, 'not_found', 'Cadastro não encontrado.');
    const from = cur.rows[0].status as RegistrationStatus;
    if (!ALLOWED_FROM[input.status].includes(from)) {
      throw new ApiError(409, 'invalid_transition', 'Esta alteração de status não é permitida para o estado atual do cadastro.');
    }
    await client.query(
      `UPDATE registrations SET status = $1, decision_reason = $2, decision_source = 'admin', decided_at = now(), decided_by = $3 WHERE id = $4`,
      [input.status, input.justification, admin.adminId, id],
    );
    await writeAudit(
      {
        registrationId: id, entityId: id, action: input.status === 'rejected' ? 'registration.rejected' : 'registration.approved_manual',
        actorType: 'admin', actorAdminId: admin.adminId, actorLabel: admin.email,
        fromStatus: from, toStatus: input.status, details: { justification: input.justification },
      },
      client,
    );
    return { from, to: input.status };
  });
}

export async function dashboard() {
  const s = (
    await query(`
      SELECT count(*)::int AS total,
             count(*) FILTER (WHERE (created_at AT TIME ZONE 'America/Sao_Paulo')::date = (now() AT TIME ZONE 'America/Sao_Paulo')::date)::int AS today,
             count(*) FILTER (WHERE status = 'approved_automatic')::int AS approved_automatic,
             count(*) FILTER (WHERE status = 'pending_manual_review')::int AS pending_manual_review,
             count(*) FILTER (WHERE status = 'approved_manual')::int AS approved_manual,
             count(*) FILTER (WHERE status = 'rejected')::int AS rejected
        FROM registrations`)
  ).rows[0];
  const top = await query(`
    SELECT e.id, e.name, count(re.registration_id)::int AS requests
      FROM equipment e LEFT JOIN registration_equipment re ON re.equipment_id = e.id
     GROUP BY e.id ORDER BY requests DESC, e.sort_order LIMIT 6`);
  // Série diária (últimos 14 dias, fuso de São Paulo) com dias sem cadastro preenchidos com zero.
  const daily = await query(`
    SELECT to_char(d, 'YYYY-MM-DD') AS day, COALESCE(c.n, 0)::int AS count
      FROM generate_series((now() AT TIME ZONE 'America/Sao_Paulo')::date - 13, (now() AT TIME ZONE 'America/Sao_Paulo')::date, '1 day') AS d
      LEFT JOIN (SELECT (created_at AT TIME ZONE 'America/Sao_Paulo')::date AS day, count(*) AS n FROM registrations GROUP BY 1) c ON c.day = d::date
     ORDER BY d`);
  return {
    daily: daily.rows.map((r) => ({ day: r.day, count: r.count })),
    totals: {
      total: s.total, today: s.today, approvedAutomatic: s.approved_automatic,
      pendingManualReview: s.pending_manual_review, approvedManual: s.approved_manual, rejected: s.rejected,
    },
    topEquipment: top.rows.map((r) => ({ id: Number(r.id), name: r.name, requests: r.requests })),
  };
}

export async function listAuditLogs(page: number, pageSize: number) {
  const total = Number((await query('SELECT count(*) FROM registration_audit_logs')).rows[0].count);
  const { rows } = await query(
    `SELECT l.id, l.registration_id, r.protocol, l.entity_type, l.entity_id, l.action, l.actor_type, l.actor_label,
            l.from_status, l.to_status, l.details, l.created_at
       FROM registration_audit_logs l LEFT JOIN registrations r ON r.id = l.registration_id
      ORDER BY l.created_at DESC, l.id DESC LIMIT $1 OFFSET $2`,
    [pageSize, (page - 1) * pageSize],
  );
  return {
    total, page, pageSize,
    items: rows.map((l) => ({
      id: Number(l.id), registrationId: l.registration_id ? Number(l.registration_id) : null, protocol: l.protocol,
      entityType: l.entity_type, entityId: l.entity_id, action: l.action, actorType: l.actor_type, actorLabel: l.actor_label,
      fromStatus: l.from_status, toStatus: l.to_status, details: l.details, createdAt: l.created_at,
    })),
  };
}
