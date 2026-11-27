-- ============================================================
-- Paso 7 · Mapa de Cipolletti
-- Migración idempotente de referencia. Si ya ejecutaste el SQL
-- del mapa en Supabase, podés correr solo el bloque de limpieza
-- del final para borrar las filas temporales de verificación.
-- ============================================================

-- 1. Coordenadas e ícono en las misiones.
alter table public.missions
  add column if not exists location_lat double precision,
  add column if not exists location_lng double precision,
  add column if not exists location_name text,
  add column if not exists map_icon text;

-- 2. Lugares fijos independientes de las misiones.
create table if not exists public.map_places (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  icon text not null default '6.png',
  category text not null default 'casa_nuestra',
  lat double precision not null,
  lng double precision not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.map_places
  add column if not exists title text,
  add column if not exists description text,
  add column if not exists icon text default '6.png',
  add column if not exists category text default 'casa_nuestra',
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists created_at timestamptz not null default now();

-- 3. Última ubicación compartida por cada jugador.
alter table public.profiles
  add column if not exists last_lat double precision,
  add column if not exists last_lng double precision,
  add column if not exists last_seen_at timestamptz;

-- 4. RLS de los lugares fijos.
alter table public.map_places enable row level security;

drop policy if exists "map_places_select_authenticated" on public.map_places;
create policy "map_places_select_authenticated"
on public.map_places for select
to authenticated
using (true);

drop policy if exists "map_places_insert_authenticated" on public.map_places;
create policy "map_places_insert_authenticated"
on public.map_places for insert
to authenticated
with check (created_by = auth.uid() or public.is_admin());

drop policy if exists "map_places_update_admin" on public.map_places;
create policy "map_places_update_admin"
on public.map_places for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "map_places_delete_admin" on public.map_places;
create policy "map_places_delete_admin"
on public.map_places for delete
to authenticated
using (public.is_admin());

-- 5. Realtime para que los lugares aparezcan sin recargar.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'map_places'
  ) then
    execute 'alter publication supabase_realtime add table public.map_places';
  end if;
end $$;

-- 6. Limpieza de las filas creadas al verificar el mapa.
--    No toca lugares reales del grupo.
delete from public.map_places
where title like '__probe%';
