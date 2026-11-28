import { useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider, useAdminAuth } from '../../contexts/AdminAuthContext';
import { Icon, IconName } from '../../components/Icon';
import { Logo } from '../../components/Logo';
import { Login } from './Login';
import { Dashboard } from './Dashboard';
import { Registrations } from './Registrations';
import { RegistrationDetailPage } from './RegistrationDetail';
import { EquipmentAdmin } from './EquipmentAdmin';
import { SettingsPage } from './SettingsPage';
import { AuditPage } from './AuditPage';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/admin/cadastros', label: 'Cadastros', icon: 'list' },
  { to: '/admin/equipamentos', label: 'Equipamentos', icon: 'fridge' },
  { to: '/admin/configuracoes', label: 'Configurações', icon: 'settings' },
  { to: '/admin/auditoria', label: 'Auditoria', icon: 'history' },
];

function Shell() {
  const { admin, loading, logout } = useAdminAuth();
  const [open, setOpen] = useState(false);
  if (loading) return <div className="p-10 text-sm text-petroleo/60">Carregando…</div>;
  if (!admin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen bg-areia/40 lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-petroleo text-branco transition lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center border-b border-white/10 px-5"><Logo variant="dark" compact /><span className="ml-3 font-display text-sm font-extrabold tracking-wider">PRAX <span className="text-cobre">ADMIN</span></span></div>
        <nav className="space-y-1 p-3" aria-label="Administração">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-prax px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-cobre text-petroleo' : 'text-branco/75 hover:bg-white/10'}`}>
              <Icon name={n.icon} size={18} /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 border-t border-white/10 p-4">
          <p className="truncate text-xs text-branco/60">{admin.email}</p>
          <button type="button" onClick={logout} className="mt-2 flex items-center gap-2 text-sm font-semibold text-branco/80 hover:text-cobre"><Icon name="logout" size={16} /> Sair</button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-petroleo/60 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-petroleo/10 bg-white px-4 lg:hidden">
          <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menu" className="rounded-lg p-1.5"><Icon name="menu" size={22} /></button>
          <span className="font-display text-sm font-extrabold tracking-wider">PRAX <span className="text-cobre">ADMIN</span></span>
        </div>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="cadastros" element={<Registrations />} />
          <Route path="cadastros/:id" element={<RegistrationDetailPage />} />
          <Route path="equipamentos" element={<EquipmentAdmin />} />
          <Route path="configuracoes" element={<SettingsPage />} />
          <Route path="auditoria" element={<AuditPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  );
}
