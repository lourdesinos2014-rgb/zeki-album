-- ZEKI · imagen privada opcional por pin.
-- Ejecutar en el SQL Editor de Supabase después de 0001_init.sql. Se puede repetir sin problema.
-- Los archivos van al bucket privado "media" (carpeta pins/), que ya tiene sus políticas en 0001:
-- leen solo los miembros; suben y borran solo los administradores.
alter table public.pins add column if not exists image_path text;
