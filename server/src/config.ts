import path from 'node:path';

if (process.env.NODE_ENV !== 'production') {
  try {
    process.loadEnvFile(path.resolve(__dirname, '../../.env'));
  } catch {
    /* .env é opcional */
  }
}

const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: num(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  sessionSecret: process.env.SESSION_SECRET ?? '',
  adminBootstrapEmail: process.env.ADMIN_BOOTSTRAP_EMAIL?.trim() ?? '',
  adminBootstrapPassword: process.env.ADMIN_BOOTSTRAP_PASSWORD ?? '',
  brasilApiBaseUrl: (process.env.BRASILAPI_BASE_URL ?? 'https://brasilapi.com.br').replace(/\/+$/, ''),
  brasilApiTimeoutMs: num(process.env.BRASILAPI_TIMEOUT_MS, 10000),
  sessionTtlHours: 8,
  // Se APP_DOWNLOAD_ALLOWED_HOSTS estiver definida, o link do app só aceita esses domínios; senão, qualquer domínio HTTPS público (ex.: APK hospedado fora da Play Store).
  allowedAppHosts: (process.env.APP_DOWNLOAD_ALLOWED_HOSTS ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
  clientDist: path.resolve(__dirname, '../../client/dist'),
};

export function assertProductionConfig(): void {
  const problems: string[] = [];
  if (!config.databaseUrl) problems.push('DATABASE_URL não definida');
  if (config.isProd && config.sessionSecret.length < 32) problems.push('SESSION_SECRET deve ter ao menos 32 caracteres');
  if (problems.length) throw new Error(`Configuração inválida: ${problems.join('; ')}`);
}
