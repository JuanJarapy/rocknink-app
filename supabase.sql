-- =================================================================
--  Rock n' Ink — Base de datos en la nube (Supabase, plan gratuito)
--  Desarrollado por Juan Jara, Rock n' Roll Tattoo Studio
--
--  Cómo usar: en Supabase abre "SQL Editor" > "New query",
--  pega TODO este archivo y toca "Run".
-- =================================================================

-- ---------- Tatuadores ----------
create table if not exists public.artists (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text,
  studio      text,
  city        text,
  bio         text,
  styles      text,
  address     text,
  lat         double precision,
  lng         double precision,
  phone       text,
  whatsapp    text,
  instagram   text,
  facebook    text,
  email       text,
  hours       text,
  logo_url    text,
  updated_at  timestamptz default now()
);
alter table public.artists enable row level security;

drop policy if exists "artists: todos pueden ver" on public.artists;
create policy "artists: todos pueden ver" on public.artists
  for select using (true);
drop policy if exists "artists: crear el propio" on public.artists;
create policy "artists: crear el propio" on public.artists
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "artists: editar el propio" on public.artists;
create policy "artists: editar el propio" on public.artists
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- Fotos y videos de trabajos ----------
create table if not exists public.media (
  id          uuid primary key default gen_random_uuid(),
  artist_id   uuid not null references public.artists(id) on delete cascade,
  url         text not null,
  type        text not null default 'image' check (type in ('image', 'video')),
  caption     text,
  created_at  timestamptz default now()
);
create index if not exists media_artist_idx on public.media(artist_id, created_at desc);
alter table public.media enable row level security;

drop policy if exists "media: todos pueden ver" on public.media;
create policy "media: todos pueden ver" on public.media
  for select using (true);
drop policy if exists "media: subir los propios" on public.media;
create policy "media: subir los propios" on public.media
  for insert to authenticated with check (auth.uid() = artist_id);
drop policy if exists "media: borrar los propios" on public.media;
create policy "media: borrar los propios" on public.media
  for delete to authenticated using (auth.uid() = artist_id);

-- ---------- Reservas de clientes ----------
create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  artist_id     uuid not null references public.artists(id) on delete cascade,
  client_name   text not null,
  client_phone  text not null,
  client_email  text,
  date          date not null,
  time          text,
  body_part     text,
  size          text,
  description   text not null,
  reference_url text,
  status        text not null default 'pendiente'
                check (status in ('pendiente', 'confirmada', 'rechazada', 'completada')),
  created_at    timestamptz default now()
);
create index if not exists bookings_artist_idx on public.bookings(artist_id, created_at desc);
alter table public.bookings enable row level security;

-- Cualquier cliente (sin cuenta) puede enviar una solicitud
drop policy if exists "bookings: clientes pueden reservar" on public.bookings;
create policy "bookings: clientes pueden reservar" on public.bookings
  for insert to anon, authenticated with check (status = 'pendiente');
-- Solo el tatuador ve y gestiona sus reservas
drop policy if exists "bookings: el tatuador ve las suyas" on public.bookings;
create policy "bookings: el tatuador ve las suyas" on public.bookings
  for select to authenticated using (auth.uid() = artist_id);
drop policy if exists "bookings: el tatuador actualiza las suyas" on public.bookings;
create policy "bookings: el tatuador actualiza las suyas" on public.bookings
  for update to authenticated using (auth.uid() = artist_id) with check (auth.uid() = artist_id);

-- ---------- Permisos de acceso a las tablas ----------
-- (Las reglas de arriba siguen decidiendo QUIÉN puede ver o cambiar cada fila)
grant usage on schema public to anon, authenticated;
grant select on public.artists, public.media to anon, authenticated;
grant insert, update on public.artists to authenticated;
grant insert, delete on public.media to authenticated;
grant insert on public.bookings to anon, authenticated;
grant select, update on public.bookings to authenticated;

-- ---------- Almacenamiento de fotos, videos y logos ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 52428800)
on conflict (id) do update set public = true;

drop policy if exists "media bucket: tatuador sube a su carpeta" on storage.objects;
create policy "media bucket: tatuador sube a su carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media bucket: tatuador ve su carpeta" on storage.objects;
create policy "media bucket: tatuador ve su carpeta" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media bucket: tatuador actualiza su carpeta" on storage.objects;
create policy "media bucket: tatuador actualiza su carpeta" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media bucket: tatuador borra su carpeta" on storage.objects;
create policy "media bucket: tatuador borra su carpeta" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- Clientes pueden adjuntar una foto de referencia a su reserva
drop policy if exists "media bucket: referencias de reservas" on storage.objects;
create policy "media bucket: referencias de reservas" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'reservas');
