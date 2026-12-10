-- ============================================================
-- Paso 8 · Misiones por votar
-- Propuestas de misión + votación de los 4 integrantes.
-- Migración idempotente: se puede ejecutar más de una vez.
-- ============================================================

-- 1. Tabla de propuestas.
create table if not exists public.mission_proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null check (category in ('Cultura', 'Deportes', 'Dinero', 'Aventuras')),
  type text not null default 'Secundaria' check (type in ('Principal', 'Secundaria', 'Espontánea')),
  is_group boolean not null default false,
  is_duo boolean not null default false,
  points integer not null default 0 check (points >= 0),
  xp integer not null default 0 check (xp >= 0),
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_user_ids text[],
  requires_validation boolean not null default false,
  image_url text,
  lat double precision,
  lng double precision,
  location_name text,
  map_icon text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  votes jsonb not null default '{}'::jsonb
);

-- 2. Compatibilidad con instalaciones que ya tengan una versión parcial.
alter table public.mission_proposals
  add column if not exists title text,
  add column if not exists description text not null default '',
  add column if not exists category text,
  add column if not exists type text not null default 'Secundaria',
  add column if not exists is_group boolean not null default false,
  add column if not exists is_duo boolean not null default false,
  add column if not exists points integer not null default 0,
  add column if not exists xp integer not null default 0,
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null,
  add column if not exists assigned_user_ids text[],
  add column if not exists requires_validation boolean not null default false,
  add column if not exists image_url text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists location_name text,
  add column if not exists map_icon text,
  add column if not exists created_by uuid references public.profiles(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists votes jsonb not null default '{}'::jsonb;

update public.mission_proposals p
set assigned_user_ids = array[profile.slug]
from public.profiles profile
where p.assigned_to = profile.id
  and not p.is_group
  and (
    p.assigned_user_ids is null
    or cardinality(p.assigned_user_ids) = 0
  );

update public.mission_proposals
set votes = '{}'::jsonb
where votes is null;

alter table public.mission_proposals
  alter column votes set default '{}'::jsonb;
alter table public.mission_proposals
  alter column votes set not null;

-- 3. Validación de los votos: sólo se aceptan 'yes' o 'no'.
create or replace function public.mission_proposal_votes_valid(p_votes jsonb)
returns boolean
language sql
immutable
as $$
  select coalesce(jsonb_typeof(p_votes) = 'object', false)
    and not exists (
      select 1
      from jsonb_each_text(p_votes)
      where value not in ('yes', 'no')
    );
$$;

update public.mission_proposals
set votes = '{}'::jsonb
where not public.mission_proposal_votes_valid(votes);

alter table public.mission_proposals
  drop constraint if exists mission_proposals_votes_check;
alter table public.mission_proposals
  add constraint mission_proposals_votes_check
  check (public.mission_proposal_votes_valid(votes));

-- 4. El creador arranca con voto SÍ automáticamente.
create or replace function public.seed_mission_proposal_vote()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  if new.created_by is not null then
    select slug into v_slug
    from public.profiles
    where id = new.created_by;

    if v_slug is not null then
      new.votes := coalesce(new.votes, '{}'::jsonb)
        || jsonb_build_object(v_slug, 'yes');
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists mission_proposals_seed_vote on public.mission_proposals;
create trigger mission_proposals_seed_vote
before insert on public.mission_proposals
for each row execute function public.seed_mission_proposal_vote();

-- 5. RLS abierta para los cuatro integrantes autenticados.
alter table public.mission_proposals enable row level security;

drop policy if exists mission_proposals_select on public.mission_proposals;
create policy mission_proposals_select
on public.mission_proposals for select
to authenticated
using (true);

drop policy if exists mission_proposals_insert on public.mission_proposals;
create policy mission_proposals_insert
on public.mission_proposals for insert
to authenticated
with check (true);

drop policy if exists mission_proposals_update on public.mission_proposals;
create policy mission_proposals_update
on public.mission_proposals for update
to authenticated
using (true)
with check (true);

drop policy if exists mission_proposals_delete on public.mission_proposals;
create policy mission_proposals_delete
on public.mission_proposals for delete
to authenticated
using (true);

grant select, insert, update, delete on public.mission_proposals to authenticated;

-- 6. Votar de forma atómica (evita pisar el voto de otro integrante).
create or replace function public.vote_mission_proposal(
  p_proposal_id uuid,
  p_vote text
)
returns public.mission_proposals
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_slug text;
  v_proposal public.mission_proposals%rowtype;
begin
  if v_user is null then
    raise exception 'No autenticado';
  end if;

  if p_vote not in ('yes', 'no') then
    raise exception 'Voto inválido';
  end if;

  select slug into v_slug
  from public.profiles
  where id = v_user;

  if v_slug is null then
    raise exception 'Perfil no encontrado';
  end if;

  update public.mission_proposals
  set votes = coalesce(votes, '{}'::jsonb)
    || jsonb_build_object(v_slug, p_vote)
  where id = p_proposal_id
  returning * into v_proposal;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  return v_proposal;
end;
$$;

-- 7. Convertir una propuesta aprobada en misión oficial.
--    Función interna: sólo la usan las RPC de resolución.
create or replace function public._create_mission_from_proposal(p_proposal_id uuid)
returns public.missions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.mission_proposals%rowtype;
  v_mission public.missions%rowtype;
  v_icon text;
begin
  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  v_icon := case
    when v_proposal.is_group or v_proposal.is_duo then 'users'
    when v_proposal.category = 'Cultura' then 'book'
    when v_proposal.category = 'Deportes' then 'bike'
    when v_proposal.category = 'Dinero' then 'piggy'
    else 'mountain'
  end;

  insert into public.missions (
    id,
    title,
    description,
    category,
    type,
    is_group,
    is_duo,
    points,
    xp,
    assigned_to,
    assigned_user_ids,
    requires_validation,
    cover_url,
    icon,
    location_lat,
    location_lng,
    location_name,
    map_icon,
    created_by
  ) values (
    p_proposal_id::text,
    v_proposal.title,
    coalesce(v_proposal.description, ''),
    v_proposal.category,
    coalesce(v_proposal.type, 'Secundaria'),
    v_proposal.is_group,
    v_proposal.is_duo,
    v_proposal.points,
    v_proposal.xp,
    v_proposal.assigned_to,
    v_proposal.assigned_user_ids,
    v_proposal.requires_validation,
    v_proposal.image_url,
    v_icon,
    v_proposal.lat,
    v_proposal.lng,
    v_proposal.location_name,
    v_proposal.map_icon,
    v_proposal.created_by
  )
  returning * into v_mission;

  delete from public.mission_proposals where id = p_proposal_id;

  return v_mission;
end;
$$;

-- 8. Aprobar una propuesta.
--    Antes de las 24 h se exige que hayan votado los 4 y que gane el SÍ.
--    A las 24 h alcanza con tener más SÍ que NO, aunque no hayan votado los 4.
create or replace function public.approve_mission_proposal(p_proposal_id uuid)
returns public.missions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_proposal.created_at > now() - interval '24 hours' then
    if (v_yes + v_no) < 4 then
      raise exception 'La propuesta todavía está abierta';
    end if;
  end if;

  if v_yes <= v_no then
    raise exception 'La propuesta no tiene más votos SÍ que NO';
  end if;

  return public._create_mission_from_proposal(p_proposal_id);
end;
$$;

-- 9. Rechazar una propuesta.
--    Antes de las 24 h se exige que hayan votado los 4 y que gane el NO.
--    A las 24 h alcanza con tener más NO que SÍ, aunque no hayan votado los 4.
create or replace function public.reject_mission_proposal(p_proposal_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_proposal.created_at > now() - interval '24 hours' then
    if (v_yes + v_no) < 4 then
      raise exception 'La propuesta todavía está abierta';
    end if;
  end if;

  if v_no <= v_yes then
    raise exception 'La propuesta no tiene más votos NO que SÍ';
  end if;

  delete from public.mission_proposals where id = p_proposal_id;

  return true;
end;
$$;

-- 10. Desempate 1-100 elegido en la app.
--     Se habilita con cualquier empate con votos cuando ya pasaron 24 h,
--     o antes si los 4 integrantes ya votaron (2-2).
--     1-50 => gana SÍ. 51-100 => gana NO.
create or replace function public.tiebreak_mission_proposal(
  p_proposal_id uuid,
  p_number integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
  v_mission public.missions%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if p_number < 1 or p_number > 100 then
    raise exception 'El número debe estar entre 1 y 100';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_yes = 0 or v_yes <> v_no then
    raise exception 'La propuesta no está empatada';
  end if;

  if v_proposal.created_at > now() - interval '24 hours'
     and (v_yes + v_no) < 4 then
    raise exception 'La propuesta todavía está abierta';
  end if;

  if p_number <= 50 then
    v_mission := public._create_mission_from_proposal(p_proposal_id);

    return jsonb_build_object(
      'outcome', 'yes',
      'number', p_number,
      'mission_id', v_mission.id
    );
  end if;

  delete from public.mission_proposals where id = p_proposal_id;

  return jsonb_build_object(
    'outcome', 'no',
    'number', p_number,
    'mission_id', null
  );
end;
$$;

-- 11. Alias v2 del desempate con el sentido nuevo.
create or replace function public.tiebreak_mission_proposal_v2(
  p_proposal_id uuid,
  p_number integer
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select public.tiebreak_mission_proposal(p_proposal_id, p_number);
$$;

-- 12. Permisos de las RPC.
revoke all on function public._create_mission_from_proposal(uuid) from public;
revoke all on function public.vote_mission_proposal(uuid, text) from public;
revoke all on function public.approve_mission_proposal(uuid) from public;
revoke all on function public.reject_mission_proposal(uuid) from public;
revoke all on function public.tiebreak_mission_proposal(uuid, integer) from public;
revoke all on function public.tiebreak_mission_proposal_v2(uuid, integer) from public;

grant execute on function public.vote_mission_proposal(uuid, text) to authenticated;
grant execute on function public.approve_mission_proposal(uuid) to authenticated;
grant execute on function public.reject_mission_proposal(uuid) to authenticated;
grant execute on function public.tiebreak_mission_proposal(uuid, integer) to authenticated;
grant execute on function public.tiebreak_mission_proposal_v2(uuid, integer) to authenticated;

-- 13. Realtime para que las propuestas aparezcan sin recargar.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'mission_proposals'
  ) then
    execute 'alter publication supabase_realtime add table public.mission_proposals';
  end if;
end $$;

-- 14. Refrescar el cache de PostgREST.
notify pgrst, 'reload schema';
