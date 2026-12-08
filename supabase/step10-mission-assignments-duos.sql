-- ============================================================
-- Paso 10 · Asignación de participantes y misiones 2v2
-- Ejecutar después de step8-mission-proposals.sql.
-- Migración idempotente: se puede ejecutar más de una vez.
-- ============================================================

-- 1. Columnas nuevas en misiones.
alter table public.missions
  add column if not exists assigned_user_ids text[];
alter table public.missions
  add column if not exists is_duo boolean not null default false;

-- Compatibilidad: las misiones personales existentes se restringen a su perfil.
update public.missions m
set assigned_user_ids = array[p.slug]
from public.profiles p
where m.assigned_to = p.id
  and not m.is_group
  and (
    m.assigned_user_ids is null
    or cardinality(m.assigned_user_ids) = 0
  );

create index if not exists missions_assigned_user_ids_idx
  on public.missions using gin (assigned_user_ids);

-- 2. Columnas nuevas en propuestas (si la tabla ya existe).
do $$
begin
  if to_regclass('public.mission_proposals') is not null then
    execute 'alter table public.mission_proposals add column if not exists assigned_user_ids text[]';
    execute 'alter table public.mission_proposals add column if not exists is_duo boolean not null default false';
    execute $sql$
      update public.mission_proposals p
      set assigned_user_ids = array[profile.slug]
      from public.profiles profile
      where p.assigned_to = profile.id
        and not p.is_group
        and (
          p.assigned_user_ids is null
          or cardinality(p.assigned_user_ids) = 0
        )
    $sql$;
  end if;
end $$;

-- 3. Helper interno: perfiles alcanzados por una misión.
create or replace function public.mission_assigned_profile_ids(
  p_assigned_user_ids text[],
  p_assigned_to uuid
)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.profiles p
  where (p_assigned_to is null or p.id = p_assigned_to)
    and (
      p_assigned_user_ids is null
      or cardinality(p_assigned_user_ids) = 0
      or p.slug = any(p_assigned_user_ids)
      or lower(p.name) = any (
        select lower(value)
        from unnest(p_assigned_user_ids) as value
      )
      or (
        p.slug = 'mateo'
        and exists (
          select 1
          from unnest(p_assigned_user_ids) as value
          where lower(value) = 'mate'
        )
      )
    );
$$;

revoke all on function public.mission_assigned_profile_ids(text[], uuid) from public;

-- 4. Iniciar misión: valida audiencia y sincroniza duplas.
create or replace function public.start_mission(p_mission_id text)
returns public.mission_states
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_mission public.missions%rowtype;
  v_state public.mission_states%rowtype;
begin
  if v_user is null then
    raise exception 'No autenticado';
  end if;

  select * into v_mission
  from public.missions
  where id = p_mission_id
  for update;

  if not found then
    raise exception 'Misión no encontrada';
  end if;

  if not exists (
    select 1
    from public.mission_assigned_profile_ids(
      v_mission.assigned_user_ids,
      v_mission.assigned_to
    ) as assigned(id)
    where assigned.id = v_user
  ) then
    raise exception 'Esta misión no está asignada a tu perfil';
  end if;

  if v_mission.group_completed then
    raise exception 'La misión ya está completada';
  end if;

  if v_mission.is_duo and exists (
    select 1
    from public.mission_states
    where mission_id = p_mission_id
      and status = 'done'
  ) then
    raise exception 'La misión ya está completada';
  end if;

  insert into public.mission_states (mission_id, user_id, status, validation_status)
  values (p_mission_id, v_user, 'progress', 'approved')
  on conflict (mission_id, user_id) do nothing;

  if v_mission.is_duo then
    insert into public.mission_states (mission_id, user_id, status, validation_status)
    select p_mission_id, assigned.id, 'progress', 'approved'
    from public.mission_assigned_profile_ids(
      v_mission.assigned_user_ids,
      v_mission.assigned_to
    ) as assigned(id)
    on conflict (mission_id, user_id) do update
    set status = 'progress',
        validation_status = 'approved',
        updated_at = now()
    where public.mission_states.status <> 'done';
  end if;

  select * into v_state
  from public.mission_states
  where mission_id = p_mission_id
    and user_id = v_user
  for update;

  if v_state.status = 'done' then
    raise exception 'La misión ya está completada';
  end if;

  return v_state;
end;
$$;

-- 5. Completar misión: acredita la dupla completa.
create or replace function public.complete_mission(p_mission_id text)
returns public.mission_states
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
  v_mission public.missions%rowtype;
  v_state public.mission_states%rowtype;
  v_validation_status text;
