# Despliegue y conexión real con Supabase

Esta guía deja el proyecto listo para pasar de la etapa local a un enlace público.
Incluye el esquema SQL, la configuración de Auth, Storage, Vercel/Netlify y la
migración de los datos que hoy viven en `localStorage`.

> **Importante:** la app actual sigue siendo local. Si la publicás sin completar
> la sección **“Conectar la app con Supabase”**, el enlace va a funcionar, pero
> cada teléfono tendrá sus propios datos. Para que Gero, Tomi, Nico y Mateo vean
> las mismas misiones, logros y ranking, hay que reemplazar los contextos locales
> por consultas a Supabase.

---

## 1. Crear el proyecto en Supabase

1. Entrá a <https://supabase.com> y creá una organización/proyecto.
2. Elegí una región cercana (por ejemplo, `South America (São Paulo)`).
3. Guardá la contraseña de la base de datos.
4. En **Project Settings > API** copiá:
   - **Project URL**
   - **anon public key**
5. No copies la `service_role` al frontend. Solo se usa en scripts admin locales.

### Ejecutar el esquema

1. Abrí **SQL Editor > New query**.
2. Pegá y ejecutá completo `supabase/schema.sql`.
3. Verificá que existan las tablas:
   - `profiles`
   - `missions`
   - `mission_states`
   - `achievements`
   - `achievement_awards`
   - `archive_items`
   - `levels`
4. Verificá la vista `public.user_progress`.
5. Verificá el bucket **archive** en **Storage**.

El script ya crea:
- La escala de niveles (Mono a Líder).
- La vista de puntos/XP derivados.
- Las políticas RLS.
- Las RPC `start_mission`, `complete_mission` y `award_achievement`.
- El bucket privado `archive` y sus políticas.
- La publicación Realtime de las tablas principales.

---

## 2. Crear los cuatro usuarios de Auth

La app usa un selector de perfil. Para que siga funcionando, cada perfil se puede
mapear a un email interno:

| Perfil | Email sugerido | Contraseña inicial | Metadata |
|---|---|---|---|
| Gero | `gero@verano.local` | `gero123` (cambiar) | `{"slug":"gero","name":"Gero","role":"admin"}` |
| Tomi | `tomi@verano.local` | `tomi123` (cambiar) | `{"slug":"tomi","name":"Tomi","role":"member"}` |
| Nico | `nico@verano.local` | `nico123` (cambiar) | `{"slug":"nico","name":"Nico","role":"member"}` |
| Mateo | `mateo@verano.local` | `mateo123` (cambiar) | `{"slug":"mateo","name":"Mateo","role":"member"}` |

En **Authentication > Users > Add user**:

1. Creá cada usuario.
2. Marcá **Auto Confirm User** (o confirmalo manualmente). Los emails
   `@verano.local` no reciben correo.
3. En **User Metadata** pegá el JSON de la tabla.
4. Guardá.

El trigger `handle_new_user` crea automáticamente la fila en `public.profiles`.

Si los usuarios ya existían antes de ejecutar el esquema, ejecutá
`supabase/repair-achievements.sql` en el SQL Editor. Ese script recupera los
perfiles faltantes, asegura que Gero tenga `role = 'admin'` y recrea las
políticas/RPC de Logros.

También podés volver a ejecutar `supabase/schema.sql` completo: el bloque final
hace la misma recuperación de perfiles y recarga la caché de PostgREST.

### Cerrar el registro público

En **Authentication > Providers > Email**, después de crear los cuatro usuarios,
desactivá **Allow new users to sign up**. Así nadie más puede crearse una cuenta
en el proyecto.

### Configurar Auth para el dominio público

En **Authentication > URL Configuration**:

- **Site URL:** `https://verano-2026.vercel.app` (o el dominio final).
- **Redirect URLs:**
  - `http://localhost:5173/**`
  - `https://verano-2026.vercel.app/**`

---

## 3. Variables de entorno

En local, creá `.env.local` a partir de `.env.example`:

```bash
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key-publica
```

`src/lib/supabase.ts` ya lee esas dos variables y expone el cliente en
`supabase`. Si las variables no existen, devuelve `null` y la app sigue usando
los datos locales.

En Vercel/Netlify cargá exactamente las mismas dos variables en el panel del
proyecto. **No subas nunca la `service_role` key.**

---

## 4. Conectar la app con Supabase

Esta es la parte que convierte el proyecto local en una app compartida de verdad.

