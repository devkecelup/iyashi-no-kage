import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { sections } from '../../data/links.js';
import { cropImageSquare } from '../../lib/image.js';
import { uploadImage } from '../../lib/upload.js';
import ImageCropFrame from '../../components/ImageCropFrame.jsx';
import AdminModal from './AdminModal.jsx';

const ICONS = [
  '/trakteer.webp',
  '/tako.webp',
  '/saweria.webp',
  'donate',
  'discord',
  'instagram',
  'tiktok',
  'fanart',
];

const EMPTY = {
  label: '',
  href: '',
  internal: false,
  icon: 'donate',
  section: 'support',
  sort_order: 0,
  visible: true,
  accent: false,
};

export default function AdminLinks() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconError, setIconError] = useState('');
  const [iconCrop, setIconCrop] = useState(null);
  const iconUrlRef = useRef(null);

  function pickIconFile(file) {
    if (!file) return;
    if (iconUrlRef.current) URL.revokeObjectURL(iconUrlRef.current);
    const url = URL.createObjectURL(file);
    iconUrlRef.current = url;
    setIconError('');
    setIconCrop({ url, focusX: 50, focusY: 50, zoom: 1 });
  }

  function cancelIconCrop() {
    if (iconUrlRef.current) URL.revokeObjectURL(iconUrlRef.current);
    iconUrlRef.current = null;
    setIconCrop(null);
  }

  async function applyIconCrop() {
    if (!iconCrop) return;
    setIconBusy(true);
    setIconError('');
    try {
      const blob = await cropImageSquare(iconCrop.url, {
        focusX: iconCrop.focusX,
        focusY: iconCrop.focusY,
        zoom: iconCrop.zoom,
        size: 256,
      });
      const url = await uploadImage(blob, 'site');
      setEditing((prev) => (prev ? { ...prev, icon: url } : prev));
      cancelIconCrop();
    } catch (err) {
      setIconError(`Upload ikon gagal: ${err.message}`);
    } finally {
      setIconBusy(false);
    }
  }

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from('links')
      .select('*')
      .order('sort_order', { ascending: true });
    setLinks(data || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function startEdit(link) {
    setEditing({ ...link });
    setIsNew(false);
  }

  function startNew() {
    const nextOrder = links.length
      ? Math.max(...links.map((l) => l.sort_order)) + 1
      : 1;
    setEditing({ ...EMPTY, sort_order: nextOrder });
    setIsNew(true);
  }

  async function save(e) {
    e.preventDefault();
    const payload = {
      label: editing.label,
      href: editing.href,
      internal: editing.internal,
      icon: editing.icon,
      section: editing.section,
      sort_order: Number(editing.sort_order) || 0,
      visible: editing.visible,
      accent: editing.accent,
    };

    if (isNew) {
      const id = `link-${Date.now()}`;
      await supabase.from('links').insert({ id, ...payload });
    } else {
      await supabase.from('links').update(payload).eq('id', editing.id);
    }

    setEditing(null);
    load();
  }

  async function remove(id) {
    if (!window.confirm('Hapus link ini?')) return;
    await supabase.from('links').delete().eq('id', id);
    load();
  }

  async function toggleVisible(link) {
    await supabase.from('links').update({ visible: !link.visible }).eq('id', link.id);
    load();
  }

  return (
    <section className="admin-panel">
      <div className="admin-row">
        <h2 className="admin-section-title">Kelola Link</h2>
        <button type="button" className="admin-btn admin-btn-primary" onClick={startNew}>
          + Tambah Link
        </button>
      </div>

      {loading ? (
        <p className="admin-note">Memuat…</p>
      ) : (
        <ul className="admin-list">
          {links.map((link) => (
            <li key={link.id} className="admin-item">
              <div className="admin-item-body">
                <p className="admin-item-title">{link.label}</p>
                <p className="admin-item-sub">
                  {link.href} · {link.section} · urutan {link.sort_order}
                  {!link.visible && ' · disembunyikan'}
                </p>
              </div>
              <div className="admin-item-actions">
                <button type="button" className="admin-btn" onClick={() => toggleVisible(link)}>
                  {link.visible ? 'Sembunyikan' : 'Tampilkan'}
                </button>
                <button type="button" className="admin-btn" onClick={() => startEdit(link)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  onClick={() => remove(link.id)}
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <AdminModal
          title={isNew ? 'Tambah link' : `Edit ${editing.label}`}
          onClose={() => setEditing(null)}
        >
          <form className="admin-editor" onSubmit={save}>

          <label className="field">
            <span className="field-label">Label</span>
            <input
              className="field-input"
              value={editing.label}
              onChange={(e) => setEditing({ ...editing, label: e.target.value })}
              required
            />
          </label>

          <label className="field">
            <span className="field-label">URL / Path</span>
            <input
              className="field-input"
              value={editing.href}
              onChange={(e) => setEditing({ ...editing, href: e.target.value })}
              placeholder="https://saweria.co/namamu atau /fanart"
              required
            />
          </label>

          <div className="admin-grid-2">
            <label className="field">
              <span className="field-label">Ikon / logo</span>
              <div className="admin-icon-row">
                {String(editing.icon || '').startsWith('/') ||
                String(editing.icon || '').startsWith('http') ? (
                  <img src={editing.icon} alt="" className="admin-icon-preview" />
                ) : (
                  <span className="admin-icon-preview admin-icon-preview-empty">
                    {(editing.icon || 'donate').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <select
                  className="field-input"
                  value={editing.icon}
                  onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                >
                  {!ICONS.includes(editing.icon) && (
                    <option value={editing.icon}>Logo hasil upload</option>
                  )}
                  <optgroup label="Logo brand">
                    {ICONS.filter((icon) => icon.startsWith('/')).map((icon) => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Ikon bawaan">
                    {ICONS.filter((icon) => !icon.startsWith('/')).map((icon) => (
                      <option key={icon} value={icon}>{icon}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="admin-row admin-icon-actions">
                <label className="admin-btn admin-btn-ghost">
                  {iconBusy ? 'Mengunggah…' : 'Upload logo sendiri'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => pickIconFile(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => setEditing({ ...editing, icon: 'donate' })}
                >
                  Pakai ikon bawaan
                </button>
              </div>

              {iconCrop && (
                <div className="admin-crop">
                  <span className="field-label">Geser + zoom logo</span>
                  <ImageCropFrame
                    src={iconCrop.url}
                    focusX={iconCrop.focusX}
                    focusY={iconCrop.focusY}
                    zoom={iconCrop.zoom}
                    shape="square"
                    onChange={(next) => setIconCrop((prev) => ({ ...prev, ...next }))}
                  />
                  <label className="admin-crop-zoom">
                    <span>Zoom {Number(iconCrop.zoom).toFixed(2)}×</span>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.05"
                      value={iconCrop.zoom}
                      onChange={(e) =>
                        setIconCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))
                      }
                    />
                  </label>
                  <div className="admin-row">
                    <button
                      type="button"
                      className="admin-btn admin-btn-primary"
                      onClick={applyIconCrop}
                      disabled={iconBusy}
                    >
                      {iconBusy ? 'Menyimpan…' : 'Pakai logo ini'}
                    </button>
                    <button type="button" className="admin-btn" onClick={cancelIconCrop}>
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {iconError && <p className="form-error">{iconError}</p>}
            </label>

            <label className="field">
              <span className="field-label">Section</span>
              <select
                className="field-input"
                value={editing.section}
                onChange={(e) => setEditing({ ...editing, section: e.target.value })}
              >
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>{section.title}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-grid-2">
            <label className="field">
              <span className="field-label">Urutan</span>
              <input
                className="field-input"
                type="number"
                value={editing.sort_order}
                onChange={(e) => setEditing({ ...editing, sort_order: e.target.value })}
              />
            </label>
          </div>

          <label className="admin-check">
            <input
              type="checkbox"
              checked={editing.internal}
              onChange={(e) => setEditing({ ...editing, internal: e.target.checked })}
            />
            Link internal (navigasi dalam situs)
          </label>

          <label className="admin-check">
            <input
              type="checkbox"
              checked={editing.accent}
              onChange={(e) => setEditing({ ...editing, accent: e.target.checked })}
            />
            Tombol aksen (biru penuh)
          </label>

          <label className="admin-check">
            <input
              type="checkbox"
              checked={editing.visible}
              onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
            />
            Tampilkan di halaman
          </label>

          <div className="admin-row">
            <button type="submit" className="admin-btn admin-btn-primary">Simpan</button>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>
              Batal
            </button>
          </div>
          </form>
        </AdminModal>
      )}
    </section>
  );
}
