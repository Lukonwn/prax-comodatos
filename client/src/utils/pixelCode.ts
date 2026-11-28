/** Leitura (só para pré-visualizar no painel) do código base do pixel. O servidor valida de novo e é a fonte da verdade. */
export interface PixelCodeResult { id: string | null; error: string | null; extras: string[] }

export function readPixelCode(platform: 'meta' | 'tiktok', raw: string): PixelCodeResult {
  const code = raw.trim();
  if (!code) return { id: null, error: null, extras: [] };
  let ids: string[]; let extras: string[];
  if (platform === 'meta') {
    ids = [...code.matchAll(/fbq\(\s*['"]init['"]\s*,\s*['"]?(\d{8,20})['"]?/g)].map((m) => m[1]);
    if (!ids.length) ids = [...code.matchAll(/facebook\.com\/tr\?id=(\d{8,20})/g)].map((m) => m[1]);
    extras = [...code.matchAll(/fbq\(\s*['"](?:track|trackCustom)['"]\s*,\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]).filter((e) => e !== 'PageView');
  } else {
    ids = [...code.matchAll(/ttq\.load\(\s*['"]([A-Za-z0-9]{8,32})['"]/g)].map((m) => m[1]);
    extras = [...code.matchAll(/ttq\.track\(\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1]);
  }
  const unique = [...new Set(ids)];
  if (!unique.length) return { id: null, error: platform === 'meta' ? "Não encontrei o ID (fbq('init', 'ID')) no código." : "Não encontrei o ID (ttq.load('ID')) no código.", extras: [] };
  if (unique.length > 1) return { id: null, error: `O código tem mais de um ID de pixel (${unique.join(', ')}).`, extras: [] };
  return { id: unique[0], error: null, extras: [...new Set(extras)] };
}
