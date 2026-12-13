-- ============================================================
-- NAUAN AWARDS · banco de dados (Supabase / Postgres)
-- Rode inteiro no SQL Editor do Supabase. Pode ser rodado de novo: só cria o que falta e atualiza as funções.
-- (O antigo 00_pin_privado.sql não é mais necessário: o PIN agora é aleatório.)
--
-- Segurança:
-- · PIN aleatório de 5 dígitos, gerado no banco com gerador criptográfico.
-- · O PIN nunca fica em texto: guarda-se o hash (bcrypt, para conferir) e uma cópia cifrada (para o
--   "ver meu PIN de novo" e para o admin). A chave fica no esquema "private", que o site não alcança.
-- · 5 erros de PIN ou de nome bloqueiam por 10 minutos.
-- · O site (anon) não lê nenhuma tabela, só chama as funções abaixo; finalistas são públicos.
-- ============================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------- Esquema privado (fora da API do site) ----------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.secrets (name text primary key, value text not null);
insert into private.secrets values ('pin_key', encode(extensions.gen_random_bytes(32), 'hex')) on conflict do nothing;

-- ---------- Tabelas ----------

-- Configurações da edição (uma linha só)
create table if not exists settings (
  id            int primary key default 1 check (id = 1),
  edition       int  not null default 2027,
  notices       text not null default 'Participe de quantas categorias quiser: só Melhor Filme é obrigatória.',
  ceremony_info text not null default '[DATA E LOCAL DA FESTA]',
  ind_start     timestamptz,
  ind_end       timestamptz,
  win_start     timestamptz,
  win_end       timestamptz,
  bolao_start   timestamptz,
  bolao_end     timestamptz,
  paused        boolean not null default false,
  updated_at    timestamptz not null default now()
);
insert into settings (id) values (1) on conflict do nothing;

-- Contas de administrador (ligadas ao Supabase Auth)
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Pessoas (identificadas pelo e-mail)
create table if not exists voters (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  created_at timestamptz not null default now()
);

-- Cadastro por fase (nome digitado e PIN daquela fase)
create table if not exists registrations (
  id            uuid primary key default gen_random_uuid(),
  voter_id      uuid not null references voters(id) on delete cascade,
  phase         text not null check (phase in ('ind','win','bolao')),
  full_name     text not null,
  pin_hash      text,
  pin_enc       bytea,
  created_at    timestamptz not null default now(),
  last_access   timestamptz,
  access_count  int not null default 0,
  failed        int not null default 0,
  locked_until  timestamptz,
  recover_failed int not null default 0,
  recover_locked_until timestamptz,
  pin_reshown   int not null default 0,
  status        text not null default 'valid' check (status in ('valid','invalid','merged')),
  merged_into   uuid references voters(id),
  unique (voter_id, phase)
);
-- Bancos antigos: cria as colunas novas, cifra os PINs que estavam em texto e apaga a coluna antiga
alter table registrations add column if not exists pin_hash text;
alter table registrations add column if not exists pin_enc bytea;
alter table registrations add column if not exists recover_failed int not null default 0;
alter table registrations add column if not exists recover_locked_until timestamptz;
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'registrations' and column_name = 'pin') then
    update registrations set
      pin_hash = extensions.crypt(pin, extensions.gen_salt('bf', 8)),
      pin_enc  = extensions.pgp_sym_encrypt(pin, (select value from private.secrets where name = 'pin_key'))
     where pin is not null and pin_hash is null;
    alter table registrations drop column pin;
  end if;
end $$;
drop function if exists private_make_pin(text);

-- Votos: uma linha por escolha (posição 1 = favorito)
create table if not exists votes (
  id         uuid primary key default gen_random_uuid(),
  voter_id   uuid not null references voters(id) on delete cascade,
  phase      text not null check (phase in ('ind','win','bolao')),
  category   text not null,
  position   int  not null check (position between 1 and 10),
  value      text not null check (length(value) between 1 and 200),
  status     text not null default 'valid' check (status in ('valid','invalid','merged')),
  reason     text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (voter_id, phase, category, position)
);
create index if not exists votes_phase_cat on votes(phase, category);

