import { createHash, randomBytes } from 'node:crypto';
import { config } from '../config';
import { query } from '../database/pool';
import { hashPassword, verifyPassword } from '../utils/password';
import { writeAudit } from './audit';

export interface AdminSession {
  adminId: number;
  email: string;
  name: string;
  csrfToken: string;
}

const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

// Hash fictício para igualar o tempo de resposta quando o e-mail não existe.
let dummyHash: Promise<string> | null = null;

export async function login(email: string, password: string, ip: string | undefined, userAgent: string | undefined) {
  const { rows } = await query(
    'SELECT id, email, name, password_hash, active FROM admins WHERE lower(email) = lower($1)',
    [email],
  );
  const admin = rows[0];
  if (!admin) {
    dummyHash ??= hashPassword('prax-dummy-password');
    await verifyPassword(password, await dummyHash);
    return null;
  }
  const ok = await verifyPassword(password, admin.password_hash);
  if (!ok || !admin.active) {
    await writeAudit({ entityType: 'admin', entityId: admin.id, action: 'admin.login_failed', actorType: 'public', actorLabel: ip ?? null });
    return null;
  }
  const token = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600_000);
  await query(
    `INSERT INTO admin_sessions (admin_id, token_hash, csrf_token, ip, user_agent, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [admin.id, sha256(token), csrfToken, ip ?? null, (userAgent ?? '').slice(0, 300), expiresAt],
  );
  await query('UPDATE admins SET last_login_at = now() WHERE id = $1', [admin.id]);
  await query('DELETE FROM admin_sessions WHERE expires_at < now()');
  await writeAudit({ entityType: 'admin', entityId: admin.id, action: 'admin.login', actorType: 'admin', actorAdminId: admin.id, actorLabel: admin.email });
  return { token, expiresAt, session: { adminId: Number(admin.id), email: admin.email, name: admin.name, csrfToken } as AdminSession };
}

export async function getSession(token: string): Promise<AdminSession | null> {
  const { rows } = await query(
    `SELECT a.id, a.email, a.name, s.csrf_token
       FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = $1 AND s.expires_at > now() AND a.active`,
    [sha256(token)],
  );
  const r = rows[0];
  return r ? { adminId: Number(r.id), email: r.email, name: r.name, csrfToken: r.csrf_token } : null;
}

export async function logout(token: string) {
  await query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(token)]);
}

/** Cria o primeiro administrador a partir das variáveis de ambiente (nunca sobrescreve). */
export async function bootstrapAdmin(log: (m: string) => void = console.log) {
  const { rows } = await query('SELECT count(*)::int AS n FROM admins');
  const total = rows[0].n as number;
  const { adminBootstrapEmail: email, adminBootstrapPassword: password } = config;
  if (!email || !password) {
    if (total === 0) log('[auth] AVISO: nenhum administrador existe e ADMIN_BOOTSTRAP_EMAIL/PASSWORD não foram definidos.');
    return;
  }
  if (password.length < 10) {
    log('[auth] ADMIN_BOOTSTRAP_PASSWORD ignorada: mínimo de 10 caracteres.');
    return;
  }
  const exists = await query('SELECT 1 FROM admins WHERE lower(email) = lower($1)', [email]);
  if (exists.rowCount) return;
  const hash = await hashPassword(password);
  const ins = await query('INSERT INTO admins (email, password_hash) VALUES ($1,$2) RETURNING id', [email, hash]);
  await writeAudit({ entityType: 'admin', entityId: ins.rows[0].id, action: 'admin.bootstrap', actorType: 'system' });
  log(`[auth] administrador inicial criado: ${email}`);
}
