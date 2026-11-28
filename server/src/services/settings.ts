import { z } from 'zod';
import { config } from '../config';
import { query } from '../database/pool';
import { ApiError } from '../utils/errors';
import { getPublicTracking } from './tracking';

export const SETTING_KEYS = ['business_name', 'app_download_url', 'app_download_enabled', 'whatsapp_url'] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];
export type Settings = Record<SettingKey, string>;

const WHATSAPP_HOSTS = ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com', 'whatsapp.com'];

const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal|.*\.localhost)$/i;

function parseHttps(value: string, allowedHosts: string[] | null, label: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError(400, 'invalid_url', `${label}: endereço inválido.`);
  }
  if (url.protocol !== 'https:') throw new ApiError(400, 'invalid_url', `${label}: use somente HTTPS.`);
  if (url.username || url.password) throw new ApiError(400, 'invalid_url', `${label}: endereço inválido.`);
  const host = url.hostname.toLowerCase();
  if (allowedHosts) {
    if (!allowedHosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      throw new ApiError(400, 'invalid_domain', `${label}: domínio não permitido (${allowedHosts.join(', ')}).`);
    }
  } else if (!host.includes('.') || PRIVATE_HOST.test(host) || /^[\d.]+$/.test(host) || host.startsWith('[')) {
    // Sem lista de domínios: aceita qualquer domínio público, mas nunca IP, localhost ou nome interno.
    throw new ApiError(400, 'invalid_domain', `${label}: use um domínio público (não são aceitos IP, localhost ou endereços internos).`);
  }
  return url.toString();
}

export type AppLinkKind = 'store' | 'apk' | 'link';
const STORE_HOSTS = ['play.google.com', 'apps.apple.com'];
export function appLinkKind(url: string): AppLinkKind {
  const u = new URL(url);
  if (STORE_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) return 'store';
  return /\.apk$/i.test(u.pathname) ? 'apk' : 'link';
}

export const validateAppDownloadUrl = (v: string) => parseHttps(v, config.allowedAppHosts.length ? config.allowedAppHosts : null, 'Link do aplicativo');
export const validateWhatsappUrl = (v: string) => parseHttps(v, WHATSAPP_HOSTS, 'Link do WhatsApp');

export const settingsPatchSchema = z
  .object({
    business_name: z.string().trim().min(2).max(80),
    app_download_url: z.string().trim().max(500),
    app_download_enabled: z.boolean(),
    whatsapp_url: z.string().trim().max(500),
  })
  .partial()
  .strict();

export async function getSettings(): Promise<Settings> {
  const { rows } = await query<{ key: string; value: string }>('SELECT key, value FROM settings');
  const s: Settings = { business_name: 'PRAX COMODATOS', app_download_url: '', app_download_enabled: 'false', whatsapp_url: '' };
  for (const r of rows) if ((SETTING_KEYS as readonly string[]).includes(r.key)) s[r.key as SettingKey] = r.value;
  return s;
}

export async function getPublicConfig() {
  const s = await getSettings();
  let downloadUrl: string | null = null;
  if (s.app_download_enabled === 'true' && s.app_download_url) {
    try {
      downloadUrl = validateAppDownloadUrl(s.app_download_url);
    } catch {
      downloadUrl = null; // nunca expor botão quebrado/inseguro
    }
  }
  let whatsappUrl: string | null = null;
  if (s.whatsapp_url) {
    try {
      whatsappUrl = validateWhatsappUrl(s.whatsapp_url);
    } catch {
      whatsappUrl = null;
    }
  }
  return {
    businessName: s.business_name,
    appDownload: { enabled: Boolean(downloadUrl), url: downloadUrl, kind: downloadUrl ? appLinkKind(downloadUrl) : null },
    whatsappUrl,
    tracking: await getPublicTracking(),
  };
}

export async function updateSettings(patch: z.infer<typeof settingsPatchSchema>, adminId: number) {
  const updates: Partial<Settings> = {};
  if (patch.business_name !== undefined) updates.business_name = patch.business_name;
  if (patch.app_download_url !== undefined)
    updates.app_download_url = patch.app_download_url ? validateAppDownloadUrl(patch.app_download_url) : '';
  if (patch.whatsapp_url !== undefined)
    updates.whatsapp_url = patch.whatsapp_url ? validateWhatsappUrl(patch.whatsapp_url) : '';
  if (patch.app_download_enabled !== undefined) updates.app_download_enabled = String(patch.app_download_enabled);

  const current = await getSettings();
  const finalUrl = updates.app_download_url ?? current.app_download_url;
  const finalEnabled = updates.app_download_enabled ?? current.app_download_enabled;
  if (finalEnabled === 'true' && !finalUrl) {
    throw new ApiError(400, 'missing_url', 'Informe o link do aplicativo antes de ativar o botão de download.');
  }
  for (const [key, value] of Object.entries(updates)) {
    await query(
      `INSERT INTO settings (key, value, updated_by) VALUES ($1,$2,$3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by`,
      [key, value, adminId],
    );
  }
  return { before: current, changed: Object.keys(updates) };
}
