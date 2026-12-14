-- Nauan Awards · instalação do banco num arquivo só (gerado a partir dos arquivos numerados desta pasta).
-- Cole tudo no SQL Editor do Supabase e clique em Run. No fim aparece o seu código de administrador: anote.
-- Pode rodar de novo quando quiser (por exemplo, depois de uma atualização): não apaga nada.

-- ==================== 01_schema.sql ====================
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


-- ==================== 02_cerimonia.sql ====================
-- ===== Apresentação ao vivo: títulos, subtítulos, fotos e voz de cada indicado =====
-- Pode rodar sozinho (depois do 01_schema.sql) e quantas vezes quiser.
-- value = o indicado como aparece nos finalistas; '#cat' = a abertura da categoria (só o texto lido e a voz).
create table if not exists ceremony_items (
  category   text not null,
  value      text not null,
  title      text,
  subtitle   text,
  photo_full text,   -- foto do indicado em tela cheia
  photo_card text,   -- foto no card, quando aparecem todos juntos
  photo_win  text,   -- foto do vencedor em tela cheia
  speech     text,   -- texto lido (cada linha é gerada separadamente, para a voz acertar o idioma)
  voice      text,
  audio      text,   -- endereço do áudio
  updated_at timestamptz not null default now(),
  primary key (category, value)
);
-- vídeos de apresentador (na linha '#cat' de cada categoria): abertura e leitura do vencedor
alter table ceremony_items add column if not exists video      text;
alter table ceremony_items add column if not exists video_win  text;
alter table ceremony_items add column if not exists video_info jsonb;  -- resolução, duração e avisos de cada vídeo
alter table ceremony_items add column if not exists promo      jsonb;  -- imagens de divulgação: foto própria e enquadramento {photo, x, y, z}
alter table ceremony_items add column if not exists presenters jsonb;  -- até 2 apresentadores da categoria (na linha da abertura): [{name, photo, x, y, z}]
alter table ceremony_items add column if not exists result     jsonb;  -- cartão do vencedor (na linha da abertura): foto de quem apresentou com o envelope {photo, x, y, z}
alter table ceremony_items enable row level security;

-- A festa (para o convite da Divulgação). Ficam só no painel: o app dos votantes não mostra.
alter table settings add column if not exists party_place   text;
alter table settings add column if not exists party_address text;
alter table settings add column if not exists party_at      timestamptz;
alter table settings add column if not exists invite_text   text;

-- O tema da edição (Configurações → Aparência): cores, cor dos textos, fonte e efeitos da apresentação.
-- O site dos votantes também usa as cores e a fonte, então ele entra nas configurações públicas.
alter table settings add column if not exists theme jsonb;
create or replace function public_settings() returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'edition', edition, 'notices', notices, 'ceremony_info', ceremony_info,
    'ind_start', ind_start, 'ind_end', ind_end, 'win_start', win_start, 'win_end', win_end,
    'bolao_start', bolao_start, 'bolao_end', bolao_end, 'paused', paused, 'theme', theme, 'now', now())
  from settings where id = 1;
$$;
revoke all on function public_settings() from public;
grant execute on function public_settings() to anon, authenticated;
drop policy if exists adm_all_ceremony on ceremony_items;
create policy adm_all_ceremony on ceremony_items for all to authenticated using (is_admin()) with check (is_admin());

-- Arquivos (fotos, áudios e vídeos): leitura pelo endereço; só o admin envia, troca e apaga
insert into storage.buckets (id, name, public) values ('cerimonia', 'cerimonia', true) on conflict (id) do nothing;
drop policy if exists adm_ins_cerimonia on storage.objects;
create policy adm_ins_cerimonia on storage.objects for insert to authenticated with check (bucket_id = 'cerimonia' and is_admin());
drop policy if exists adm_upd_cerimonia on storage.objects;
create policy adm_upd_cerimonia on storage.objects for update to authenticated using (bucket_id = 'cerimonia' and is_admin());
drop policy if exists adm_del_cerimonia on storage.objects;
create policy adm_del_cerimonia on storage.objects for delete to authenticated using (bucket_id = 'cerimonia' and is_admin());


