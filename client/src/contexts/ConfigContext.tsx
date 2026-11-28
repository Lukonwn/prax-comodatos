import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { setTrackingConfig } from '../services/tracking';
import type { PublicConfig } from '../types';

const DEFAULT: PublicConfig = { businessName: 'PRAX COMODATOS', appDownload: { enabled: false, url: null, kind: null }, whatsappUrl: null, tracking: null };
const Ctx = createContext<PublicConfig>(DEFAULT);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT);
  useEffect(() => {
    api.get<PublicConfig>('/api/config/public').then((c) => { setTrackingConfig(c.tracking ?? null); setConfig(c); }).catch(() => undefined);
  }, []);
  return <Ctx.Provider value={config}>{children}</Ctx.Provider>;
}
export const usePublicConfig = () => useContext(Ctx);
