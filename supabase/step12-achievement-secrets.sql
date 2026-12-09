-- Logros ocultos / secretos
-- Agrega la bandera que permite mostrar un logro como misterioso hasta que
-- cada integrante lo desbloquee. Es segura para ejecutar más de una vez.

alter table public.achievements
  add column if not exists is_secret boolean not null default false;

comment on column public.achievements.is_secret is
  'Si es true, los participantes no ven el nombre, la descripción ni el icono hasta desbloquearlo.';

notify pgrst, 'reload schema';
