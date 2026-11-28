import { FormEvent, useState } from 'react';
import { ResultView } from '../components/registration/ResultView';
import { api, ApiRequestError } from '../services/api';
import type { RegistrationStatus } from '../types';

export function Track() {
  const [code, setCode] = useState('');
  const [state, setState] = useState<{ loading: boolean; error: string; result: { status: RegistrationStatus; protocol: string } | null }>({ loading: false, error: '', result: null });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const protocol = code.trim().toUpperCase();
    setState({ loading: true, error: '', result: null });
    try {
      const r = await api.get<{ protocol: string; status: RegistrationStatus }>(`/api/registrations/${encodeURIComponent(protocol)}`);
      setState({ loading: false, error: '', result: r });
    } catch (err) {
      setState({ loading: false, error: err instanceof ApiRequestError && err.status === 404 ? 'Protocolo não encontrado. Confira o número informado.' : (err as Error).message, result: null });
    }
  };

  return (
    <div className="container-prax max-w-xl py-16">
      <p className="eyebrow">Acompanhamento</p>
      <h1 className="mt-2 text-3xl font-extrabold">Acompanhar solicitação</h1>
      <p className="mt-2 text-sm text-petroleo/70">Informe o protocolo recebido ao finalizar o cadastro.</p>
      <form onSubmit={submit} className="mt-6 flex gap-2">
        <label className="sr-only" htmlFor="protocol">Protocolo</label>
        <input id="protocol" className="field uppercase" placeholder="PRX-AAAAMMDD-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} />
        <button className="btn-primary" disabled={state.loading || code.trim().length < 8}>{state.loading ? 'Buscando…' : 'Consultar'}</button>
      </form>
      {state.error && <p role="alert" className="mt-4 rounded-prax bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{state.error}</p>}
      {state.result && <div className="card mt-6"><ResultView {...state.result} /></div>}
    </div>
  );
}
