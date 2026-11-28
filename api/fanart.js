// Vercel Serverless Function: POST /api/fanart
// Terima kiriman fan art → VALIDASI ketat → kompresi ke WebP → Storage → insert `pending` → log.
//
// Semua validasi & kompresi terjadi di server: browser tidak bisa melewatinya.
// Env yang dibutuhkan (server-side, TANPA prefix VITE_):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import Busboy from 'busboy';
import { Image } from 'imagescript';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'fanart';
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB (batas body Vercel ±4.5 MB)
const MAX_EDGE = 1400; // px sisi terpanjang
const MAX_PIXELS = 40_000_000; // guard decompression bomb
const QUALITY = 80;
const MAX_TITLE = 80;
const MAX_SENDER = 60;

// Cloudflare Turnstile — diverifikasi di server, jadi token palsu/absent ditolak.
// Kalau TURNSTILE_SECRET_KEY kosong, verifikasi dilewati (mode dev).
const TURNSTILE_SECRET = process.env.TURNSTILE_SECRET_KEY;
// Kalau widget aktif di client (site key diset) tapi secret tidak ada,
// JANGAN diam-diam melewati verifikasi — tolak supaya form tidak terbuka.
const SITE_KEY_CONFIGURED = Boolean(process.env.VITE_TURNSTILE_SITE_KEY);

async function verifyTurnstile(token, ip) {
  if (!TURNSTILE_SECRET) {
    if (SITE_KEY_CONFIGURED) {
      console.error(
        '[fanart] TURNSTILE_SECRET_KEY belum diset — verifikasi ditolak (fail-closed).',
      );
      return { ok: false, reason: 'secret-missing' };
    }
    return { ok: true, skipped: true };
  }
  if (!token) return { ok: false, reason: 'missing-token' };
  try {
    const form = new URLSearchParams();
    form.append('secret', TURNSTILE_SECRET);
    form.append('response', token);
    if (ip && ip !== 'anon') form.append('remoteip', ip);
    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: form,
      },
    );
    const data = await res.json();
    return { ok: Boolean(data.success), reason: (data['error-codes'] || []).join(',') };
  } catch (err) {
    return { ok: false, reason: `siteverify-error: ${err.message}` };
  }
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

// Baca "magic bytes" — tipe asli file, bukan yang diklaim browser.
function sniff(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  const riff = buf.toString('ascii', 0, 4);
  const webp = buf.toString('ascii', 8, 12);
  if (riff === 'RIFF' && webp === 'WEBP') return 'webp';
  return null;
}

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const bb = Busboy({
      headers: req.headers,
      limits: { fileSize: MAX_BYTES, files: 1, fields: 6 },
    });

    const fields = {};
    let uploaded = null;

    bb.on('field', (name, value) => {
      fields[name] = value;
    });

    bb.on('file', (_name, stream, info) => {
      const chunks = [];
      let tooBig = false;
      stream.on('data', (chunk) => chunks.push(chunk));
      stream.on('limit', () => {
        tooBig = true;
      });
      stream.on('end', () => {
        if (tooBig) {
          uploaded = { tooBig: true };
          return;
        }
        uploaded = {
          buffer: Buffer.concat(chunks),
          mimeType: info.mimeType,
          filename: info.filename,
        };
      });
    });

    bb.on('error', reject);
    bb.on('close', () => resolve({ fields, uploaded }));
    req.pipe(bb);
  });
}

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

// Log ke DB (kelihatan di /admin/fanart) + log runtime Vercel.
async function log(admin, level, event, message, extra = {}) {
  const line = `[fanart] ${event}: ${message}`;
  if (level === 'error') console.error(line, JSON.stringify(extra));
  else console.info(line, JSON.stringify(extra));

  if (!admin) return;
  const { error } = await admin.from('fanart_logs').insert({
    level,
    event,
    message,
    title: extra.title ?? null,
    sender: extra.sender ?? null,
    ip: extra.ip ?? null,
    bytes: extra.bytes ?? null,
    image_url: extra.image_url ?? null,
  });
  if (error) console.error('[fanart] gagal menulis log:', error.message);
}

