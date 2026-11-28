import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { RegistrationModal } from './RegistrationModal';

interface Ctx { open: () => void; selected: number[]; toggle: (id: number) => void }
const C = createContext<Ctx | null>(null);

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback((id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])), []);
  const value = useMemo(() => ({ open, selected, toggle }), [open, selected, toggle]);
  return (
    <C.Provider value={value}>
      {children}
      <RegistrationModal open={isOpen} onClose={close} selected={selected} setSelected={setSelected} />
    </C.Provider>
  );
}
export function useRegistration() {
  const v = useContext(C);
  if (!v) throw new Error('useRegistration fora do provider');
  return v;
}
