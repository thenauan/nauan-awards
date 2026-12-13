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
