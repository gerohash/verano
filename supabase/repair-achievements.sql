-- ============================================================
-- Reparación de Logros / Achievements
--
-- Ejecutar DESPUÉS de supabase/schema.sql.
-- Es idempotente: se puede correr varias veces.
--
-- Qué hace:
--   1. Recupera perfiles de usuarios de Auth que ya existían.
--   2. Asegura que Gero sea admin.
--   3. Recrea las políticas RLS de achievements y achievement_awards.
--   4. Recrea la RPC award_achievement.
--   5. Revisa grants, Realtime y la caché de PostgREST.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Helper de administrador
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
-- 2. Recuperar perfiles faltantes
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

-- ------------------------------------------------------------
-- 3. RLS de logros
-- ------------------------------------------------------------
alter table public.achievements enable row level security;
alter table public.achievement_awards enable row level security;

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

drop policy if exists achievement_awards_select on public.achievement_awards;
create policy achievement_awards_select
on public.achievement_awards for select
to authenticated
using (true);

-- El propio usuario puede desbloquear un logro automático; Gero puede
-- asignarlo a cualquiera.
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

-- ------------------------------------------------------------
-- 4. RPC para asignar logros manualmente
-- ------------------------------------------------------------
create or replace function public.award_achievement(
  p_achievement_id text,
  p_user_id uuid
)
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

  if not exists (
    select 1 from public.achievements where id = p_achievement_id
  ) then
    raise exception 'El logro no existe';
  end if;

  if not exists (
    select 1 from public.profiles where id = p_user_id
  ) then
    raise exception 'El integrante no existe';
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
-- 5. Grants mínimos
-- ------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.achievements to authenticated;
grant select, insert, update, delete on public.achievement_awards to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.user_progress to authenticated;

-- ------------------------------------------------------------
-- 6. Realtime
-- ------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array['achievements', 'achievement_awards']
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
-- 7. Recargar PostgREST
-- ------------------------------------------------------------
notify pgrst, 'reload schema';

-- Verificación rápida: deben aparecer los cuatro perfiles y Gero como admin.
select slug, name, role
from public.profiles
order by slug;
