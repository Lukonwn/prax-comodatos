import { ReactNode } from 'react';
import { Icon } from '../Icon';
import { Spinner } from '../ui/Spinner';

interface Props { label: string; error?: string; hint?: string; valid?: boolean; loading?: boolean; children: ReactNode; className?: string }

/** Campo de formulário: rótulo, ajuda, erro e indicadores de validação/carregamento no canto do campo. */
export function Field({ label, error, hint, valid, loading, children, className = '' }: Props) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      <span className="relative block">
        {children}
        {(loading || (valid && !error)) && (
          <span className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 ${loading ? 'text-petroleo/50' : 'text-emerald-600'}`}>
            {loading ? <Spinner /> : <Icon name="check" size={20} strokeWidth={3} />}
          </span>
        )}
      </span>
      {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="mt-1.5 text-sm text-petroleo/60">{hint}</p> : null}
    </label>
  );
}
