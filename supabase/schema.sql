-- ============================================================
-- verano. 2026 — Esquema inicial para Supabase
-- Ejecutar completo en Supabase > SQL Editor.
-- Es idempotente: se puede volver a ejecutar para actualizar.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. Niveles de la temporada
-- ------------------------------------------------------------
create table if not exists public.levels (
  level integer primary key,
  min_xp integer not null unique check (min_xp >= 0),
  title text not null
);

insert into public.levels (level, min_xp, title)
values
  (1, 0, 'Mono'),
  (2, 300, 'Aprendiz'),
  (3, 800, 'Culto'),
  (4, 1500, 'Genio!'),
  (5, 2500, 'Prime'),
  (6, 4000, 'Líder')
on conflict (level) do update
set min_xp = excluded.min_xp,
    title = excluded.title;

-- ------------------------------------------------------------
-- 2. Helper para updated_at
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 3. Perfiles
--    id = auth.users.id
--    slug = identificador local: gero, tomi, nico, mateo
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  avatar_url text,
  accent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Crea el perfil automáticamente al crear el usuario en Auth.
-- Metadata recomendada al crear cada usuario:
-- {"slug":"gero","name":"Gero","role":"admin"}
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, slug, name, role, avatar_url, accent)
  values (
    new.id,
    coalesce(
      nullif(
        regexp_replace(
          lower(coalesce(new.raw_user_meta_data->>'slug', '')),
          '[^a-z0-9-]',
          '',
          'g'
        ),
        ''
      ),
      nullif(
        regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9-]', '', 'g'),
        ''
      ),
      'user-' || left(new.id::text, 8)
    ),
    coalesce(
      nullif(new.raw_user_meta_data->>'name', ''),
      initcap(split_part(new.email, '@', 1))
    ),
    case
      when new.raw_user_meta_data->>'role' = 'admin' then 'admin'
      else 'member'
    end,
    nullif(new.raw_user_meta_data->>'avatar_url', ''),
    nullif(new.raw_user_meta_data->>'accent', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 4. Helper de administrador
-- ------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------
-- 5. Misiones
-- ------------------------------------------------------------
create table if not exists public.missions (
  id text primary key,
  title text not null,
  description text not null default '',
  category text not null check (category in ('Cultura', 'Deportes', 'Dinero', 'Aventuras')),
  type text not null check (type in ('Principal', 'Secundaria', 'Espontánea')),
  is_group boolean not null default false,
  is_duo boolean not null default false,
  points integer not null default 0 check (points >= 0),
  xp integer not null default 0 check (xp >= 0),
  assigned_to uuid references public.profiles(id) on delete set null,
  assigned_user_ids text[],
  requires_validation boolean not null default false,
  cover_url text,
  icon text not null default 'mountain',
  progress jsonb,
  meta text,
  group_completed boolean not null default false,
  group_completed_at timestamptz,
  group_completed_on text,
  group_completed_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists missions_set_updated_at on public.missions;
create trigger missions_set_updated_at
before update on public.missions
for each row execute function public.set_updated_at();

create table if not exists public.mission_states (
  mission_id text not null references public.missions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('progress', 'done')),
  validation_status text not null default 'approved' check (validation_status in ('pending', 'approved')),
  completed_at timestamptz,
  completed_on text,
  updated_at timestamptz not null default now(),
  primary key (mission_id, user_id)
);

drop trigger if exists mission_states_set_updated_at on public.mission_states;
create trigger mission_states_set_updated_at
before update on public.mission_states
for each row execute function public.set_updated_at();

-- Asegura las columnas del Paso 6 también en instalaciones anteriores.
alter table public.missions
  add column if not exists assigned_to uuid references public.profiles(id) on delete set null;
alter table public.missions
  add column if not exists assigned_user_ids text[];
alter table public.missions
  add column if not exists is_duo boolean not null default false;
alter table public.missions
  add column if not exists requires_validation boolean not null default false;
alter table public.mission_states
  add column if not exists validation_status text not null default 'approved';

update public.missions
set requires_validation = false
where requires_validation is null;

-- Compatibilidad: las misiones personales antiguas también quedan restringidas
-- por `assigned_user_ids`.
update public.missions m
set assigned_user_ids = array[p.slug]
from public.profiles p
where m.assigned_to = p.id
  and not m.is_group
  and (
    m.assigned_user_ids is null
    or cardinality(m.assigned_user_ids) = 0
  );

update public.mission_states
set validation_status = 'approved'
where validation_status is null
   or validation_status not in ('pending', 'approved');

alter table public.missions
  alter column requires_validation set default false;
alter table public.missions
  alter column requires_validation set not null;
alter table public.mission_states
  alter column validation_status set default 'approved';
alter table public.mission_states
  alter column validation_status set not null;
alter table public.mission_states
  drop constraint if exists mission_states_validation_status_check;
alter table public.mission_states
  add constraint mission_states_validation_status_check
  check (validation_status in ('pending', 'approved'));

-- ------------------------------------------------------------
-- 6. Logros
-- ------------------------------------------------------------
create table if not exists public.achievements (
  id text primary key,
  title text not null,
  description text not null default '',
  xp integer not null default 0 check (xp >= 0),
  points integer not null default 0 check (points >= 0),
  type text not null default 'Normal' check (type in ('Normal', 'Oro', 'Secreto')),
  color text not null default '#e5c158',
  icon text not null default 'trophy',
  criteria text not null default 'manual' check (
    criteria in (
      'manual',
      'first_mission',
      'first_group_mission',
      'missions_5',
      'missions_10',
      'missions_25',
      'points_100',
      'points_250',
      'points_500',
      'level_2',
      'level_3',
      'level_4',
      'level_5',
      'level_6'
    )
  ),
  is_secret boolean not null default false,
  image_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists achievements_set_updated_at on public.achievements;
create trigger achievements_set_updated_at
before update on public.achievements
for each row execute function public.set_updated_at();

create table if not exists public.achievement_awards (
  achievement_id text not null references public.achievements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  awarded_by uuid references public.profiles(id) on delete set null,
  awarded_at timestamptz not null default now(),
  primary key (achievement_id, user_id)
);

-- ------------------------------------------------------------
-- 7. Archivo multimedia
--    storage_path = ruta real dentro del bucket "archive"
-- ------------------------------------------------------------
create table if not exists public.archive_items (
  id text primary key,
  title text not null,
  type text not null check (type in ('Video', 'Foto')),
  category text not null check (category in ('Aventuras', 'Deportes', 'Cocina', 'Joda', 'Viaje', 'Otro')),
  file_name text not null,
  mime_type text not null default '',
  file_size bigint not null default 0 check (file_size >= 0),
  storage_path text,
  public_url text,
  author_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 8. Índices
-- ------------------------------------------------------------
create index if not exists mission_states_user_idx
  on public.mission_states (user_id, status);

create index if not exists mission_states_mission_idx
  on public.mission_states (mission_id);

create index if not exists missions_assigned_to_idx
  on public.missions (assigned_to);

create index if not exists missions_assigned_user_ids_idx
  on public.missions using gin (assigned_user_ids);

create index if not exists achievement_awards_user_idx
  on public.achievement_awards (user_id);

create index if not exists archive_items_created_idx
  on public.archive_items (created_at desc);

-- ------------------------------------------------------------
-- 9. Vista de progreso derivado
--    Puntos = misiones completadas + logros obtenidos
--    XP     = XP de misiones + XP de logros
--    Las misiones grupales completadas por el admin cuentan para
--    el admin una sola vez (aunque también tenga estado done).
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 10. RLS
-- ------------------------------------------------------------
alter table public.levels enable row level security;
alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.mission_states enable row level security;
alter table public.achievements enable row level security;
alter table public.achievement_awards enable row level security;
alter table public.archive_items enable row level security;

-- Niveles: lectura pública autenticada.
drop policy if exists levels_select on public.levels;
create policy levels_select
on public.levels for select
to authenticated
using (true);

-- Perfiles: todos pueden verlos para rankings; solo el admin edita.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select
on public.profiles for select
to authenticated
using (true);

drop policy if exists profiles_insert_admin on public.profiles;
create policy profiles_insert_admin
on public.profiles for insert
to authenticated
with check (public.is_admin());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Misiones: lectura para todos; escritura solo admin.
drop policy if exists missions_select on public.missions;
create policy missions_select
on public.missions for select
to authenticated
using (true);

drop policy if exists missions_insert_admin on public.missions;
create policy missions_insert_admin
on public.missions for insert
to authenticated
with check (public.is_admin());

drop policy if exists missions_update_admin on public.missions;
create policy missions_update_admin
on public.missions for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists missions_delete_admin on public.missions;
create policy missions_delete_admin
on public.missions for delete
to authenticated
using (public.is_admin());

-- Estados de misión: cada uno gestiona el suyo; el admin puede todos.
drop policy if exists mission_states_select on public.mission_states;
create policy mission_states_select
on public.mission_states for select
to authenticated
using (true);

drop policy if exists mission_states_insert on public.mission_states;
create policy mission_states_insert
on public.mission_states for insert
to authenticated
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists mission_states_update on public.mission_states;
create policy mission_states_update
on public.mission_states for update
to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists mission_states_delete on public.mission_states;
create policy mission_states_delete
on public.mission_states for delete
to authenticated
using (user_id = auth.uid() or public.is_admin());

-- Logros: lectura para todos; escritura solo admin.
drop policy if exists achievements_select on public.achievements;
create policy achievements_select
on public.achievements for select
to authenticated
using (true);

drop policy if exists achievements_insert_admin on public.achievements;
create policy achievements_insert_admin
on public.achievements for insert
to authenticated
with check (public.is_admin());

drop policy if exists achievements_update_admin on public.achievements;
create policy achievements_update_admin
on public.achievements for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists achievements_delete_admin on public.achievements;
create policy achievements_delete_admin
on public.achievements for delete
to authenticated
using (public.is_admin());

-- Premios de logros: lectura para todos.
-- El alta se hace desde la app (auto) o desde Gero (manual).
-- Endurecimiento futuro: mover esta validación a una RPC/Edge Function.
drop policy if exists achievement_awards_select on public.achievement_awards;
create policy achievement_awards_select
on public.achievement_awards for select
to authenticated
using (true);

drop policy if exists achievement_awards_insert on public.achievement_awards;
create policy achievement_awards_insert
on public.achievement_awards for insert
to authenticated
with check (user_id = auth.uid() or public.is_admin());

drop policy if exists achievement_awards_delete_admin on public.achievement_awards;
create policy achievement_awards_delete_admin
on public.achievement_awards for delete
to authenticated
using (public.is_admin());

-- Archivo: todos ven; cada uno sube y administra lo propio.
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

-- ------------------------------------------------------------
-- 11. RPCs de misiones
-- ------------------------------------------------------------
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

  -- En una misión 2v2, ambos integrantes asignados avanzan juntos.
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

  -- La misión 2v2 acredita el mismo resultado a cada integrante asignado.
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

  -- Al aprobar una dupla, se aprueba la entrega de ambos integrantes.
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

-- ------------------------------------------------------------
-- 12. RPC para asignar logros manualmente (solo admin)
-- ------------------------------------------------------------
create or replace function public.award_achievement(p_achievement_id text, p_user_id uuid)
returns public.achievement_awards
language plpgsql
security definer
set search_path = public
as $$
declare
  v_award public.achievement_awards%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Solo el administrador puede asignar logros';
  end if;

  insert into public.achievement_awards (achievement_id, user_id, awarded_by)
  values (p_achievement_id, p_user_id, auth.uid())
  on conflict (achievement_id, user_id) do nothing;

  select * into v_award
  from public.achievement_awards
  where achievement_id = p_achievement_id
    and user_id = p_user_id;

  return v_award;
end;
$$;

revoke all on function public.award_achievement(text, uuid) from public;
grant execute on function public.award_achievement(text, uuid) to authenticated;

-- ------------------------------------------------------------
-- 13. Storage: bucket privado "archive"
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archive',
  'archive',
  false,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists archive_storage_select on storage.objects;
create policy archive_storage_select
on storage.objects for select
to authenticated
using (bucket_id = 'archive');

drop policy if exists archive_storage_insert on storage.objects;
create policy archive_storage_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'archive'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists archive_storage_update on storage.objects;
create policy archive_storage_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'archive'
  and (owner::text = auth.uid()::text or public.is_admin())
)
with check (
  bucket_id = 'archive'
  and (owner::text = auth.uid()::text or public.is_admin())
);

drop policy if exists archive_storage_delete on storage.objects;
create policy archive_storage_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'archive'
  and (owner::text = auth.uid()::text or public.is_admin())
);

-- ------------------------------------------------------------
-- 14. Realtime (para que las pantallas se actualicen entre teléfonos)
-- ------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles',
    'missions',
    'mission_states',
    'achievements',
    'achievement_awards',
    'archive_items'
  ]
  loop
    begin
      execute format(
        'alter publication supabase_realtime add table public.%I',
        table_name
      );
    exception
      when duplicate_object then null;
    end;
  end loop;
