import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { compressImage } from '../../lib/image.js';
import { uploadImage } from '../../lib/upload.js';

const FIELDS = [
  { key: 'avatar_url', label: 'Avatar (logo)' },
  { key: 'mascot_url', label: 'Mascot' },
  { key: 'banner_url', label: 'Banner' },
];

export default function AdminProfile() {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from('profile')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        setForm(
          data || {
            id: 1,
            name: '',
            bio: '',
            avatar_url: '',
            mascot_url: '',
            banner_url: '',
          }
        );
      });
  }, []);

  async function handleUpload(key, file) {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await compressImage(file, 1400);
      const url = await uploadImage(blob, 'site');
      setForm((prev) => ({ ...prev, [key]: url }));
      setMessage('Gambar diunggah. Klik Simpan untuk menerapkan.');
    } catch (err) {
      setMessage(`Upload gagal: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from('profile')
      .update({
        name: form.name,
        bio: form.bio,
        avatar_url: form.avatar_url,
        mascot_url: form.mascot_url,
        banner_url: form.banner_url,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setBusy(false);
    setMessage(error ? `Gagal menyimpan: ${error.message}` : 'Profil tersimpan.');
  }

  if (!form) {
    return (
      <section className="admin-panel">
        <p className="admin-note">Memuat profil…</p>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <h2 className="admin-section-title">Profil</h2>

      <form className="admin-form" onSubmit={save}>
        <label className="field">
          <span className="field-label">Nama</span>
          <input
            className="field-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Bio</span>
          <textarea
            className="field-input admin-textarea"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            rows={3}
          />
        </label>

        {FIELDS.map((field) => (
          <div className="field" key={field.key}>
            <span className="field-label">{field.label}</span>
            <div className="admin-media-row">
              <img src={form[field.key]} alt="" className="admin-media-preview" />
              <div className="admin-media-controls">
                <input
                  className="field-input"
                  value={form[field.key]}
                  onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                />
                <label className="admin-btn admin-btn-ghost">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleUpload(field.key, e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>
        ))}

        {message && <p className="admin-note">{message}</p>}

        <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
          {busy ? 'Menyimpan…' : 'Simpan Profil'}
        </button>
      </form>
    </section>
  );
}
