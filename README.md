# verano.

Aplicación web privada del **Summer Project 2026–2027**, la temporada de 85 días de Gero, Tomi, Nico y Mateo (15 de diciembre de 2026 → 8 de marzo de 2027).

## Paso 1 · Base de la temporada

- Login con selector de los 4 perfiles y contraseñas temporales individuales:
  - **Gero:** `gero123`
  - **Tomi:** `tomi123`
  - **Nico:** `nico123`
  - **Mateo:** `mateo123`
- Layout general con sidebar fija, navegación y widget de días restantes.
- Dashboard de Inicio replicando la identidad visual del proyecto, con banner `banner-mono.jpg` y la frase en cursiva.
- Roles preparados: **Gero es el único administrador** (`role: 'admin'`).
- Datos centralizados en `src/data` y cliente de Supabase preparado.

## Paso 2 · Misiones y panel de administrador

- Pantalla `/misiones` para los cuatro usuarios, con portada, categoría, tipo, estado, alcance individual/grupal, descripción, progreso y recompensas.
- Filtros por **Todo, Cultura, Deportes, Dinero, Aventuras y Grupales**, con contadores dinámicos por estado.
- CRUD reservado a Gero mediante `AdminOnly`:
  - Botón **Añadir misión** y modal con tipo, categoría, switch de misión grupal, nombre, descripción, puntos, XP y portada.
  - Menú **⋮** en cada tarjeta para editar o eliminar, con confirmación antes de borrar.
- Portada simulada: la imagen se recorta al centro y se convierte a **800×450 px** antes de guardarse. El texto “Recomendado: 800x450px” está visible en el modal.
- Las misiones se guardan en `localStorage` bajo `verano.missions.v1`, así que los cambios sobreviven a recargas. Para vaciar la colección, ejecutá `localStorage.removeItem('verano.missions.v1')` y recargá.
- La temporada arranca **sin misiones**: Gero crea las suyas desde el panel.
- El estado es **independiente por usuario**. Cada misión guarda `userStates` y cada integrante ve su propio **Disponible / En proceso / Completada**.
- **Excepción grupal:** si una misión con `isGroup` la completa Gero (admin), queda completada para todos. Si la completa un miembro, solo cuenta para ese miembro.
- La misión activa del dashboard sale del estado del usuario logueado.

> Las restricciones de administrador son de interfaz por ahora. La seguridad real (RLS) llega con Supabase.

## Paso 3 · Rankings, Logros y Perfil

- **`/rankings`** con pestañas **Individual** y **Grupal**.
  - Individual: los cuatro integrantes ordenados por puntos y luego por XP, con posición, avatar, nivel, XP total y puntos totales. La fila de la sesión activa se resalta con `#1e293b`.
  - Grupal: tarjetas de estadísticas colectivas, puntos sumados de todos los integrantes y barra de progreso general de la temporada.
- **`/logros`** con contador global y colección personal de insignias hexagonales.
  - La colección arranca **vacía**: Gero crea los logros de la temporada.
  - Los logros conseguidos se muestran con su color y brillo; los pendientes, en gris, con candado.
  - Solo Gero ve el botón dorado **Añadir logro** y el menú **⋮** para asignar, editar o eliminar.
  - El modal de creación permite nombre, descripción, recompensa en XP y puntos, tipo (Normal / Oro / Secreto), color de brillo, icono/imagen y el selector **“Se desbloquea cuando…”**.
  - Criterios automáticos disponibles: primera misión, primera misión grupal, 5/10/25 misiones, 100/250/500 puntos y niveles 2 a 6. El criterio **Manual** queda para que Gero lo asigne desde el panel.
  - **Asignar logro:** Gero elige un integrante y el logro queda conseguido en su perfil. Sus puntos y XP se suman al destinatario mediante el cálculo derivado y se dispara la notificación **¡LOGRO CONSEGUIDO!** con el nombre del integrante y la recompensa.
  - Los logros automáticos se evalúan al completar una misión, quedan registrados en `earnedBy` del usuario que cumple el requisito y también disparan el toast.
  - Las insignias se guardan en `localStorage` bajo `verano.achievements.v1`. Para vaciar la colección, ejecutá `localStorage.removeItem('verano.achievements.v1')` y recargá.
