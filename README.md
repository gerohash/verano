# verano.

Aplicación web privada del **Summer Project 2026–2027**, la temporada de 85 días de Gero, Tomi, Nico y Mateo (15 de diciembre de 2026 → 8 de marzo de 2027).

La app corre con **Vite + React + TypeScript + Tailwind** y usa **Supabase** como fuente de verdad para autenticación, misiones, logros, archivo multimedia y rankings.

## Estado actual

- **Login real con Supabase Auth.** Cada integrante entra con su email y contraseña. Por defecto los emails son `gero@verano.local`, `tomi@verano.local`, `nico@verano.local` y `mateo@verano.local`; se pueden cambiar con `VITE_AUTH_EMAIL_GERO`, `VITE_AUTH_EMAIL_TOMI`, `VITE_AUTH_EMAIL_NICO` y `VITE_AUTH_EMAIL_MATEO`.
- **Gero es el único administrador.** Su perfil debe tener `public.profiles.role = 'admin'`. `AdminOnly` oculta los controles de edición en la interfaz y las políticas RLS/RPC los validan en Supabase.
- **Sin `localStorage` para los datos de la app.** Los datos existentes se pueden importar una vez con `supabase/migrate-local-data.sql`.
- **Puntos y XP se leen de `public.user_progress`.** Esa vista deriva el progreso de las misiones completadas y de los logros obtenidos; no se guardan totales manuales en `profiles`.

## Funcionalidades

### Misiones

- Pantalla `/misiones` para los cuatro integrantes, con filtros por categoría y estado.
- Gero puede crear, editar y eliminar misiones, incluyendo portada en Supabase Storage.
- Cada integrante tiene su propio estado: **Disponible → En proceso → Completada**.
- Las misiones se inician y completan con las RPC `start_mission` y `complete_mission`.
- **Excepción grupal:** si Gero completa una misión grupal, queda completada para todos, pero los puntos y la XP se acreditan solo a Gero.

### Logros

- Pantalla `/logros` con la colección personal y el catálogo de la temporada.
- Gero puede crear, editar y eliminar logros, y asignarlos manualmente desde el menú **⋮**.
- Los logros automáticos se evalúan al completar una misión y también al abrir `/logros`, para desbloquear los que ya cumplen su requisito.
- La asignación manual usa la RPC `award_achievement`; los desbloqueos automáticos insertan el premio del propio usuario.
- Al obtener un logro, sus puntos y su XP se reflejan en `user_progress`, en el perfil y en `/rankings` en tiempo real.

### Archivo

- Pantalla `/archivo` con filtros por categoría, orden y descarga.
- Todos los integrantes pueden subir fotos o videos reales al bucket privado `archive`.
- La app valida el tipo MIME, guarda la ruta en `archive_items` y genera URLs firmadas para visualizar y descargar.
- La descarga usa una URL firmada con `Content-Disposition` para bajar el archivo con su nombre original.

### Rankings y perfil

- `/rankings` con pestañas **Individual** y **Grupal**.
- `/perfil` muestra nivel, barra de XP, puntos y logros obtenidos.
- La escala de niveles es: Nivel 1 `0 XP` **Mono** · Nivel 2 `300 XP` **Aprendiz** · Nivel 3 `800 XP` **Culto** · Nivel 4 `1500 XP` **Genio!** · Nivel 5 `2500 XP` **Prime** · Nivel 6 `4000 XP` **Líder**.

## Arrancar

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

Comandos útiles:

```bash
npm run typecheck   # TypeScript sin emitir
npm run build       # build de producción
npm run preview     # servir el build
```

## Configurar Supabase

1. Copiá `.env.example` a `.env.local` y completá:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_publishable_o_anon_key
VITE_AUTH_EMAIL_DOMAIN=verano.local
```

2. En el **SQL Editor** de Supabase ejecutá completo:

```text
supabase/schema.sql
```

Si el proyecto ya estaba configurado antes de esta versión, ejecutá también
`supabase/step8-mission-proposals.sql`, luego
`supabase/step10-mission-assignments-duos.sql` y por último
`supabase/step13-mission-proposal-expiry.sql` para habilitar propuestas,
participantes asignados, misiones 2v2 y la resolución automática a las 24 horas
con desempate 1–100.

3. Si los cuatro usuarios de Auth ya existían antes del esquema, ejecutá también:

```text
supabase/repair-achievements.sql
```

Ese script recupera perfiles faltantes, asegura que Gero sea admin y repara RLS/RPC de Logros.

4. En **Authentication > Users** creá o confirmá los cuatro usuarios. Para cada uno, la metadata recomendada es:

```json
{ "slug": "gero", "name": "Gero", "role": "admin" }
```

Para Tomi, Nico y Mateo usá `"role": "member"`.

5. Desactivá **Allow new users to sign up** después de crear las cuentas.

6. Verificá los perfiles:

```sql
select slug, name, role
from public.profiles
order by slug;
-- gero | Gero | admin
```

La guía completa de despliegue, Storage, Realtime y problemas frecuentes está en [`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Estructura

```text
src/
  components/
    achievements/  insignias, tarjetas, menú y modales de logros
    archive/       tarjetas, metadatos visuales y modal del Archivo
    dashboard/     tarjetas del Inicio
    layout/        sidebar, topbar, cabecera de sección y layout general
    missions/      tarjetas, portada, menú y modales de misiones
    profile/       hero, vitrina, récords y mapa de calor
    rankings/      rankings individual, de duplas y grupal
    ui/            avatar, progress, status pill, modal base, etc.
  config/          navegación
  context/         Auth, misiones, logros, archivo y notificaciones
  data/            usuarios, misiones, logros, rankings, perfiles y archivo
  lib/             fechas, imágenes, Supabase, Storage y utilidades
  pages/           Login, Dashboard, Misiones, Rankings, Logros, Perfil y Archivo
supabase/
  schema.sql                  tablas, RLS, RPCs, Storage y Realtime
  repair-achievements.sql     reparación de perfiles y Logros
  migrate-local-data.sql      importación opcional de datos locales
```

## Datos y Realtime

- La vista `public.user_progress` calcula puntos y XP a partir de `mission_states` y `achievement_awards`.
- Los canales de Realtime son `verano-progress`, `verano-missions`, `verano-achievements` y `verano-archive`.
- El bucket `archive` es privado. Las rutas usan `${profileId}/archive/...`, `${profileId}/missions/...` y `${profileId}/achievements/...`.
- Las imágenes de logros y las portadas de misiones se suben a Storage; las URLs firmadas se generan al leer.

## Producción

- Esquema completo: [`supabase/schema.sql`](./supabase/schema.sql).
- Migración incremental de propuestas: [`supabase/step8-mission-proposals.sql`](./supabase/step8-mission-proposals.sql).
- Migración incremental de asignaciones y duplas: [`supabase/step10-mission-assignments-duos.sql`](./supabase/step10-mission-assignments-duos.sql).
- Resolución a las 24 h y desempate 1–100: [`supabase/step13-mission-proposal-expiry.sql`](./supabase/step13-mission-proposal-expiry.sql).
- Reparación de Logros: [`supabase/repair-achievements.sql`](./supabase/repair-achievements.sql).
- Migración opcional de datos locales: [`supabase/migrate-local-data.sql`](./supabase/migrate-local-data.sql).
- Guía de Supabase + Vercel/Netlify: [`DEPLOYMENT.md`](./DEPLOYMENT.md).
- Configuración de rutas SPA: `vercel.json`, `netlify.toml` y `public/_redirects`.
- Variables de entorno de ejemplo: `.env.example`.
