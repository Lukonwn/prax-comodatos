import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { useAdminAuth } from '../../contexts/AdminAuthContext';

export function Login() {
  const { admin, loading, login } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!loading && admin) return <Navigate to="/admin" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await login(email, password); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-petroleo to-profundo p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-branco p-8 shadow-lift">
        <div className="flex justify-center"><Logo variant="light" /></div>
        <h1 className="mt-6 text-center text-xl font-extrabold">Painel administrativo</h1>
        <label className="mt-6 block"><span className="field-label">E-mail</span><input className="field" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="mt-4 block"><span className="field-label">Senha</span><input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p role="alert" className="mt-4 rounded-prax bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
        <button className="btn-dark mt-6 w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
