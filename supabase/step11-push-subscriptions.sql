-- Web Push · suscripciones por dispositivo
-- La tabla ya existe en el proyecto remoto. Este archivo deja el esquema
-- reproducible y agrega las políticas mínimas para que el frontend pueda
-- guardar/actualizar la suscripción de cada celular.

create table if not exists public.push_subscriptions (
  user_name text not null,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists push_subscriptions_endpoint_key
  on public.push_subscriptions (endpoint);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_select_authenticated"
  on public.push_subscriptions;
create policy "push_subscriptions_select_authenticated"
  on public.push_subscriptions
  for select
  to authenticated
  using (true);

drop policy if exists "push_subscriptions_insert_authenticated"
  on public.push_subscriptions;
create policy "push_subscriptions_insert_authenticated"
  on public.push_subscriptions
  for insert
  to authenticated
  with check (true);

drop policy if exists "push_subscriptions_update_authenticated"
  on public.push_subscriptions;
create policy "push_subscriptions_update_authenticated"
  on public.push_subscriptions
  for update
  to authenticated
  using (true)
  with check (true);
