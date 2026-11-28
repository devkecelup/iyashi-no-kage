import { supabase } from './supabase.js';

// Upload untuk ADMIN (avatar/mascot/banner, sudah login → RLS authenticated).
export async function uploadImage(blob, bucket = 'site') {
  const ext = (blob.type && blob.type.split('/')[1]) || 'webp';
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: blob.type || 'image/webp', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

// Kiriman publik → backend Vercel (/api/fanart). Validasi tipe file + kompresi
// WebP + verifikasi Turnstile SEMUA di server, bukan di browser.
export async function submitFanart({ title, sender, file, token }) {
  const form = new FormData();
  form.append('title', title);
  form.append('sender', sender);
  form.append('file', file);
  if (token) form.append('cf-turnstile-response', token);

  let res;
  try {
    res = await fetch('/api/fanart', { method: 'POST', body: form });
  } catch {
    throw new Error('Tidak bisa menghubungi server. Cek koneksi internet kamu.');
  }

  if (res.status === 404 || res.status === 405) {
    throw new Error('Backend upload belum aktif. Deploy dulu ke Vercel.');
  }

  const data = await res.json().catch(() => ({}));

  if (res.ok && data.ok) return data;

  // Server menjawab dengan pesan validasi → tampilkan apa adanya.
  throw new Error(data.error || 'Gagal mengirim fan art. Coba lagi.');
}