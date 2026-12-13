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
