-- ============================================================
-- Migración de datos locales (localStorage) a Supabase
--
-- Antes de ejecutar:
--   1. Haber corrido supabase/schema.sql.
--   2. Haber creado los 4 usuarios en Authentication > Users.
--   3. Haber exportado el JSON desde la consola del navegador:
--
--      copy(JSON.stringify({
--        missions: JSON.parse(localStorage.getItem('verano.missions.v1') || '[]'),
--        achievements: JSON.parse(localStorage.getItem('verano.achievements.v1') || '[]'),
--        archive: JSON.parse(localStorage.getItem('verano.archive.v1') || '[]')
--      }, null, 2))
--
--   4. Pegar ese JSON dentro de $json$...$json$ más abajo.
-- ============================================================

-- 1) Pegar el JSON exportado
create temporary table if not exists migration_payload (data jsonb);
truncate migration_payload;
insert into migration_payload (data)
values ($json$
PEGAR_AQUI_EL_JSON_EXPORTADO
$json$::jsonb);

-- 2) Perfiles base
update public.profiles p
set name = v.name,
    role = v.role,
    avatar_url = v.avatar_url,
    accent = v.accent
from (
  values
    ('gero',  'Gero',  'admin',  '/gero.jpg',  'from-[#5a451b] to-[#201a0e]'),
    ('tomi',  'Tomi',  'member', '/tomi.jpg',  'from-[#3f4a2c] to-[#172016]'),
    ('nico',  'Nico',  'member', '/nico.jpg',  'from-[#2f4050] to-[#131c26]'),
    ('mateo', 'Mateo', 'member', '/mateo.jpg', 'from-[#4d3630] to-[#211512]')
) as v(slug, name, role, avatar_url, accent)
where p.slug = v.slug;

-- 3) Misiones
insert into public.missions (
  id, title, description, category, type, is_group, points, xp,
  cover_url, icon, progress, meta, group_completed, group_completed_on,
  group_completed_by, created_by, created_at, updated_at
)
select
  m->>'id',
  m->>'title',
  coalesce(m->>'description', ''),
  m->>'category',
  m->>'type',
  coalesce((m->>'isGroup')::boolean, false),
  coalesce((m->>'points')::integer, 0),
  coalesce((m->>'xp')::integer, 0),
  nullif(m->>'coverUrl', ''),
  coalesce(nullif(m->>'icon', ''), 'mountain'),
  nullif(m->'progress', 'null'::jsonb),
  nullif(m->>'meta', ''),
  coalesce((m->>'groupCompleted')::boolean, false),
  nullif(m->>'groupCompletedOn', ''),
  (
    select p.id
    from public.profiles p
    where p.slug = nullif(m->>'groupCompletedBy', '')
    limit 1
  ),
  (select p.id from public.profiles p where p.slug = 'gero' limit 1),
  coalesce(nullif(m->>'createdAt', '')::timestamptz, now()),
  now()
from migration_payload mp
cross join lateral jsonb_array_elements(
  coalesce(mp.data->'missions', '[]'::jsonb)
) as m
on conflict (id) do update
set title = excluded.title,
    description = excluded.description,
    category = excluded.category,
    type = excluded.type,
    is_group = excluded.is_group,
    points = excluded.points,
    xp = excluded.xp,
    cover_url = excluded.cover_url,
    icon = excluded.icon,
    progress = excluded.progress,
    meta = excluded.meta,
    group_completed = excluded.group_completed,
    group_completed_on = excluded.group_completed_on,
    group_completed_by = excluded.group_completed_by,
    updated_at = now();

-- 4) Estados individuales de cada misión
insert into public.mission_states (
  mission_id, user_id, status, completed_on, updated_at
)
select
  m->>'id',
  p.id,
  state.value->>'status',
  nullif(state.value->>'completedOn', ''),
  now()
from migration_payload mp
cross join lateral jsonb_array_elements(
  coalesce(mp.data->'missions', '[]'::jsonb)
) as m
cross join lateral jsonb_each(
  coalesce(m->'userStates', '{}'::jsonb)
) as state
join public.profiles p on p.slug = state.key
where state.value->>'status' in ('progress', 'done')
on conflict (mission_id, user_id) do update
set status = excluded.status,
    completed_on = excluded.completed_on,
    updated_at = now();

-- 5) Logros
insert into public.achievements (
  id, title, description, xp, points, type, color, icon, criteria,
  is_secret, image_url, created_by, created_at, updated_at
)
select
  a->>'id',
  a->>'title',
  coalesce(a->>'description', ''),
  coalesce((a->>'xp')::integer, 0),
  coalesce((a->>'points')::integer, 0),
  coalesce(nullif(a->>'type', ''), 'Normal'),
  coalesce(nullif(a->>'color', ''), '#e5c158'),
  coalesce(nullif(a->>'icon', ''), 'trophy'),
  coalesce(nullif(a->>'criteria', ''), 'manual'),
  coalesce((a->>'isSecret')::boolean, false),
  nullif(a->>'imageUrl', ''),
  (select p.id from public.profiles p where p.slug = 'gero' limit 1),
  coalesce(nullif(a->>'createdAt', '')::timestamptz, now()),
  now()
from migration_payload mp
cross join lateral jsonb_array_elements(
  coalesce(mp.data->'achievements', '[]'::jsonb)
) as a
on conflict (id) do update
set title = excluded.title,
    description = excluded.description,
    xp = excluded.xp,
    points = excluded.points,
    type = excluded.type,
    color = excluded.color,
    icon = excluded.icon,
    criteria = excluded.criteria,
    is_secret = excluded.is_secret,
    image_url = excluded.image_url,
    updated_at = now();

-- 6) Logros obtenidos por cada integrante
insert into public.achievement_awards (
  achievement_id, user_id, awarded_by, awarded_at
)
select
  a->>'id',
  p.id,
  (select p.id from public.profiles p where p.slug = 'gero' limit 1),
  coalesce(nullif(a->>'createdAt', '')::timestamptz, now())
from migration_payload mp
cross join lateral jsonb_array_elements(
  coalesce(mp.data->'achievements', '[]'::jsonb)
) as a
cross join lateral jsonb_array_elements_text(
  coalesce(a->'earnedBy', '[]'::jsonb)
) as earned_slug
join public.profiles p on p.slug = earned_slug
on conflict (achievement_id, user_id) do nothing;

-- 7) Archivo (solo metadatos; los archivos binarios no estaban en localStorage)
insert into public.archive_items (
  id, title, type, category, file_name, mime_type, file_size,
  author_id, created_at
)
select
  i->>'id',
  i->>'title',
  i->>'type',
  i->>'category',
  i->>'fileName',
  coalesce(i->>'mimeType', ''),
  coalesce((i->>'fileSize')::bigint, 0),
  p.id,
  coalesce(nullif(i->>'createdAt', '')::timestamptz, now())
from migration_payload mp
cross join lateral jsonb_array_elements(
  coalesce(mp.data->'archive', '[]'::jsonb)
) as i
join public.profiles p on p.slug = i->>'authorId'
on conflict (id) do nothing;

-- 8) Verificación
select * from public.user_progress order by points desc, xp_total desc;
