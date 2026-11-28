// Supabase Edge Function: upload-fanart
// Terima kiriman fan art → VALIDASI ketat → kompresi ke WebP → simpan ke Storage → insert baris `pending`.
//
// Semua validasi & kompresi terjadi di server: browser tidak bisa melewatinya.
// Deploy: Supabase Dashboard → Edge Functions → Deploy a new function → Via Editor → paste file ini.
// WAJIB: matikan "Verify JWT" untuk fungsi ini (pengirim anonim, pakai publishable key).

import { Image } from 'npm:imagescript@4.0.1';
import { createClient } from 'npm:@supabase/supabase-js@2';

const BUCKET = 'fanart';
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_EDGE = 1400; // px sisi terpanjang
const MAX_PIXELS = 40_000_000; // guard dimensi liar (decompression bomb)
const QUALITY = 80;
const MAX_TITLE = 80;
const MAX_SENDER = 60;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

// Baca "magic bytes" — tipe asli file, bukan yang diklaim browser.
function sniff(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === 'RIFF' && webp === 'WEBP') return 'webp';
  return null;
}

// Throttle sederhana per IP (best effort, per-instance).
const hits = new Map<string, number[]>();
function throttled(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 3) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) hits.clear();
  return false;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method tidak didukung.' }, 405);

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anon';
  if (throttled(ip)) {
    return json({ error: 'Terlalu banyak kiriman. Tunggu sebentar ya.' }, 429);
  }

  const contentType = req.headers.get('content-type') || '';
  if (!contentType.includes('multipart/form-data')) {
    return json({ error: 'Kiriman harus berupa form data.' }, 415);
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: 'Form tidak bisa dibaca.' }, 400);
  }

  const title = String(form.get('title') ?? '').trim();
  const sender = String(form.get('sender') ?? '').trim();
  const file = form.get('file');

  if (!title || !sender) return json({ error: 'Judul dan nama pengirim wajib diisi.' }, 400);
  if (title.length > MAX_TITLE) return json({ error: `Judul maksimal ${MAX_TITLE} karakter.` }, 400);
  if (sender.length > MAX_SENDER) return json({ error: `Nama maksimal ${MAX_SENDER} karakter.` }, 400);

  if (!(file instanceof File)) return json({ error: 'Gambar wajib diunggah.' }, 400);
  if (file.size === 0) return json({ error: 'File kosong.' }, 400);
  if (file.size > MAX_BYTES) {
    return json({ error: `Ukuran gambar maksimal ${MAX_BYTES / 1024 / 1024} MB.` }, 413);
  }
  if (file.type && !ALLOWED_TYPES.has(file.type.toLowerCase())) {
    return json({ error: 'Hanya file gambar JPG, PNG, atau WEBP yang diterima.' }, 415);
  }

  const raw = new Uint8Array(await file.arrayBuffer());
  if (!sniff(raw)) {
    return json({ error: 'File bukan gambar asli (JPG/PNG/WEBP).' }, 415);
  }

  // Decode = bukti kuat isinya gambar sungguhan (skrip/SVG/polyglot akan gagal di sini).
  let img;
  try {
    img = await Image.decode(raw);
  } catch {
    return json({ error: 'Gambar rusak atau bukan format yang didukung.' }, 415);
  }

  if (!img || !img.width || !img.height) return json({ error: 'Gambar tidak valid.' }, 415);
  if (img.width * img.height > MAX_PIXELS) {
    return json({ error: 'Resolusi gambar terlalu besar.' }, 413);
  }

  // Kompresi + normalisasi ke WebP.
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  const outW = Math.max(1, Math.round(img.width * scale));
  const outH = Math.max(1, Math.round(img.height * scale));
  if (scale < 1) img.resize(outW, outH);

  let webp: Uint8Array;
  try {
    webp = await img.encodeWebP({ quality: QUALITY });
  } catch {
    return json({ error: 'Gagal memproses gambar. Coba file lain.' }, 422);
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;

  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(path, new Blob([webp], { type: 'image/webp' }), {
      contentType: 'image/webp',
      upsert: false,
      cacheControl: '31536000',
    });

  if (uploadError) {
    console.error('upload failed', uploadError);
    return json({ error: 'Gagal menyimpan gambar. Coba lagi.' }, 500);
  }

  const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(path);

  const { data: row, error: insertError } = await admin
    .from('fanart')
    .insert({
      title,
      sender,
      image_url: pub.publicUrl,
      status: 'pending',
      wide: false,
    })
    .select('id, created_at')
    .single();

  if (insertError) {
    console.error('insert failed', insertError);
    await admin.storage.from(BUCKET).remove([path]);
    return json({ error: 'Gagal menyimpan data. Coba lagi.' }, 500);
  }

  return json({
    ok: true,
    id: row.id,
    image_url: pub.publicUrl,
    width: outW,
    height: outH,
    bytes: webp.length,
  });
});
