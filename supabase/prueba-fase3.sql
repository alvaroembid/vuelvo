-- PRUEBA DE SEGURIDAD de la fase 3. No guarda nada: todo se deshace al final
-- (el script termina con un error a propósito que muestra los resultados y anula los cambios).
begin;

create table public._prueba (n serial, paso text, resultado text);
grant all on public._prueba to authenticated, anon;
grant usage on sequence public._prueba_n_seq to authenticated, anon;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-00000000000a', 'ana@prueba.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000b', 'bea@prueba.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-00000000000c', 'carlos@prueba.invalid', 'authenticated', 'authenticated');
update public.perfiles set nombre = 'Ana' where id = '00000000-0000-4000-8000-00000000000a';
update public.perfiles set nombre = 'Bea' where id = '00000000-0000-4000-8000-00000000000b';
update public.perfiles set nombre = 'Carlos' where id = '00000000-0000-4000-8000-00000000000c';

-- ANA apunta fechas y crea una invitación
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public.estancias (codigo_ine, nombre_pueblo, provincia, lat, lon, desde, hasta)
  values ('31208', 'Ribaforada', 'Navarra', 41.99, -1.51, '2026-12-05', '2026-12-08');
insert into public.invitaciones (codigo) values ('pruebaana0000001');
do $$ begin
  perform public.aceptar_invitacion('pruebaana0000001');
  insert into public._prueba (paso, resultado) values ('1. Ana acepta su propia invitación (debe fallar: PROPIA)', 'NO FALLÓ');
exception when others then
  insert into public._prueba (paso, resultado) values ('1. Ana acepta su propia invitación (debe fallar: PROPIA)', sqlerrm);
end $$;

-- BEA, antes de aceptar
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
insert into public._prueba (paso, resultado)
  select '2. Bea ve fechas de Ana antes de ser amistades (debe ser 0)', count(*)::text from public.estancias where usuario_id = '00000000-0000-4000-8000-00000000000a';
insert into public._prueba (paso, resultado)
  select '3. Bea ve perfiles antes (debe ser 1, el suyo)', count(*)::text from public.perfiles;
insert into public._prueba (paso, resultado)
  select '4. Bea ve la invitación (debe ser Ana, válida, no propia)', nombre || ', valida=' || valida || ', propia=' || propia from public.ver_invitacion('pruebaana0000001');
insert into public._prueba (paso, resultado)
  select '5. Bea acepta (debe devolver Ana)', public.aceptar_invitacion('pruebaana0000001');
insert into public._prueba (paso, resultado)
  select '6. Bea ve fechas de Ana después (debe ser 1)', count(*)::text from public.estancias where usuario_id = '00000000-0000-4000-8000-00000000000a';
insert into public._prueba (paso, resultado)
  select '7. Bea ve perfiles después (debe ser 2)', count(*)::text from public.perfiles;
insert into public._prueba (paso, resultado)
  select '8. Lista de amistades de Bea (debe ser Ana)', string_agg(nombre, ', ') from public.mis_amistades();
with cambiadas as (
  update public.estancias set nota = 'hackeado' where usuario_id = '00000000-0000-4000-8000-00000000000a' returning 1
) insert into public._prueba (paso, resultado) select '9. Bea intenta cambiar las fechas de Ana (debe ser 0)', count(*)::text from cambiadas;
do $$ begin
  insert into public.amistades (usuario_a, usuario_b) values ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000c');
  insert into public._prueba (paso, resultado) values ('10. Bea se hace amistad de Carlos sin invitación (debe fallar)', 'NO FALLÓ');
exception when others then
  insert into public._prueba (paso, resultado) values ('10. Bea se hace amistad de Carlos sin invitación (debe fallar)', sqlerrm);
end $$;

-- CARLOS, que no es amistad de nadie
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
insert into public._prueba (paso, resultado)
  select '11. Carlos ve fechas de Ana (debe ser 0)', count(*)::text from public.estancias where usuario_id = '00000000-0000-4000-8000-00000000000a';
insert into public._prueba (paso, resultado)
  select '12. Carlos ve amistades ajenas (debe ser 0)', count(*)::text from public.amistades;
insert into public._prueba (paso, resultado)
  select '13. Carlos ve invitaciones de Ana en la tabla (debe ser 0)', count(*)::text from public.invitaciones;

-- ANA ve a Bea; luego BEA deshace la amistad
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public._prueba (paso, resultado)
  select '14. Amistades de Ana (debe ser Bea)', string_agg(nombre, ', ') from public.mis_amistades();
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
delete from public.amistades where '00000000-0000-4000-8000-00000000000b' in (usuario_a, usuario_b);
insert into public._prueba (paso, resultado)
  select '15. Bea quita la amistad y ve fechas de Ana (debe ser 0)', count(*)::text from public.estancias where usuario_id = '00000000-0000-4000-8000-00000000000a';

-- SIN SESIÓN (anónimo)
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
insert into public._prueba (paso, resultado)
  select '16. Sin sesión ve quién invita (debe ser Ana)', coalesce(string_agg(nombre, ', '), 'nada') from public.ver_invitacion('pruebaana0000001');

reset role;
do $$ begin
  raise exception E'RESULTADOS (nada se ha guardado):\n%', (select string_agg(paso || ' → ' || resultado, E'\n' order by n) from public._prueba);
end $$;
