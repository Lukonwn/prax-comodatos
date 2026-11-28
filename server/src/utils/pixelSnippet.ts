import type { getPublicTracking } from '../services/tracking';

type PublicTracking = NonNullable<Awaited<ReturnType<typeof getPublicTracking>>>;

const META_BASE = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`;

const TIKTOK_BASE = `!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};`;

const SAFE_ID = /^[A-Za-z0-9]{8,32}$/;

/**
 * Código oficial dos pixels, gerado pelo servidor a partir dos IDs já validados (nunca do texto colado pelo admin),
 * para ficar dentro do <head> do HTML entregue. Quem lê o HTML sem executar JavaScript (verificadores da Meta/TikTok) passa a enxergar o pixel.
 * Com consentimento exigido ("hold"), o pixel nasce bloqueado e só envia dados após o aceite. Em "after" nada é injetado.
 */
export function buildHeadSnippet(t: PublicTracking | null, nonce: string): string {
  if (!t) return '';
  if (t.requireConsent && t.consentMode === 'after') return '';
  const hold = t.requireConsent;
  const esc = (js: string) => js.replace(/<\/script/gi, '<\\/script');
  const tag = (js: string) => `<script nonce="${nonce}">${esc(js)}</script>`;
  const parts: string[] = ['<!-- Pixels PRAX (Meta / TikTok) -->'];
  // Blocos independentes: um erro em um pixel não impede o outro.
  parts.push(tag(`window.__praxHold=${hold ? 'true' : 'false'};`));
  if (t.meta && SAFE_ID.test(t.meta.pixelId)) {
    parts.push(tag(META_BASE + (hold ? `fbq('consent','revoke');` : '') + `fbq('init','${t.meta.pixelId}');` + (hold ? '' : `fbq('track','PageView');`)));
  }
  if (t.tiktok && SAFE_ID.test(t.tiktok.pixelId)) {
    parts.push(tag(TIKTOK_BASE + (hold ? 'ttq.holdConsent();' : '') + `ttq.load('${t.tiktok.pixelId}');ttq.page();}(window,document,'ttq');`));
  }
  if (parts.length === 2) return '';
  if (!hold && t.meta && SAFE_ID.test(t.meta.pixelId)) {
    parts.push(`<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${t.meta.pixelId}&ev=PageView&noscript=1"/></noscript>`);
  }
  return parts.join('\n');
}
