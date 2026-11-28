import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import { RegistrationModal } from './RegistrationModal';

const Ctx = createContext<{ open: () => void } | null>(null);

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  return (
    <Ctx.Provider value={{ open }}>
      {children}
      <RegistrationModal open={isOpen} onClose={close} />
    </Ctx.Provider>
  );
}
export function useRegistration() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useRegistration fora do provider');
  return v;
}
