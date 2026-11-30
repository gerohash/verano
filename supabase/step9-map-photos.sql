-- ============================================================
-- Paso 9 · Fotos en el Mapa
-- Agrega coordenadas opcionales a los recuerdos del Archivo.
-- Migración idempotente: se puede ejecutar más de una vez.
-- ============================================================

-- 1. Columnas opcionales de ubicación.
alter table public.archive_items
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists location_label text;

comment on column public.archive_items.lat is
  'Latitud donde se sacó la foto. NULL si no está geolocalizada.';
comment on column public.archive_items.lng is
  'Longitud donde se sacó la foto. NULL si no está geolocalizada.';
comment on column public.archive_items.location_label is
  'Referencia corta del lugar: Costa del río, casa de Tomi, etc.';

-- 2. Latitud y longitud siempre van juntas y dentro de rango.
alter table public.archive_items
  drop constraint if exists archive_items_coordinates_check;

alter table public.archive_items
  add constraint archive_items_coordinates_check
  check (
    (lat is null and lng is null)
    or (
      lat is not null
      and lng is not null
      and lat between -90 and 90
      and lng between -180 and 180
    )
  );

-- 3. Índice para consultar las fotos geolocalizadas.
create index if not exists archive_items_location_idx
  on public.archive_items (lat, lng)
  where lat is not null and lng is not null;

-- 4. RLS: los cuatro integrantes autenticados pueden ver el Archivo,
--    subir fotos propias y administrar las suyas (o el admin todas).
alter table public.archive_items enable row level security;

drop policy if exists archive_items_select on public.archive_items;
create policy archive_items_select
on public.archive_items for select
to authenticated
using (true);

drop policy if exists archive_items_insert on public.archive_items;
create policy archive_items_insert
on public.archive_items for insert
to authenticated
with check (author_id = auth.uid());

drop policy if exists archive_items_update on public.archive_items;
create policy archive_items_update
on public.archive_items for update
to authenticated
using (author_id = auth.uid() or public.is_admin())
with check (author_id = auth.uid() or public.is_admin());

drop policy if exists archive_items_delete on public.archive_items;
create policy archive_items_delete
on public.archive_items for delete
to authenticated
using (author_id = auth.uid() or public.is_admin());

grant select, insert, update, delete on public.archive_items to authenticated;

-- 5. Cualquier integrante autenticado puede asignarle ubicación a una foto
--    existente sin poder editar el resto de sus datos.
create or replace function public.set_archive_item_location(
  p_item_id text,
  p_lat double precision,
  p_lng double precision,
  p_location_label text default null
)
returns public.archive_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.archive_items%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if p_lat is null
    or p_lng is null
    or p_lat < -90
    or p_lat > 90
    or p_lng < -180
    or p_lng > 180
  then
    raise exception 'Coordenadas inválidas';
  end if;

  update public.archive_items
  set
    lat = p_lat,
    lng = p_lng,
    location_label = nullif(trim(p_location_label), '')
  where id = p_item_id
  returning * into v_item;

  if not found then
    raise exception 'Recuerdo no encontrado';
  end if;

  return v_item;
end;
$$;

revoke all on function public.set_archive_item_location(text, double precision, double precision, text) from public;
grant execute on function public.set_archive_item_location(text, double precision, double precision, text) to authenticated;

-- 6. Realtime para que las fotos aparezcan sin recargar la página.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'archive_items'
  ) then
    execute 'alter publication supabase_realtime add table public.archive_items';
  end if;
end $$;

-- 7. Refrescar el cache de PostgREST para que reconozca las columnas nuevas.
notify pgrst, 'reload schema';
