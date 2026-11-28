import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { loadSubmissions, clearSubmissions } from '../../data/fanartStore.js';
import ImageCropFrame from '../../components/ImageCropFrame.jsx';
import AdminModal from './AdminModal.jsx';

const FILTERS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'Semua' },
];

const LOG_STYLE = {
  info: 'admin-log-info',
  warn: 'admin-log-warn',
  error: 'admin-log-error',
};

export default function AdminFanArt() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);
  const [cropShape, setCropShape] = useState('square');
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);

  async function load() {
    setLoading(true);
    let { data, error } = await supabase
      .from('fanart')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    // Kolom sort_order belum ada (migrasi belum dijalankan) → fallback.
    if (error) {
      ({ data } = await supabase
        .from('fanart')
        .select('*')
        .order('created_at', { ascending: false }));
    }

    setItems(data || []);
    setLoading(false);
  }

  async function loadLogs() {
    const { data } = await supabase
      .from('fanart_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);
    setLogs(data || []);
  }

  useEffect(() => {
    load();
    loadLogs();
  }, []);

  async function logAdmin(event, message, extra = {}) {
    await supabase.from('fanart_logs').insert({
      level: 'info',
      event,
      message,
      ...extra,
    });
    loadLogs();
  }

  async function setStatus(id, status) {
    const item = items.find((i) => i.id === id);
    await supabase.from('fanart').update({ status }).eq('id', id);
    await logAdmin(`admin-${status}`, `${status}: ${item?.title ?? id}`, {
      title: item?.title,
      sender: item?.sender,
    });
    load();
  }

  async function remove(id) {
    if (!window.confirm('Hapus fan art ini?')) return;
    const item = items.find((i) => i.id === id);
    await supabase.from('fanart').delete().eq('id', id);
    await logAdmin('admin-delete', `Dihapus: ${item?.title ?? id}`, {
      title: item?.title,
      sender: item?.sender,
    });
    load();
  }

  async function move(id, dir) {
    const list = [...visibleItems];
    const i = list.findIndex((it) => it.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;

    [list[i], list[j]] = [list[j], list[i]];

    // Tulis ulang sort_order sesuai posisi (0..n) supaya nilainya unik & pasti.
    const results = await Promise.all(
      list.map((it, idx) => supabase.from('fanart').update({ sort_order: idx }).eq('id', it.id)),
    );
    const failed = results.find((r) => r && r.error);
    if (failed) setMessage(`Gagal mengubah urutan: ${failed.error.message}`);
    load();
  }

  async function reorder(fromId, toId) {
    const list = [...visibleItems];
    const from = list.findIndex((it) => it.id === fromId);
    const to = list.findIndex((it) => it.id === toId);
    if (from < 0 || to < 0 || from === to) return;

    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);

    const results = await Promise.all(
      list.map((it, idx) => supabase.from('fanart').update({ sort_order: idx }).eq('id', it.id)),
    );
    const failed = results.find((r) => r && r.error);
    if (failed) setMessage(`Gagal menyimpan urutan: ${failed.error.message}`);
    load();
  }

  async function saveEdit(e) {
    e.preventDefault();
    await supabase
      .from('fanart')
      .update({
        title: editing.title,
        sender: editing.sender,
        wide: editing.wide,
        focus_x: editing.focus_x,
        focus_y: editing.focus_y,
        zoom: editing.zoom,
      })
      .eq('id', editing.id);
    await logAdmin('admin-edit', `Diedit: ${editing.title}`, {
      title: editing.title,
      sender: editing.sender,
    });
    setEditing(null);
    load();
  }

  async function migrateLocal() {
    const submissions = loadSubmissions();
    if (submissions.length === 0) {
      setMessage('Tidak ada kiriman lokal untuk dimigrasi.');
      return;
    }
    setMessage('Memigrasi…');
    let ok = 0;

    for (const item of submissions) {
      try {
        const blob = await fetch(item.image).then((r) => r.blob());
        const ext = blob.type.split('/')[1] || 'webp';
        const path = `migrated-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('fanart')
          .upload(path, blob, { contentType: blob.type });
        if (upErr) throw upErr;

        const { data: pub } = supabase.storage.from('fanart').getPublicUrl(path);
        const { error: insErr } = await supabase.from('fanart').insert({
          title: item.title,
          sender: item.sender,
          image_url: pub.publicUrl,
          status: 'approved',
          wide: Boolean(item.wide),
        });
        if (insErr) throw insErr;
        ok += 1;
      } catch (err) {
        console.error('Migrasi gagal:', item.title, err);
      }
    }

    clearSubmissions();
    setMessage(`${ok} fan art berhasil dimigrasi.`);
    load();
  }

  const visibleItems =
    filter === 'all' ? items : items.filter((item) => item.status === filter);

  return (
    <section className="admin-panel">
      <div className="admin-row">
        <h2 className="admin-section-title">Kelola Fan Art</h2>
        <button type="button" className="admin-btn admin-btn-ghost" onClick={migrateLocal}>
          Migrasi data lokal
        </button>
      </div>

      {message && <p className="admin-note">{message}</p>}

      <div className="admin-tabs admin-tabs-inner">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`admin-tab ${filter === f.id ? 'admin-tab-active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
            <span className="admin-count">
              {f.id === 'all'
                ? items.length
                : items.filter((item) => item.status === f.id).length}
            </span>
          </button>
        ))}
      </div>

      <p className="admin-note">
        <strong>Tarik</strong> kartu untuk mengubah urutan (atau pakai tombol ↑ / ↓).
        Urutan teratas tampil paling atas di galeri. Atur di tab{' '}
        <strong>Approved</strong> atau <strong>Semua</strong>.
      </p>

      {loading ? (
        <p className="admin-note">Memuat…</p>
      ) : visibleItems.length === 0 ? (
        <p className="admin-note">Tidak ada item di kategori ini.</p>
      ) : (
        <ul className="admin-list">
          {visibleItems.map((item, index) => (
            <li
              key={item.id}
              className={`admin-item ${dragId === item.id ? 'is-dragging' : ''} ${
                overId === item.id && dragId && dragId !== item.id ? 'is-drop-target' : ''
              }`}
              draggable
              onDragStart={(e) => {
                setDragId(item.id);
                e.dataTransfer.effectAllowed = 'move';
                try {
                  e.dataTransfer.setData('text/plain', item.id);
                } catch {
                  /* sebagian browser membatasi setData */
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (overId !== item.id) setOverId(item.id);
              }}
              onDragLeave={() => {
                if (overId === item.id) setOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragId && dragId !== item.id) reorder(dragId, item.id);
                setDragId(null);
                setOverId(null);
              }}
              onDragEnd={() => {
                setDragId(null);
                setOverId(null);
              }}
            >
              <span className="admin-drag-handle" title="Tarik untuk ubah urutan" aria-hidden="true">
                ⠿
              </span>
              <img
                src={item.image_url}
                alt={item.title}
                className="admin-thumb"
                draggable={false}
              />
              <div className="admin-item-body">
                <p className="admin-item-title">{item.title}</p>
                <p className="admin-item-sub">
                  oleh {item.sender} · {item.status}
                </p>
              </div>
              <div className="admin-item-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-order"
                  disabled={index === 0}
                  onClick={() => move(item.id, -1)}
                  title="Naikkan (tampil lebih atas)"
                  aria-label="Naikkan urutan"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-order"
                  disabled={index === visibleItems.length - 1}
                  onClick={() => move(item.id, 1)}
                  title="Turunkan (tampil lebih bawah)"
                  aria-label="Turunkan urutan"
                >
                  ↓
                </button>
                {item.status !== 'approved' && (
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => setStatus(item.id, 'approved')}
                  >
                    Approve
                  </button>
                )}
                {item.status !== 'rejected' && (
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setStatus(item.id, 'rejected')}
                  >
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() =>
                    setEditing({
                      id: item.id,
                      title: item.title,
                      sender: item.sender,
                      wide: item.wide,
                      image: item.image_url,
                      focus_x: item.focus_x ?? 50,
                      focus_y: item.focus_y ?? 50,
                      zoom: item.zoom ?? 1,
                    })
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-danger"
                  onClick={() => remove(item.id)}
                >
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="admin-log-panel">
        <button
          type="button"
          className="admin-btn admin-btn-ghost"
          onClick={() => {
            setShowLogs((v) => !v);
            if (!showLogs) loadLogs();
          }}
        >
          {showLogs ? 'Sembunyikan log' : `Log kiriman (${logs.length})`}
        </button>

        {showLogs && (
          <div className="admin-log-body">
            {logs.length === 0 ? (
              <p className="admin-note">Belum ada log.</p>
            ) : (
              <ul className="admin-log-list">
                {logs.map((log) => (
                  <li key={log.id} className={`admin-log-item ${LOG_STYLE[log.level] || ''}`}>
                    <span className="admin-log-dot" aria-hidden="true" />
                    <div className="admin-log-text">
                      <p className="admin-log-message">
                        <strong>{log.event}</strong> — {log.message}
                      </p>
                      <p className="admin-log-meta">
                        {new Date(log.created_at).toLocaleString('id-ID')}
                        {log.title ? ` · ${log.title}` : ''}
                        {log.sender ? ` (${log.sender})` : ''}
                        {log.bytes ? ` · ${Math.round(log.bytes / 1024)} KB` : ''}
                        {log.ip ? ` · ${log.ip}` : ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {editing && (
        <AdminModal title="Edit fan art" onClose={() => setEditing(null)}>
          <form className="admin-editor" onSubmit={saveEdit}>
            <label className="field">
            <span className="field-label">Judul</span>
            <input
              className="field-input"
              value={editing.title}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Pengirim</span>
            <input
              className="field-input"
              value={editing.sender}
              onChange={(e) => setEditing({ ...editing, sender: e.target.value })}
              required
            />
          </label>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={editing.wide}
              onChange={(e) => setEditing({ ...editing, wide: e.target.checked })}
            />
            Tampilkan lebar (bento 2 kolom)
          </label>

          <div className="admin-crop">
            <span className="field-label">Atur posisi gambar (geser + zoom)</span>

            <div className="admin-crop-tabs">
              {[
                { id: 'square', label: 'Kotak (1:1)' },
                { id: 'wide', label: 'Lebar (16:10)' },
              ].map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  className={`admin-tab ${cropShape === shape.id ? 'admin-tab-active' : ''}`}
                  onClick={() => setCropShape(shape.id)}
                >
                  {shape.label}
                </button>
              ))}
            </div>

            <ImageCropFrame
              src={editing.image}
              focusX={editing.focus_x}
              focusY={editing.focus_y}
              zoom={editing.zoom}
              shape={cropShape === 'wide' ? 'wide' : 'square'}
              onChange={({ focusX, focusY }) =>
                setEditing((prev) => ({ ...prev, focus_x: focusX, focus_y: focusY }))
              }
            />

            <label className="admin-crop-zoom">
              <span>Zoom {Number(editing.zoom).toFixed(2)}×</span>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={editing.zoom}
                onChange={(e) => setEditing({ ...editing, zoom: Number(e.target.value) })}
              />
            </label>

            <div className="admin-row">
              <button
                type="button"
                className="admin-btn"
                onClick={() =>
                  setEditing({ ...editing, focus_x: 50, focus_y: 50, zoom: 1 })
                }
              >
                Reset posisi
              </button>
              <span className="admin-crop-hint">Geser gambar untuk memilih bagian yang tampil.</span>
            </div>
          </div>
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
