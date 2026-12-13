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
