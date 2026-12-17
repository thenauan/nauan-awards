-- 11 · Fases novas, bancadas e quem vota
-- Rode depois do 01 ao 10. Pode rodar quantas vezes quiser: não apaga votos, cadastros nem finalistas.
--
-- O que este arquivo faz:
--  1. Fases novas (como uma pré-lista) entre as Indicações e a Votação. Cada uma tem nome, datas, quantos nomes
--     entram na lista (size) e quantos cada pessoa escolhe (picks; vazio = o número de finalistas da categoria).
--     As opções de cada categoria ficam em phase_lists, publicadas pelo admin a partir da apuração da fase anterior.
--     Indicações, Votação e Bolão continuam com os mesmos códigos (ind, win, bolao) e as mesmas datas.
--  2. Bancadas (voter_groups) com os membros pelo e-mail, para montar o júri antes do cadastro.
--  3. Quem vota (vote_rules): por fase e, se quiser, por categoria. Sem regra, todos votam (como antes).
--     A regra da categoria vale no lugar da regra da fase; "excluir" na fase vale para todas as categorias.
--  4. Código de convite: quem está numa bancada ou numa lista de pessoas precisa dele para se cadastrar,
--     porque o e-mail não é confirmado. O banco confere tudo: esconder na tela não basta.
--  5. As cópias de segurança passam a guardar as fases, as listas, as bancadas e as regras.

-- ---------- 0. Uma cópia de segurança antes da primeira vez ----------
do $$
begin
  if to_regclass('public.phases') is null and to_regclass('public.backups') is not null then
    insert into backups(reason, counts, data)
    select 'antes das fases e bancadas (11)', jsonb_build_object('voters', jsonb_array_length(d->'voters'), 'registrations', jsonb_array_length(d->'registrations'),
      'votes', jsonb_array_length(d->'votes'), 'finalists', jsonb_array_length(d->'finalists')), d
      from (select private.snapshot() d) x;
  end if;
end $$;

-- ---------- 1. Tabelas ----------
-- fases novas (as três de sempre continuam nas colunas de settings)
create table if not exists phases (
  code       text primary key check (code ~ '^[a-z0-9_]{1,24}$' and code not in ('ind', 'win', 'bolao')),
  name       text not null check (length(trim(name)) between 1 and 60),
  position   int  not null default 1,
  start_at   timestamptz,
  end_at     timestamptz,
  size       int  not null default 15 check (size between 2 and 60),
  picks      int  check (picks between 1 and 20),
  created_at timestamptz not null default now()
);
-- as opções de cada categoria numa fase nova
create table if not exists phase_lists (
  phase    text not null references phases(code) on delete cascade,
  category text not null,
  value    text not null check (length(value) between 1 and 200),
  position int  not null,
  primary key (phase, category, value)
);
-- bancadas e quem está em cada uma (pelo e-mail)
create table if not exists voter_groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 60),
  color      text,
  created_at timestamptz not null default now()
);
create table if not exists group_members (
  group_id uuid not null references voter_groups(id) on delete cascade,
  email    text not null check (email = lower(trim(email)) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  primary key (group_id, email)
);
-- quem vota: category '' = a fase toda
create table if not exists vote_rules (
  phase      text not null check (phase ~ '^[a-z0-9_]{1,24}$'),
  category   text not null default '',
  mode       text not null default 'todos' check (mode in ('todos', 'bancadas', 'pessoas')),
  group_ids  uuid[] not null default '{}',
  include    text[] not null default '{}',
  exclude    text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (phase, category)
);
-- códigos de convite (fora do alcance do site; o admin vê pela função invite_codes)
create table if not exists private.invites (email text primary key, code text not null, created_at timestamptz not null default now());
-- o cadastro guarda se entrou com convite
alter table registrations add column if not exists via_invite boolean default false;

-- as fases deixam de ser só ind, win e bolao (os votos e cadastros antigos continuam iguais)
alter table registrations drop constraint if exists registrations_phase_check;
alter table votes drop constraint if exists votes_phase_check;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'registrations_phase_fmt') then
    alter table registrations add constraint registrations_phase_fmt check (phase ~ '^[a-z0-9_]{1,24}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'votes_phase_fmt') then
    alter table votes add constraint votes_phase_fmt check (phase ~ '^[a-z0-9_]{1,24}$');
  end if;
end $$;

-- uma fase com votos ou cadastros não é apagada (dá para mudar as datas); as regras dela saem junto
create or replace function private.phase_guard() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from votes where phase = old.code) or exists (select 1 from registrations where phase = old.code) then
    raise exception 'fase_com_votos';
  end if;
  delete from vote_rules where phase = old.code;
  return old;
