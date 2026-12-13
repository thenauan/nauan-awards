// ===== Banco de filmes e pessoas a partir de uma planilha =====
// Lê uma planilha (xlsx, xls, ods ou csv) e devolve o banco que o site usa para sugerir títulos e nomes.
// As colunas são achadas pelo nome do cabeçalho, em português ou em inglês, e a ordem não importa.
// Uma planilha pode ter três tipos de aba (só a de filmes é obrigatória):
//   Filmes:     Título Original, Título em Inglês, Título em Português (Brasil) e, se quiser, país, direção,
//               roteiro, tipo de roteiro (Original ou Adaptado), formato (Live Action, Animação ou
//               Documentário), distribuidora, estúdio e categoria (ex.: "Brasileiro 2026").
//   Atuação:    Ator / Atriz, Gênero (Ator ou Atriz) e Filme (qualquer um dos títulos).
//   Pré-lista:  a pré-lista de Filme Internacional (o nome da aba tem "pré-lista" ou "shortlist"). O país dela
//               ("País (Comitê)") é o país que escolheu o filme: é ele que aparece em Filme Internacional.
//   Canções:    Título da Canção, Compositor(es) e Filme (qualquer um dos títulos).
//   Obras de origem (roteiros adaptados): Filme (qualquer um dos títulos), Obra de Origem (o título), Tipo da Obra
//               (livro, peça, HQ, série…) e Autor(es) da Obra. Um filme baseado em mais de uma obra tem uma linha
//               para cada. As mesmas colunas também valem dentro da aba de filmes. Viram o "Baseado no livro X,
//               de Fulano" embaixo de quem escreveu, nos indicados a Roteiro Adaptado.
// Título vazio quer dizer "igual ao original". Um CSV é uma aba só: o tipo sai pelas colunas.

const n = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
// "Não confirmado", "N/A", "a definir", "—"…: valem como célula vazia
const VAZIO = /^(n[aã]o (confirmad[oa]|informad[oa]|divulgad[oa])|n\/?a|tba|tbd|a definir|desconhecid[oa]|sem informa[cç][aã]o|-+|—+|\?+)$/i;
const txt = v => { const s = v == null ? '' : String(v).replace(/\s+/g, ' ').trim(); return VAZIO.test(s) ? '' : s; };

// as colunas de cada tipo (a primeira regra que bate ganha)
const COLS = {
  ob: [/obra (de )?origem|obra original|obra adaptada|material de origem|baseado|based on|source material|^source\b|^origem\b/],
  obt: [/tipo (da |de |do )?(obra|origem|material|fonte)|source type|^tipo$/],
  aut: [/autor|author/],
  cancao: [/^(titulo da )?cancao\b|^song\b|titulo da musica/],
  comp: [/compositor|letrista|songwriter|composer/],
  pessoa: [/^(ator|atriz|actor|actress|pessoa|nome|name)\b/],
  genero: [/^(genero|gender|sexo)/],
  filme: [/^(filme|film|movie|obra)\b/],
  br: [/portugues|\(brasil\)|titulo (no )?brasil|pt-?br|brazil/],
  en: [/ingles|internacional|english|international/],
  o: [/original/],
  pais: [/^pais|country|origem/],
  dir: [/diretor|direcao|director/],
  rot: [/roteirista|writer|screenwriter/],
  tr: [/tipo de roteiro|screenplay|roteiro \(tipo\)/],
  fmt: [/^formato|^format/],
  dist: [/distribuidora|distributor/],
  est: [/estudio|studio|produtora/],
  g: [/^categoria|^category|^grupo|^lista/],
  t: [/^titulo$|^title$/],
};
function mapCols(head) {
  const m = {}; const used = new Set();
  // pessoa e filme primeiro (o "Filme (Título Original)" da aba de atuação é o filme, não o título original)
  // as colunas da obra de origem antes de tudo ("Obra de Origem" não é o filme; "Obra Original" não é o título original)
  for (const key of ['ob', 'obt', 'aut', 'cancao', 'comp', 'pessoa', 'genero', 'filme', 'tr', 'br', 'en', 'o', 'pais', 'dir', 'rot', 'fmt', 'dist', 'est', 'g', 't']) {
    const i = head.findIndex((h, j) => !used.has(j) && COLS[key].some(re => re.test(h)));
    if (i >= 0) { m[key] = i; used.add(i); }
  }
  return m;
}
const fmtOf = v => { const s = n(v); return /anima/.test(s) ? 'a' : /docum/.test(s) ? 'd' : s ? 'l' : ''; };
const trOf = v => { const s = n(v); return /adapt/.test(s) ? 'a' : /orig/.test(s) ? 'o' : ''; };
const genOf = v => { const s = n(v); return /^(atriz|actress|f|fem|mulher|woman|female)/.test(s) ? 'f' : /^(ator|actor|m|masc|homem|man|male)/.test(s) ? 'm' : ''; };

