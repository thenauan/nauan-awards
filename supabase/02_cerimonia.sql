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
