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

select 'Permissões prontas. Atualize o painel.' as resultado;