-- Histórico de alterações (nunca é editado)
create table if not exists vote_history (
  id        bigserial primary key,
  voter_id  uuid references voters(id) on delete cascade,
  phase     text,
  category  text,
  old_value jsonb,
  new_value jsonb,
  actor     text not null default 'votante',
  at        timestamptz not null default now()
);

-- Finalistas publicados pelo admin (fases de vencedores e bolão)
create table if not exists finalists (
  category text not null,
  value    text not null,
  position int  not null,
  primary key (category, value)
);

-- Edições manuais de entradas não reconhecidas (mesclar texto livre com o banco)
create table if not exists merges (
  category text not null,
  from_value text not null,
  to_value text,             -- null = invalidar
  primary key (category, from_value)
);

-- ---------- Permissões: o site (anon) só chama funções; o admin usa as tabelas pelo RLS ----------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select on finalists to anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

alter table settings      enable row level security;
alter table admins        enable row level security;
alter table voters        enable row level security;
alter table registrations enable row level security;
alter table votes         enable row level security;
alter table vote_history  enable row level security;
alter table finalists     enable row level security;
alter table merges        enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;
revoke all on function is_admin() from public, anon;
grant execute on function is_admin() to authenticated;

-- Só o admin lê e altera dados pessoais e votos
drop policy if exists adm_all_voters on voters;
create policy adm_all_voters on voters        for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_regs on registrations;
create policy adm_all_regs on registrations for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_votes on votes;
create policy adm_all_votes on votes         for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_read_hist on vote_history;
create policy adm_read_hist on vote_history  for select to authenticated using (is_admin());
drop policy if exists adm_ins_hist on vote_history;
create policy adm_ins_hist on vote_history  for insert to authenticated with check (is_admin());
drop policy if exists adm_all_settings on settings;
create policy adm_all_settings on settings      for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_final on finalists;
create policy adm_all_final on finalists     for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_merges on merges;
create policy adm_all_merges on merges        for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_self on admins;
create policy adm_self on admins        for select to authenticated using (user_id = auth.uid());
-- Finalistas são públicos (aparecem na votação dos vencedores)
drop policy if exists pub_read_final on finalists;
create policy pub_read_final on finalists     for select using (true);
-- As colunas do PIN (hash e cópia cifrada) não saem nem para o admin pela tabela; ele vê os PINs pela função admin_pins
revoke select on registrations from authenticated;
grant select (id, voter_id, phase, full_name, created_at, last_access, access_count, failed, locked_until,
  recover_failed, recover_locked_until, pin_reshown, status, merged_into) on registrations to authenticated;

-- ---------- Funções auxiliares (não ficam abertas para o site) ----------

create or replace function norm_txt(t text) returns text
language sql immutable set search_path = public, extensions, pg_temp as $$
  select regexp_replace(lower(extensions.unaccent(coalesce(t,''))), '\s+', ' ', 'g');
$$;

create or replace function phase_open(p_phase text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(not s.paused and case p_phase
    when 'ind'   then now() between s.ind_start   and s.ind_end
    when 'win'   then now() between s.win_start   and s.win_end
    when 'bolao' then now() between s.bolao_start and s.bolao_end
    else false end, false)
  from settings s where s.id = 1;
$$;

-- Limites por fase e categoria
create or replace function cat_limit(p_phase text, p_category text) returns int
language sql immutable set search_path = public, pg_temp as $$
  select case
    when p_phase = 'ind' and p_category = 'filme' then 10
    when p_phase = 'ind' and p_category in ('br','intl','anim','doc','ator','atriz','atorc','atrizc','direcao','roteiro','cancao') then 5
    when p_phase = 'win' and p_category = 'filme' then 10
    when p_phase in ('win','bolao') and p_category in ('filme','br','intl','anim','doc','ator','atriz','atorc','atrizc','direcao','rorig','radap','cancao') then 1
    else 0 end;
$$;

-- PIN aleatório de 5 dígitos (gerador criptográfico) e a chave que cifra a cópia guardada
create or replace function private.new_pin() returns text
language sql volatile set search_path = pg_temp as $$
  select lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 100000)::text, 5, '0');
