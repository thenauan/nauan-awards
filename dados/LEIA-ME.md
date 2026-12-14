# Banco de filmes da temporada

O app sugere filmes, pessoas e canções a partir de `web/js/data-tmdb.js`. Esse arquivo é gerado por
`build-movie-db.bat` (ou `node scripts/build-db.mjs`) com a lista oficial da Academia e os dados do TMDB.

## Passo a passo

1. **Token do TMDB** (uma vez): crie uma conta em themoviedb.org e pegue o "Token de leitura da API" em
   Configurações → API. Crie o arquivo `.env` na pasta do projeto com a linha `TMDB_TOKEN=seu_token`.
   O `.env` nunca vai para o Git nem para o site.
2. **Listas da Academia**: quando saírem, salve nesta pasta (PDF, texto ou planilha):
   - `lista-geral.pdf`: a "Reminder List" geral (sai no começo de janeiro em oscars.org/oscars/rules-eligibility). **Obrigatória.**
   - `animacao.pdf` e `internacional.pdf` (saem em novembro). Opcionais.
   - `atuacao.txt` (opcional): atores elegíveis, um por linha, `Nome - Filme`. Sem ele, entra o elenco principal de cada filme.
   - `cancoes.txt` (opcional): `Canção - Filme`, um por linha. O TMDB não tem canções. Para os créditos,
     acrescente quem compôs: `Canção - Filme | Compositor 1, Compositor 2`.
   Um `.txt` com um título por linha também serve no lugar de qualquer PDF.
3. Dê dois cliques em `build-movie-db.bat`. Na primeira vez ele instala o leitor de PDF.
4. Confira `revisar.csv` (filmes não achados, achados com dúvida ou sem título brasileiro) e, se precisar,
   corrija em `ajustes.json` (veja `ajustes.exemplo.json`) e rode de novo. As consultas ficam guardadas em
   `.cache`, então rodar de novo é rápido.
5. Publique o site: o `web/js/data-tmdb.js` novo vai junto.

## O que sai

- `web/js/data-tmdb.js`: o que o app usa (títulos em português, inglês e original; elenco; direção; roteiro
  original/adaptado; pôster; cena; fotos; IMDb; Letterboxd).
- `filmes.csv`: tabela para abrir no Excel. `filmes.json`: tudo, para outros usos.
- `revisar.csv`: o que conferir.

## Como o app usa

- O votante pode digitar o título em português, em inglês ou o original: a sugestão é sempre o mesmo filme,
  e na apuração os três contam juntos.
- Filmes sem título brasileiro aparecem com o título em inglês (ou o que você puser em `ajustes.json`).
- Roteiro adaptado é marcado pelos créditos (livro, peça, HQ…) e pelas palavras-chave do TMDB (continuação,
  refilmagem…). Confira a coluna "Por quê" do `filmes.csv` e corrija em `ajustes.json` se precisar.
- Créditos da apresentação e dos cartões dos envelopes: direção, produção (Melhor Filme), roteiro e os autores
  da obra adaptada vêm do TMDB. O nome da obra ("no livro X, de Fulano") e os compositores das canções o TMDB
  não tem: ponha em `ajustes.json` (`creditos` e `compositores`, veja o exemplo) ou edite o subtítulo do
  indicado no painel (aba Apresentação).
- Enquanto o gerador não roda, o app usa o banco de exemplo de `web/js/data.js`.