- **`/perfil`** con avatar grande, nivel, barra de XP, puntos y logros obtenidos.
  - Todos arrancan en **nivel 1 · Mono · 0 XP y 0 puntos**. La vitrina, los récords y el mapa de calor muestran el estado vacío hasta que haya actividad.
  - El mapa de calor sigue la actividad de los **85 días** de la temporada; el seed `0` representa un perfil limpio.

## Paso 4 · Archivo multimedia

- **`/archivo`** es el banco de recuerdos compartido: fotos y videos para revivir la temporada y armar el documental.
- Todos los integrantes pueden subir material con el botón dorado **+ Subir Archivo**.
- La galería tiene filtros por **Todas, Aventuras, Deportes, Cocina, Joda, Viaje y Otro**, y orden por **Más recientes primero / Más antiguos primero**.
- Cada tarjeta muestra el nombre personalizado, la categoría, el tipo (**Foto** o **Video**), la fecha de subida, el autor y un botón de descarga.
- El modal de subida incluye:
  - Selector de archivo simulado (arrastrar o elegir).
  - Radios para **Video** o **Foto**.
  - Nombre libre para mostrar en la galería.
  - Selector de categoría.
- El archivo arranca **vacío**, listo para el primer recuerdo. Los aportes al Archivo del perfil y el contador del ranking grupal se actualizan con la misma fuente.
- Los metadatos se guardan en `localStorage` bajo `verano.archive.v1`. Para vaciar el archivo, ejecutá `localStorage.removeItem('verano.archive.v1')` y recargá.
- La subida y la descarga son simuladas por ahora: se guardan los metadatos, no el contenido del archivo. El archivo real se sumará con el storage de Supabase.

## Paso 5 · Flujo de misiones y recompensas

- Una misión **Disponible** muestra el botón **Empezarla**.
- Al tocarlo se abre el modal **¿Quieres empezar esta aventura?** con las acciones **Sí** y **En otro momento**.
- Al confirmar, la misión pasa a **En proceso** y el botón cambia a **Finalizar misión**.
- Al finalizar:
  - Se dispara un estallido de partículas doradas y un anillo de celebración hechos con CSS/Tailwind.
  - La tarjeta queda marcada como **Completada** con la fecha para ese usuario.
  - Los puntos y la XP se acreditan **solo al usuario que completa la misión** y se ven al instante en la barra superior, en `/perfil` y en `/rankings`.
  - Aparece el toast global **¡MISIÓN COMPLETADA!** con el nombre, los puntos y la XP obtenidos.
- **Cálculo dinámico del progreso:** los puntos y la XP de cada integrante se derivan siempre de las fuentes de verdad, no de un acumulador manual:
  - `Puntos totales = puntos de misiones completadas + puntos de logros obtenidos`.
  - `XP total = XP de misiones completadas + XP de logros obtenidos`.
  - Una misión grupal completada por Gero queda **Completada** para todos, pero sus puntos y XP se acreditan solo a Gero. Si otro integrante la había completado antes, conserva su propia recompensa.
  - El progreso se recalcula al completar, editar o eliminar una misión, y al asignar, editar o eliminar un logro.
- `verano.progress.v1` guarda `{ [userId]: { points, xpTotal } }` como **caché derivado para inspección local**; no se usa como fuente de verdad. La fuente de verdad son `verano.missions.v1` y `verano.achievements.v1`, y el caché se reconstruye automáticamente al cargar y ante cada cambio.
- **Escala de niveles:** Nivel 1 `0 XP` **Mono** · Nivel 2 `300 XP` **Aprendiz** · Nivel 3 `800 XP` **Culto** · Nivel 4 `1500 XP` **Genio!** · Nivel 5 `2500 XP` **Prime** · Nivel 6 `4000 XP` **Líder**. En el nivel máximo la barra queda al 100% y no hay siguiente nivel.
- Los logros usan el mismo sistema de toast: **¡LOGRO CONSEGUIDO!** con su icono, puntos y XP. Se pueden desbloquear automáticamente o asignar a mano desde el panel de Gero.
- Para reiniciar el avance de todos, eliminá las misiones y los logros (`verano.missions.v1` y `verano.achievements.v1`) y recargá; el caché de progreso se recalcula solo. Borrar únicamente `verano.progress.v1` no alcanza porque se vuelve a derivar de las misiones y logros.