end;
$$;
drop trigger if exists phases_guard on phases;
create trigger phases_guard before delete on phases for each row execute function private.phase_guard();

-- ---------- 2. Permissões: só o admin mexe; as listas das fases são públicas (como os finalistas) ----------
alter table phases        enable row level security;
alter table phase_lists   enable row level security;
alter table voter_groups        enable row level security;
alter table group_members enable row level security;
alter table vote_rules    enable row level security;
drop policy if exists adm_all_phases on phases;         create policy adm_all_phases on phases for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_plists on phase_lists;    create policy adm_all_plists on phase_lists for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists pub_read_plists on phase_lists;   create policy pub_read_plists on phase_lists for select using (true);
drop policy if exists adm_all_groups on voter_groups;         create policy adm_all_groups on voter_groups for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_members on group_members; create policy adm_all_members on group_members for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists adm_all_rules on vote_rules;      create policy adm_all_rules on vote_rules for all to authenticated using (is_admin()) with check (is_admin());
revoke all on phases, voter_groups, group_members, vote_rules from anon;
grant select, insert, update, delete on phases, phase_lists, voter_groups, group_members, vote_rules to authenticated;
grant select on phase_lists to anon;
grant select (via_invite) on registrations to authenticated;

-- ---------- 3. Fases abertas e limites ----------
create or replace function phase_open(p_phase text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(not s.paused and case p_phase
    when 'ind'   then now() between s.ind_start   and s.ind_end
    when 'win'   then now() between s.win_start   and s.win_end
    when 'bolao' then now() between s.bolao_start and s.bolao_end
    else (select now() between f.start_at and f.end_at from phases f where f.code = p_phase) end, false)
  from settings s where s.id = 1;
$$;

-- nas fases novas: a categoria precisa estar marcada nela; cada pessoa escolhe "picks" (ou o número de finalistas)
create or replace function cat_limit(p_phase text, p_category text) returns int
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a jsonb; c jsonb; fin int; f phases%rowtype;
begin
  select award into a from settings where id = 1;
  if p_phase not in ('ind', 'win', 'bolao') then
    select * into f from phases where code = p_phase;
    if not found or a is null or jsonb_typeof(a->'cats') <> 'array' then return 0; end if;
    select e.v into c from jsonb_array_elements(a->'cats') as e(v) where e.v->>'k' = p_category limit 1;
    if c is null or not coalesce(c->'fases', '[]'::jsonb) ? p_phase then return 0; end if;
    fin := least(greatest(coalesce((c->>'fin')::int, 5), 1), 20);
    return least(coalesce(f.picks, fin), f.size, 20);
  end if;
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

-- as categorias de uma fase (as da premiação salva ou, sem ela, as do padrão)
create or replace function private.phase_cats(p_phase text) returns setof text
language sql stable security definer set search_path = public, pg_temp as $$
  select k from (
    select e.v->>'k' as k from settings s,
      jsonb_array_elements(case when jsonb_typeof(s.award->'cats') = 'array' then s.award->'cats' else '[]'::jsonb end) as e(v)
     where s.id = 1
    union
    select unnest(array['filme','br','intl','anim','doc','ator','atriz','atorc','atrizc','direcao','roteiro','rorig','radap','cancao'])
  ) x where k is not null and cat_limit(p_phase, k) > 0;
$$;

-- ---------- 4. Quem vota ----------
-- A regra da categoria (se houver) vale no lugar da regra da fase; sem nenhuma, todos votam.
-- "Excluir" na fase tira a pessoa de todas as categorias; "incluir" libera mesmo fora das bancadas.
create or replace function private.can_vote(p_phase text, p_category text, p_email text) returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare em text := lower(trim(coalesce(p_email, ''))); r vote_rules%rowtype; has_phase boolean; has_cat boolean := false;
begin
  select * into r from vote_rules where phase = p_phase and category = '';
  has_phase := found;
  if has_phase and em = any(r.exclude) then return false; end if;
  if coalesce(p_category, '') <> '' then
    select * into r from vote_rules where phase = p_phase and category = p_category;
    has_cat := found;
  end if;
  if not has_cat and not has_phase then return true; end if;
  if not has_cat then select * into r from vote_rules where phase = p_phase and category = ''; end if;
  if em = any(r.exclude) then return false; end if;
  if em = any(r.include) then return true; end if;
  if r.mode = 'todos' then return true; end if;
  if r.mode = 'bancadas' then
    return exists (select 1 from group_members m where m.email = em and m.group_id = any(r.group_ids));
  end if;
  return false;
end;
$$;
revoke all on function private.phase_guard(), private.phase_cats(text), private.can_vote(text,text,text) from public, anon, authenticated;

-- ---------- 5. Cadastro, cédula e voto (as mesmas regras de antes, mais o convite e quem vota) ----------
create or replace function check_email(p_phase text, p_email text) returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(
    (select json_build_object('registered', true,
       'name', split_part(g.full_name,' ',1) || ' ' || upper(left(reverse(split_part(reverse(g.full_name),' ',1)),1)) || '.',
       'reset', coalesce(g.reset_until > now(), false))
       from registrations g join voters v on v.id = g.voter_id
      where v.email = lower(trim(p_email)) and g.phase = p_phase),
    json_build_object('registered', false,
      'invite', exists (select 1 from private.invites i where i.email = lower(trim(p_email)))));
$$;

drop function if exists register_voter(text,text,text,text);
create or replace function register_voter(p_phase text, p_email text, p_name text, p_pin text, p_code text default null) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; nm text := regexp_replace(trim(p_name), '\s+', ' ', 'g'); em text := lower(trim(p_email)); inv text;
begin
  if not phase_open(p_phase) then raise exception 'fase_fechada'; end if;
  if position(' ' in nm) = 0 or length(nm) > 120 then raise exception 'nome_invalido'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p_email) > 200 then raise exception 'email_invalido'; end if;
  if not private.pin_ok(p_pin) then raise exception 'pin_fraco'; end if;
  -- e-mail de bancada ou de lista: só com o código de convite (o e-mail não é confirmado)
  select code into inv from private.invites where email = em;
  if inv is not null and upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) is distinct from replace(inv, '-', '') then
    raise exception 'convite_invalido';
  end if;
  if not exists (select 1 from private.phase_cats(p_phase) k where private.can_vote(p_phase, k, em)) then raise exception 'sem_categorias'; end if;
  insert into voters(email) values (em) on conflict (email) do nothing;
  select id into vid from voters where email = em;
  if exists (select 1 from registrations where voter_id = vid and phase = p_phase) then raise exception 'ja_cadastrado'; end if;
  insert into registrations(voter_id, phase, full_name, pin_hash, last_access, access_count, via_invite)
  values (vid, p_phase, nm, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), now(), 1, inv is not null);
  return json_build_object('ok', true);