end;
$$;

-- ------------------------------------------------------------
-- 15. Grants mínimos
-- ------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.missions to authenticated;
grant select, insert, update, delete on public.mission_states to authenticated;
grant select, insert, update, delete on public.achievements to authenticated;
grant select, insert, update, delete on public.achievement_awards to authenticated;
grant select, insert, update, delete on public.archive_items to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.levels to authenticated;

-- ------------------------------------------------------------
-- 16. Reparar perfiles de usuarios de Auth ya existentes
--     Si los usuarios se crearon antes de ejecutar este esquema,
--     el trigger no se disparó. Este bloque los recupera.
-- ------------------------------------------------------------
insert into public.profiles (id, slug, name, role, avatar_url, accent)
select
  u.id,
  coalesce(
    nullif(
      regexp_replace(
        lower(coalesce(u.raw_user_meta_data->>'slug', '')),
        '[^a-z0-9-]',
        '',
        'g'
      ),
      ''
    ),
    nullif(
      regexp_replace(
        lower(split_part(coalesce(u.email, ''), '@', 1)),
        '[^a-z0-9-]',
        '',
        'g'
      ),
      ''
    ),
    'user-' || left(u.id::text, 8)
  ),
  coalesce(
    nullif(u.raw_user_meta_data->>'name', ''),
    nullif(initcap(split_part(coalesce(u.email, ''), '@', 1)), ''),
    'Integrante'
  ),
  case
    when u.raw_user_meta_data->>'role' = 'admin' then 'admin'
    else 'member'
  end,
  nullif(u.raw_user_meta_data->>'avatar_url', ''),
  nullif(u.raw_user_meta_data->>'accent', '')
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict do nothing;

-- Gero es el único administrador del proyecto.
update public.profiles
set role = 'admin'
where slug = 'gero'
  and role <> 'admin';

-- Fuerza a PostgREST a recargar el esquema después de crear las tablas.
notify pgrst, 'reload schema';
