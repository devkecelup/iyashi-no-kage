# AGENTS.md

Petunjuk kerja untuk agent/contributor di repo ini. Baca dulu sebelum mengubah file.

## Tentang Proyek

Website link-in-bio ala Linktree dengan motion 3D penuh, tema putih–biru muda–abu-abu, identitas **"Iyashi no Kage"**.
Spesifikasi lengkap: **`PRD.md`** — anggap PRD sebagai sumber kebenaran utama.

## Perintah

```bash
npm install        # install dependencies
npm run dev        # dev server (Vite)
npm run build      # production build
npm run preview    # preview hasil build
```

## Struktur

```
public/1000487177.png   # logo karakter — JANGAN diubah, direname, atau dihapus
src/
  App.jsx               # Router + transisi halaman
  theme.css             # variabel warna, font, spacing
  data/links.js         # SEMUA link, nama, bio
  data/fanart.js        # SEMUA data fan art
  components/            # Intro, CharacterScene, ProfileCard, LinkButton, PageTransition
  pages/                 # Home, FanArt, FanArtDetail
```

## Aturan Konten

1. **Konten produksi sekarang di Supabase** (`profile`, `links`, `fanart`) dan diedit lewat `/admin`. File `src/data/links.js` & `src/data/fanart.js` hanya **fallback** saat env Supabase kosong.
2. Jangan hardcode URL, nama, atau bio baru di komponen.
3. URL external dibuka dengan `target="_blank"` + `rel="noopener noreferrer"`.
4. Link internal (Fan Art) pakai `<Link>` dari react-router, bukan `<a href>`.
5. Semua akses Supabase lewat `src/lib/supabase.js`; jangan bikin client baru di komponen.
6. RLS wajib aktif di semua tabel. Jangan pernah menaruh `service_role` key di frontend.

## Supabase

- Schema & seed: `supabase/schema.sql` (jalankan di SQL Editor).
- Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` di `.env.local`.
- Bucket storage: `fanart` (publik baca), `site` (admin saja untuk avatar/mascot/banner).
- Kiriman fan art publik lewat backend `api/fanart.js` (Vercel Serverless Function; `npm run dev` juga menyajikannya di `/api/fanart`). Validasi + kompresi WebP di server, bucket `fanart` tidak menerima upload langsung dari anon.
- Setiap kiriman dicatat ke tabel `fanart_logs` (lihat di `/admin/fanart`) + console log runtime.
- Env server `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` **tanpa** prefix `VITE_`.
- Login admin: email + password (akun dibuat di dashboard Supabase).

## Aturan Desain

1. Palet warna **hanya** dari `theme.css`:
   - `--bg: #FFFFFF` · `--accent: #A5C9F0` · `--accent-deep: #7FA8DC`
   - `--neutral: #E5E7EB` · `--text: #1F2937` · `--text-muted: #6B7280`
   - Jangan menambah warna baru tanpa konfirmasi pemilik.
2. Font: **Outfit** saja (Google Fonts, `display=swap`). Judul weight 700–800, body 400–500.
3. Radius: tombol pill (`999px`), card `24px`. Konten utama max-width `480px`.
4. Jangan ganti `public/1000487177.png` (file asli, bukan placeholder).

## Aturan Kode

- Komponen fungsi + JSX, satu komponen per file, nama file PascalCase (`ProfileCard.jsx`).
- Animasi: **Framer Motion** untuk UI/transisi; **Three.js/R3F** hanya untuk scene 3D di `CharacterScene.jsx`.
- Konsisten dengan gaya file yang sudah ada sebelum menambah pola baru.
- Wajib bersih saat unmount: dispose texture/material/geometry scene 3D (biarkan R3F handle, tapi jangan buat resource di luar lifecycle).
- Hormati `prefers-reduced-motion`: matikan auto-rotate, parallax, dan stagger.
- Mobile: scene 3D tanpa pointer-follow, DPR ≤ 1.5.
- Jangan tambah dependency baru tanpa alasan kuat; cek dulu apakah sudah bisa native CSS/Framer Motion.

## Skill yang Terpasang

- **design-taste-frontend** — gunakan saat membangun/meng-review halaman supaya hasil tidak terasa generik.
- **ponytail** (+ audit/review/gain/help/debt) — mode senior dev hemat: solusi paling kecil yang menyelesaikan tugas.

## Checklist Sebelum Selesai

- [ ] `npm run build` tanpa error/warning berarti.
- [ ] Tidak ada warna di luar palet.
- [ ] Tidak ada URL/nama hardcode di komponen.
- [ ] Cek desktop (tilt + parallax) dan mobile (tanpa overflow, scene jalan).
- [ ] Cek reduced-motion (animasi jadi fade/no-op).
