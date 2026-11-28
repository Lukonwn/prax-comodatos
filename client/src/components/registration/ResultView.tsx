import { useEffect, useState } from 'react';
import { Icon } from '../Icon';
import { usePublicConfig } from '../../contexts/ConfigContext';
import { track } from '../../services/tracking';
import type { RegistrationStatus } from '../../types';

interface Props {
  status: RegistrationStatus;
  protocol: string;
  onClose?: () => void;
  /** Logo após o envio: cadastros aprovados passam por uma tela de "análise" antes de revelar o resultado. */
  analyze?: boolean;
  onBusyChange?: (busy: boolean) => void;
}

/** Duração da tela de análise. `window.__PRAX_ANALYSIS_SECONDS` existe apenas como gancho para testes automatizados. */
export function analysisSeconds(): number {
  const o = (window as unknown as { __PRAX_ANALYSIS_SECONDS?: number }).__PRAX_ANALYSIS_SECONDS;
  return typeof o === 'number' && o >= 0 ? o : 30;
}

export function ResultView({ status, protocol, onClose, analyze, onBusyChange }: Props) {
  const cfg = usePublicConfig();
  const approved = status === 'approved_automatic' || status === 'approved_manual';
  const rejected = status === 'rejected';
  const shouldAnalyze = Boolean(analyze && approved);

  const [total] = useState(() => analysisSeconds() * 1000);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(!shouldAnalyze || total === 0);

  useEffect(() => { if (analyze && shouldAnalyze) track('result_analysis_started', { once: protocol }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // conversões de resultado só contam logo após o envio (não ao consultar o protocolo depois)
    if (!analyze || !done) return;
    track(approved ? 'result_approved' : rejected ? 'result_rejected' : 'result_pending', { once: protocol });
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (done) { onBusyChange?.(false); return; }
    onBusyChange?.(true);
    const end = Date.now() + total; // baseado em horário: continua correto se a aba ficar em segundo plano
    const id = setInterval(() => {
      const e = Math.min(total, total - (end - Date.now()));
      setElapsed(e);
      if (e >= total) { clearInterval(id); setDone(true); }
    }, 200);
    return () => clearInterval(id);
  }, [done, total]); // eslint-disable-line react-hooks/exhaustive-deps

  const protocolCard = (tone: string) => (
    <div className={`mx-auto mt-6 max-w-sm rounded-xl px-3 py-4 sm:px-5 ${tone}`}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-70">Número do protocolo</p>
      <p className="mt-1 select-all whitespace-nowrap font-display text-[1.3rem] font-extrabold tracking-wide min-[400px]:text-2xl min-[400px]:tracking-wider" data-testid="protocol">{protocol}</p>
    </div>
  );

  if (!done) {
    const R = 54, C = 2 * Math.PI * R;
    const progress = total ? elapsed / total : 1;
    const left = Math.max(0, Math.ceil((total - elapsed) / 1000));
    return (
      <div className="px-6 py-10 text-center sm:px-10" data-testid="result-analyzing" role="status" aria-live="polite">
        <div className="relative mx-auto h-36 w-36">
          <svg viewBox="0 0 128 128" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="64" cy="64" r={R} fill="none" stroke="#E8E4DC" strokeWidth="10" />
            <circle cx="64" cy="64" r={R} fill="none" stroke="#C58B55" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} data-testid="analysis-ring" />
          </svg>
          <svg viewBox="0 0 128 128" className="absolute inset-0 h-full w-full animate-spin [animation-duration:2.4s]" aria-hidden="true">
            <circle cx="64" cy="64" r="61" fill="none" stroke="#204858" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" strokeDasharray="40 343" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-5xl font-extrabold tabular-nums text-petroleo" data-testid="analysis-seconds">{left}</span>
            <span className="text-[0.65rem] font-bold uppercase tracking-widest text-petroleo/55">segundos</span>
          </div>
        </div>
        <p className="mt-4 text-sm font-bold tabular-nums text-petroleo/70" data-testid="analysis-clock">Tempo restante: {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</p>
        <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Analisando seu cadastro…</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-petroleo/80">Estamos analisando as informações do seu estabelecimento. Aguarde e não feche esta tela.</p>
        {protocolCard('bg-areia/70 text-petroleo')}
        <p className="mx-auto mt-4 max-w-sm text-xs text-petroleo/60">Anote o protocolo acima. Ele identifica a sua solicitação.</p>
      </div>
    );
  }

  const tone = approved
    ? { ring: 'bg-emerald-600', bg: 'bg-emerald-50', text: 'text-emerald-900', icon: 'check' as const }
    : rejected
      ? { ring: 'bg-petroleo/70', bg: 'bg-areia/60', text: 'text-petroleo', icon: 'alert' as const }
      : { ring: 'bg-cobre', bg: 'bg-cobre-100', text: 'text-petroleo', icon: 'clock' as const };

  const title = approved ? 'Cadastro aprovado!' : rejected ? 'Não foi possível aprovar sua solicitação' : 'Cadastro recebido!';
  const body = approved
    ? 'Seu cadastro foi aprovado. Para continuar, siga as orientações abaixo e guarde o número do protocolo.'
    : rejected
      ? 'Após a análise, não foi possível seguir com esta solicitação neste momento. Se tiver dúvidas, fale com o atendimento da PRAX informando o protocolo.'
      : 'Recebemos sua solicitação e ela será analisada pela equipe da PRAX. Informaremos o resultado pelos contatos cadastrados.';
  const dl = cfg.appDownload;

  return (
    <div className={`px-6 py-10 text-center sm:px-10 ${shouldAnalyze ? 'fade-enter' : ''}`} data-testid={`result-${status}`}>
      <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-white ${tone.ring}`}>
        <Icon name={tone.icon} size={38} strokeWidth={2.4} />
      </div>
      <h2 className="mt-6 text-2xl font-extrabold sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-petroleo/80">{body}</p>
      {protocolCard(`${tone.bg} ${tone.text}`)}

      {approved && (
        <div className="mt-6 space-y-3">
          {dl.enabled && dl.url ? (
            <>
              <p className="mx-auto max-w-md text-sm text-petroleo/80">Baixe o aplicativo para dar continuidade ao seu atendimento.</p>
              <a href={dl.url} target="_blank" rel="noopener noreferrer" className="btn-primary" data-track="download_app_click" data-testid="download-app" data-kind={dl.kind ?? undefined}>
                <Icon name="download" size={20} /> Baixar aplicativo
              </a>
              {dl.kind === 'apk' && (
                <p className="mx-auto max-w-sm text-xs leading-relaxed text-petroleo/60" data-testid="apk-hint">
                  Arquivo APK para Android. Ao instalar, o aparelho pode pedir permissão para instalar apps de fontes desconhecidas; autorize apenas para este arquivo.
                </p>
              )}
            </>
          ) : (
            <p className="mx-auto max-w-md text-sm text-petroleo/80">Em breve a equipe da PRAX entrará em contato com as orientações para a continuidade.</p>
          )}
        </div>
      )}

      {!approved && !rejected && (
        <p className="mx-auto mt-5 max-w-md text-xs text-petroleo/60">
          Você pode acompanhar a situação a qualquer momento em “Acompanhar solicitação”, usando o protocolo acima.
        </p>
      )}

      {onClose && <button type="button" onClick={onClose} data-track="result_close" className="btn-outline mt-8">Fechar</button>}
    </div>
  );
}
