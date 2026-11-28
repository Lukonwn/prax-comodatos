import { FormEvent, useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { AdminSettings } from '../../types';

export function SettingsPage() {
  const [s, setS] = useState<AdminSettings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [diag, setDiag] = useState<{ ok: boolean; ms: number; detail: string; code?: string } | 'loading' | null>(null);
  useEffect(() => { api.get<AdminSettings>('/api/admin/settings').then(setS).catch((e) => setMsg({ ok: false, text: e.message })); }, []);
  if (!s) return <p className="text-petroleo/60">{msg?.text ?? 'Carregando…'}</p>;

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await api.patch<AdminSettings>('/api/admin/settings', {
        business_name: s.business_name, app_download_url: s.app_download_url, app_download_enabled: s.app_download_enabled === 'true', whatsapp_url: s.whatsapp_url,
      });
      setS(r); setMsg({ ok: true, text: 'Configurações salvas. As alterações já valem no site, sem novo deploy.' });
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); } finally { setBusy(false); }
  };
  const runDiag = async () => { setDiag('loading'); try { setDiag(await api.get('/api/admin/diagnostics/brasilapi')); } catch (e) { setDiag({ ok: false, ms: 0, detail: (e as Error).message }); } };
  const set = (k: keyof AdminSettings, v: string) => setS({ ...s, [k]: v });

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-extrabold">Configurações</h1>
      <form onSubmit={submit} className="mt-6 space-y-6">
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-bold">Geral</h2>
          <label className="block"><span className="field-label">Nome comercial</span><input className="field" required minLength={2} maxLength={80} value={s.business_name} onChange={(e) => set('business_name', e.target.value)} /></label>
          <label className="block"><span className="field-label">Link do WhatsApp</span><input className="field" type="url" placeholder="https://wa.me/55DDDNUMERO" value={s.whatsapp_url} onChange={(e) => set('whatsapp_url', e.target.value)} />
            <span className="mt-1 block text-xs text-petroleo/55">Somente HTTPS (wa.me ou whatsapp.com). Deixe vazio para ocultar.</span></label>
        </section>
        <section className="card space-y-4 p-6">
          <h2 className="text-lg font-bold">Aplicativo (botão “Baixar aplicativo”)</h2>
          <label className="block"><span className="field-label">Link de download do aplicativo</span><input className="field" type="url" placeholder="https://seudominio.com.br/app/prax.apk" value={s.app_download_url} onChange={(e) => set('app_download_url', e.target.value)} data-testid="app-url" />
            <span className="mt-1 block text-xs text-petroleo/55">Aceita Play Store ou o link direto de um arquivo APK hospedado em qualquer domínio público. Somente HTTPS (não são aceitos IP, localhost nem endereços internos).</span></label>
          <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#C58B55]" checked={s.app_download_enabled === 'true'} onChange={(e) => set('app_download_enabled', String(e.target.checked))} data-testid="app-enabled" /> Exibir o botão na tela de aprovação</label>
        </section>
        <section className="card space-y-3 p-6">
          <h2 className="text-lg font-bold">Diagnóstico da consulta de CNPJ/CEP</h2>
          <p className="text-sm text-petroleo/70">Testa se o servidor consegue falar com a BrasilAPI. Se falhar, o cadastro continua funcionando, mas sem preenchimento automático.</p>
          <button type="button" className="btn-outline" onClick={runDiag} disabled={diag === 'loading'} data-testid="diag-brasilapi">{diag === 'loading' ? 'Testando…' : 'Testar conexão com a BrasilAPI'}</button>
          {diag && diag !== 'loading' && <p role="status" data-testid="diag-result" className={`rounded-prax px-4 py-3 text-sm font-medium ${diag.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{diag.ok ? 'Conectado' : 'Falhou'} em {diag.ms} ms — {diag.detail}</p>}
        </section>
        {msg && <p role="status" className={`rounded-prax px-4 py-3 text-sm font-medium ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{msg.text}</p>}
        <button className="btn-primary" disabled={busy} data-testid="save-settings">{busy ? 'Salvando…' : 'Salvar configurações'}</button>
      </form>
    </div>
  );
}
