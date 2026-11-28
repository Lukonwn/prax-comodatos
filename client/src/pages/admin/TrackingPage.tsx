import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { api } from '../../services/api';
import { readPixelCode } from '../../utils/pixelCode';
import type { TrackingAdminConfig, TrackingTriggerInfo } from '../../types';

interface Payload { config: TrackingAdminConfig; triggers: TrackingTriggerInfo[]; groups: { slug: string; label: string }[]; events: { meta: string[]; tiktok: string[] } }
const CUSTOM = '__custom__';

type Row = { enabled: boolean; meta: string; tiktok: string };

/** Fora do componente da página: se fosse interno, o campo seria recriado a cada tecla e perderia o foco. */
function EventSelect({ platform, trigger, row, list, platformOn, onChange }: { platform: 'meta' | 'tiktok'; trigger: string; row: Row; list: string[]; platformOn: boolean; onChange: (p: Partial<Row>) => void }) {
  const value = row[platform];
  const custom = value !== '' && !list.includes(value);
  return (
    <div className="space-y-1.5">
      <select className="field !min-h-[2.5rem] !py-1.5 !text-sm" aria-label={`${platform === 'meta' ? 'Evento Meta' : 'Evento TikTok'}: ${trigger}`} data-testid={`trigger-${trigger}-${platform}`}
        value={custom ? CUSTOM : value} disabled={!row.enabled} onChange={(e) => onChange({ [platform]: e.target.value === CUSTOM ? 'MeuEvento' : e.target.value })}>
        <option value="">— não disparar —</option>
        {list.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
        <option value={CUSTOM}>Personalizado…</option>
      </select>
      {custom && <input className="field !min-h-[2.5rem] !py-1.5 !text-sm" aria-label="Nome do evento personalizado" data-testid={`trigger-${trigger}-${platform}-custom`} value={value} maxLength={40} disabled={!row.enabled} onChange={(e) => onChange({ [platform]: e.target.value.replace(/[^A-Za-z0-9_]/g, '') })} />}
      {!platformOn && row.enabled && value && <p className="text-[0.7rem] font-semibold text-amber-700">Plataforma desligada: este evento não será enviado.</p>}
    </div>
  );
}

export function TrackingPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [cfg, setCfg] = useState<TrackingAdminConfig | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => { api.get<Payload>('/api/admin/tracking').then((d) => { setData(d); setCfg(d.config); }).catch((e) => setMsg({ ok: false, text: e.message })); }, []);

  const enabledCount = useMemo(() => (cfg ? Object.values(cfg.triggers).filter((t) => t.enabled).length : 0), [cfg]);
  if (!data || !cfg) return <p className="text-petroleo/60">{msg?.text ?? 'Carregando…'}</p>;

  const update = (fn: (c: TrackingAdminConfig) => TrackingAdminConfig) => { setCfg((c) => fn(structuredClone(c!))); setDirty(true); setMsg(null); };
  const row = (key: string) => cfg.triggers[key] ?? { enabled: false, meta: '', tiktok: '' };
  const setRow = (key: string, patch: Partial<{ enabled: boolean; meta: string; tiktok: string }>) =>
    update((c) => {
      const cur = c.triggers[key] ?? { enabled: false, meta: '', tiktok: '' };
      const next = { ...cur, ...patch };
      // ao ligar um gatilho sem evento escolhido, já sugere um evento para cada plataforma ativa
      if (patch.enabled && !next.meta && !next.tiktok) { next.meta = 'Lead'; next.tiktok = 'ClickButton'; }
      c.triggers[key] = next;
      return c;
    });
  const setGroup = (slug: string, enabled: boolean) => data.triggers.filter((t) => t.group === slug).forEach((t) => setRow(t.key, { enabled }));
  const applySuggestion = () => update((c) => {
    for (const t of data.triggers) if (t.suggest) c.triggers[t.key] = { enabled: true, meta: t.suggest.meta, tiktok: t.suggest.tiktok };
    return c;
  });

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await api.put<{ config: TrackingAdminConfig; warnings: string[] }>('/api/admin/tracking', cfg);
      setCfg(r.config); setDirty(false); setWarnings(r.warnings ?? []);
      setMsg({ ok: true, text: 'Configuração salva. Já vale no site, sem novo deploy.' });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold sm:text-3xl">Pixels de anúncios</h1>
      <p className="mt-1 max-w-2xl text-sm text-petroleo/60">Conecte o Pixel da Meta (Facebook/Instagram Ads) e o do TikTok Ads e escolha quais botões e etapas do cadastro disparam cada evento de conversão. As mudanças valem na hora, sem novo deploy.</p>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        {([['meta', 'Meta Pixel (Facebook / Instagram)', 'ID do Pixel (somente números)', '123456789012345', 'Gerenciador de Eventos da Meta → seu Pixel → ID.', '<!-- Meta Pixel Code -->\n<script>\n!function(f,b,e,v,n,t,s)...\nfbq(\'init\', \'SEU_ID\');\nfbq(\'track\', \'PageView\');\n</script>'],
           ['tiktok', 'TikTok Pixel', 'ID do Pixel (letras e números)', 'C1234567890ABCDEFGHI', 'TikTok Ads → Ativos → Eventos → seu Pixel → ID.', '<script>\n!function (w, d, t) {...\n  ttq.load(\'SEU_ID\');\n  ttq.page();\n}(window, document, \'ttq\');\n</script>']] as const).map(([p, title, label, ph, help, codePh]) => (
          <div key={p} className="card space-y-3 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold">{title}</h2>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-[#C58B55]" checked={cfg[p].enabled} data-testid={`${p}-enabled`} onChange={(e) => update((c) => { c[p].enabled = e.target.checked; return c; })} />Ativo</label>
            </div>
            {(() => {
              const info = readPixelCode(p, cfg[p].code);
              const fromCode = Boolean(info.id);
              return (
                <>
                  <label className="block"><span className="field-label">{label}</span>
                    <input className="field font-mono" inputMode={p === 'meta' ? 'numeric' : 'text'} autoComplete="off" placeholder={ph} value={fromCode ? info.id! : cfg[p].pixelId} readOnly={fromCode} data-testid={`${p}-pixel-id`} onChange={(e) => update((c) => { c[p].pixelId = e.target.value.trim(); return c; })} />
                    <span className="mt-1 block text-xs text-petroleo/55">{fromCode ? 'Preenchido automaticamente a partir do código abaixo.' : help}</span></label>
                  <label className="block"><span className="field-label">Código completo do pixel (opcional)</span>
                    <textarea className="field min-h-[9rem] font-mono !text-xs" spellCheck={false} autoCapitalize="none" autoCorrect="off" value={cfg[p].code} data-testid={`${p}-code`} placeholder={codePh}
                      onChange={(e) => update((c) => { c[p].code = e.target.value; const r = readPixelCode(p, e.target.value); if (r.id) c[p].pixelId = r.id; return c; })} />
                  </label>
                  {cfg[p].code.trim() && (info.error
                    ? <p role="alert" className="text-sm font-semibold text-red-700" data-testid={`${p}-code-status`}>{info.error}</p>
                    : <p className="text-sm font-semibold text-emerald-700" data-testid={`${p}-code-status`}>✓ ID detectado no código: <span className="font-mono">{info.id}</span>{info.extras.length > 0 && <span className="mt-1 block font-normal text-amber-800">Eventos extras no código ({info.extras.join(', ')}) não são executados; use os gatilhos abaixo.</span>}</p>)}
                  <p className="text-xs leading-relaxed text-petroleo/55">Por segurança, o código não é inserido no HTML nem executado: o site lê o <b>ID do pixel</b> e carrega o script oficial (início do carregamento + PageView), respeitando o aviso de cookies.</p>
                  {cfg[p].code && <button type="button" className="btn-outline btn-sm" onClick={() => update((c) => { c[p].code = ''; return c; })}>Limpar código</button>}
                </>
              );
            })()}
          </div>
        ))}
      </section>

      <section className="card mt-4 space-y-4 p-5">
        <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#C58B55]" checked={cfg.requireConsent} data-testid="require-consent" onChange={(e) => update((c) => { c.requireConsent = e.target.checked; return c; })} />
          <span><b>Exigir consentimento de cookies (recomendado)</b><br /><span className="text-petroleo/65">Mostra um aviso ao visitante e só envia dados aos pixels depois do “Aceitar”. Desmarcar significa rastrear sem pedir autorização, o que pode contrariar a LGPD.</span></span></label>
        {cfg.requireConsent && (
          <fieldset className="ml-8 space-y-3 border-l-2 border-cobre/40 pl-4" data-testid="consent-mode">
            <legend className="mb-1 text-sm font-bold">Quando carregar os pixels?</legend>
            {([['hold', 'Carregar já, bloqueados até o aceite (recomendado)', 'O script do pixel carrega na hora, mas não envia dados nem grava cookies até o visitante aceitar (modo de consentimento oficial da Meta e do TikTok). É o que permite o Pixel Helper e o “Testar eventos” detectarem o pixel. Observação: o navegador do visitante contata os servidores da Meta/TikTok ao baixar o script, mesmo antes do aceite.'],
               ['after', 'Só carregar depois do aceite (mais restrito)', 'Nada é carregado nem contatado antes do “Aceitar”. Ferramentas de teste não detectam o pixel enquanto o aceite não for dado na janela de teste.']] as const).map(([v, t, d]) => (
              <label key={v} className="flex cursor-pointer items-start gap-3 text-sm"><input type="radio" name="consentMode" className="mt-0.5 h-5 w-5 shrink-0 accent-[#C58B55]" checked={cfg.consentMode === v} data-testid={`consent-mode-${v}`} onChange={() => update((c) => { c.consentMode = v; return c; })} />
                <span><b>{t}</b><br /><span className="text-petroleo/65">{d}</span></span></label>
            ))}
          </fieldset>
        )}
        <div className="rounded-xl bg-areia/60 p-4 text-sm leading-relaxed text-petroleo/80" data-testid="how-to-test">
          <b>Como testar na Meta/TikTok:</b> no “Testar eventos”, informe o endereço do site. Na janela que abrir, <b>clique em “Aceitar”</b> no aviso de cookies; os eventos só são enviados depois disso. Se usar o Pixel Helper (extensão do Chrome), ele já detecta o pixel no modo “carregar já”. Use uma janela anônima para ver o aviso novamente.
        </div>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="text-xl font-extrabold">Gatilhos de conversão</h2><p className="text-sm text-petroleo/60">{enabledCount} de {data.triggers.length} ativos. Marque os botões/etapas e escolha o evento de cada plataforma.</p></div>
          <button type="button" className="btn-outline btn-sm" onClick={applySuggestion} data-testid="apply-suggestion"><Icon name="check" size={14} /> Aplicar sugestão</button>
        </div>

        {data.groups.map((g) => {
          const list = data.triggers.filter((t) => t.group === g.slug);
          return (
            <div key={g.slug} className="card mt-4 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-petroleo/10 bg-petroleo px-4 py-3 text-branco">
                <h3 className="text-sm font-extrabold">{g.label}</h3>
                <span className="flex gap-2 text-xs font-bold"><button type="button" className="rounded-lg px-2.5 py-1.5 ring-1 ring-white/30 hover:bg-white/10" onClick={() => setGroup(g.slug, true)}>Marcar todos</button><button type="button" className="rounded-lg px-2.5 py-1.5 ring-1 ring-white/30 hover:bg-white/10" onClick={() => setGroup(g.slug, false)}>Limpar</button></span>
              </div>
              <ul className="divide-y divide-petroleo/10">
                {list.map((t) => {
                  const r = row(t.key);
                  return (
                    <li key={t.key} className={`grid gap-3 p-4 lg:grid-cols-[minmax(0,1.4fr)_1fr_1fr] lg:items-start ${r.enabled ? 'bg-cobre-100/40' : ''}`}>
                      <label className="flex cursor-pointer items-start gap-3">
                        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#C58B55]" checked={r.enabled} data-testid={`trigger-${t.key}-enabled`} onChange={(e) => setRow(t.key, { enabled: e.target.checked })} />
                        <span className="text-sm"><b className="font-bold">{t.label}</b>{t.hint && <span className="mt-0.5 block text-xs text-petroleo/60">{t.hint}</span>}<span className="mt-0.5 block font-mono text-[0.65rem] text-petroleo/40">{t.key}</span></span>
                      </label>
                      <div><span className="mb-1 block text-[0.7rem] font-bold uppercase tracking-wider text-petroleo/50">Meta Ads</span><EventSelect platform="meta" trigger={t.key} row={r} list={data.events.meta} platformOn={cfg.meta.enabled} onChange={(patch) => setRow(t.key, patch)} /></div>
                      <div><span className="mb-1 block text-[0.7rem] font-bold uppercase tracking-wider text-petroleo/50">TikTok Ads</span><EventSelect platform="tiktok" trigger={t.key} row={r} list={data.events.tiktok} platformOn={cfg.tiktok.enabled} onChange={(patch) => setRow(t.key, patch)} /></div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <div className="sticky bottom-3 z-10 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-petroleo/10 bg-white/95 p-3 shadow-lift backdrop-blur">
        <button type="button" className="btn-primary" onClick={save} disabled={busy || !dirty} data-testid="save-tracking">{busy ? 'Salvando…' : 'Salvar configuração'}</button>
        {dirty && !msg && <span className="text-sm font-semibold text-amber-700">Alterações não salvas</span>}
        {msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-700'}`} data-testid="tracking-msg">{msg.text}</span>}
      </div>
      {warnings.length > 0 && (
        <ul role="status" className="mt-3 space-y-1.5 rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-900 ring-1 ring-amber-300/60" data-testid="tracking-warnings">
          {warnings.map((w) => <li key={w}><b>Atenção:</b> {w}</li>)}
        </ul>
      )}
    </div>
  );
}