end;
$$;

-- a cédula traz também as categorias em que a pessoa pode votar ("#cats")
create or replace function get_ballot(p_phase text, p_email text, p_pin text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; chk json; nm text; w text[]; out jsonb; em text;
begin
  chk := verify_voter(p_phase, p_email, p_pin);
  if chk->>'error' is not null then return chk; end if;
  vid := (chk->>'id')::uuid;
  select email into em from voters where id = vid;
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
  out := out || jsonb_build_object('#cats', coalesce((select jsonb_agg(k) from private.phase_cats(p_phase) k where private.can_vote(p_phase, k, em)), '[]'::jsonb));
  return out::json;
end;
$$;

create or replace function save_category(p_phase text, p_email text, p_pin text, p_category text, p_values text[]) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare vid uuid; lim int; old jsonb; i int; chk json; em text;
begin
  if not phase_open(p_phase) then raise exception 'fase_fechada'; end if;
  chk := verify_voter(p_phase, p_email, p_pin);
  if chk->>'error' is not null then return chk; end if;
  vid := (chk->>'id')::uuid;
  lim := cat_limit(p_phase, p_category);
  if lim = 0 then raise exception 'categoria_invalida'; end if;
  select email into em from voters where id = vid;
  if not private.can_vote(p_phase, p_category, em) then raise exception 'sem_permissao_categoria'; end if;
  p_values := coalesce(p_values, '{}');
  if array_length(p_values, 1) > lim then raise exception 'itens_demais'; end if;
  if (select count(*) from unnest(p_values) x) <> (select count(distinct norm_txt(x)) from unnest(p_values) x) then raise exception 'repetido'; end if;
  -- numa fase nova, só as opções da lista publicada
  if p_phase not in ('ind', 'win', 'bolao') and exists (select 1 from unnest(p_values) x where not exists (
      select 1 from phase_lists l where l.phase = p_phase and l.category = p_category and norm_txt(l.value) = norm_txt(x))) then
    raise exception 'fora_da_lista';
  end if;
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

-- as configurações públicas trazem as fases novas (nome, datas e tamanhos; nada sobre quem vota)
create or replace function public_settings() returns json
language sql stable security definer set search_path = public, pg_temp as $$
  select json_build_object(
    'edition', edition, 'notices', notices, 'ceremony_info', ceremony_info,
    'ind_start', ind_start, 'ind_end', ind_end, 'win_start', win_start, 'win_end', win_end,
    'bolao_start', bolao_start, 'bolao_end', bolao_end, 'paused', paused, 'theme', theme, 'award', award,
    'party_at', party_at, 'now', now(),
    'phases', coalesce((select json_agg(json_build_object('code', f.code, 'name', f.name, 'position', f.position, 'start_at', f.start_at,
      'end_at', f.end_at, 'size', f.size, 'picks', f.picks) order by f.position, f.created_at) from phases f), '[]'::json))
  from settings where id = 1;
$$;

-- ---------- 6. Admin: lista de uma fase e códigos de convite ----------
create or replace function publish_phase_list(p_phase text, p_rows jsonb) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  if not exists (select 1 from phases where code = p_phase) then raise exception 'fase_invalida'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'lista_vazia'; end if;
  perform make_backup('antes de publicar a lista da fase ' || p_phase);
  delete from phase_lists where phase = p_phase;
  insert into phase_lists(phase, category, value, position)
    select p_phase, x->>'category', left(trim(x->>'value'), 200), coalesce((x->>'position')::int, n::int)
    from jsonb_array_elements(p_rows) with ordinality as t(x, n)
    where coalesce(trim(x->>'value'), '') <> '' and x->>'category' in (select private.phase_cats(p_phase))
    on conflict do nothing;
  return json_build_object('ok', true);
end;
$$;

-- cria os códigos que faltam para estes e-mails e devolve os códigos (p_emails vazio = todos);
-- p_renew troca o código (o antigo deixa de valer)
create or replace function invite_codes(p_emails text[] default null, p_renew boolean default false) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
declare em text;
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  foreach em in array coalesce(p_emails, '{}') loop
    em := lower(trim(em));
    if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then continue; end if;
    insert into private.invites(email, code) values (em, private.make_code())
      on conflict (email) do update set code = case when p_renew then private.make_code() else private.invites.code end;
  end loop;
  return coalesce((select json_agg(json_build_object('email', i.email, 'code', i.code) order by i.email) from private.invites i
    where p_emails is null or cardinality(p_emails) = 0 or i.email = any(select lower(trim(x)) from unnest(p_emails) x)), '[]'::json);
end;
$$;
-- tira a exigência do convite (a pessoa passa a se cadastrar só com o e-mail)
create or replace function drop_invite(p_email text) returns json
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'sem_permissao'; end if;
  delete from private.invites where email = lower(trim(p_email));
  return json_build_object('ok', true);
end;
$$;

-- ---------- 7. Cópias de segurança com as tabelas novas ----------
create or replace function private.snapshot() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'kind', 'nauan-awards-backup', 'version', 2, 'at', now(),
    'settings',       coalesce((select jsonb_agg(to_jsonb(t)) from settings t), '[]'),
    'voters',         coalesce((select jsonb_agg(to_jsonb(t)) from voters t), '[]'),
    'registrations',  coalesce((select jsonb_agg(to_jsonb(t)) from registrations t), '[]'),
    'votes',          coalesce((select jsonb_agg(to_jsonb(t)) from votes t), '[]'),
    'finalists',      coalesce((select jsonb_agg(to_jsonb(t)) from finalists t), '[]'),
    'merges',         coalesce((select jsonb_agg(to_jsonb(t)) from merges t), '[]'),
    'ceremony_items', coalesce((select jsonb_agg(to_jsonb(t)) from ceremony_items t), '[]'),
    'phases',         coalesce((select jsonb_agg(to_jsonb(t)) from phases t), '[]'),
    'phase_lists',    coalesce((select jsonb_agg(to_jsonb(t)) from phase_lists t), '[]'),
    'voter_groups',         coalesce((select jsonb_agg(to_jsonb(t)) from voter_groups t), '[]'),
    'group_members',  coalesce((select jsonb_agg(to_jsonb(t)) from group_members t), '[]'),
    'vote_rules',     coalesce((select jsonb_agg(to_jsonb(t)) from vote_rules t), '[]'));
