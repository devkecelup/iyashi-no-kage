// Vercel Serverless Function: GET /api/keepalive
// Tujuan: menjaga database Supabase (free tier) tetap "hidup" supaya tidak
// auto-pause karena tidak ada aktivitas ±7 hari. Dijadwalkan lewat cron di
// vercel.json (Hobby: 1x/hari) dan bisa juga dipanggil manual.
//
// Env yang dibutuhkan (server-side, TANPA prefix VITE_):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// Opsional:
//   CRON_SECRET — kalau diset, request harus bawa header `authorization: Bearer <secret>`
//                 (Vercel Cron otomatis mengirim ini).

import { createClient } from '@supabase/supabase-js';

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  // Proteksi opsional via CRON_SECRET.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = (req.headers['authorization'] || '').toString();
    if (auth !== `Bearer ${secret}`) {
      res.statusCode = 401;
      res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
      return;
    }
  }

  const admin = getAdmin();
  if (!admin) {
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: 'env Supabase server belum diset' }));
    return;
  }

  const started = Date.now();
  // Query ringan: ambil 1 baris dari tabel `profile`. Cukup untuk memicu
  // aktivitas DB tanpa efek samping.
  const { data, error } = await admin.from('profile').select('id').limit(1);

  const ms = Date.now() - started;
  if (error) {
    console.error('[keepalive] gagal ping Supabase:', error.message);
    res.statusCode = 500;
    res.end(JSON.stringify({ ok: false, error: error.message, ms }));
    return;
  }

  const message = `keepalive ok (${Array.isArray(data) ? data.length : 0} row, ${ms} ms)`;
  console.info(`[keepalive] ${message}`);

  // Auto-hapus log kiriman yang lebih tua dari 24 jam (cron ini jalan tiap hari).
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { error: purgeError, count: purged } = await admin
    .from('fanart_logs')
    .delete({ count: 'exact' })
    .lt('created_at', cutoff);
  if (purgeError) {
    console.error('[keepalive] gagal purge log:', purgeError.message);
  } else {
    console.info(`[keepalive] purge log >24 jam: ${purged ?? 0} baris`);
  }

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      ok: true,
      ms,
      purgedLogs: purgeError ? null : purged ?? 0,
      at: new Date().toISOString(),
    }),
  );
}