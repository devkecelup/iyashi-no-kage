# PRD — Linktree 3D "Iyashi no Kage"

## 1. Overview

Linktree-style link-in-bio website dengan motion 3D penuh (Three.js/WebGL), tema putih–biru muda–abu-abu sesuai warna karakter "Iyashi no Kage". Bukan sekadar daftar tombol: ada intro animation, scene karakter 3D yang berputar, dan halaman fan art dengan galeri + detail karya.

**Target user:** pengunjung link bio (followers) yang mencari link sosial media, donasi, dan fan art.
**Success:** halaman cepat (< 2s load), semua link terlihat jelas, terasa premium & bukan template generik.

## 2. Goals & Non-Goals

### Goals
- Splash intro animasi yang memorable (logo masuk → transisi ke home).
- Scene 3D: PNG karakter dipasang di plane 3D, **berputar pelan + parallax mengikuti cursor**.
- Profile card dengan tilt 3D responsif terhadap mouse.
- Daftar link: Donate (Trakteer, Tako, Saweria), Discord, Instagram, TikTok, Fan Art.
- Halaman Fan Art: grid galeri → halaman detail karya (gambar + nama pengirim).
- Semua konten (URL, nama, bio, data fan art) didefinisikan **hanya** di `src/data/`.
- Responsif (mobile: scene disederhanakan) + hormati `prefers-reduced-motion`.

### Non-Goals
- Bukan SPA dengan auth/DB — konten statis, tanpa backend.
- Tidak ada CMS/edit via UI (edit file data saja).
- Tidak ada audio.

## 3. Tech Stack

| Bagian | Teknologi |
|---|---|
| Build | Vite + React |
| 3D | Three.js via **@react-three/fiber** + **@react-three/drei** |
| Animasi | **Framer Motion** |
| Routing | **react-router-dom** |
| Font | **Outfit** (geometric & bulat, via Google Fonts) |
| Styling | CSS (vanilla) atau CSS Modules — konsisten satu pendekatan |

## 4. Design System

### Warna
| Token | Hex | Peran |
|---|---|---|
| `--bg` | `#FFFFFF` | Base background |
| `--accent` | `#A5C9F0` | Biru langit lembut (aksen utama) |
| `--accent-deep` | `#7FA8DC` | Biru lebih tua untuk hover/teks aksen |
| `--neutral` | `#E5E7EB` | Abu-abu garis/border |
| `--text` | `#1F2937` | Teks utama (abu gelap, bukan hitam murni) |
| `--text-muted` | `#6B7280` | Teks sekunder |

Background: gradasi putih → biru muda sangat pudar.

### Tipografi
- **Judul:** Outfit, weight 700–800, sedikit negatif letter-spacing.
- **Body:** Outfit, weight 400–500.
- Scale: 14 / 16 / 20 / 28 / 40 px.

### Bentuk & spacing
- Radius: tombol `999px` (pill), card `24px`.
- Card: shadow lembut `0 10px 40px rgba(31,41,55,.08)`.
- Lebar konten maksimal: `480px` (mobile-first, center di desktop).

## 5. Fitur

### 5.1 Intro Splash (`/` → awal)
- Logo `public/1000487177.png` masuk: scale 0.7→1 + rotate ringan, blur→sharp.
- Nama "Iyashi no Kage" fade/mask-up setelah logo.
- Durasi ± 2.5 detik → transisi ke home. **Skip** dengan klik/keypress.
- Hanya tampil sekali per sesi (sessionStorage) supaya navigasi balik ke home tidak mengulang.

### 5.2 Halaman Home
1. **Scene 3D (`CharacterScene`)** — full-viewport, fixed di belakang konten:
   - Plane berisi transparansi PNG karakter (harus mendukung alpha), `rotation.y` berputar pelan otomatis.
   - Ikut cursor: rotasi/posisi di-damp lerp ke arah pointer (± 0.2 rad).
   - Mobile: auto-rotate saja, tanpa pointer-follow; DPR dibatasi (≤ 1.5).
   - Cleanup benar (dispose texture/renderer via R3F unmount).
2. **ProfileCard** — avatar (PNG logo), nama **Iyashi no Kage**, bio placeholder.
   - Efek tilt 3D (rotateX/rotateY) mengikuti mouse, `reset` saat keluar.