$$;

-- restaurar: uma cópia antiga (sem as tabelas novas) não mexe nas fases, bancadas e regras de agora
create or replace function private.apply_backup(d jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if d->>'kind' is distinct from 'nauan-awards-backup' or jsonb_typeof(d->'votes') <> 'array' or jsonb_typeof(d->'voters') <> 'array' then
    raise exception 'arquivo_invalido';
  end if;
  -- ("where true": o Supabase recusa delete sem where vindo do site)
  delete from votes where true; delete from registrations where true; delete from finalists where true;
  delete from merges where true; delete from ceremony_items where true; delete from voters where true;
  if jsonb_typeof(d->'phases') = 'array' then
    delete from vote_rules where true; delete from group_members where true; delete from voter_groups where true;
    delete from phase_lists where true; delete from phases where true;
    insert into phases        select * from jsonb_populate_recordset(null::phases, d->'phases');
    insert into phase_lists   select * from jsonb_populate_recordset(null::phase_lists, coalesce(d->'phase_lists', '[]'));
    insert into voter_groups        select * from jsonb_populate_recordset(null::voter_groups, coalesce(d->'voter_groups', '[]'));
    insert into group_members select * from jsonb_populate_recordset(null::group_members, coalesce(d->'group_members', '[]'));
    insert into vote_rules    select * from jsonb_populate_recordset(null::vote_rules, coalesce(d->'vote_rules', '[]'));
  end if;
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
revoke all on function private.snapshot(), private.apply_backup(jsonb) from public, anon, authenticated;

-- ---------- 8. Quem chama o quê ----------
revoke all on function check_email(text,text), register_voter(text,text,text,text,text), get_ballot(text,text,text),
  save_category(text,text,text,text,text[]), public_settings() from public;
grant execute on function check_email(text,text), register_voter(text,text,text,text,text), get_ballot(text,text,text),
  save_category(text,text,text,text,text[]), public_settings() to anon, authenticated;
revoke all on function publish_phase_list(text,jsonb), invite_codes(text[],boolean), drop_invite(text) from public, anon;
grant execute on function publish_phase_list(text,jsonb), invite_codes(text[],boolean), drop_invite(text) to authenticated;