-- ==================== 03_seguranca.sql ====================
-- ===== Segurança dos dados: cópias de segurança, restauração e proteção contra apagar =====
-- Rode depois do 01_schema.sql e do 02_cerimonia.sql. Pode rodar quantas vezes quiser.
--
-- O que este arquivo faz:
--  1. Ninguém apaga votantes, cadastros, votos ou configurações pelo site (nem o admin):
--     votos e cadastros só são invalidados, e isso dá para desfazer. Apagar de verdade só pelo SQL Editor.
--  2. Cópias de segurança guardadas no próprio banco (tabela backups): uma por dia, automática quando o
--     admin abre o painel, e outra antes de toda ação arriscada (publicar finalistas, restaurar).
--  3. Restaurar uma cópia (do banco ou de um arquivo baixado). Antes de restaurar, o estado atual vira
--     uma cópia também, então dá para desfazer a restauração.
--  4. Publicar os finalistas de uma vez só: se algo der errado no meio, nada muda.

-- ---------- 1. Sem apagar pelo site ----------
drop policy if exists adm_all_voters on voters;
drop policy if exists adm_sel_voters on voters;  create policy adm_sel_voters on voters for select to authenticated using (is_admin());
drop policy if exists adm_ins_voters on voters;  create policy adm_ins_voters on voters for insert to authenticated with check (is_admin());
drop policy if exists adm_upd_voters on voters;  create policy adm_upd_voters on voters for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists adm_all_regs on registrations;
drop policy if exists adm_sel_regs on registrations;  create policy adm_sel_regs on registrations for select to authenticated using (is_admin());
drop policy if exists adm_ins_regs on registrations;  create policy adm_ins_regs on registrations for insert to authenticated with check (is_admin());
drop policy if exists adm_upd_regs on registrations;  create policy adm_upd_regs on registrations for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists adm_all_votes on votes;
drop policy if exists adm_sel_votes on votes;  create policy adm_sel_votes on votes for select to authenticated using (is_admin());
drop policy if exists adm_ins_votes on votes;  create policy adm_ins_votes on votes for insert to authenticated with check (is_admin());
drop policy if exists adm_upd_votes on votes;  create policy adm_upd_votes on votes for update to authenticated using (is_admin()) with check (is_admin());

drop policy if exists adm_all_settings on settings;
drop policy if exists adm_sel_settings on settings;  create policy adm_sel_settings on settings for select to authenticated using (is_admin());
drop policy if exists adm_upd_settings on settings;  create policy adm_upd_settings on settings for update to authenticated using (is_admin()) with check (is_admin());

-- a apresentação ao vivo: o admin edita, mas não apaga linhas (tirar uma foto ou voz é só limpar o campo)
drop policy if exists adm_all_ceremony on ceremony_items;
drop policy if exists adm_sel_ceremony on ceremony_items;  create policy adm_sel_ceremony on ceremony_items for select to authenticated using (is_admin());
drop policy if exists adm_ins_ceremony on ceremony_items;  create policy adm_ins_ceremony on ceremony_items for insert to authenticated with check (is_admin());
drop policy if exists adm_upd_ceremony on ceremony_items;  create policy adm_upd_ceremony on ceremony_items for update to authenticated using (is_admin()) with check (is_admin());

-- os arquivos enviados (fotos, vozes e vídeos) também não são apagados pelo site: as cópias de segurança apontam para eles
drop policy if exists adm_del_cerimonia on storage.objects;

-- ---------- 2. Cópias de segurança ----------
create table if not exists backups (
  id         bigserial primary key,
  created_at timestamptz not null default now(),
  reason     text not null,
  counts     jsonb,
  data       jsonb not null
);
alter table backups enable row level security;
drop policy if exists adm_read_backups on backups;
create policy adm_read_backups on backups for select to authenticated using (is_admin());

-- tudo o que importa, num JSON só (o histórico de alterações não entra: ele nunca é apagado)
create or replace function private.snapshot() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'kind', 'nauan-awards-backup', 'version', 1, 'at', now(),
    'settings',       coalesce((select jsonb_agg(to_jsonb(t)) from settings t), '[]'),
    'voters',         coalesce((select jsonb_agg(to_jsonb(t)) from voters t), '[]'),
    'registrations',  coalesce((select jsonb_agg(to_jsonb(t)) from registrations t), '[]'),
    'votes',          coalesce((select jsonb_agg(to_jsonb(t)) from votes t), '[]'),
    'finalists',      coalesce((select jsonb_agg(to_jsonb(t)) from finalists t), '[]'),
    'merges',         coalesce((select jsonb_agg(to_jsonb(t)) from merges t), '[]'),
    'ceremony_items', coalesce((select jsonb_agg(to_jsonb(t)) from ceremony_items t), '[]'));
