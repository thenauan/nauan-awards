-- 10 · Só o trecho dos vídeos no banco
-- O painel corta os vídeos no trecho escolhido antes de enviar e, ao abrir, troca os vídeos que estavam guardados
-- inteiros pelo trecho. Para isso, ele precisa poder apagar o vídeo inteiro depois que o trecho subiu.
-- Só admin apaga, e só na pasta da apresentação (bucket "cerimonia"); votos, votantes e cadastros continuam sem
-- poder ser apagados. Pode rodar de novo quando quiser.
drop policy if exists adm_del_cerimonia on storage.objects;
create policy adm_del_cerimonia on storage.objects for delete to authenticated
  using (bucket_id = 'cerimonia' and is_admin());
