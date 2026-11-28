import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { PublicConfig } from '../types';

const DEFAULT: PublicConfig = { businessName: 'PRAX COMODATOS', appDownload: { enabled: false, url: null, kind: null }, whatsappUrl: null };
const Ctx = createContext<PublicConfig>(DEFAULT);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<PublicConfig>(DEFAULT);
  useEffect(() => {
    api.get<PublicConfig>('/api/config/public').then(setConfig).catch(() => undefined);
  }, []);
  return <Ctx.Provider value={config}>{children}</Ctx.Provider>;
}
export const usePublicConfig = () => useContext(Ctx);
