-- ============================================================
-- Paso 13 · Resolución automática de propuestas a las 24 horas
-- - Antes de las 24 h: se resuelve cuando ya votaron los 4.
-- - A las 24 h: gana quien tenga más votos, aunque no hayan votado los 4.
-- - Empate con votos: desempate 1-100 (1-50 SÍ, 51-100 NO).
-- Migración idempotente: se puede ejecutar más de una vez.
-- ============================================================

-- 1. Aprobar una propuesta.
create or replace function public.approve_mission_proposal(p_proposal_id uuid)
returns public.missions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_proposal.created_at > now() - interval '24 hours' then
    if (v_yes + v_no) < 4 then
      raise exception 'La propuesta todavía está abierta';
    end if;
  end if;

  if v_yes <= v_no then
    raise exception 'La propuesta no tiene más votos SÍ que NO';
  end if;

  return public._create_mission_from_proposal(p_proposal_id);
end;
$$;

-- 2. Rechazar una propuesta.
create or replace function public.reject_mission_proposal(p_proposal_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_proposal.created_at > now() - interval '24 hours' then
    if (v_yes + v_no) < 4 then
      raise exception 'La propuesta todavía está abierta';
    end if;
  end if;

  if v_no <= v_yes then
    raise exception 'La propuesta no tiene más votos NO que SÍ';
  end if;

  delete from public.mission_proposals where id = p_proposal_id;

  return true;
end;
$$;

-- 3. Desempate 1-100.
--    Habilitado con cualquier empate con votos a las 24 h, o con 2-2 antes.
--    1-50 => gana SÍ. 51-100 => gana NO.
create or replace function public.tiebreak_mission_proposal(
  p_proposal_id uuid,
  p_number integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_yes integer;
  v_no integer;
  v_proposal public.mission_proposals%rowtype;
  v_mission public.missions%rowtype;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if p_number < 1 or p_number > 100 then
    raise exception 'El número debe estar entre 1 y 100';
  end if;

  select * into v_proposal
  from public.mission_proposals
  where id = p_proposal_id
  for update;

  if not found then
    raise exception 'Propuesta no encontrada';
  end if;

  select
    (count(*) filter (where value = 'yes'))::integer,
    (count(*) filter (where value = 'no'))::integer
  into v_yes, v_no
  from jsonb_each_text(v_proposal.votes);

  if v_yes = 0 or v_yes <> v_no then
    raise exception 'La propuesta no está empatada';
  end if;

  if v_proposal.created_at > now() - interval '24 hours'
     and (v_yes + v_no) < 4 then
    raise exception 'La propuesta todavía está abierta';
  end if;

  if p_number <= 50 then
    v_mission := public._create_mission_from_proposal(p_proposal_id);

    return jsonb_build_object(
      'outcome', 'yes',
      'number', p_number,
      'mission_id', v_mission.id
    );
  end if;

  delete from public.mission_proposals where id = p_proposal_id;

  return jsonb_build_object(
    'outcome', 'no',
    'number', p_number,
    'mission_id', null
  );
end;
$$;

-- 4. Alias v2 para que la app no use una versión vieja del desempate
--    (la versión anterior tenía el sentido 1-50 NO / 51-100 SÍ).
create or replace function public.tiebreak_mission_proposal_v2(
  p_proposal_id uuid,
  p_number integer
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select public.tiebreak_mission_proposal(p_proposal_id, p_number);
$$;

-- 5. Permisos de las RPC.
revoke all on function public.approve_mission_proposal(uuid) from public;
revoke all on function public.reject_mission_proposal(uuid) from public;
revoke all on function public.tiebreak_mission_proposal(uuid, integer) from public;
revoke all on function public.tiebreak_mission_proposal_v2(uuid, integer) from public;

grant execute on function public.approve_mission_proposal(uuid) to authenticated;
grant execute on function public.reject_mission_proposal(uuid) to authenticated;
grant execute on function public.tiebreak_mission_proposal(uuid, integer) to authenticated;
grant execute on function public.tiebreak_mission_proposal_v2(uuid, integer) to authenticated;

-- 6. Refrescar el cache de PostgREST.
notify pgrst, 'reload schema';
