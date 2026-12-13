-- ===== PIN escolhido pela pessoa, que ninguém mais vê =====
-- Rode depois do 01 ao 04. Pode rodar quantas vezes quiser.
--
-- Como fica:
--  · No cadastro, a pessoa escolhe o próprio PIN de 5 dígitos.
--  · O banco guarda só o hash do PIN. Nem o admin consegue ver o PIN: as cópias cifradas antigas são apagadas.
--  · Esqueceu o PIN? Dois caminhos, os dois de graça:
--      1. Código por e-mail: o próprio Supabase manda um código para o e-mail da pessoa
--         (o login por e-mail do Supabase, no plano grátis). Com o código, ela cria um PIN novo.
--      2. O admin aperta "Liberar novo PIN" (Participantes → Votantes). Nas próximas 24 horas,
--         quem entrar com aquele e-mail cria um PIN novo.
--  · Os votos continuam: só o PIN muda.

alter table registrations add column if not exists reset_until timestamptz;
alter table registrations add column if not exists pin_resets int not null default 0;

-- apaga as cópias cifradas: daqui para frente, só o hash
update registrations set pin_enc = null where pin_enc is not null;
drop function if exists admin_pins();
drop function if exists recover_pin(text,text,text);

-- PIN aceito: 5 dígitos, sem ser todos iguais nem sequência (11111, 12345, 54321)
create or replace function private.pin_ok(p text) returns boolean
language sql immutable set search_path = pg_temp as $$
  select coalesce(p, '') ~ '^\d{5}$' and p !~ '^(\d)\1{4}$' and p not in ('01234','12345','23456','34567','45678','56789','98765','87654','76543','65432','54321','43210');
$$;
revoke all on function private.pin_ok(text) from public, anon, authenticated;

-- o e-mail mostra também se o admin liberou um PIN novo
create or replace function check_email(p_phase text, p_email text) returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select json_build_object('registered', true,
       'name', split_part(g.full_name,' ',1) || ' ' || upper(left(reverse(split_part(reverse(g.full_name),' ',1)),1)) || '.',
       'reset', coalesce(g.reset_until > now(), false))
       from registrations g join voters v on v.id = g.voter_id
      where v.email = lower(trim(p_email)) and g.phase = p_phase),
    json_build_object('registered', false));
$$;

-- cadastro com o PIN escolhido
drop function if exists register_voter(text,text,text);
create or replace function register_voter(p_phase text, p_email text, p_name text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; nm text := regexp_replace(trim(p_name), '\s+', ' ', 'g');
begin
  if not phase_open(p_phase) then raise exception 'fase_fechada'; end if;
  if position(' ' in nm) = 0 or length(nm) > 120 then raise exception 'nome_invalido'; end if;
  if lower(trim(p_email)) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p_email) > 200 then raise exception 'email_invalido'; end if;
  if not private.pin_ok(p_pin) then raise exception 'pin_fraco'; end if;
  insert into voters(email) values (lower(trim(p_email))) on conflict (email) do nothing;
  select id into vid from voters where email = lower(trim(p_email));
  if exists (select 1 from registrations where voter_id = vid and phase = p_phase) then raise exception 'ja_cadastrado'; end if;
  insert into registrations(voter_id, phase, full_name, pin_hash, last_access, access_count)
  values (vid, p_phase, nm, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), now(), 1);
  return json_build_object('ok', true);
end;
$$;

-- PIN novo: vale quando o admin liberou (24 h) ou quando a pessoa confirmou o e-mail com o código
-- (aí ela está logada no Supabase com aquele mesmo e-mail).
create or replace function set_new_pin(p_phase text, p_email text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare r registrations%rowtype; em text := lower(trim(p_email)); via text;
begin
  select g.* into r from registrations g join voters v on v.id = g.voter_id where v.email = em and g.phase = p_phase;
  if not found then return json_build_object('error', 'nao_cadastrado'); end if;
  if lower(coalesce(auth.jwt()->>'email', '')) = em then via := 'email';
  elsif r.reset_until is not null and r.reset_until > now() then via := 'admin';
  else return json_build_object('error', 'sem_liberacao'); end if;
  if not private.pin_ok(p_pin) then return json_build_object('error', 'pin_fraco'); end if;
  update registrations set pin_hash = extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), reset_until = null,
    failed = 0, locked_until = null, pin_resets = pin_resets + 1 where id = r.id;
  insert into vote_history(voter_id, phase, category, new_value, actor)
    values (r.voter_id, p_phase, null, jsonb_build_object('evento', 'pin_novo', 'via', via), 'votante');
  return json_build_object('ok', true);
end;
$$;

-- admin: libera um PIN novo para um cadastro (sem ver o PIN, nem o antigo nem o novo)
create or replace function allow_new_pin(p_reg uuid) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare r registrations%rowtype;
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  update registrations set reset_until = now() + interval '24 hours' where id = p_reg returning * into r;
  if not found then raise exception 'nao_cadastrado'; end if;
  insert into vote_history(voter_id, phase, category, new_value, actor)
    values (r.voter_id, r.phase, null, '{"evento":"pin_liberado"}', 'admin');
  return json_build_object('ok', true, 'until', r.reset_until);
end;
$$;

revoke all on function check_email(text,text), register_voter(text,text,text,text), set_new_pin(text,text,text), allow_new_pin(uuid) from public;
grant execute on function check_email(text,text), register_voter(text,text,text,text), set_new_pin(text,text,text) to anon, authenticated;
grant execute on function allow_new_pin(uuid) to authenticated;
-- o admin vê até quando vale a liberação (as colunas do PIN continuam fora do alcance)
grant select (reset_until, pin_resets) on registrations to authenticated;

-- ===== Primeiro administrador sem código =====
-- A primeira conta que entrar no painel vira administradora sozinha, enquanto não existe nenhum admin.
-- Depois disso, as próximas pessoas precisam do código (Configurações → Premiação → Administradores).
create or replace function claim_admin(p_code text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare t private.admin_tries%rowtype; code text;
begin
  if auth.uid() is null then return json_build_object('error', 'sem_login'); end if;
  if is_admin() then return json_build_object('ok', true); end if;
  -- ninguém é admin ainda: esta conta vira a primeira (a trava evita duas contas ao mesmo tempo)
  perform pg_advisory_xact_lock(hashtext('primeiro_admin'));
  if not exists (select 1 from admins) then
    insert into admins(user_id) values (auth.uid()) on conflict do nothing;
    return json_build_object('ok', true, 'primeiro', true);
  end if;
  if coalesce(p_code, '') = '' then return json_build_object('error', 'codigo_incorreto'); end if;
  select * into t from private.admin_tries where user_id = auth.uid();
  if t.locked_until is not null and t.locked_until > now() then return json_build_object('error', 'bloqueado'); end if;
  select value into code from private.secrets where name = 'admin_code';
  if upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) is distinct from replace(code, '-', '') then
    insert into private.admin_tries(user_id, failed, locked_until) values (auth.uid(), 1, null)
      on conflict (user_id) do update set failed = private.admin_tries.failed + 1,
        locked_until = case when private.admin_tries.failed + 1 >= 5 then now() + interval '10 minutes' else null end;
    return json_build_object('error', 'codigo_incorreto');
  end if;
  delete from private.admin_tries where user_id = auth.uid();
  insert into admins(user_id) values (auth.uid()) on conflict do nothing;
  return json_build_object('ok', true);
end;
$$;
revoke all on function claim_admin(text) from public, anon;
grant execute on function claim_admin(text) to authenticated;
