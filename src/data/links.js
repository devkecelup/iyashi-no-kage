export const profile = {
  name: 'Iyashi no Kage',
  bio: 'Bio placeholder — ganti di sini.',
  avatar: '/1000487177.webp',
  mascot: '/yasamascot.webp',
  banner: '/banner.webp',
};

export const sections = [
  { id: 'support', title: 'Dukung Aku' },
  { id: 'connect', title: 'Terhubung' },
  { id: 'gallery', title: 'Galeri' },
];

// Fallback kalau Supabase belum dikonfigurasi.
// Kalau Supabase aktif, isi tabel `links` yang dipakai.
export const links = [
  { id: 'trakteer',  label: 'Trakteer',       href: 'https://trakteer.id/',    internal: false, icon: '/trakteer.webp', section: 'support', sort_order: 1, visible: true, accent: false },
  { id: 'tako',      label: 'Tako',           href: 'https://tako.gift/',       internal: false, icon: '/tako.webp',    section: 'support', sort_order: 2, visible: true, accent: false },
  { id: 'saweria',   label: 'Saweria',        href: 'https://saweria.co/',      internal: false, icon: '/saweria.webp', section: 'support', sort_order: 3, visible: true, accent: false },
  { id: 'discord',   label: 'Discord Server', href: 'https://discord.gg/',      internal: false, icon: 'discord',   section: 'connect', sort_order: 4, visible: true, accent: false },
  { id: 'instagram', label: 'Instagram',      href: 'https://instagram.com/',   internal: false, icon: 'instagram', section: 'connect', sort_order: 5, visible: true, accent: false },
  { id: 'tiktok',    label: 'TikTok',         href: 'https://tiktok.com/',      internal: false, icon: 'tiktok',    section: 'connect', sort_order: 6, visible: true, accent: false },
  { id: 'fanart',    label: 'Fan Art',        href: '/fanart',                  internal: true,  icon: 'fanart',    section: 'gallery', sort_order: 7, visible: true, accent: true },
];
