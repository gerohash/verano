-- ------------------------------------------------------------
-- Paso 6: misiones personales y validación cruzada opcional
-- Ejecutar en Supabase > SQL Editor.
-- Es idempotente: se puede correr más de una vez.
-- ------------------------------------------------------------

-- 1. Columnas nuevas (si todavía no existen)
alter table public.missions
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null;

alter table public.missions
  add column if not exists requires_validation boolean not null default false;

update public.missions
set requires_validation = false
where requires_validation is null;

alter table public.missions
  alter column requires_validation set default false;

alter table public.missions
  alter column requires_validation set not null;

alter table public.mission_states
  add column if not exists validation_status text not null default 'approved';

update public.mission_states
set validation_status = 'approved'
where validation_status is null
   or validation_status not in ('pending', 'approved');

alter table public.mission_states
  alter column validation_status set default 'approved';

alter table public.mission_states
  alter column validation_status set not null;

alter table public.mission_states
  drop constraint if exists mission_states_validation_status_check;

alter table public.mission_states
  add constraint mission_states_validation_status_check
  check (validation_status in ('pending', 'approved'));

create index if not exists missions_assigned_to_idx
  on public.missions (assigned_to);

-- 2. Progreso: las entregas pendientes no acreditan puntos ni XP
create or replace view public.user_progress
with (security_invoker = true)
as
with mission_credits as (
  select ms.user_id, m.id as mission_id, m.points, m.xp
  from public.mission_states ms
  join public.missions m on m.id = ms.mission_id
  where ms.status = 'done'
    and ms.validation_status = 'approved'

  union

  select m.group_completed_by as user_id, m.id, m.points, m.xp
  from public.missions m
  where m.group_completed = true
    and m.group_completed_by is not null
),
mission_totals as (
  select
    user_id,
    sum(points)::integer as points,
    sum(xp)::integer as xp
  from (
    select distinct user_id, mission_id, points, xp
    from mission_credits
  ) as unique_credits
  group by user_id
),
achievement_totals as (
  select
    aa.user_id,
    sum(a.points)::integer as points,
    sum(a.xp)::integer as xp
  from public.achievement_awards aa
  join public.achievements a on a.id = aa.achievement_id
  group by aa.user_id
)
select
  p.id as user_id,
  p.slug,
  p.name,
  p.role,
  p.avatar_url,
  p.accent,
  coalesce(mt.points, 0) + coalesce(at.points, 0) as points,
  coalesce(mt.xp, 0) + coalesce(at.xp, 0) as xp_total,
  l.level,
  l.title as level_name
from public.profiles p
left join mission_totals mt on mt.user_id = p.id
left join achievement_totals at on at.user_id = p.id
join lateral (
  select level, title
  from public.levels
  where min_xp <= coalesce(mt.xp, 0) + coalesce(at.xp, 0)
  order by min_xp desc
  limit 1
) l on true;

grant select on public.user_progress to authenticated;

-- 3. Iniciar misión: solo el asignado puede hacerlo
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

  if v_mission.assigned_to is not null and v_mission.assigned_to <> v_user then
    raise exception 'Esta misión es exclusiva de otro integrante';
  end if;

  if v_mission.group_completed then
    raise exception 'La misión ya está completada';
  end if;

  insert into public.mission_states (mission_id, user_id, status, validation_status)
  values (p_mission_id, v_user, 'progress', 'approved')
  on conflict (mission_id, user_id) do nothing;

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

-- 4. Completar misión: guarda pendiente si requiere validación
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

  if v_mission.assigned_to is not null and v_mission.assigned_to <> v_user then
    raise exception 'Esta misión es exclusiva de otro integrante';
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

  -- Excepción del proyecto: si la completa un admin, queda completada para todos.
  -- Con validación activa, esa marca se aplica recién al aprobar.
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

-- 5. Aprobar una entrega pendiente (cualquier integrante distinto del autor)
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
