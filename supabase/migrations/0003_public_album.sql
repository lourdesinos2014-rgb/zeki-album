-- ZEKI · álbum público.
-- Ejecutar completo en Supabase > SQL Editor, después de 0001 y 0002. Se puede repetir sin problema.
-- No borra ni modifica contenido, tablas ni archivos: solo permisos y visibilidad de buckets.
--
-- Modelo de acceso:
--   * Cualquiera (sin sesión) puede VER el álbum.
--   * Solo los administradores (tabla members, role = 'admin') pueden crear, editar y borrar.
--   * La tabla members NO es pública.
--
-- OJO: si volvés a ejecutar 0001_init.sql, el álbum queda privado otra vez. Ejecutá 0003 de nuevo.

begin;

-- ───────────────────────── Tablas de contenido ─────────────────────────
do $$
declare t text;
begin
  foreach t in array array['albums','media','links','notes','pins','pin_items'] loop
    execute format('alter table public.%I enable row level security', t);

    -- anon: solo lectura. Se quitan los demás permisos además de no tener políticas de escritura.
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select on public.%I to anon', t);
    execute format('grant select on public.%I to authenticated', t);

    execute format('drop policy if exists %I on public.%I', t || '_select', t);
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_select', t);
    -- Las políticas de INSERT / UPDATE / DELETE de 0001 (solo is_admin()) no se tocan.
  end loop;
end $$;

revoke all on public.members from anon;

-- ───────────────────────── Storage ─────────────────────────
-- media: público. Fotos optimizadas, miniaturas e imágenes de pins.
--        Se ven por URL pública. No se agrega política de lectura para anon, así que no puede listar el bucket.
-- originals: privado. Sin sesión solo se pueden firmar URLs de los videos y audios publicados.
insert into storage.buckets (id, name, public)
values ('media', 'media', true), ('originals', 'originals', false)
on conflict (id) do update set public = excluded.public;

-- Solo archivos de video/ y audio/ que además son la versión para ver de una fila de "media".
-- Las fotos originales (photo/) y los archivos sueltos quedan fuera.
drop policy if exists "zeki_originals_public_av" on storage.objects;
create policy "zeki_originals_public_av" on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'originals'
    and (storage.foldername(name))[1] in ('video', 'audio')
    and exists (
      select 1 from public.media m
      where m.kind in ('video', 'audio')
        and m.view_bucket = 'originals'
        and m.view_path = objects.name
    )
  );

commit;
