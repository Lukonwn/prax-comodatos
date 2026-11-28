import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ConfigProvider } from './contexts/ConfigContext';
import { RegistrationProvider } from './components/registration/RegistrationContext';
import { PublicLayout } from './layouts/PublicLayout';
import { Home } from './pages/Home';
import { Privacy, Terms } from './pages/Legal';
import { Track } from './pages/Track';

const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

export function App() {
  return (
    <Routes>
      <Route path="/admin/*" element={<Suspense fallback={<div className="p-10 text-sm">Carregando…</div>}><AdminApp /></Suspense>} />
      <Route element={<ConfigProvider><RegistrationProvider><PublicLayout /></RegistrationProvider></ConfigProvider>}>
        <Route index element={<Home />} />
        <Route path="privacidade" element={<Privacy />} />
        <Route path="termos" element={<Terms />} />
        <Route path="acompanhar" element={<Track />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function NotFound() {
  return (
    <div className="container-prax py-24 text-center">
      <h1 className="text-4xl font-extrabold">Página não encontrada</h1>
      <p className="mt-3 text-petroleo/70">O endereço acessado não existe.</p>
      <a href="/" className="btn-primary mt-8">Voltar ao início</a>
    </div>
  );
}
