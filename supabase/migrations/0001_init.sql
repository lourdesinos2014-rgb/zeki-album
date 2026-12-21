-- ZEKI · esquema inicial
-- Ejecutar completo en Supabase > SQL Editor (una sola vez).
-- Modelo de acceso:
--   * Nadie sin sesión puede leer nada (el rol "anon" no tiene políticas).
--   * "family": miembros invitados (tabla members) -> pueden VER el contenido.
--   * "admin": pueden ver, crear, editar y borrar todo (panel privado).
--   * Los buckets de Storage son privados; se ven con URLs firmadas temporales.

create extension if not exists pgcrypto;

-- ───────────────────────── Miembros ─────────────────────────
create table if not exists public.members (
  email text primary key check (email = lower(email)),
  role text not null default 'family' check (role in ('admin', 'family')),
  created_at timestamptz not null default now()
);

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where m.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      and m.role = 'admin'
  );
$$;

revoke all on function public.is_member() from public, anon;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_member() to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ───────────────────────── Contenido ─────────────────────────
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('infancia','familia','viajes','musica','malabares','recuerdos')),
  title text not null,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo','video','audio')),
  album_id uuid references public.albums(id) on delete set null,
  title text,
  description text,
  date_label text,                 -- fecha opcional, texto libre (no se inventa ninguna)
  original_name text,              -- nombre del archivo tal como se subió
  original_path text not null,     -- bucket "originals": archivo original intacto
  view_bucket text not null check (view_bucket in ('media','originals')),
  view_path text not null,         -- versión para ver (fotos: optimizada en "media")
  thumb_path text,                 -- miniatura (solo fotos, bucket "media")
  mime text,
  size_bytes bigint,
  width int,
  height int,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'other' check (provider in ('spotify','youtube','other')),
  url text not null,
  title text,
  description text,
  album_id uuid references public.albums(id) on delete set null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('infancia','familia','viajes','musica','malabares','recuerdos')),
  author text,
  title text,
  body text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.pins (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  icon text not null default 'estrella',
  section text check (section in ('infancia','familia','viajes','musica','malabares','recuerdos')),
  x numeric(5,2) not null default 50 check (x between 0 and 100),
  y numeric(5,2) not null default 50 check (y between 0 and 100),
  depth smallint not null default 2 check (depth between 1 and 3),
  visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.pin_items (
  id uuid primary key default gen_random_uuid(),
  pin_id uuid not null references public.pins(id) on delete cascade,
  media_id uuid references public.media(id) on delete cascade,
  link_id uuid references public.links(id) on delete cascade,
  note_id uuid references public.notes(id) on delete cascade,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (num_nonnulls(media_id, link_id, note_id) = 1)
);

create index if not exists media_album_idx on public.media(album_id);
create index if not exists links_album_idx on public.links(album_id);
create index if not exists pin_items_pin_idx on public.pin_items(pin_id);

-- ───────────────────────── RLS ─────────────────────────
alter table public.members enable row level security;

drop policy if exists members_select on public.members;
create policy members_select on public.members for select to authenticated
  using (public.is_admin() or email = lower(coalesce(auth.jwt() ->> 'email', '')));
drop policy if exists members_insert on public.members;
create policy members_insert on public.members for insert to authenticated
  with check (public.is_admin());
drop policy if exists members_update on public.members;
create policy members_update on public.members for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists members_delete on public.members;
create policy members_delete on public.members for delete to authenticated
  using (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['albums','media','links','notes','pins','pin_items'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member())', t || '_select', t);

    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_admin())', t || '_insert', t);

    execute format('drop policy if exists %I on public.%I', t || '_update', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_update', t);

    execute format('drop policy if exists %I on public.%I', t || '_delete', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_admin())', t || '_delete', t);
  end loop;
end $$;

-- Sin acceso para usuarios anónimos
revoke all on all tables in schema public from anon;

-- ───────────────────────── Storage privado ─────────────────────────
-- originals: archivos originales intactos (solo admin escribe).
--            Miembros solo leen las carpetas video/ y audio/ (se reproducen desde el original).
--            Las fotos originales (photo/) las ve únicamente el admin.
-- media:     versiones optimizadas de fotos (miembros leen, admin escribe).
insert into storage.buckets (id, name, public)
values ('originals', 'originals', false), ('media', 'media', false)
on conflict (id) do update set public = false;

drop policy if exists "zeki_media_read" on storage.objects;
create policy "zeki_media_read" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_member());

drop policy if exists "zeki_originals_read" on storage.objects;
create policy "zeki_originals_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'originals'
    and (
      public.is_admin()
      or (public.is_member() and (storage.foldername(name))[1] in ('video', 'audio'))
    )
  );

drop policy if exists "zeki_storage_insert" on storage.objects;
create policy "zeki_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('originals', 'media') and public.is_admin());

drop policy if exists "zeki_storage_update" on storage.objects;
create policy "zeki_storage_update" on storage.objects for update to authenticated
  using (bucket_id in ('originals', 'media') and public.is_admin())
  with check (bucket_id in ('originals', 'media') and public.is_admin());

drop policy if exists "zeki_storage_delete" on storage.objects;
create policy "zeki_storage_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('originals', 'media') and public.is_admin());

-- ───────────────────────── Primer administrador ─────────────────────────
-- Reemplazá por tu correo y ejecutá esta línea (sin los "--"):
-- insert into public.members (email, role) values (lower('TU_CORREO@ejemplo.com'), 'admin');
