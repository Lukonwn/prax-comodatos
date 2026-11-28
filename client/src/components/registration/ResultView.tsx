import { Icon } from '../Icon';
import { usePublicConfig } from '../../contexts/ConfigContext';
import type { RegistrationStatus } from '../../types';

interface Props { status: RegistrationStatus; protocol: string; onClose?: () => void }

export function ResultView({ status, protocol, onClose }: Props) {
  const cfg = usePublicConfig();
  const approved = status === 'approved_automatic' || status === 'approved_manual';
  const rejected = status === 'rejected';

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

  return (
    <div className="px-6 py-10 text-center sm:px-10" data-testid={`result-${status}`}>
      <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-white ${tone.ring}`}>
        <Icon name={tone.icon} size={38} strokeWidth={2.4} />
      </div>
      <h2 className="mt-6 text-2xl font-extrabold sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-petroleo/80">{body}</p>

      <div className={`mx-auto mt-6 max-w-sm rounded-xl px-5 py-4 ${tone.bg} ${tone.text}`}>
        <p className="text-xs font-bold uppercase tracking-[0.2em] opacity-70">Número do protocolo</p>
        <p className="mt-1 select-all font-display text-2xl font-extrabold tracking-wider" data-testid="protocol">{protocol}</p>
      </div>

      {approved && (
        <div className="mt-6 space-y-3">
          {cfg.appDownload.enabled && cfg.appDownload.url ? (
            <>
              <p className="mx-auto max-w-md text-sm text-petroleo/80">Baixe o aplicativo para dar continuidade ao seu atendimento.</p>
              <a href={cfg.appDownload.url} target="_blank" rel="noopener noreferrer" className="btn-primary" data-testid="download-app">
                <Icon name="download" /> Baixar aplicativo
              </a>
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

      {onClose && <button type="button" onClick={onClose} className="btn-outline mt-8">Fechar</button>}
    </div>
  );
}