3. **Link list** (urut):
   - 🎁 Donate: Trakteer, Tako, Saweria (3 tombol).
   - 💬 Discord Server.
   - 📸 Instagram.
   - 🎵 TikTok.
   - 🎨 **Fan Art** → navigasi ke `/fanart` (tombol dibedakan: aksen solid).
   - Masuk bertahap (stagger) dari bawah.

### 5.3 Halaman Fan Art (`/fanart`)
- Grid galeri (2 kolom mobile, 3 desktop), kartu: gambar + judul + nama pengirim.
- Klik → `/fanart/:id` detail: gambar besar, judul, pengirim, tombol back.
- Data placeholder di `src/data/fanart.js` (bisa diisi/ditambah nanti).
- Transisi halus antar halaman (Framer Motion AnimatePresence).

## 6. Data Model

### `src/data/links.js`
```js
export const profile = {
  name: "Iyashi no Kage",
  bio: "Bio placeholder — ganti di sini.",
  avatar: "/1000487177.png",
};

export const links = [
  { id: "trakteer",  label: "Trakteer",   url: "https://trakteer.id/",        icon: "donate", group: "donate" },
  { id: "tako",      label: "Tako",       url: "https://tako.gift/",           icon: "donate", group: "donate" },
  { id: "saweria",   label: "Saweria",    url: "https://saweria.co/",          icon: "donate", group: "donate" },
  { id: "discord",   label: "Discord Server", url: "https://discord.gg/",      icon: "discord" },
  { id: "instagram", label: "Instagram",   url: "https://instagram.com/",       icon: "instagram" },
  { id: "tiktok",    label: "TikTok",     url: "https://tiktok.com/",          icon: "tiktok" },
  { id: "fanart",    label: "Fan Art",    to: "/fanart",                       icon: "fanart", accent: true },
];
```
> URL masih placeholder — **semua perubahan link cukup edit file ini**.

### `src/data/fanart.js`
```js
export const fanart = [
  { id: "1", title: "Judul karya", sender: "Nama Pengirim", image: "/fanart/placeholder-1.png", date: "2026-01-01" },
];
```
> Untuk sekarang pakai placeholder kosong/gradasi lokal, data mudah ditambah.

## 7. Struktur File

```
public/
  1000487177.png          # logo asli — JANGAN diubah/direname
src/
  main.jsx
  App.jsx                 # Router + AnimatePresence
  theme.css               # variabel warna & font
  data/links.js
  data/fanart.js
  components/
    Intro.jsx             # splash
    CharacterScene.jsx    # scene Three.js
    ProfileCard.jsx       # card + tilt 3D
    LinkButton.jsx
    PageTransition.jsx
  pages/
    Home.jsx
    FanArt.jsx
    FanArtDetail.jsx
PRD.md
AGENTS.md
```

## 8. Responsif & Performance

- Layout: satu kolom, max-width 480px, aman di 320px–1440px.
- Mobile: scene 3D tanpa cursor-follow, DPR cap 1.5, kualitas tekstur rendah.
- `prefers-reduced-motion`: matikan auto-rotate & parallax, animasi jadi fade saja.
- Asset di `public/`, no runtime fetch ke pihak ketiga selain Google Fonts.
- Lighthouse target: Performance ≥ 85 (mobile), no layout shift saat font load (`display=swap`).

## 9. Acceptance Criteria

- [ ] `npm run dev` jalan tanpa error, `npm run build` sukses.
- [ ] Intro tampil sekali per sesi, bisa skip dengan klik.
- [ ] Karakter 3D berputar pelan dan mengikuti cursor di desktop.
- [ ] Profile card tilt mengikuti mouse dan kembali lurus saat mouse keluar.
- [ ] Semua link tampil sesuai urutan di `links.js` dan membuka tab baru (`target="_blank"` + `rel="noopener noreferrer"`) kecuali link internal.
- [ ] Tombol Fan Art membuka `/fanart`; kartu karya membuka detail dengan nama pengirim tampil.
- [ ] Tidak ada warna di luar palet (putih `#FFFFFF`, biru `#A5C9F0`, abu-abu netral).
- [ ] Font Outfit aktif untuk semua teks.
- [ ] Di HP: tidak ada overflow horizontal, scene tetap jalan (auto-rotate).
- [ ] Reduced motion: tanpa rotasi/parallax otomatis.

## 10. Out of Scope (Sekarang)
- Halaman admin/upload fan art.
- Dark mode.
- Statistik klik link.
- Custom domain/deploy pipeline (boleh ditambah belakangan: Netlify/Vercel).
