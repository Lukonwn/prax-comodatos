import { z } from 'zod';
import { query } from '../database/pool';
import { ApiError } from '../utils/errors';
import { TRIGGER_KEYS } from '../utils/trackingTriggers';

const KEY = 'tracking_config';
const eventName = z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]{1,39}$/, 'Nome de evento inválido (letras, números e _; até 40 caracteres)').or(z.literal(''));

const code = z.string().max(20000, 'Código muito longo').default('');

export const trackingSchema = z.object({
  requireConsent: z.boolean(),
  /** 'hold': carrega os pixels já, mas bloqueados (sem enviar dados nem cookies) até o aceite. 'after': só carrega depois do aceite. */
  consentMode: z.enum(['hold', 'after']).default('hold'),
  meta: z.object({ enabled: z.boolean(), pixelId: z.string().trim().regex(/^\d{8,20}$/, 'ID do Pixel da Meta inválido (somente números, 8 a 20 dígitos)').or(z.literal('')), code }),
  tiktok: z.object({ enabled: z.boolean(), pixelId: z.string().trim().regex(/^[A-Za-z0-9]{8,32}$/, 'ID do Pixel do TikTok inválido (letras e números, 8 a 32 caracteres)').or(z.literal('')), code }),
  triggers: z.record(z.string(), z.object({ enabled: z.boolean(), meta: eventName, tiktok: eventName })),
});
export type TrackingConfig = z.infer<typeof trackingSchema>;

export const DEFAULT_TRACKING: TrackingConfig = { requireConsent: true, consentMode: 'hold', meta: { enabled: false, pixelId: '', code: '' }, tiktok: { enabled: false, pixelId: '', code: '' }, triggers: {} };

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

export interface PixelCodeInfo { pixelId: string | null; warnings: string[] }

/**
 * Lê o código base colado do painel da Meta/TikTok e extrai o ID do pixel.
 * O código NUNCA é executado nem inserido no HTML: o site carrega o script oficial com o ID extraído (mantém a CSP rígida
 * e o controle de consentimento). Eventos extras e domínios estranhos presentes no código são apontados como aviso.
 */
export function parsePixelCode(platform: 'meta' | 'tiktok', raw: string): PixelCodeInfo {
  const code = raw.trim();
  const warnings: string[] = [];
  if (!code) return { pixelId: null, warnings };
  let ids: string[] = [];
  let extras: string[] = [];
  let official: RegExp;
  if (platform === 'meta') {
    ids = [...code.matchAll(/fbq\(\s*['"]init['"]\s*,\s*['"]?(\d{8,20})['"]?/g)].map((m) => m[1]);
    if (!ids.length) ids = [...code.matchAll(/facebook\.com\/tr\?id=(\d{8,20})/g)].map((m) => m[1]);
    extras = [...code.matchAll(/fbq\(\s*['"](?:track|trackCustom)['"]\s*,\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]).filter((e) => e !== 'PageView');
    official = /facebook\.(?:net|com)$/i;
    if (!/connect\.facebook\.net/.test(code) && !ids.length) throw new ApiError(400, 'invalid_pixel_code', 'Não reconheci o código da Meta. Cole o "Código base do Pixel" completo (começa em "<!-- Meta Pixel Code -->").');
  } else {
    ids = [...code.matchAll(/ttq\.load\(\s*['"]([A-Za-z0-9]{8,32})['"]/g)].map((m) => m[1]);
    extras = [...code.matchAll(/ttq\.track\(\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]);
    official = /tiktok\.com$/i;
    if (!/analytics\.tiktok\.com/.test(code) && !ids.length) throw new ApiError(400, 'invalid_pixel_code', 'Não reconheci o código do TikTok. Cole o "Código base do Pixel" completo (contém ttq.load).');
  }
  const unique = [...new Set(ids)];
  if (!unique.length) throw new ApiError(400, 'invalid_pixel_code', `Não encontrei o ID do pixel no código ${platform === 'meta' ? 'da Meta (fbq(\'init\', \'ID\'))' : 'do TikTok (ttq.load(\'ID\'))'}.`);
  if (unique.length > 1) throw new ApiError(400, 'invalid_pixel_code', `O código contém mais de um ID de pixel (${unique.join(', ')}). Cole o código de um único pixel.`);
  const hosts = new Set<string>();
  for (const m of code.matchAll(/https?:\/\/([A-Za-z0-9.-]+)/g)) hosts.add(m[1].toLowerCase());
  const foreign = [...hosts].filter((h) => !official.test(h));
  if (foreign.length) warnings.push(`O código cita outros endereços (${foreign.join(', ')}). Eles são ignorados: o site só usa o ID do pixel.`);
  if (extras.length) warnings.push(`O código colado dispara eventos extras (${[...new Set(extras)].join(', ')}). O site usa apenas o código base (carregamento + PageView): configure esses eventos nos gatilhos abaixo.`);
  if (/<script[^>]*\ssrc=/i.test(code.replace(/connect\.facebook\.net|analytics\.tiktok\.com/g, ''))) warnings.push('Scripts externos adicionais no código colado não são carregados.');
  return { pixelId: unique[0], warnings };
}

export function validateTracking(cfg: TrackingConfig): { cfg: TrackingConfig; warnings: string[] } {
  const warnings: string[] = [];
  for (const p of ['meta', 'tiktok'] as const) {
    const info = parsePixelCode(p, cfg[p].code);
    if (info.pixelId) {
      if (cfg[p].pixelId && cfg[p].pixelId !== info.pixelId) warnings.push(`${p === 'meta' ? 'Meta' : 'TikTok'}: o ID digitado (${cfg[p].pixelId}) foi substituído pelo ID do código colado (${info.pixelId}).`);
      cfg[p].pixelId = info.pixelId;
      warnings.push(...info.warnings.map((w) => `${p === 'meta' ? 'Meta' : 'TikTok'}: ${w}`));
    }
  }
  for (const k of Object.keys(cfg.triggers)) {
    if (!TRIGGER_KEYS.has(k)) throw new ApiError(400, 'invalid_trigger', `Gatilho desconhecido: ${k}`);
  }
  if (cfg.meta.enabled && !cfg.meta.pixelId) throw new ApiError(400, 'missing_pixel', 'Informe o ID do Pixel da Meta antes de ativar.');
  if (cfg.tiktok.enabled && !cfg.tiktok.pixelId) throw new ApiError(400, 'missing_pixel', 'Informe o ID do Pixel do TikTok antes de ativar.');
  for (const [k, t] of Object.entries(cfg.triggers)) {
    if (t.enabled && !t.meta && !t.tiktok) throw new ApiError(400, 'missing_event', `Escolha ao menos um evento (Meta ou TikTok) para o gatilho "${k}".`);
  }
  return { cfg, warnings };
}

let htmlCache: { at: number; value: Awaited<ReturnType<typeof getPublicTracking>> } | null = null;
/** Versão em cache curto (15 s) usada ao montar o <head> de cada página, para não consultar o banco a cada acesso. */
export async function getTrackingForHtml() {
  if (htmlCache && Date.now() - htmlCache.at < 15_000) return htmlCache.value;
  const value = await getPublicTracking();
  htmlCache = { at: Date.now(), value };
  return value;
}

export async function saveTracking(cfg: TrackingConfig, adminId: number) {
  htmlCache = null;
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
  return { requireConsent: c.requireConsent, consentMode: c.consentMode, meta, tiktok, triggers };
}
