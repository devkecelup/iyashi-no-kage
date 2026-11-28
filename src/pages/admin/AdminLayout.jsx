import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';

const tabs = [
  { to: '/admin/fanart', label: 'Fan Art' },
  { to: '/admin/links', label: 'Link' },
  { to: '/admin/profile', label: 'Profil' },
];

export default function AdminLayout() {
  const navigate = useNavigate();

  async function logout() {
    await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  }

  return (
    <main className="admin-page">
      <div className="content admin-content">
        <header className="admin-topbar">
          <div>
            <p className="admin-eyebrow">Admin Panel</p>
            <h1 className="admin-title">Iyashi no Kage</h1>
          </div>
          <div className="admin-topbar-actions">
            <a href="/" className="admin-btn admin-btn-ghost">Lihat situs</a>
            <button type="button" className="admin-btn admin-btn-ghost" onClick={logout}>
              Logout
            </button>
          </div>
        </header>

        <nav className="admin-tabs">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `admin-tab ${isActive ? 'admin-tab-active' : ''}`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>

        <Outlet />
      </div>
    </main>
  );
}
