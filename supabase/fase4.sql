-- Vuelvo · Fase 4: radio de la zona (km) en el perfil. Se ejecuta después de fase3.sql.
alter table public.perfiles add column if not exists radio_km integer not null default 20 check (radio_km between 1 and 200);