$$;

create or replace function make_backup(p_reason text default 'manual') returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare d jsonb; new_id bigint;
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  d := private.snapshot();
  insert into backups(reason, counts, data) values (left(coalesce(p_reason, 'manual'), 120),
    jsonb_build_object('voters', jsonb_array_length(d->'voters'), 'registrations', jsonb_array_length(d->'registrations'),
      'votes', jsonb_array_length(d->'votes'), 'finalists', jsonb_array_length(d->'finalists')), d)
  returning id into new_id;
  -- guarda as 60 mais recentes
  delete from backups where id in (select id from backups order by id desc offset 60);
  return new_id;
end;
$$;

-- uma por dia: o painel chama ao abrir; só faz a cópia se a última tiver mais de 20 horas
create or replace function auto_backup() returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  if exists (select 1 from backups where created_at > now() - interval '20 hours') then return null; end if;
  return make_backup('automática (diária)');
end;
$$;

-- ---------- 3. Restaurar ----------
create or replace function private.apply_backup(d jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if d->>'kind' is distinct from 'nauan-awards-backup' or jsonb_typeof(d->'votes') <> 'array' or jsonb_typeof(d->'voters') <> 'array' then
    raise exception 'arquivo_invalido';
  end if;
  -- ("where true": o Supabase recusa delete sem where vindo do site)
  delete from votes where true; delete from registrations where true; delete from finalists where true;
  delete from merges where true; delete from ceremony_items where true; delete from voters where true;
  insert into voters         select * from jsonb_populate_recordset(null::voters, d->'voters');
  insert into registrations  select * from jsonb_populate_recordset(null::registrations, d->'registrations');
  insert into votes          select * from jsonb_populate_recordset(null::votes, d->'votes');
  insert into finalists      select * from jsonb_populate_recordset(null::finalists, d->'finalists');
  insert into merges         select * from jsonb_populate_recordset(null::merges, coalesce(d->'merges', '[]'));
  insert into ceremony_items select * from jsonb_populate_recordset(null::ceremony_items, coalesce(d->'ceremony_items', '[]'));
  if jsonb_array_length(coalesce(d->'settings', '[]')) > 0 then
    delete from settings where true;
    insert into settings select * from jsonb_populate_recordset(null::settings, d->'settings');
  end if;
  insert into vote_history(actor, new_value) values ('admin', jsonb_build_object('restaurado', d->>'at'));
end;
$$;

create or replace function restore_backup(p_id bigint) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare d jsonb;
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  select data into d from backups where id = p_id;
  if d is null then raise exception 'copia_nao_encontrada'; end if;
  perform make_backup('antes de restaurar a cópia nº ' || p_id);
  perform private.apply_backup(d);
  return json_build_object('ok', true);
end;
$$;

create or replace function restore_from_json(p_data jsonb) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  perform make_backup('antes de restaurar um arquivo');
  perform private.apply_backup(p_data);
  return json_build_object('ok', true);
end;
$$;

-- ---------- 4. Publicar finalistas de uma vez só ----------
create or replace function publish_finalists(p_rows jsonb) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'sem_finalistas'; end if;
  perform make_backup('antes de publicar os finalistas');
  delete from finalists where true;
  insert into finalists(category, value, position)
    select x->>'category', x->>'value', (x->>'position')::int from jsonb_array_elements(p_rows) x;
  return json_build_object('ok', true);
end;
$$;

revoke all on function make_backup(text), auto_backup(), restore_backup(bigint), restore_from_json(jsonb), publish_finalists(jsonb) from public, anon;
grant execute on function make_backup(text), auto_backup(), restore_backup(bigint), restore_from_json(jsonb), publish_finalists(jsonb) to authenticated;


-- ==================== 04_premiacao.sql ====================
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


-- ==================== 05_pin.sql ====================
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


-- ==================== 06_extras.sql ====================
-- ===== Extras de dezembro de 2026 =====
-- Rode depois do 01 ao 05. Pode rodar quantas vezes quiser.
--
-- get_ballot: além das escolhas, devolve o nome e o sobrenome de quem entrou (com o PIN certo), na chave "#nome".
-- O site usa no rodapé das imagens de compartilhar ("Ana Souza · 2027").
create or replace function get_ballot(p_phase text, p_email text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; chk json; nm text; w text[]; out jsonb;
begin
  chk := verify_voter(p_phase, p_email, p_pin);
  if chk->>'error' is not null then return chk; end if;
  vid := (chk->>'id')::uuid;
  out := coalesce((
    select jsonb_object_agg(category, vals) from (
      select category, jsonb_agg(value order by position) vals
        from votes where voter_id = vid and phase = p_phase and status = 'valid'
       group by category) t), '{}'::jsonb);
  select full_name into nm from registrations where voter_id = vid and phase = p_phase;
  w := regexp_split_to_array(trim(coalesce(nm, '')), '\s+');
  if coalesce(w[1], '') <> '' then
    out := out || jsonb_build_object('#nome', case when array_length(w, 1) > 1 then w[1] || ' ' || w[array_length(w, 1)] else w[1] end);
  end if;
  return out::json;
end;
$$;
grant execute on function get_ballot(text,text,text) to anon, authenticated;


-- ==================== 08_permissoes.sql ====================
-- 08 · Permissões das tabelas para o painel do admin
-- Os projetos novos do Supabase não liberam mais as tabelas sozinhos: sem este arquivo, o painel mostra
-- "permission denied for table ...". Aqui só se libera o acesso; quem decide o que cada conta vê são as
-- regras (RLS) dos arquivos anteriores: só admin lê e grava, e ninguém apaga votos, votantes nem cadastros.
-- Pode rodar de novo quando quiser: não apaga nada.

grant usage on schema public to anon, authenticated;

grant select, insert, update on settings, voters, votes, ceremony_items to authenticated;
grant select, insert on vote_history to authenticated;
grant select on backups, admins to authenticated;
grant select, insert, update, delete on finalists, merges to authenticated;

-- cadastros: o admin lê tudo, menos o PIN (hash e cópia cifrada), que só sai pela função admin_pins
grant insert, update on registrations to authenticated;
grant select (id, voter_id, phase, full_name, created_at, last_access, access_count, failed, locked_until,
  recover_failed, recover_locked_until, pin_reshown, status, merged_into, reset_until, pin_resets) on registrations to authenticated;

-- finalistas são públicos (aparecem na votação dos vencedores)
grant select on finalists to anon;

-- números automáticos (histórico, cópias de segurança)
grant usage, select on all sequences in schema public to authenticated;



-- ==================== 09_data_cerimonia.sql ====================
-- 09 · Data da cerimônia no site dos votantes
-- O site passa a mostrar a data e o horário da cerimônia (o campo "Data e hora" de Configurações → Festa e convite).
-- Só a data: o local e o endereço continuam visíveis apenas para os admins. Pode rodar de novo quando quiser.
create or replace function public_settings() returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'edition', edition, 'notices', notices, 'ceremony_info', ceremony_info,
    'ind_start', ind_start, 'ind_end', ind_end, 'win_start', win_start, 'win_end', win_end,
    'bolao_start', bolao_start, 'bolao_end', bolao_end, 'paused', paused, 'theme', theme, 'award', award,
    'party_at', party_at, 'now', now())
  from settings where id = 1;
$$;
revoke all on function public_settings() from public;
grant execute on function public_settings() to anon, authenticated;


-- ==================== 10_trechos.sql ====================
-- 10 · Só o trecho dos vídeos no banco
-- O painel corta os vídeos no trecho escolhido antes de enviar e, ao abrir, troca os vídeos que estavam guardados
-- inteiros pelo trecho. Para isso, ele precisa poder apagar o vídeo inteiro depois que o trecho subiu.
-- Só admin apaga, e só na pasta da apresentação (bucket "cerimonia"); votos, votantes e cadastros continuam sem
-- poder ser apagados. Pode rodar de novo quando quiser.
drop policy if exists adm_del_cerimonia on storage.objects;
create policy adm_del_cerimonia on storage.objects for delete to authenticated
  using (bucket_id = 'cerimonia' and is_admin());


-- ==================== 07_primeiro_admin.sql ====================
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

