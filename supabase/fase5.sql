-- Vuelvo · Fase 5: borrar la cuenta y todos sus datos (RGPD).
-- Al borrar el usuario se borran en cascada su perfil, pueblos, fechas, amistades e invitaciones.
-- Las fotos se borran antes desde la app (Supabase no deja borrarlas con SQL).
create or replace function public.borrar_mi_cuenta()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NO_SESION'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.borrar_mi_cuenta() from public, anon;
grant execute on function public.borrar_mi_cuenta() to authenticated;