$$;
create or replace function private.pin_key() returns text
language sql stable security definer set search_path = pg_temp as $$
  select value from private.secrets where name = 'pin_key';
$$;
revoke all on all functions in schema private from public, anon, authenticated;

revoke all on function norm_txt(text), phase_open(text), cat_limit(text,text) from public, anon, authenticated;

-- Verifica e-mail + PIN; devolve {"id": voter_id} ou {"error": código} (com bloqueio após 5 erros).
-- Não usa "raise" no PIN errado: a exceção desfaria a contagem de tentativas e o bloqueio nunca aconteceria.
drop function if exists verify_voter(text,text,text);
create or replace function verify_voter(p_phase text, p_email text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare r registrations%rowtype;
begin
  select g.* into r from registrations g join voters v on v.id = g.voter_id
   where v.email = lower(trim(p_email)) and g.phase = p_phase;
  if not found then return json_build_object('error', 'nao_cadastrado'); end if;
  if r.locked_until is not null and r.locked_until > now() then return json_build_object('error', 'bloqueado'); end if;
  if r.pin_hash is null or r.pin_hash is distinct from extensions.crypt(coalesce(p_pin, ''), r.pin_hash) then
    update registrations set failed = failed + 1,
      locked_until = case when failed + 1 >= 5 then now() + interval '10 minutes' else null end
     where id = r.id;
    return json_build_object('error', 'pin_incorreto');
  end if;
  update registrations set failed = 0, locked_until = null, last_access = now(), access_count = access_count + 1 where id = r.id;
  return json_build_object('id', r.voter_id);
end;
$$;
revoke all on function verify_voter(text,text,text) from public, anon, authenticated;

-- ---------- Funções públicas (chamadas pelo site) ----------

create or replace function public_settings() returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'edition', edition, 'notices', notices, 'ceremony_info', ceremony_info,
    'ind_start', ind_start, 'ind_end', ind_end, 'win_start', win_start, 'win_end', win_end,
    'bolao_start', bolao_start, 'bolao_end', bolao_end, 'paused', paused, 'now', now())
  from settings where id = 1;
$$;

create or replace function check_email(p_phase text, p_email text) returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select json_build_object('registered', true,
       'name', split_part(g.full_name,' ',1) || ' ' || upper(left(reverse(split_part(reverse(g.full_name),' ',1)),1)) || '.')
       from registrations g join voters v on v.id = g.voter_id
      where v.email = lower(trim(p_email)) and g.phase = p_phase),
    json_build_object('registered', false));
$$;

create or replace function register_voter(p_phase text, p_email text, p_name text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; nm text := regexp_replace(trim(p_name), '\s+', ' ', 'g'); pin text;
begin
  if not phase_open(p_phase) then raise exception 'fase_fechada'; end if;
  if position(' ' in nm) = 0 or length(nm) > 120 then raise exception 'nome_invalido'; end if;
  if lower(trim(p_email)) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p_email) > 200 then raise exception 'email_invalido'; end if;
  insert into voters(email) values (lower(trim(p_email))) on conflict (email) do nothing;
  select id into vid from voters where email = lower(trim(p_email));
  if exists (select 1 from registrations where voter_id = vid and phase = p_phase) then raise exception 'ja_cadastrado'; end if;
  pin := private.new_pin();
  insert into registrations(voter_id, phase, full_name, pin_hash, pin_enc, last_access, access_count)
  values (vid, p_phase, nm, extensions.crypt(pin, extensions.gen_salt('bf', 8)), extensions.pgp_sym_encrypt(pin, private.pin_key()), now(), 1);
  return pin;
end;
$$;