begin
  if v_user is null then
    raise exception 'No autenticado';
  end if;

  select * into v_mission
  from public.missions
  where id = p_mission_id
  for update;

  if not found then
    raise exception 'Misión no encontrada';
  end if;

  if not exists (
    select 1
    from public.mission_assigned_profile_ids(
      v_mission.assigned_user_ids,
      v_mission.assigned_to
    ) as assigned(id)
    where assigned.id = v_user
  ) then
    raise exception 'Esta misión no está asignada a tu perfil';
  end if;

  if v_mission.group_completed then
    raise exception 'La misión ya está completada';
  end if;

  select * into v_state
  from public.mission_states
  where mission_id = p_mission_id
    and user_id = v_user
  for update;

  if not found or v_state.status <> 'progress' then
    raise exception 'La misión no está en proceso';
  end if;

  v_validation_status := case
    when v_mission.requires_validation then 'pending'
    else 'approved'
  end;

  update public.mission_states
  set status = 'done',
      validation_status = v_validation_status,
      completed_at = now(),
      updated_at = now()
  where mission_id = p_mission_id
    and user_id = v_user
  returning * into v_state;

  if v_mission.is_duo then
    insert into public.mission_states (
      mission_id,
      user_id,
      status,
      validation_status,
      completed_at
    )
    select
      p_mission_id,
      assigned.id,
      'done',
      v_validation_status,
      now()
    from public.mission_assigned_profile_ids(
      v_mission.assigned_user_ids,
      v_mission.assigned_to
    ) as assigned(id)
    on conflict (mission_id, user_id) do update
    set status = 'done',
        validation_status = excluded.validation_status,
        completed_at = coalesce(
          public.mission_states.completed_at,
          excluded.completed_at
        ),
        updated_at = now();
  end if;

  if v_mission.is_group and v_is_admin and not v_mission.requires_validation then
    update public.missions
    set group_completed = true,
        group_completed_at = now(),
        group_completed_by = v_user,
        updated_at = now()
    where id = p_mission_id;
  end if;

  return v_state;
end;
$$;

-- 6. Aprobar misión: una sola aprobación libera a la dupla completa.
create or replace function public.approve_mission(
  p_mission_id text,
  p_user_id uuid
)
returns public.mission_states
language plpgsql
security definer
set search_path = public
as $$
declare
  v_approver uuid := auth.uid();
  v_mission public.missions%rowtype;
  v_state public.mission_states%rowtype;
  v_completer_is_admin boolean;
begin
  if v_approver is null then
    raise exception 'No autenticado';
  end if;

  if p_user_id = v_approver then
    raise exception 'No podés validar tu propia misión';
  end if;

  select * into v_mission
  from public.missions
  where id = p_mission_id
  for update;

  if not found then
    raise exception 'Misión no encontrada';
  end if;

  select * into v_state
  from public.mission_states
  where mission_id = p_mission_id
    and user_id = p_user_id
  for update;

  if not found then
    raise exception 'No hay una entrega para validar';
  end if;

  if v_state.status <> 'done' or v_state.validation_status <> 'pending' then
    raise exception 'La misión no está pendiente de validación';
  end if;

  update public.mission_states
  set validation_status = 'approved',
      updated_at = now()
  where mission_id = p_mission_id
    and user_id = p_user_id
  returning * into v_state;

  if v_mission.is_duo then
    update public.mission_states ms
    set validation_status = 'approved',
        updated_at = now()
    from public.mission_assigned_profile_ids(
      v_mission.assigned_user_ids,
      v_mission.assigned_to
    ) as assigned(id)
    where ms.mission_id = p_mission_id
      and ms.user_id = assigned.id
      and ms.status = 'done'
      and ms.validation_status = 'pending';
  end if;

  select exists (
    select 1
    from public.profiles
    where id = p_user_id
      and role = 'admin'
  ) into v_completer_is_admin;

  if v_mission.is_group and v_completer_is_admin then
    update public.missions
    set group_completed = true,
        group_completed_at = coalesce(v_state.completed_at, now()),
        group_completed_by = p_user_id,
        updated_at = now()
    where id = p_mission_id
      and not group_completed;
  end if;

  return v_state;
end;
$$;

revoke all on function public.start_mission(text) from public;
revoke all on function public.complete_mission(text) from public;
revoke all on function public.approve_mission(text, uuid) from public;
grant execute on function public.start_mission(text) to authenticated;
grant execute on function public.complete_mission(text) to authenticated;
grant execute on function public.approve_mission(text, uuid) to authenticated;

-- 7. Copiar los campos nuevos al crear una misión desde una propuesta.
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

revoke all on function public._create_mission_from_proposal(uuid) from public;

-- 8. Refrescar el cache de PostgREST.
notify pgrst, 'reload schema';
