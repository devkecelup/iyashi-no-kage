import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/admin/fanart', { replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (authError) {
      setError('Email atau password salah.');
      return;
    }
    navigate('/admin/fanart', { replace: true });
  }

  return (
    <main className="admin-page">
      <div className="content admin-content">
        <motion.div
          className="admin-panel admin-login"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/" className="back-link">← Kembali ke situs</Link>
          <h1 className="admin-title">Admin Login</h1>

          {!isSupabaseConfigured ? (
            <p className="admin-note">
              Supabase belum dikonfigurasi. Isi <code>.env.local</code> lalu jalankan
              <code> supabase/schema.sql</code>.
            </p>
          ) : (
            <form className="admin-form" onSubmit={handleSubmit}>
              <label className="field">
                <span className="field-label">Email</span>
                <input
                  className="field-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
              <label className="field">
                <span className="field-label">Password</span>
                <input
                  className="field-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>

              {error && <p className="form-error">{error}</p>}

              <button type="submit" className="submit-btn" disabled={busy}>
                {busy ? 'Masuk…' : 'Masuk'}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </main>
  );
}