## Estado inicial limpio

La primera carga de esta versión ejecuta dos migraciones únicas:

- `verano.cleanStart.v1`: elimina los datos demo anteriores de sesión, misiones, logros, archivo y progreso.
- `verano.individualMode.v1`: vuelve a limpiar sesión, misiones, logros y progreso para arrancar la competencia 100% individual con la nueva escala de niveles.

Después de esa limpieza, todo lo nuevo vuelve a persistir normalmente.

- Los cuatro perfiles: **nivel 1 · Mono · 0 XP · 0 puntos · 0 logros**.
- `/archivo`: **0 recuerdos**.
- `/logros`: catálogo vacío, **0 conseguidos**.
- `/misiones`: colección vacía, **0 completadas**.
- Dashboard y rankings: sin medallas, sin actividad y con progreso en 0.

## Arrancar

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

> Entrá como **Gero** con `gero123` para probar el panel de administrador, crear misiones y asignar logros. Las otras claves temporales son `tomi123`, `nico123` y `mateo123`.

## Banner

El hero y el fondo del login usan `public/banner-mono.jpg`. Como la imagen del chat no llega al proyecto como archivo, quedó un placeholder de textura gris: reemplazá ese archivo por la foto real del mono (mismo nombre) y toda la pantalla se actualiza sola.

## Avatares

Los cuatro perfiles ya buscan las fotos en la raíz de `public/`:

- `public/gero.jpg`
- `public/tomi.jpg`
- `public/nico.jpg`
- `public/mateo.jpg`

Hay placeholders JPG generados para cada integrante. Reemplazá esos archivos por las fotos reales manteniendo el mismo nombre y las mismas rutas (`avatarUrl` en `src/data/users.ts`); no hace falta tocar código. Si alguna imagen falta, el componente cae automáticamente a las iniciales.

## Temporada

`src/lib/season.ts` calcula estado y días con las fechas reales del proyecto. Mientras la temporada no arranca muestra “por comenzar” y 85 días; desde el 15/12 pasa a “en curso” y descuenta los días hasta el 8/3.

## Estructura

```
src/
  components/
    achievements/  insignias, tarjetas, menú y modales de logros
    archive/      tarjetas, metadatos visuales y modal del Archivo
    dashboard/     tarjetas del Inicio
    layout/        sidebar, topbar, cabecera de sección y layout general
    missions/      tarjetas, portada, menú y modales de misiones
    profile/       hero, vitrina, récords y mapa de calor
    rankings/      rankings individual y grupal
    ui/            avatar, progress, status pill, modal base, etc.
  config/          navegación
  context/         sesión, roles, misiones, logros, archivo y notificaciones
  data/            usuarios, misiones, logros, rankings, perfiles y archivo
  lib/             fechas, imágenes, cn, limpieza inicial y cliente Supabase
  pages/           Login, Dashboard, Misiones, Rankings, Logros, Perfil y Archivo
```

## Próximos pasos

1. **Supabase**: auth real, tablas `profiles`, `missions`, `mission_states`, `progress`, `achievements`, `archive` y storage para fotos/videos.
2. Migrar el progreso local por usuario y los rankings globales a las tablas de Supabase.
3. Reemplazar la subida simulada del Archivo por archivos reales en Supabase Storage.

La guía completa, el esquema SQL y los pasos de deploy están en
[`DEPLOYMENT.md`](./DEPLOYMENT.md).

## Supabase

Copiá `.env.example` a `.env.local` y completá:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Mientras estén vacías, la app sigue funcionando con los datos locales.

## Producción

- Esquema completo: [`supabase/schema.sql`](./supabase/schema.sql).
- Migración de datos locales: [`supabase/migrate-local-data.sql`](./supabase/migrate-local-data.sql).
- Guía de Supabase + Vercel/Netlify: [`DEPLOYMENT.md`](./DEPLOYMENT.md).
- Configuración de rutas SPA: `vercel.json`, `netlify.toml` y `public/_redirects`.
- Variables de entorno de ejemplo: `.env.example`.

> La app actual sigue siendo local. El deploy público comparte la interfaz, pero
> los datos recién se sincronizan entre teléfonos después de completar la capa
> Supabase descrita en `DEPLOYMENT.md`.
