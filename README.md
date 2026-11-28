# Iyashi no Kage — Linktree 3D

Website link-in-bio dengan background video, galeri fan art bento, dan admin panel Supabase.

## Jalankan

```bash
npm install
npm run dev
```

## Setup Supabase (wajib untuk admin & data online)

1. Buat project gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor → New query**, paste seluruh isi `supabase/schema.sql`, lalu **Run**.
   - Ini membuat tabel `profile`, `links`, `fanart`, bucket storage `fanart` & `site`, RLS, dan seed data awal.
3. Buka **Project Settings → API**, salin:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
4. Buat file `.env.local` (copy dari `.env.example`) dan isi dua nilai di atas.
5. Buat akun admin: **Authentication → Users → Add user** → isi email + password kamu.
6. Restart dev server, lalu login di `/admin/login`.

> Tanpa env, situs tetap jalan dengan data lokal (`src/data/`), tapi admin tidak aktif dan kiriman fan art hanya tersimpan di localStorage browser.

## Deploy ke Vercel

1. Push repo ini ke GitHub/GitLab.
2. Import di [vercel.com](https://vercel.com) → framework **Vite** (otomatis), build `npm run build`, output `dist`.
3. **Settings → Environment Variables** tambahkan (server-side, tanpa prefix `VITE_`):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (service_role, rahasia — jangan pernah pakai prefix `VITE_`)
4. Deploy. Endpoint: `POST /api/fanart` (Vercel Serverless Function, `api/fanart.js`).
5. `vercel.json` sudah mengatur SPA rewrite + `maxDuration`.

Tanpa Vercel, `npm run dev` tetap menyajikan `/api/fanart` (middleware di `vite.config.js`) — jadi bisa dites lokal asal `SUPABASE_SERVICE_ROLE_KEY` ada di `.env.local`.

## Edge Function `upload-fanart` (alternatif, kalau tidak pakai Vercel)

Semua kiriman publik lewat fungsi ini — **validasi & kompresi di server**, jadi tidak bisa dilewati dari browser.

1. Supabase Dashboard → **Edge Functions** → **Deploy a new function** → **Via Editor**
2. Nama: `upload-fanart`
3. Paste seluruh isi `supabase/functions/upload-fanart/index.ts` → **Deploy**
4. Setelah deploy, buka **Settings** fungsi → matikan **Verify JWT** (pengirim anonim)
5. Jalankan ulang blok ini di SQL Editor (mencabut jalur upload langsung dari browser):

```sql
revoke insert on public.fanart from anon;
drop policy if exists "public submit fanart" on public.fanart;
drop policy if exists "anyone upload fanart" on storage.objects;
```

Yang dilakukan fungsi:
- wajib `multipart/form-data` (judul, nama, file)
- batas 8 MB, judul ≤ 80 & nama ≤ 60 karakter
- cek **magic bytes** (JPEG/PNG/WEBP) + `Image.decode` → SVG/skrip/file yang di-rename otomatis ditolak
- resize sisi terpanjang 1400 px, encode **WebP quality 80** (contoh: 1,3 MB → 150 KB)
- upload ke bucket `fanart`, insert baris `status = 'pending'`, throttle 3 kiriman/menit per IP


## Halaman

| Route | Fungsi |
|---|---|
| `/` | Halaman link bio |
| `/fanart` | Galeri fan art (approved) |
| `/fanart/kirim` | Form kirim fan art (masuk status pending) |
| `/admin/login` | Login admin |
| `/admin/fanart` | Approve / reject / edit / hapus fan art + migrasi localStorage |
| `/admin/links` | CRUD link (Saweria dll), urutan, visibilitas |
| `/admin/profile` | Edit nama, bio, avatar, mascot, banner |

## Build

```bash
npm run build
npm run preview
```
