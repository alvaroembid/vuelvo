-- Vuelvo · Fase 3: amistades mutuas e invitaciones por enlace.
-- Se ejecuta una vez en Supabase → SQL Editor, después de fase2.sql.

-- INVITACIONES: un enlace que se comparte (por WhatsApp, QR...). Vale para varias personas y caduca.
create table if not exists public.invitaciones (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  creador uuid not null default auth.uid() references auth.users (id) on delete cascade,
  creada timestamptz not null default now(),
  caduca timestamptz not null default now() + interval '30 days',
  usos integer not null default 0
);

-- AMISTADES: siempre mutuas. Se guarda una fila por pareja (el id menor en usuario_a).
create table if not exists public.amistades (
  usuario_a uuid not null references auth.users (id) on delete cascade,
  usuario_b uuid not null references auth.users (id) on delete cascade,
  creada timestamptz not null default now(),
  primary key (usuario_a, usuario_b),
  check (usuario_a < usuario_b)
);
create index if not exists amistades_b on public.amistades (usuario_b);

alter table public.invitaciones enable row level security;
alter table public.amistades enable row level security;

-- ¿Somos amistades? (lo usan las reglas de seguridad)
create or replace function public.es_amistad(otro uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.amistades
    where usuario_a = least(auth.uid(), otro) and usuario_b = greatest(auth.uid(), otro)
  );
$$;

-- Invitaciones: cada cual gestiona las suyas.
drop policy if exists "invitaciones propias" on public.invitaciones;
create policy "invitaciones propias" on public.invitaciones for all to authenticated
  using (creador = auth.uid()) with check (creador = auth.uid());

-- Amistades: ves las tuyas y puedes deshacerlas. Se crean solo aceptando una invitación.
drop policy if exists "amistades: ver las mías" on public.amistades;
create policy "amistades: ver las mías" on public.amistades for select to authenticated
  using (auth.uid() in (usuario_a, usuario_b));
drop policy if exists "amistades: quitar las mías" on public.amistades;
create policy "amistades: quitar las mías" on public.amistades for delete to authenticated
  using (auth.uid() in (usuario_a, usuario_b));

-- Las amistades pueden VER (no tocar) tu perfil, tus pueblos y tus fechas.
drop policy if exists "perfil propio: ver" on public.perfiles;
drop policy if exists "perfil: ver el mío y el de mis amistades" on public.perfiles;
create policy "perfil: ver el mío y el de mis amistades" on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_amistad(id));
drop policy if exists "pueblos: ver los de mis amistades" on public.pueblos_usuario;
create policy "pueblos: ver los de mis amistades" on public.pueblos_usuario for select to authenticated
  using (public.es_amistad(usuario_id));
drop policy if exists "estancias: ver las de mis amistades" on public.estancias;
create policy "estancias: ver las de mis amistades" on public.estancias for select to authenticated
  using (public.es_amistad(usuario_id));

grant select, insert, delete on public.invitaciones to authenticated;
grant select, delete on public.amistades to authenticated;

-- Ver quién invita (para la pantalla de la invitación; funciona también sin haber entrado).
create or replace function public.ver_invitacion(p_codigo text)
returns table (nombre text, foto_url text, valida boolean, propia boolean, ya_amistad boolean)
language sql stable security definer set search_path = '' as $$
  select p.nombre, p.foto_url, i.caduca > now(), i.creador = auth.uid(),
         coalesce(auth.uid() is not null and public.es_amistad(i.creador), false)
  from public.invitaciones i join public.perfiles p on p.id = i.creador
  where i.codigo = p_codigo;
$$;

-- Aceptar una invitación: crea la amistad mutua y devuelve el nombre de quien invitó.
create or replace function public.aceptar_invitacion(p_codigo text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  inv public.invitaciones;
  yo uuid := auth.uid();
  nombre_creador text;
begin
  if yo is null then raise exception 'NO_SESION'; end if;
  select * into inv from public.invitaciones where codigo = p_codigo;
  if inv is null then raise exception 'NO_EXISTE'; end if;
  if inv.caduca <= now() then raise exception 'CADUCADA'; end if;
  if inv.creador = yo then raise exception 'PROPIA'; end if;
  insert into public.amistades (usuario_a, usuario_b)
  values (least(yo, inv.creador), greatest(yo, inv.creador))
  on conflict do nothing;
  update public.invitaciones set usos = usos + 1 where id = inv.id;
  select nombre into nombre_creador from public.perfiles where id = inv.creador;
  return nombre_creador;
end $$;

-- Lista de mis amistades con su perfil.
create or replace function public.mis_amistades()
returns table (id uuid, nombre text, foto_url text, desde timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.nombre, p.foto_url, a.creada
  from public.amistades a
  join public.perfiles p on p.id = case when a.usuario_a = auth.uid() then a.usuario_b else a.usuario_a end
  where auth.uid() in (a.usuario_a, a.usuario_b)
  order by p.nombre;
$$;

revoke execute on function public.es_amistad(uuid), public.aceptar_invitacion(text), public.mis_amistades() from public, anon;
grant execute on function public.es_amistad(uuid), public.aceptar_invitacion(text), public.mis_amistades() to authenticated;
grant execute on function public.ver_invitacion(text) to anon, authenticated;