// a linha do cabeçalho: a primeira, entre as 5 primeiras, que tem pelo menos duas colunas conhecidas
function findHead(rows) {
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const head = (rows[i] || []).map(n); const m = mapCols(head);
    if (Object.keys(m).length >= 2) return { i, m };
  }
  return null;
}

// sheets: [{ name, rows: [[célula, ...], ...] }]. Devolve { filmes, pessoas, pre, avisos }.
export function parseSheets(sheets) {
  const out = { filmes: [], pessoas: [], pre: [], cancoes: [], obras: [], avisos: [] };
  for (const sh of sheets) {
    const h = findHead(sh.rows || []); if (!h) continue;
    const { m } = h; const rows = sh.rows.slice(h.i + 1);
    const get = (r, k) => (m[k] == null ? '' : txt(r[m[k]]));
    const pre = /pre.?lista|shortlist|pre.?selec/.test(n(sh.name));
    // canções: o título, quem compôs e o filme
    if (m.cancao != null && m.filme != null) {
      for (const r of rows) { const c = get(r, 'cancao'), f = get(r, 'filme'); if (c && f) out.cancoes.push({ n: c, f, c: get(r, 'comp') }); }
      continue;
    }
    if (m.pessoa != null && m.filme != null) {
      for (const r of rows) { const p = get(r, 'pessoa'), f = get(r, 'filme'); if (p && f) out.pessoas.push({ n: p, g: genOf(get(r, 'genero')), f }); }
      continue;
    }
    // obras de origem: as linhas com a obra (ou o autor) de um filme; numa aba só delas, o filme não entra no banco
    const obra = r => ({ ob: get(r, 'ob'), tp: get(r, 'obt'), a: get(r, 'aut') });
    const temObra = m.ob != null || m.aut != null;
    const deFilmes = ['pais', 'dir', 'rot', 'tr', 'fmt', 'dist', 'est'].some(k => m[k] != null);
    if (temObra && !deFilmes) {
      for (const r of rows) { const f = get(r, 'filme') || get(r, 'o') || get(r, 't') || get(r, 'en') || get(r, 'br'); const x = obra(r); if (f && (x.ob || x.a)) out.obras.push({ f, ...x }); }
      continue;
    }
    if (m.o == null && m.en == null && m.br == null && m.t == null) continue;
    const list = [];
    for (const r of rows) {
      // títulos com mais de uma forma ("Soudain / 急に…") valem todas para a busca; a primeira é a principal
      const o = get(r, 'o') || get(r, 't') || get(r, 'en') || get(r, 'br'); if (!o) continue;
      const f = { o, en: get(r, 'en'), br: get(r, 'br') };
      for (const k of ['pais', 'dir', 'rot', 'dist', 'est', 'g']) { const v = get(r, k); if (v) f[k] = v; }
      const tr = trOf(get(r, 'tr')), fm = fmtOf(get(r, 'fmt')); if (tr) f.tr = tr; if (fm) f.fmt = fm;
      list.push(f);
      if (temObra) { const x = obra(r); if (x.ob || x.a) out.obras.push({ f: o, ...x }); }
    }
    // na pré-lista, o país é o do comitê que escolheu o filme (o país dele em Filme Internacional)
    if (pre) out.pre.push(...list.map(f => (f.pais ? { ...f, pi: f.pais } : f))); else out.filmes.push(...list);
  }
  // a pré-lista também entra no banco de filmes (sem repetir)
  const k = f => [f.o, f.en, f.br].filter(Boolean).map(n);
  const seen = new Map(); out.filmes.forEach((f, i) => k(f).forEach(x => seen.set(x, i)));
  for (const p of out.pre) {
    const i = k(p).map(x => seen.get(x)).find(x => x != null);
    if (i == null) { out.filmes.push(p); k(p).forEach(x => seen.set(x, out.filmes.length - 1)); }
    else { const f = out.filmes[i]; for (const key of Object.keys(p)) if (!f[key] || key === 'pi') f[key] = p[key]; }
  }
  if (!out.filmes.length) out.avisos.push('Nenhuma aba de filmes encontrada: precisa de pelo menos uma coluna de título (original, em inglês ou em português).');
  const semGenero = out.pessoas.filter(p => !p.g).length;
  if (semGenero) out.avisos.push(`${semGenero} pessoas sem gênero (Ator ou Atriz): elas aparecem nas categorias de ator e de atriz.`);
  return out;
}

// lê um arquivo de planilha com a biblioteca do próprio site
export async function readCatalogFile(file) {
  const XLSX = await import('../vendor/xlsx.mjs');
  // CSV e TSV são lidos como texto (UTF-8, com acentos); as outras planilhas, como arquivo
  const plain = /\.(csv|tsv|txt)$/i.test(file.name) || /^text\//.test(file.type);
  const wb = plain ? XLSX.read((await file.text()).replace(/^﻿/, ''), { type: 'string' }) : XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheets = wb.SheetNames.map(name => ({ name, rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' }) }));
  return parseSheets(sheets);
}