export default async function handler(req, res) {
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    send(res, 405, { error: 'Method tidak didukung.' });
    return;
  }

  const admin = getAdmin();
  const ip =
    (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'anon';

  if (!admin) {
    await log(null, 'error', 'config', 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diset');
    send(res, 500, { error: 'Server belum dikonfigurasi (env Supabase kosong).' });
    return;
  }

  const started = Date.now();
  const base = { ip };

  let parsed;
  try {
    parsed = await parseForm(req);
  } catch (err) {
    await log(admin, 'error', 'parse', `Body tidak bisa dibaca: ${err.message}`, base);
    send(res, 400, { error: 'Form tidak bisa dibaca.' });
    return;
  }

  const { fields, uploaded } = parsed;

  // Verifikasi Turnstile dulu (sebelum proses gambar yang mahal).
  const turnstileToken = String(fields['cf-turnstile-response'] ?? '').trim();
  const captcha = await verifyTurnstile(turnstileToken, base.ip);
  if (!captcha.ok) {
    await log(admin, 'warn', 'captcha', `Turnstile gagal: ${captcha.reason || 'invalid'}`, base);
    send(res, 403, { error: 'Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.' });
    return;
  }

  const title = String(fields.title ?? '').trim();
  const sender = String(fields.sender ?? '').trim();

  const fail = async (status, message, event = 'reject', extra = {}) => {
    await log(admin, 'warn', event, message, { ...base, title, sender, ...extra });
    send(res, status, { error: message });
  };

  if (!title || !sender) return fail(400, 'Judul dan nama pengirim wajib diisi.', 'field');
  if (title.length > MAX_TITLE) return fail(400, `Judul maksimal ${MAX_TITLE} karakter.`, 'field');
  if (sender.length > MAX_SENDER) return fail(400, `Nama maksimal ${MAX_SENDER} karakter.`, 'field');
  if (!uploaded) return fail(400, 'Gambar wajib diunggah.', 'field');
  if (uploaded.tooBig) return fail(413, `Ukuran gambar maksimal ${MAX_BYTES / 1024 / 1024} MB.`, 'size');

  const declared = String(uploaded.mimeType || '').toLowerCase();
  if (declared && !ALLOWED_TYPES.has(declared)) {
    return fail(415, 'Hanya file gambar JPG, PNG, atau WEBP yang diterima.', 'type', {
      declared,
    });
  }

  const raw = uploaded.buffer;
  const kind = sniff(raw);
  if (!kind) {
    return fail(415, 'File bukan gambar asli (JPG/PNG/WEBP).', 'magic', {
      declared,
      head: raw.subarray(0, 12).toString('hex'),
    });
  }

  // Decode = bukti kuat isinya gambar sungguhan (SVG/skrip/polyglot gagal di sini).
  let img;
  try {
    img = await Image.decode(raw);
  } catch {
    return fail(415, 'Gambar rusak atau bukan format yang didukung.', 'decode', { kind });
  }

  if (!img || !img.width || !img.height) {
    return fail(415, 'Gambar tidak valid.', 'decode', { kind });
  }
  if (img.width * img.height > MAX_PIXELS) {
    return fail(413, 'Resolusi gambar terlalu besar.', 'size', { kind });
  }

  // Kompresi + normalisasi ke WebP.
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  const outW = Math.max(1, Math.round(img.width * scale));
  const outH = Math.max(1, Math.round(img.height * scale));
  if (scale < 1) img.resize(outW, outH);

  let webp;
  try {
    webp = await img.encodeWebP({ quality: QUALITY });
  } catch (err) {
    return fail(422, 'Gagal memproses gambar. Coba file lain.', 'encode', {
      kind,
      detail: err.message,
    });
  }

  const path = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;

  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, webp, { contentType: 'image/webp', upsert: false, cacheControl: '31536000' });

  if (uploadError) {
    await log(admin, 'error', 'storage', `Upload gagal: ${uploadError.message}`, {
      ...base,
      title,
      sender,
      bytes: webp.length,
    });
    send(res, 500, { error: 'Gagal menyimpan gambar. Coba lagi.' });
    return;
  }

  const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(path);

  const { data: row, error: insertError } = await admin
    .from('fanart')
    .insert({ title, sender, image_url: pub.publicUrl, status: 'pending', wide: false })
    .select('id')
    .single();

  if (insertError) {
    await admin.storage.from(BUCKET).remove([path]);
    await log(admin, 'error', 'insert', `Insert gagal: ${insertError.message}`, {
      ...base,
      title,
      sender,
      bytes: webp.length,
    });
    send(res, 500, { error: 'Gagal menyimpan data. Coba lagi.' });
    return;
  }

  const ms = Date.now() - started;
  await log(admin, 'info', 'submit', `Diterima (${raw.length} B → ${webp.length} B, ${ms} ms)`, {
    ...base,
    title,
    sender,
    bytes: webp.length,
    image_url: pub.publicUrl,
  });

  send(res, 200, {
    ok: true,
    id: row.id,
    image_url: pub.publicUrl,
    width: outW,
    height: outH,
    bytes: webp.length,
    ms,
  });
}