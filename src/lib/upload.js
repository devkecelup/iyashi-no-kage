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

// Kiriman publik → backend (validasi tipe file + kompresi WebP di server, bukan di browser).
// Urutan: Vercel Function (/api/fanart) → Edge Function Supabase (kalau yang itu yang dipakai).
export async function submitFanart({ title, sender, file }) {
  const form = new FormData();
  form.append('title', title);
  form.append('sender', sender);
  form.append('file', file);

  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const targets = [{ url: '/api/fanart', headers: {} }];
  if (url && key) {
    targets.push({
      url: `${url}/functions/v1/upload-fanart`,
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
  }

  let lastError = null;

  for (const target of targets) {
    let res;
    try {
      res = await fetch(target.url, { method: 'POST', headers: target.headers, body: form });
    } catch {
      // TypeError = tidak ada koneksi / endpoint tidak bisa dihubungi.
      lastError = new Error('Tidak bisa menghubungi server. Cek koneksi internet kamu.');
      continue;
    }

    if (res.status === 404 || res.status === 405) {
      // Endpoint ini belum ada → coba target berikutnya.
      lastError = new Error('Backend upload belum aktif.');
      continue;
    }

    const data = await res.json().catch(() => ({}));

    if (res.ok && data.ok) return data;

    // Server menjawab dengan pesan validasi → tampilkan apa adanya.
    throw new Error(data.error || 'Gagal mengirim fan art. Coba lagi.');
  }

  if (lastError?.message === 'Backend upload belum aktif.') {
    throw new Error(
      'Backend upload belum aktif. Deploy dulu (Vercel) atau aktifkan Edge Function upload-fanart.'
    );
  }

  throw lastError || new Error('Gagal mengirim fan art. Coba lagi.');
}