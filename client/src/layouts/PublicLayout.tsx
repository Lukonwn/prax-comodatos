import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { SECTION_IDS } from '../components/layout/nav';
import { useRegistration } from '../components/registration/RegistrationContext';
import { usePublicConfig } from '../contexts/ConfigContext';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { ConsentBanner } from '../components/ConsentBanner';
import { applyConsent, initPixels, installClickTracking, setConsent, trackPageView, trackingActive, useConsent } from '../services/tracking';

export function PublicLayout() {
  const { open } = useRegistration();
  const cfg = usePublicConfig();
  const loc = useLocation();
  const onHome = loc.pathname === '/';
  const active = useScrollSpy(SECTION_IDS, onHome);

  useEffect(() => {
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 60);
    else window.scrollTo({ top: 0 });
  }, [loc.pathname, loc.hash]);

  const consent = useConsent();
  const tracking = cfg.tracking;
  const hasPixels = trackingActive(tracking);
  const allowed = hasPixels && (!tracking!.requireConsent || consent === 'granted'); // pode enviar eventos
  const canLoad = hasPixels && (allowed || tracking!.consentMode === 'hold'); // pode carregar o script (em modo bloqueado, sem enviar dados)
  useEffect(() => { installClickTracking(); }, []);
  useEffect(() => { if (canLoad && tracking) initPixels(tracking, { hold: !allowed }); }, [canLoad, tracking]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (canLoad) applyConsent(allowed); }, [allowed, canLoad]);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (allowed) trackPageView(); }, [loc.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = onHome ? active : '';
  return (
    <div className="flex min-h-screen flex-col">
      <Header active={current} onRequest={open} whatsappUrl={cfg.whatsappUrl} />
      <main className="flex-1">
        <div key={loc.pathname} className="page-enter"><Outlet /></div>
      </main>
      <Footer businessName={cfg.businessName} whatsappUrl={cfg.whatsappUrl} onRequest={open} cookiesLink={trackingActive(tracking) && !!tracking!.requireConsent} onCookies={() => setConsent(null)} />
      {/* reserva o espaço da barra inferior mobile (4rem + área segura) para ela não cobrir o rodapé */}
      <div className="h-[calc(4rem+env(safe-area-inset-bottom))] bg-petroleo lg:hidden" aria-hidden="true" />
      <MobileNavigation active={current} onRequest={open} />
      <ConsentBanner />
    </div>
  );
}