### 4.1 AuthContext

Reemplazar el login por perfil + contraseña local por Supabase Auth. La firma
`login` pasa a ser asíncrona.

```ts
const EMAIL_BY_SLUG: Record<string, string> = {
  gero: 'gero@verano.local',
  tomi: 'tomi@verano.local',
  nico: 'nico@verano.local',
  mateo: 'mateo@verano.local',
}

const login = useCallback(async (userId: string, password: string) => {
  const email = EMAIL_BY_SLUG[userId]
  if (!email || !supabase) return false

  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return !error
}, [])
```

Al montar la app:

```ts
useEffect(() => {
  if (!supabase) return

  supabase.auth.getSession().then(({ data }) => {
    if (data.session) loadProfile(data.session.user.id)
  })

  const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session) loadProfile(session.user.id)
    else setSessionUser(null)
  })

  return () => listener.subscription.unsubscribe()
}, [])
```

`loadProfile` debe leer `public.profiles` y `public.user_progress`:

```ts
const { data: profile } = await supabase
  .from('profiles')
  .select('id, slug, name, role, avatar_url, accent')
  .eq('id', userId)
  .single()

const { data: progress } = await supabase
  .from('user_progress')
  .select('points, xp_total, level, level_name')
  .eq('user_id', userId)
  .single()
```

El `User` local se arma con esos datos. El resto de la app puede seguir usando
`useAuth()` sin cambios grandes.

### 4.2 MissionsContext

Leer las misiones y sus estados:

```ts
const { data } = await supabase
  .from('missions')
  .select('*, mission_states(*)')
  .order('created_at', { ascending: false })
```

Cada `mission_states` se convierte al mapa `userStates` que ya usa la app:

```ts
const userStates = Object.fromEntries(
  row.mission_states
    .filter((state) => state.status === 'done' || state.status === 'progress')
    .map((state) => [
      profilesByUuid[state.user_id].slug,
      { status: state.status, completedOn: state.completed_on ?? undefined },
    ]),
)
```

Para crear, editar y eliminar misiones, usar `insert`, `update` y `delete` contra
`public.missions` (RLS ya exige `is_admin()`).

Para iniciar y completar, usar las RPC:

```ts
await supabase.rpc('start_mission', { p_mission_id: missionId })
await supabase.rpc('complete_mission', { p_mission_id: missionId })
```

La RPC de completar ya aplica la excepción: si Gero completa una misión grupal,
queda completada para todos y el punto/XP se acredita a Gero.

### 4.3 AchievementsContext

Lectura:

```ts
const { data } = await supabase
  .from('achievements')
  .select('*, achievement_awards(user_id)')
  .order('created_at', { ascending: false })
```

`earnedBy` se arma con los `user_id` de `achievement_awards`, mapeados a slugs.

Asignación manual (solo Gero):

```ts
await supabase.rpc('award_achievement', {
  p_achievement_id: achievementId,
  p_user_id: profileUuid,
})
```

Logros automáticos: la app actual evalúa criterios en el cliente. En Supabase se
puede insertar el premio para el propio usuario:

```ts
await supabase.from('achievement_awards').insert({
  achievement_id: achievement.id,
  user_id: user.id,
  awarded_by: user.id,
})
```

La política RLS permite insertar premios propios o de admin. Para una competencia
más estricta, mover esta evaluación a una RPC/Edge Function con validación
server-side.

### 4.4 ArchiveContext y Storage

El modal actual solo guarda metadatos. Para subir el archivo real hay que pasar
también el `File` al contexto y hacer:

```ts
const path = `${user.id}/${crypto.randomUUID()}-${file.name}`

const { error: uploadError } = await supabase.storage
  .from('archive')
  .upload(path, file, { contentType: file.type, upsert: false })

if (uploadError) throw uploadError

const { data: signed } = await supabase.storage
  .from('archive')
  .createSignedUrl(path, 60 * 60 * 24 * 7)

await supabase.from('archive_items').insert({
  id: crypto.randomUUID(),
  title: draft.title,
  type: draft.type,
  category: draft.category,
  file_name: file.name,
  mime_type: file.type,
  file_size: file.size,
  storage_path: path,
  public_url: signed?.signedUrl ?? null,
  author_id: user.id,
})
```

El bucket es privado: las URLs firmadas duran 7 días y se renuevan al consultar.
La descarga real se hace con el `storage_path` y otra `createSignedUrl`.

