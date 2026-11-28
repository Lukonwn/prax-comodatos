import { Link } from 'react-router-dom';
import { setConsent, trackingActive, useConsent } from '../services/tracking';
import { usePublicConfig } from '../contexts/ConfigContext';

/** Aviso de cookies/publicidade. Só aparece se houver pixel ativo, o consentimento for exigido e ainda não houver escolha. */
export function ConsentBanner() {
  const { tracking } = usePublicConfig();
  const consent = useConsent();
  if (!tracking || !trackingActive(tracking) || !tracking.requireConsent || consent) return null;
  return (
    <div role="dialog" aria-live="polite" aria-label="Aviso de cookies" data-testid="consent-banner"
      className="fade-enter fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[45] px-3 pb-2 lg:bottom-4 lg:left-auto lg:right-4 lg:max-w-md lg:px-0 lg:pb-0">
      <div className="rounded-2xl border border-petroleo/10 bg-white p-4 shadow-lift">
        <p className="text-sm leading-relaxed text-petroleo/85">
          Usamos cookies e pixels de publicidade (Meta e TikTok) para medir resultados dos nossos anúncios. Você pode aceitar ou recusar. Veja a <Link to="/privacidade" className="font-bold underline decoration-cobre">Política de Privacidade</Link>.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" className="btn-outline btn-sm" onClick={() => setConsent('denied')} data-testid="consent-deny">Recusar</button>
          <button type="button" className="btn-primary btn-sm" onClick={() => setConsent('granted')} data-testid="consent-accept">Aceitar</button>
        </div>
      </div>
    </div>
  );
}
