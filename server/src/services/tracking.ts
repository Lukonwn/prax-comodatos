import { z } from 'zod';
import { query } from '../database/pool';
import { ApiError } from '../utils/errors';
import { TRIGGER_KEYS } from '../utils/trackingTriggers';

const KEY = 'tracking_config';
const eventName = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]{1,39}$/, 'Nome de evento inválido (letras, números e _; até 40 caracteres)').or(z.literal(''));

export const trackingSchema = z.object({
  requireConsent: z.boolean(),
  meta: z.object({ enabled: z.boolean(), pixelId: z.string().trim().regex(/^\d{8,20}$/, 'ID do Pixel da Meta inválido (somente números, 8 a 20 dígitos)').or(z.literal('')) }),
  tiktok: z.object({ enabled: z.boolean(), pixelId: z.string().trim().regex(/^[A-Za-z0-9]{8,32}$/, 'ID do Pixel do TikTok inválido (letras e números, 8 a 32 caracteres)').or(z.literal('')) }),
  triggers: z.record(z.string(), z.object({ enabled: z.boolean(), meta: eventName, tiktok: eventName })),
});
export type TrackingConfig = z.infer<typeof trackingSchema>;

export const DEFAULT_TRACKING: TrackingConfig = { requireConsent: true, meta: { enabled: false, pixelId: '' }, tiktok: { enabled: false, pixelId: '' }, triggers: {} };

export async function getTracking(): Promise<TrackingConfig> {
  const { rows } = await query<{ value: string }>('SELECT value FROM settings WHERE key = $1', [KEY]);
  if (!rows[0]?.value) return structuredClone(DEFAULT_TRACKING);
  try {
    const parsed = trackingSchema.safeParse(JSON.parse(rows[0].value));
    return parsed.success ? parsed.data : structuredClone(DEFAULT_TRACKING);
  } catch {
    return structuredClone(DEFAULT_TRACKING);
  }
}

export function validateTracking(cfg: TrackingConfig): TrackingConfig {
  for (const k of Object.keys(cfg.triggers)) {
    if (!TRIGGER_KEYS.has(k)) throw new ApiError(400, 'invalid_trigger', `Gatilho desconhecido: ${k}`);
  }
  if (cfg.meta.enabled && !cfg.meta.pixelId) throw new ApiError(400, 'missing_pixel', 'Informe o ID do Pixel da Meta antes de ativar.');
  if (cfg.tiktok.enabled && !cfg.tiktok.pixelId) throw new ApiError(400, 'missing_pixel', 'Informe o ID do Pixel do TikTok antes de ativar.');
  for (const [k, t] of Object.entries(cfg.triggers)) {
    if (t.enabled && !t.meta && !t.tiktok) throw new ApiError(400, 'missing_event', `Escolha ao menos um evento (Meta ou TikTok) para o gatilho "${k}".`);
  }
  return cfg;
}

export async function saveTracking(cfg: TrackingConfig, adminId: number) {
  await query(
    `INSERT INTO settings (key, value, updated_by) VALUES ($1,$2,$3)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by`,
    [KEY, JSON.stringify(cfg), adminId],
  );
}

/** Versão pública: só o necessário para o navegador (plataformas ativas e gatilhos habilitados). */
export async function getPublicTracking() {
  const c = await getTracking();
  const meta = c.meta.enabled && c.meta.pixelId ? { pixelId: c.meta.pixelId } : null;
  const tiktok = c.tiktok.enabled && c.tiktok.pixelId ? { pixelId: c.tiktok.pixelId } : null;
  if (!meta && !tiktok) return null;
  const triggers: Record<string, { meta?: string; tiktok?: string }> = {};
  for (const [k, t] of Object.entries(c.triggers)) {
    if (!t.enabled || !TRIGGER_KEYS.has(k)) continue;
    const e: { meta?: string; tiktok?: string } = {};
    if (meta && t.meta) e.meta = t.meta;
    if (tiktok && t.tiktok) e.tiktok = t.tiktok;
    if (e.meta || e.tiktok) triggers[k] = e;
  }
  return { requireConsent: c.requireConsent, meta, tiktok, triggers };
}