-- "Ver meu PIN de novo": nome igual ao do cadastro. 5 erros bloqueiam por 10 minutos.
drop function if exists recover_pin(text,text,text);
create or replace function recover_pin(p_phase text, p_email text, p_name text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare r registrations%rowtype;
begin
  select g.* into r from registrations g join voters v on v.id = g.voter_id
   where v.email = lower(trim(p_email)) and g.phase = p_phase;
  if not found then return json_build_object('error', 'dados_nao_conferem'); end if;
  if r.recover_locked_until is not null and r.recover_locked_until > now() then return json_build_object('error', 'bloqueado'); end if;
  if norm_txt(r.full_name) <> norm_txt(p_name) then
    update registrations set recover_failed = recover_failed + 1,
      recover_locked_until = case when recover_failed + 1 >= 5 then now() + interval '10 minutes' else null end
     where id = r.id;
    return json_build_object('error', 'dados_nao_conferem');
  end if;
  update registrations set recover_failed = 0, recover_locked_until = null, pin_reshown = pin_reshown + 1 where id = r.id;
  insert into vote_history(voter_id, phase, category, new_value, actor) values (r.voter_id, p_phase, null, '{"evento":"pin_reexibido"}', 'votante');
  return json_build_object('pin', extensions.pgp_sym_decrypt(r.pin_enc, private.pin_key()));
end;
$$;

create or replace function get_ballot(p_phase text, p_email text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; chk json;
begin
  chk := verify_voter(p_phase, p_email, p_pin);
  if chk->>'error' is not null then return chk; end if;
  vid := (chk->>'id')::uuid;
  return coalesce((
    select json_object_agg(category, vals) from (
      select category, json_agg(value order by position) vals
        from votes where voter_id = vid and phase = p_phase and status = 'valid'
       group by category) t), '{}'::json);
end;
$$;

drop function if exists save_category(text,text,text,text,text[]);
create or replace function save_category(p_phase text, p_email text, p_pin text, p_category text, p_values text[]) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; lim int; old jsonb; i int; chk json;
begin
  if not phase_open(p_phase) then raise exception 'fase_fechada'; end if;
  chk := verify_voter(p_phase, p_email, p_pin);
  if chk->>'error' is not null then return chk; end if;
  vid := (chk->>'id')::uuid;
  lim := cat_limit(p_phase, p_category);
  if lim = 0 then raise exception 'categoria_invalida'; end if;
  p_values := coalesce(p_values, '{}');
  if array_length(p_values, 1) > lim then raise exception 'itens_demais'; end if;
  if (select count(*) from unnest(p_values) x) <> (select count(distinct norm_txt(x)) from unnest(p_values) x) then raise exception 'repetido'; end if;
  select jsonb_agg(value order by position) into old from votes where voter_id = vid and phase = p_phase and category = p_category;
  delete from votes where voter_id = vid and phase = p_phase and category = p_category;
  if array_length(p_values, 1) is not null then
    for i in 1 .. array_length(p_values, 1) loop
      insert into votes(voter_id, phase, category, position, value) values (vid, p_phase, p_category, i, left(trim(p_values[i]), 200));
    end loop;
  end if;
  insert into vote_history(voter_id, phase, category, old_value, new_value) values (vid, p_phase, p_category, old, to_jsonb(p_values));
  return json_build_object('ok', true, 'at', now());
end;
$$;

create or replace function am_i_admin() returns boolean language sql stable security definer set search_path = public, pg_temp as $$ select is_admin(); $$;

-- Admin: PINs decifrados (só para quem é admin)
create or replace function admin_pins() returns json
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  return coalesce((select json_agg(json_build_object('id', id, 'pin', extensions.pgp_sym_decrypt(pin_enc, private.pin_key())))
    from registrations where pin_enc is not null), '[]'::json);
end;
$$;
revoke all on function admin_pins() from public, anon;
grant execute on function admin_pins() to authenticated;

revoke all on function public_settings(), check_email(text,text), register_voter(text,text,text),
  recover_pin(text,text,text), get_ballot(text,text,text), save_category(text,text,text,text,text[]), am_i_admin() from public;
grant execute on function public_settings(), check_email(text,text), register_voter(text,text,text),
  recover_pin(text,text,text), get_ballot(text,text,text), save_category(text,text,text,text,text[]), am_i_admin()
  to anon, authenticated;
