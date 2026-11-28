import type { PoolClient } from 'pg';
import { query } from '../database/pool';

export interface AuditInput {
  registrationId?: number | null;
  entityType?: 'registration' | 'equipment' | 'settings' | 'admin';
  entityId?: string | number | null;
  action: string;
  actorType: 'system' | 'admin' | 'public';
  actorAdminId?: number | null;
  actorLabel?: string | null;
  fromStatus?: string | null;
  toStatus?: string | null;
  details?: Record<string, unknown>;
}

export async function writeAudit(input: AuditInput, client?: PoolClient) {
  const sql = `INSERT INTO registration_audit_logs
    (registration_id, entity_type, entity_id, action, actor_type, actor_admin_id, actor_label, from_status, to_status, details)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`;
  const params = [
    input.registrationId ?? null,
    input.entityType ?? 'registration',
    input.entityId != null ? String(input.entityId) : null,
    input.action,
    input.actorType,
    input.actorAdminId ?? null,
    input.actorLabel ?? null,
    input.fromStatus ?? null,
    input.toStatus ?? null,
    JSON.stringify(input.details ?? {}),
  ];
  if (client) await client.query(sql, params);
  else await query(sql, params);
}
