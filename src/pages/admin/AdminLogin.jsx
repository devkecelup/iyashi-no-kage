import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import Turnstile from '../../components/Turnstile.jsx';

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [token, setToken] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const turnstileRef = useRef(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/admin/fanart', { replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return;
    if (SITE_KEY && !token) {
      setError('Selesaikan verifikasi keamanan (Turnstile) dulu ya.');
      return;
    }
    setBusy(true);
    setError('');
    // captchaToken diverifikasi oleh Supabase (aktifkan CAPTCHA Turnstile di
    // Dashboard → Authentication → Bot & Abuse Protection → CAPTCHA).
    const { error: authError } = await supabase.auth.signInWithPassword(
      { email: email.trim(), password },
      { captchaToken: token || undefined },
    );
    setBusy(false);
    if (authError) {
      setError(authError.message?.toLowerCase().includes('captcha')
        ? 'Verifikasi keamanan gagal. Coba lagi.'
        : 'Email atau password salah.');
      if (SITE_KEY) {
        setToken('');
        setResetSignal((n) => n + 1);
      }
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

              {SITE_KEY && (
                <div className="turnstile-field">
                  <Turnstile
                    ref={turnstileRef}
                    siteKey={SITE_KEY}
                    onVerify={setToken}
                    resetSignal={resetSignal}
                    theme="light"
                  />
                </div>
              )}

              <button
                type="submit"
                className="submit-btn"
                disabled={busy || (Boolean(SITE_KEY) && !token)}
              >
                {busy ? 'Masuk…' : 'Masuk'}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </main>
  );
}