> Las imágenes personalizadas de logros también son multimedia. Hoy
> `prepareAchievementIcon` las guarda como data URL dentro de `imageUrl`. En
> producción conviene subirlas al mismo bucket con una ruta como
> `${user.id}/achievements/${crypto.randomUUID()}-${file.name}` y guardar en
> `achievements.image_url` la URL firmada. No migres data URLs gigantes a
> Postgres.

### 4.5 Ranking

No guardes puntos/XP en `profiles`. La vista `public.user_progress` los calcula
siempre a partir de misiones y logros. El ranking debe consultar:

```ts
const { data } = await supabase
  .from('user_progress')
  .select('*')
  .order('points', { ascending: false })
  .order('xp_total', { ascending: false })
```

### 4.6 Realtime

El esquema agrega las tablas a `supabase_realtime`. En los contextos podés
suscribirte a cambios:

```ts
const channel = supabase
  .channel('verano-live')
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'missions' },
    () => refetchMissions(),
  )
  .on(
    'postgres_changes',
    { event: '*', schema: 'public', table: 'achievement_awards' },
    () => refetchAchievements(),
  )
  .subscribe()

return () => {
  supabase.removeChannel(channel)
}
```

---

## 5. Migrar los datos locales existentes

### 5.1 Exportar desde el navegador

Antes de limpiar el navegador, abrí la app local, entrá a DevTools > Console y
ejecutá:

```js
copy(JSON.stringify({
  missions: JSON.parse(localStorage.getItem('verano.missions.v1') || '[]'),
  achievements: JSON.parse(localStorage.getItem('verano.achievements.v1') || '[]'),
  archive: JSON.parse(localStorage.getItem('verano.archive.v1') || '[]')
}, null, 2))
```

Eso copia un JSON al portapapeles. Guardalo como `verano-export.json`.

### 5.2 Importar a Supabase

Primero tienen que existir los cuatro usuarios de Auth y sus filas en
`profiles`. Después, abrí `supabase/migrate-local-data.sql`, pegá el JSON
exportado dentro de `$json$...$json$` y ejecutalo en **SQL Editor**. El script
completo es este:

```sql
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
  image_url, created_by, created_at, updated_at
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
```

> La subida simulada actual no guarda los bytes del archivo, solo metadatos. Por
> eso la migración deja `storage_path` en `null`. Cuando implementes la subida
> real, los archivos nuevos ya se guardan en el bucket `archive`.

---

## 6. Deploy en Vercel

### 6.1 Subir el proyecto a GitHub

```bash
git init
git add .
git commit -m "verano. 2026"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/verano-2026.git
git push -u origin main
```

Si el repositorio incluye la carpeta padre `Proyecto predeterminado`, la app está
en la subcarpeta `verano`. En Vercel vas a configurar **Root Directory: `verano`**.

### 6.2 Importar en Vercel

1. Entrá a <https://vercel.com/new>.
2. Importá el repositorio.
3. Configurá:
   - **Framework Preset:** Vite
   - **Root Directory:** `verano` (o `.` si el repo arranca dentro de `verano`)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. En **Environment Variables** agregá:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy.

`vercel.json` ya incluye el rewrite a `index.html` para que rutas como
`/rankings` o `/perfil` no den 404 al recargar o entrar directo.

### 6.3 Dominio

En **Project > Settings > Domains** podés usar:

- `verano-2026.vercel.app` si está disponible.
- O un dominio propio, por ejemplo `verano-2026.com`.

Después actualizá en Supabase **Authentication > URL Configuration** con el
dominio final.

---

## 7. Deploy en Netlify

1. Entrá a <https://app.netlify.com/start>.
2. Importá el repositorio de GitHub.
3. Configurá:
   - **Base directory:** `verano` (o `.` si corresponde)
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. En **Site settings > Environment variables** agregá las dos variables de
   Supabase.
5. Deploy.

`netlify.toml` y `public/_redirects` ya configuran el fallback de React Router.

---

## 8. Checklist antes de compartir el link

