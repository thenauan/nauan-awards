-- ===== Primeiro administrador com código de instalação =====
-- Rode depois dos outros arquivos (01 a 06). Antes, a primeira conta que entrava no painel virava administradora
-- sozinha: se alguém achasse o site antes do dono, tomava o controle. Agora até a primeira conta precisa do
-- código de administrador, que só aparece aqui no SQL Editor (para quem tem acesso ao projeto do Supabase).
-- O código aparece no fim deste arquivo, como resultado. Para ver de novo depois:
--   select value as codigo_de_administrador from private.secrets where name = 'admin_code';
-- Depois de entrar, você pode criar um código novo no painel (Configurações → Administradores).

create or replace function claim_admin(p_code text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare t private.admin_tries%rowtype; code text;
begin
  if auth.uid() is null then return json_build_object('error', 'sem_login'); end if;
  if is_admin() then return json_build_object('ok', true); end if;
  if coalesce(p_code, '') = '' then return json_build_object('error', 'codigo_incorreto'); end if;
  select * into t from private.admin_tries where user_id = auth.uid();
  if t.locked_until is not null and t.locked_until > now() then return json_build_object('error', 'bloqueado'); end if;
  select value into code from private.secrets where name = 'admin_code';
  if code is null or upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) is distinct from replace(code, '-', '') then
    insert into private.admin_tries(user_id, failed, locked_until) values (auth.uid(), 1, null)
      on conflict (user_id) do update set failed = private.admin_tries.failed + 1,
        locked_until = case when private.admin_tries.failed + 1 >= 5 then now() + interval '10 minutes' else null end;
    return json_build_object('error', 'codigo_incorreto');
  end if;
  delete from private.admin_tries where user_id = auth.uid();
  insert into admins(user_id) values (auth.uid()) on conflict do nothing;
  return json_build_object('ok', true, 'primeiro', not exists (select 1 from admins where user_id <> auth.uid()));
end;
$$;
revoke all on function claim_admin(text) from public, anon;
grant execute on function claim_admin(text) to authenticated;

-- o código existe desde o 04_premiacao.sql; se por algum motivo faltar, cria um
insert into private.secrets values ('admin_code', private.make_code()) on conflict do nothing;

-- o seu código de administrador (anote; é com ele que você entra no painel pela primeira vez)
select value as codigo_de_administrador from private.secrets where name = 'admin_code';
