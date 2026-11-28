import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

export default function ProtectedRoute({ children }) {
  const [status, setStatus] = useState(isSupabaseConfigured ? 'loading' : 'unconfigured');
  const location = useLocation();

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setStatus(data.session ? 'ok' : 'anon');
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setStatus(session ? 'ok' : 'anon');
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  if (status === 'unconfigured') {
    return (
      <main className="admin-page">
        <div className="content">
          <div className="admin-panel">
            <h1 className="admin-title">Supabase belum dikonfigurasi</h1>
            <p className="admin-note">
              Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di
              file <code>.env.local</code>, lalu jalankan <code>supabase/schema.sql</code> di
              SQL Editor Supabase. Lihat <code>README.md</code> untuk langkah lengkapnya.
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'loading') {
    return (
      <main className="admin-page">
        <div className="content">
          <p className="admin-note">Memeriksa sesi…</p>
        </div>
      </main>
    );
  }

  if (status !== 'ok') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
