-- Iyashi no Kage — Supabase schema
-- Cara pakai: Supabase Dashboard → SQL Editor → New query → paste semua → Run.
-- Aman dijalankan sekali. Kalau mau reset, hapus tabel dulu.

create extension if not exists pgcrypto;

-- ============ TABEL ============

create table if not exists public.profile (
  id int primary key default 1 check (id = 1),
  name text not null default 'Iyashi no Kage',
  bio text not null default '',
  avatar_url text not null default '/1000487177.webp',
  mascot_url text not null default '/yasamascot.webp',
  banner_url text not null default '/banner.webp',
  updated_at timestamptz not null default now()
);

create table if not exists public.links (
  id text primary key,
  label text not null,
  href text not null,
  internal boolean not null default false,
  icon text not null default 'donate',
  section text not null default 'support',
  sort_order int not null default 0,
  visible boolean not null default true,
  accent boolean not null default false
);

create table if not exists public.fanart (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  sender text not null,
  image_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  wide boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============ RLS ============

alter table public.profile enable row level security;
alter table public.links enable row level security;
alter table public.fanart enable row level security;

-- ============ GRANTS ============

grant usage on schema public to anon, authenticated;
grant select on public.profile, public.links, public.fanart to anon;
grant select, insert, update, delete on public.profile, public.links, public.fanart to authenticated;

-- Backend (api/fanart.js) memakai service_role → butuh grant penuh.
grant usage on schema public to service_role;
grant all on public.profile, public.links, public.fanart, public.fanart_logs to service_role;
grant all on all sequences in schema public to service_role;

-- Kiriman fan art publik TIDAK lewat tabel langsung:
-- satu-satunya jalur adalah Edge Function `upload-fanart` (service_role) yang
-- memvalidasi tipe file & mengompres ke WebP. Jadi insert anon dicabut.
revoke insert on public.fanart from anon;

drop policy if exists "public read profile" on public.profile;
create policy "public read profile" on public.profile
  for select using (true);

drop policy if exists "admin write profile" on public.profile;
create policy "admin write profile" on public.profile
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "public read visible links" on public.links;
create policy "public read visible links" on public.links
  for select using (visible = true or auth.role() = 'authenticated');

drop policy if exists "admin write links" on public.links;
create policy "admin write links" on public.links
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "public read approved fanart" on public.fanart;
create policy "public read approved fanart" on public.fanart
  for select using (status = 'approved' or auth.role() = 'authenticated');

drop policy if exists "public submit fanart" on public.fanart;

-- sengaja: tidak ada policy insert untuk anon di public.fanart.

drop policy if exists "admin all fanart" on public.fanart;
create policy "admin all fanart" on public.fanart
  for all using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ============ STORAGE ============

insert into storage.buckets (id, name, public)
values ('fanart', 'fanart', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('site', 'site', true)
on conflict (id) do nothing;

drop policy if exists "public read fanart bucket" on storage.objects;
create policy "public read fanart bucket" on storage.objects
  for select using (bucket_id = 'fanart');

drop policy if exists "anyone upload fanart" on storage.objects;

-- sengaja: upload publik hanya lewat Edge Function (service_role).

drop policy if exists "public read site bucket" on storage.objects;
create policy "public read site bucket" on storage.objects
  for select using (bucket_id = 'site');

drop policy if exists "admin manage site bucket" on storage.objects;
create policy "admin manage site bucket" on storage.objects
  for all using (bucket_id = 'site' and auth.role() = 'authenticated')
  with check (bucket_id = 'site' and auth.role() = 'authenticated');

drop policy if exists "admin manage fanart objects" on storage.objects;
create policy "admin manage fanart objects" on storage.objects
  for all using (bucket_id = 'fanart' and auth.role() = 'authenticated')
  with check (bucket_id = 'fanart' and auth.role() = 'authenticated');

-- ============ SEED DATA ============

insert into public.profile (id, name, bio, avatar_url, mascot_url, banner_url)
values (1, 'Iyashi no Kage', 'Bio placeholder — ganti di sini.', '/1000487177.webp', '/yasamascot.webp', '/banner.webp')
on conflict (id) do nothing;

insert into public.links (id, label, href, internal, icon, section, sort_order, visible, accent) values
  ('trakteer',  'Trakteer',       'https://trakteer.id/', false, '/trakteer.webp', 'support', 1, true, false),
  ('tako',      'Tako',           'https://tako.gift/',    false, '/tako.webp',     'support', 2, true, false),
  ('saweria',   'Saweria',        'https://saweria.co/',   false, '/saweria.webp',  'support', 3, true, false),
  ('discord',   'Discord Server', 'https://discord.gg/',   false, 'discord',   'connect', 4, true, false),
  ('instagram', 'Instagram',      'https://instagram.com/',false, 'instagram', 'connect', 5, true, false),
  ('tiktok',    'TikTok',         'https://tiktok.com/',   false, 'tiktok',    'connect', 6, true, false),
  ('fanart',    'Fan Art',        '/fanart',               true,  'fanart',    'gallery', 7, true, true)
on conflict (id) do nothing;

insert into public.fanart (id, title, sender, image_url, status, wide) values
  ('11111111-1111-4111-8111-111111111111', 'Anjay Debut!',  'Anonim', '/Fan%20Art/toge_debut.webp',                               'approved', true),
  ('22222222-2222-4222-8222-222222222222', 'Chibi Soldier', 'Anonim', '/Fan%20Art/Tak_berjudul78_20250719142159%20-%20Copy.webp',  'approved', false),
  ('33333333-3333-4333-8333-333333333333', 'School Days',   '@evizo', '/Fan%20Art/instagram_DG58NkNT2fQ%20-%20Copy.webp',          'approved', false),
  ('44444444-4444-4444-8444-444444444444', 'White Wedding', '@Lulu',  '/Fan%20Art/art1%20-%20Copy.webp',                           'approved', true)
on conflict (id) do nothing;

-- ============ LOG KIRIMAN FAN ART ============
-- Diisi oleh backend (api/fanart.js) setiap ada kiriman: diterima, ditolak, atau error.

create table if not exists public.fanart_logs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  level text not null default 'info' check (level in ('info', 'warn', 'error')),
  event text not null,
  message text not null default '',
  title text,
  sender text,
  ip text,
  bytes int,
  image_url text
);

create index if not exists fanart_logs_created_at_idx on public.fanart_logs (created_at desc);

alter table public.fanart_logs enable row level security;

revoke all on public.fanart_logs from anon;
grant select on public.fanart_logs to authenticated;

drop policy if exists "admin read fanart logs" on public.fanart_logs;
create policy "admin read fanart logs" on public.fanart_logs
  for select using (auth.role() = 'authenticated');

-- ============ FOKUS & ZOOM GAMBAR ============
-- Diatur di /admin/fanart (geser + zoom) supaya wajah/objek penting tidak terpotong di galeri.

alter table public.fanart add column if not exists focus_x real not null default 50;
alter table public.fanart add column if not exists focus_y real not null default 50;
alter table public.fanart add column if not exists zoom real not null default 1;

-- ============ URUTAN GALERI ============
-- sort_order kecil = tampil lebih atas. Diatur lewat tombol ↑/↓ di /admin/fanart.
-- Semua default 0 → seri dipecah oleh created_at (terbaru di atas) sampai admin mengatur.

alter table public.fanart add column if not exists sort_order int not null default 0;