- [ ] `npm run typecheck` pasa.
- [ ] `npm run build` pasa.
- [ ] El SQL `supabase/schema.sql` se ejecutó sin errores.
- [ ] Existen los 4 usuarios de Auth y los 4 perfiles.
- [ ] Gero tiene `role = 'admin'`.
- [ ] El bucket `archive` existe y es privado.
- [ ] Las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` están en Vercel/Netlify.
- [ ] La app carga en el dominio público.
- [ ] `/login` redirige a `/` si ya hay sesión.
- [ ] Una ruta protegida como `/rankings` redirige a `/login` sin sesión.
- [ ] Al recargar `/rankings` no aparece 404 (rewrite funcionando).
- [ ] Gero puede crear/editar/eliminar misiones y logros.
- [ ] Tomi/Nico/Mateo no ven los menús de administración.
- [ ] Completar una misión desde dos teléfonos actualiza el ranking.
- [ ] Una misión grupal completada por Gero queda completada para todos, pero los puntos van solo a Gero.
- [ ] Los archivos nuevos se suben al bucket `archive` y se pueden descargar.
- [ ] Las contraseñas demo ya no están hardcodeadas en el bundle de producción.

---

## 9. Seguridad y deuda técnica antes de producción

1. **Quitar las contraseñas demo** de `AuthContext`. Hoy están en el bundle del
   cliente como etapa local.
2. **No usar `service_role` en el frontend.** Solo en scripts de migración
   ejecutados en tu máquina.
3. **Mantener RLS activo.** El esquema ya lo activa; no lo desactives para
   “hacer que funcione”.
4. **Mover la evaluación automática de logros** a una RPC/Edge Function si querés
   que nadie pueda autoasignarse un logro desde la consola.
5. **Eliminar `cleanStart`** o dejar de ejecutarlo cuando la app ya use Supabase.
   No debe borrar datos locales de usuarios reales por accidente.
6. **Revisar Storage** antes de abrirlo: el bucket está privado y las URLs son
   firmadas. Si lo hacés público, cualquiera con el link puede ver los recuerdos.
7. **Backups:** activá los backups diarios del proyecto Supabase cuando esté en
   producción.
8. **Dependencias:** `npm audit` reporta 2 vulnerabilidades moderadas en
   `react-router` (open redirect y SSR hydration). Esta app no usa SSR y el
   redirect posterior al login está limitado a una lista de rutas internas.
   Planificá la actualización a React Router 7 en una rama aparte y volvé a
   correr la auditoría.

---

## 10. Problemas frecuentes

### La app carga pero no hay datos compartidos

Si `/rest/v1/profiles?select=*` devuelve `PGRST205` o `404`, el esquema no está
aplicado. Ejecutá `supabase/schema.sql` completo en el SQL Editor y recargá la
app. Publicar no sincroniza `localStorage` entre teléfonos.

### `/rankings` da 404 al recargar

Faltan los rewrites de Vercel/Netlify. Ya están en `vercel.json`, `netlify.toml`
y `public/_redirects`.

### “new row violates row-level security policy”

El usuario no es admin o la sesión no está activa. Verificá `profiles.role` y
que `auth.uid()` exista. Para misiones y logros, las escrituras son solo admin.

### No aparecen o no funcionan los botones de Logros

1. Confirmá que `supabase/schema.sql` se ejecutó sin errores.
2. Ejecutá `supabase/repair-achievements.sql`.
3. Verificá que Gero sea admin:

```sql
select slug, name, role from public.profiles order by slug;
-- gero | Gero | admin
```

Sin `role = 'admin'`, `AdminOnly` oculta “Añadir logro” y el menú de asignar,
editar y eliminar. Los logros automáticos se desbloquean al completar una misión
o al abrir `/logros`; los manuales se asignan desde ese menú.

### El login dice “Invalid login credentials”

Verificá:
- Que el email sea `slug@verano.local`.
- Que el usuario esté confirmado.
- Que la contraseña sea la de Supabase, no la de la etapa local.

### No se ven las actualizaciones entre teléfonos

Verificá que Realtime esté habilitado para las tablas y que la app esté
escuchando los canales. El SQL ya las agrega a `supabase_realtime`.

---

## Archivos creados para el despliegue

- `supabase/schema.sql`: tablas, RLS, vista de progreso, RPCs, Storage y Realtime.
- `supabase/repair-achievements.sql`: recupera perfiles, asegura Gero admin y repara Logros.
- `supabase/migrate-local-data.sql`: plantilla para importar el JSON de `localStorage`.
- `.env.example`: variables de entorno necesarias.
- `vercel.json`: fallback de rutas para Vercel.
- `netlify.toml`: build y fallback para Netlify.
- `public/_redirects`: fallback para deploy manual en Netlify.
