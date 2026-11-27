-- Vuelvo · Fase 2: perfiles, pueblos y estancias.
-- Se ejecuta una vez en Supabase → SQL Editor.

-- PERFILES: un perfil por usuario.
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '' check (char_length(nombre) <= 60),
  foto_url text,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- MIS PUEBLOS: los pueblos a los que vuelve cada usuario (uno o varios).
-- Se guardan nombre y coordenadas para poder calcular distancias sin otra tabla.
create table if not exists public.pueblos_usuario (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  codigo_ine text not null check (codigo_ine ~ '^[0-9]{5}$'),
  nombre text not null,
  provincia text not null,
  lat double precision not null,
  lon double precision not null,
  creado timestamptz not null default now(),
  unique (usuario_id, codigo_ine)
);

-- ESTANCIAS: "del 5 al 8 de diciembre en Ribaforada".
create table if not exists public.estancias (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  codigo_ine text not null check (codigo_ine ~ '^[0-9]{5}$'),
  nombre_pueblo text not null,
  provincia text not null,
  lat double precision not null,
  lon double precision not null,
  desde date not null,
  hasta date not null,
  nota text check (char_length(nota) <= 200),
  creado timestamptz not null default now(),
  check (hasta >= desde),
  check (hasta - desde <= 366)
);
create index if not exists estancias_usuario_fechas on public.estancias (usuario_id, hasta);

-- SEGURIDAD (Row Level Security): por ahora cada uno solo ve y toca lo suyo.
-- En la fase 3 se añadirá que las amistades mutuas puedan VER (no tocar).
alter table public.perfiles enable row level security;
alter table public.pueblos_usuario enable row level security;
alter table public.estancias enable row level security;

drop policy if exists "perfil propio: ver" on public.perfiles;
create policy "perfil propio: ver" on public.perfiles for select to authenticated using (id = auth.uid());
drop policy if exists "perfil propio: crear" on public.perfiles;
create policy "perfil propio: crear" on public.perfiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "perfil propio: editar" on public.perfiles;
create policy "perfil propio: editar" on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "mis pueblos: todo" on public.pueblos_usuario;
create policy "mis pueblos: todo" on public.pueblos_usuario for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

drop policy if exists "mis estancias: todo" on public.estancias;
create policy "mis estancias: todo" on public.estancias for all to authenticated
  using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());

grant select, insert, update, delete on public.perfiles, public.pueblos_usuario, public.estancias to authenticated;

-- Crea el perfil automáticamente al registrarse (con el nombre de Google si lo hay).
create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, foto_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

-- Perfiles para los usuarios que ya existían antes de este script.
insert into public.perfiles (id, nombre, foto_url)
select id,
       left(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name', ''), 60),
       raw_user_meta_data ->> 'avatar_url'
from auth.users
on conflict (id) do nothing;

-- FOTOS DE PERFIL: carpeta pública "fotos"; cada uno solo sube a su subcarpeta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "fotos: subir la mía" on storage.objects;
create policy "fotos: subir la mía" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: cambiar la mía" on storage.objects;
create policy "fotos: cambiar la mía" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos: borrar la mía" on storage.objects;
create policy "fotos: borrar la mía" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
