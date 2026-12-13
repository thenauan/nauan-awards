-- ===== Premiação configurável e acesso de administrador =====
-- Rode depois do 01, 02 e 03. Pode rodar quantas vezes quiser (não apaga nada).
--
-- O que este arquivo faz:
--  1. Guarda a premiação (nome, marca, ícone, categorias e regras) em settings.award, editável no painel
--     (Configurações → Premiação). Sem nada salvo, o site usa o padrão do Nauan Awards.
--  2. Os limites de cada voto passam a seguir as regras de cada categoria (quantas indicações, ranking...).
--  3. Acesso de administrador por código: quem entra com uma conta e digita o código vira administrador.
--     O código aparece no fim deste arquivo (na aba Results) e, depois, no painel (Configurações → Premiação).

-- ---------- 1. A premiação ----------
alter table settings add column if not exists award jsonb;
alter table settings add column if not exists theme jsonb;

create or replace function public_settings() returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'edition', edition, 'notices', notices, 'ceremony_info', ceremony_info,
    'ind_start', ind_start, 'ind_end', ind_end, 'win_start', win_start, 'win_end', win_end,
    'bolao_start', bolao_start, 'bolao_end', bolao_end, 'paused', paused, 'theme', theme, 'award', award, 'now', now())
  from settings where id = 1;
$$;
revoke all on function public_settings() from public;
grant execute on function public_settings() to anon, authenticated;

-- ---------- 2. Limites pelas regras de cada categoria ----------
-- Sem premiação salva, valem os limites de sempre (o padrão do Nauan Awards).
create or replace function cat_limit(p_phase text, p_category text) returns int
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a jsonb; c jsonb; fin int;
begin
  select award into a from settings where id = 1;
  if a is null or jsonb_typeof(a->'cats') <> 'array' or jsonb_array_length(a->'cats') = 0 then
    return case
      when p_phase = 'ind' and p_category = 'filme' then 10
      when p_phase = 'ind' and p_category in ('br','intl','anim','doc','ator','atriz','atorc','atrizc','direcao','roteiro','cancao') then 5
      when p_phase = 'win' and p_category = 'filme' then 10
      when p_phase in ('win','bolao') and p_category in ('filme','br','intl','anim','doc','ator','atriz','atorc','atrizc','direcao','rorig','radap','cancao') then 1
      else 0 end;
  end if;
  select e.v into c from jsonb_array_elements(a->'cats') as e(v) where e.v->>'k' = p_category limit 1;
  if c is null or not coalesce(c->'fases', '[]'::jsonb) ? p_phase then return 0; end if;
  fin := least(greatest(coalesce((c->>'fin')::int, 5), 1), 20);
  if p_phase = 'ind' then return least(greatest(coalesce((c->>'max')::int, 5), 1), 20); end if;
  if p_phase = 'win' and c->>'voto' in ('ranking', 'pontos') then return fin; end if;
  return 1;
end;
$$;
revoke all on function cat_limit(text,text) from public, anon, authenticated;

-- rankings com mais de 10 finalistas
alter table votes drop constraint if exists votes_position_check;
alter table votes add constraint votes_position_check check (position between 1 and 20);

-- ---------- 3. Acesso de administrador por código ----------
-- O código fica num lugar que o site não alcança. Formato: XXXX-XXXX (letras e números, sem os parecidos).
create or replace function private.make_code() returns text
language sql volatile set search_path = pg_temp as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1), '') filter (where i < 4)
      || '-' || string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1), '') filter (where i >= 4)
    from (select extensions.gen_random_bytes(8) b) r, generate_series(0, 7) i;
$$;
insert into private.secrets values ('admin_code', private.make_code()) on conflict do nothing;

-- tentativas erradas (5 erros bloqueiam por 10 minutos)
create table if not exists private.admin_tries (user_id uuid primary key, failed int not null default 0, locked_until timestamptz);

-- quem está logado e digita o código certo vira administrador
create or replace function claim_admin(p_code text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare t private.admin_tries%rowtype; code text;
begin
  if auth.uid() is null then return json_build_object('error', 'sem_login'); end if;
  if is_admin() then return json_build_object('ok', true); end if;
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

-- o painel mostra o código atual (para passar a outra pessoa) e pode trocar por um novo
create or replace function admin_code() returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  return (select value from private.secrets where name = 'admin_code');
end;
$$;
create or replace function new_admin_code() returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := private.make_code();
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  update private.secrets set value = c where name = 'admin_code';
  return c;
end;
$$;
-- os administradores (e-mail) e tirar um deles (nunca o último)
create or replace function list_admins() returns json
language plpgsql stable security definer set search_path = public, auth, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  return coalesce((select json_agg(json_build_object('id', a.user_id, 'email', u.email, 'me', a.user_id = auth.uid()) order by u.email)
    from admins a join auth.users u on u.id = a.user_id), '[]'::json);
end;
$$;
create or replace function remove_admin(p_id uuid) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  if (select count(*) from admins) <= 1 then raise exception 'ultimo_admin'; end if;
  delete from admins where user_id = p_id;
  return json_build_object('ok', true);
end;
$$;
revoke all on function private.make_code() from public, anon, authenticated;
revoke all on function claim_admin(text), admin_code(), new_admin_code(), list_admins(), remove_admin(uuid) from public, anon;
grant execute on function claim_admin(text), admin_code(), new_admin_code(), list_admins(), remove_admin(uuid) to authenticated;

-- ---------- O código para o primeiro acesso ----------
-- Copie da aba Results: no painel, entre (ou crie a conta) e digite este código quando ele pedir.
select value as "Código de administrador (primeiro acesso)" from private.secrets where name = 'admin_code';
