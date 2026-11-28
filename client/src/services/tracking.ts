import { useSyncExternalStore } from 'react';
import type { PublicTracking } from '../types';

/* Pixels de anúncios (Meta e TikTok). Nada é carregado sem pixel ativo no painel e, se exigido, sem consentimento do visitante. */

type AnyFn = (...a: unknown[]) => unknown;
interface Win extends Window { fbq?: AnyFn & { queue?: unknown[]; callMethod?: AnyFn; loaded?: boolean }; _fbq?: unknown; ttq?: unknown[] & Record<string, AnyFn>; TiktokAnalyticsObject?: string }
const w = window as unknown as Win;

const META_STANDARD = new Set(['Lead', 'CompleteRegistration', 'Contact', 'SubmitApplication', 'InitiateCheckout', 'AddToCart', 'ViewContent', 'CustomizeProduct', 'FindLocation', 'Schedule', 'Search', 'Subscribe', 'Purchase', 'AddPaymentInfo', 'AddToWishlist', 'Donate', 'StartTrial']);

let config: PublicTracking | null = null;
let loaded = false;
let sendAllowed = false; // só envia eventos com consentimento (ou se o consentimento não for exigido)
const fired = new Set<string>();

export function setTrackingConfig(c: PublicTracking | null) { config = c; }
export const trackingActive = (c: PublicTracking | null | undefined) => Boolean(c && (c.meta || c.tiktok));

// ---------- consentimento ----------
const CONSENT_KEY = 'prax_consent';
type Consent = 'granted' | 'denied' | null;
const listeners = new Set<() => void>();
export function getConsent(): Consent {
  try { const v = localStorage.getItem(CONSENT_KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}
export function setConsent(v: Consent) {
  try { if (v) localStorage.setItem(CONSENT_KEY, v); else localStorage.removeItem(CONSENT_KEY); } catch { /* sem armazenamento: vale só nesta sessão */ memory = v; }
  listeners.forEach((l) => l());
}
let memory: Consent = null;
const read = () => getConsent() ?? memory;
export function useConsent(): Consent {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => null);
}

// ---------- carregamento dos pixels ----------
function loadScript(src: string) {
  const s = document.createElement('script');
  s.async = true; s.src = src;
  document.head.appendChild(s);
}

/**
 * Carrega os pixels. Com `hold`, usa o modo de consentimento oficial das plataformas: o script carrega (e o pixel é detectável
 * por ferramentas de teste), mas nenhum dado/cookie é enviado até `applyConsent(true)`.
 */
export function initPixels(c: PublicTracking, opts: { hold: boolean }) {
  if (loaded) return;
  loaded = true;
  // O servidor já escreve o código oficial no <head> (para verificadores que não executam JavaScript) e marca window.__praxHold.
  const preHold = (w as unknown as { __praxHold?: boolean }).__praxHold;
  const hold = preHold === undefined ? opts.hold : preHold;
  sendAllowed = !hold;
  if (c.meta && !(w.fbq && w.fbq.loaded)) {
    if (!w.fbq) {
      const n = function (this: unknown) { /* eslint-disable-next-line prefer-rest-params */ const a = arguments; if (n.callMethod) n.callMethod.apply(n, a as unknown as unknown[]); else (n.queue as unknown[]).push(a); } as unknown as NonNullable<Win['fbq']>;
      w.fbq = n; if (!w._fbq) w._fbq = n; n.queue = []; n.loaded = true;
      (n as unknown as Record<string, unknown>).push = n; (n as unknown as Record<string, unknown>).version = '2.0';
      loadScript('https://connect.facebook.net/en_US/fbevents.js');
    }
    if (hold) w.fbq!('consent', 'revoke'); // antes do init, conforme a documentação da Meta
    w.fbq!('init', c.meta.pixelId);
    if (!hold) w.fbq!('track', 'PageView'); // com bloqueio, o PageView sai quando o visitante aceitar
  }
  const ttReady = (id: string) => Boolean(w.ttq && (w.ttq as unknown as { _i?: Record<string, unknown> })._i?.[id]);
  if (c.tiktok && !ttReady(c.tiktok.pixelId)) {
    const t = 'ttq';
    w.TiktokAnalyticsObject = t;
    const ttq = (w[t as 'ttq'] = (w[t as 'ttq'] || []) as NonNullable<Win['ttq']>) as unknown as Record<string, unknown> & unknown[];
    const methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
    const defer = (target: Record<string, unknown> & unknown[], m: string) => { target[m] = (...a: unknown[]) => { target.push([m, ...a]); }; };
    methods.forEach((m) => defer(ttq, m));
    const id = c.tiktok.pixelId;
    if (hold) (ttq.holdConsent as AnyFn)();
    ttq._i = (ttq._i as Record<string, unknown>) || {}; (ttq._i as Record<string, unknown>)[id] = [];
    loadScript(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=${t}`);
    (ttq.page as AnyFn)();
  }
}

/** Aplica a decisão do visitante a pixels que já estão carregados em modo de bloqueio. */
export function applyConsent(granted: boolean) {
  if (!loaded || !config) return;
  if (granted === sendAllowed) return;
  sendAllowed = granted;
  if (config.meta && w.fbq) { w.fbq('consent', granted ? 'grant' : 'revoke'); if (granted) w.fbq('track', 'PageView'); }
  if (config.tiktok && w.ttq) (w.ttq as unknown as Record<string, AnyFn>)[granted ? 'grantConsent' : 'revokeConsent']();
}

export function trackPageView() {
  if (!loaded || !config || !sendAllowed) return;
  if (config.meta && w.fbq) w.fbq('track', 'PageView');
  if (config.tiktok && w.ttq) (w.ttq as unknown as Record<string, AnyFn>).page();
}

/** Dispara o evento configurado no painel para o gatilho. `once` evita duplicidade (ex.: protocolo). */
export function track(key: string, opts: { once?: string; params?: Record<string, unknown> } = {}) {
  try {
    if (!loaded || !config || !sendAllowed) return;
    const t = config.triggers[key];
    if (!t) return;
    if (opts.once) { const id = `${key}:${opts.once}`; if (fired.has(id)) return; fired.add(id); }
    const params = { content_name: key, ...opts.params };
    if (t.meta && config.meta && w.fbq) w.fbq(META_STANDARD.has(t.meta) ? 'track' : 'trackCustom', t.meta, params);
    if (t.tiktok && config.tiktok && w.ttq) (w.ttq as unknown as Record<string, AnyFn>).track(t.tiktok, params);
  } catch { /* rastreamento nunca pode quebrar a página */ }
}

/** Qualquer elemento com data-track="chave" dispara o gatilho ao ser clicado. */
let delegated = false;
export function installClickTracking() {
  if (delegated) return;
  delegated = true;
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.('[data-track]');
    const key = el?.getAttribute('data-track');
    if (key) track(key);
  }, true);
}
