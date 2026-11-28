import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { addSubmission } from '../data/fanartStore.js';
import { isSupabaseConfigured } from '../lib/supabase.js';
import { compressImage, blobToDataUrl } from '../lib/image.js';
import { submitFanart } from '../lib/upload.js';
import Turnstile from '../components/Turnstile.jsx';

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function FanArtSubmit() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [sender, setSender] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [token, setToken] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const turnstileRef = useRef(null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function handleFile(e) {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setError('');

    if (!ALLOWED.includes(picked.type.toLowerCase())) {
      setError('File harus gambar JPG, PNG, atau WEBP.');
      e.target.value = '';
      return;
    }
    if (picked.size > MAX_BYTES) {
      setError('Ukuran gambar maksimal 8 MB.');
      e.target.value = '';
      return;
    }

    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !sender.trim() || !file) {
      setError('Judul, nama pengirim, dan gambar wajib diisi.');
      return;
    }
    if (isSupabaseConfigured && SITE_KEY && !token) {
      setError('Selesaikan verifikasi keamanan (Turnstile) dulu ya.');
      return;
    }
    setBusy(true);
    setError('');

    try {
      if (isSupabaseConfigured) {
        // Server yang validasi + kompres ke WebP + verifikasi Turnstile.
        await submitFanart({ title: title.trim(), sender: sender.trim(), file, token });
        setDone(true);
      } else {
        const blob = await compressImage(file);
        const dataUrl = await blobToDataUrl(blob);
        addSubmission({
          id: `user-${Date.now()}`,
          title: title.trim(),
          sender: sender.trim(),
          image: dataUrl,
          date: new Date().toISOString().slice(0, 10),
          wide: false,
        });
        navigate('/fanart');
      }
    } catch (err) {
      setError(err.message || 'Gagal mengirim fan art. Coba lagi.');
      // Token Turnstile sekali pakai → minta token baru setelah gagal.
      if (SITE_KEY) {
        setToken('');
        setResetSignal((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="fanart-page">
        <div className="content">
          <motion.div
            className="submit-success"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="submit-success-icon">✓</span>
            <h1 className="fanart-title">Terima kasih!</h1>
            <p className="fanart-subtitle">
              Fan art kamu sudah dikirim dan menunggu persetujuan admin sebelum tampil di galeri.
            </p>
            <Link to="/fanart" className="submit-btn submit-btn-link">
              Kembali ke galeri
            </Link>
          </motion.div>
        </div>
      </main>
    );
  }

  return (
    <main className="fanart-page">
      <div className="content">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link to="/fanart" className="back-link">← Kembali ke galeri</Link>

          <header className="fanart-header">
            <h1 className="fanart-title">Kirim Fan Art</h1>
            <p className="fanart-subtitle">Bagikan karyamu ke galeri Iyashi no Kage.</p>
          </header>

          <form className="fanart-form" onSubmit={handleSubmit}>
            <label className="field">
              <span className="field-label">Judul karya</span>
              <input
                className="field-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Chibi Iyashi"
                maxLength={80}
              />
            </label>

            <label className="field">
              <span className="field-label">Nama / username kamu</span>
              <input
                className="field-input"
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="Contoh: @namamu"
                maxLength={60}
              />
            </label>

            <div className="field">
              <span className="field-label">Gambar</span>
              <label className={`upload-box ${preview ? 'upload-box-filled' : ''}`}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFile}
                  className="sr-only"
                />
                {preview ? (
                  <img src={preview} alt="Preview" className="upload-preview" />
                ) : (
                  <span className="upload-hint">
                    + Pilih gambar
                    <small>JPG, PNG, atau WEBP — maks 8 MB</small>
                  </span>
                )}
              </label>
            </div>

            {error && <p className="form-error">{error}</p>}

            {isSupabaseConfigured && SITE_KEY && (
              <div className="turnstile-field">
                <Turnstile
                  ref={turnstileRef}
                  siteKey={SITE_KEY}
                  onVerify={setToken}
                  resetSignal={resetSignal}
                  theme="light"
                />
                <noscript>
                  <span className="field-label">Aktifkan JavaScript untuk verifikasi keamanan.</span>
                </noscript>
              </div>
            )}

            <button
              type="submit"
              className="submit-btn"
              disabled={busy || (isSupabaseConfigured && Boolean(SITE_KEY) && !token)}
            >
              {busy ? 'Mengirim…' : 'Kirim Fan Art'}
            </button>
          </form>
        </motion.div>
      </div>
    </main>
  );
}
