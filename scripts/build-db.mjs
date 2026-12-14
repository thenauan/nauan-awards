// ===== Gerador do banco de filmes da temporada =====
// Lê a lista oficial de filmes elegíveis da Academia ("Reminder List", em PDF ou texto), busca cada filme no
// TMDB e grava tudo o que o app usa: títulos em português do Brasil, em inglês e original, direção, elenco,
// roteiro original/adaptado, pôster, cena, fotos, IMDb e Letterboxd.
//
// Uso (na pasta do projeto):  node scripts/build-db.mjs            (ou o build-movie-db.bat)
//   Opções: --ano 2026   --dir dados   --sem-cache   --saida web/js/data-tmdb.js
// O token do TMDB fica no arquivo .env (TMDB_TOKEN=...), que nunca vai para o Git nem para o site.
//
// Arquivos de entrada (na pasta dados/; só a lista geral é obrigatória):
//   lista-geral.pdf|.txt|.csv   filmes elegíveis (um título por linha no .txt)
//   animacao.pdf|.txt           filmes de animação elegíveis
//   internacional.pdf|.txt      filmes internacionais inscritos ("País – Título")
//   atuacao.txt                 atores elegíveis ("Nome - Filme"); sem ele, usa o elenco principal do TMDB
//   cancoes.txt                 canções ("Canção - Filme", ou "Canção - Filme | Compositores")
//   ajustes.json                correções à mão (veja dados/LEIA-ME.md)
// Saídas: web/js/data-tmdb.js (usado pelo app), dados/filmes.json, dados/filmes.csv e dados/revisar.csv
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseTitles, parseIntl, parsePairs, parseCsvTitles, pickMatch, filmFromDetails, buildDb, toCsv, norm } from './tmdb-lib.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const flag = name => args.includes('--' + name);

// ---------- .env ----------
async function loadEnv() {
  try {
    const txt = await readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of txt.split(/\r?\n/)) { const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
  } catch {}
}
await loadEnv();
const TOKEN = process.env.TMDB_TOKEN;
const YEAR = +(opt('ano', process.env.ANO || '2026'));
const DIR = path.resolve(ROOT, opt('dir', 'dados'));
const CACHE = path.join(DIR, '.cache');
const exists = p => access(p).then(() => true, () => false);
if (!TOKEN) {
  console.error('Falta o token do TMDB. Crie o arquivo .env na pasta do projeto com a linha:\n  TMDB_TOKEN=seu_token_de_leitura\n(themoviedb.org → Configurações → API → "Token de leitura da API").');
  process.exit(1);
}

// ---------- leitura das listas (PDF, texto ou planilha) ----------
async function pdfText(file) {
  try {
    // o leitor de PDF avisa que não vai desenhar imagens (não precisamos delas): silencia só esses avisos
    const log = console.log;
    let pdfjs; console.log = m => { if (!String(m).startsWith('Warning:')) log(m); };
    try { pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs'); } finally { console.log = log; }
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await readFile(file)), useSystemFonts: true, verbosity: 0 }).promise;
    const lines = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const items = (await (await doc.getPage(n)).getTextContent()).items.filter(i => i.str.trim());
      // agrupa os pedaços de texto em linhas pela altura na página (e pela coluna, se houver duas)
      const rows = new Map();
      for (const it of items) { const y = Math.round(it.transform[5]); const key = [...rows.keys()].find(k => Math.abs(k - y) <= 2) ?? y; (rows.get(key) || rows.set(key, []).get(key)).push(it); }
      [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, r]) => {
        r.sort((a, b) => a.transform[4] - b.transform[4]);
        let line = ''; let lastX = null;
        for (const it of r) { const x = it.transform[4]; if (lastX !== null && x - lastX > 140) { lines.push(line.trim()); line = ''; } line += (line && !line.endsWith(' ') ? ' ' : '') + it.str; lastX = x + (it.width || 0); }
        lines.push(line.trim());
      });
    }
    return lines.join('\n');
  } catch (e) {
    if (!String(e.message).includes('Cannot find')) throw e;
    try { return (await promisify(execFile)('pdftotext', ['-layout', file, '-'])).stdout; }
    catch { throw new Error(`Para ler PDF, rode "npm install" na pasta do projeto (instala o leitor de PDF), ou salve ${path.basename(file)} como .txt.`); }
  }
}
async function readList(base, kind = 'titles') {
  for (const ext of ['.txt', '.csv', '.pdf']) {
    const file = path.join(DIR, base + ext); if (!(await exists(file))) continue;
    let text = ext === '.pdf' ? await pdfText(file) : await readFile(file, 'utf8');
    if (ext === '.pdf') await writeFile(path.join(DIR, base + '.extraido.txt'), text); // para conferir o que foi lido
    if (kind === 'intl') return parseIntl(text);
    if (kind === 'pairs') return parsePairs(text);
    return ext === '.csv' ? parseCsvTitles(text) : parseTitles(text);
  }
  return null;
}

// ---------- TMDB (com cache local, novas tentativas e poucas consultas ao mesmo tempo) ----------
const H = TOKEN.startsWith('eyJ') ? { Authorization: `Bearer ${TOKEN}`, accept: 'application/json' } : { accept: 'application/json' };
async function tmdb(p, q = {}) {
  const u = new URL((process.env.TMDB_API || 'https://api.themoviedb.org/3') + p);
  Object.entries(q).forEach(([k, v]) => v !== undefined && u.searchParams.set(k, v));
  if (!TOKEN.startsWith('eyJ')) u.searchParams.set('api_key', TOKEN);
  const key = createHash('sha1').update(u.pathname + '?' + [...u.searchParams].filter(([k]) => k !== 'api_key').map(x => x.join('=')).join('&')).digest('hex');
  const cf = path.join(CACHE, key + '.json');
  if (!flag('sem-cache') && await exists(cf)) return JSON.parse(await readFile(cf, 'utf8'));
  for (let attempt = 0; attempt < 5; attempt++) {
    const r = await fetch(u, { headers: H });
    if (r.status === 429 || r.status >= 500) { await new Promise(res => setTimeout(res, (+r.headers.get('retry-after') || 1 + attempt) * 1000)); continue; }
    if (r.status === 401) throw new Error('Token do TMDB recusado (401). Confira o TMDB_TOKEN no .env.');
    if (!r.ok) throw new Error(`TMDB ${r.status} em ${p}`);
    const j = await r.json(); await writeFile(cf, JSON.stringify(j)); return j;
  }
  throw new Error('TMDB não respondeu: ' + p);
}
async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
// Procura o título no ano da temporada; se não achar com segurança, tenta o ano anterior/seguinte e sem ano
async function findFilm(title, years) {
  let best = null;
  for (const q of [...years.flatMap(y => [{ primary_release_year: y }, { year: y }]), {}]) {
    const r = await tmdb('/search/movie', { query: title, language: 'en-US', include_adult: 'false', ...q });
    const m = pickMatch(title, r.results, YEAR);
    if (m && (!best || m.score > best.score)) best = m;
    if (best?.confidence === 'ok') break;
  }
  return best;
}
const details = id => tmdb(`/movie/${id}`, { language: 'pt-BR', append_to_response: 'credits,external_ids,keywords,translations,alternative_titles' });

// ---------- execução ----------
await mkdir(CACHE, { recursive: true });
const geral = await readList('lista-geral');
if (!geral?.length) { console.error(`Não achei a lista geral em ${path.join(DIR, 'lista-geral.pdf|.txt|.csv')}.`); process.exit(1); }
const anim = (await readList('animacao')) || [];
const intl = (await readList('internacional', 'intl')) || [];
const atuacao = (await readList('atuacao', 'pairs')) || [];
const cancoes = (await readList('cancoes', 'pairs')) || [];
let ajustes = {}; try { ajustes = JSON.parse(await readFile(path.join(DIR, 'ajustes.json'), 'utf8')); } catch {}
const forced = ajustes.filmes || {}; const renames = ajustes.titulos || {};

// Todos os títulos a buscar: a lista geral, mais os de animação e internacionais que não estiverem nela
const wanted = new Map();
const add = (title, extra = {}) => { const k = norm(title); wanted.set(k, { title, ...(wanted.get(k) || {}), ...extra }); };
geral.forEach(t => add(t));
anim.forEach(t => add(t, { anim: true }));
intl.forEach(({ title, country }) => add(title, { intl: true, country, brasil: /^(brasil|brazil)$/i.test(country) }));
console.log(`Lista: ${geral.length} filmes na geral, ${anim.length} de animação, ${intl.length} internacionais. Ano: ${YEAR}.`);

const items = [...wanted.values()];
const films = []; const review = []; let done = 0;
await pool(items, 6, async (it) => {
  const force = forced[it.title];
  if (force === null) { review.push({ titulo_na_lista: it.title, problema: 'ignorado em ajustes.json' }); return; }
  const m = force ? { id: force, confidence: 'ok', found: '(ajuste manual)' } : await findFilm(it.title, [YEAR, YEAR - 1, YEAR + 1]);
  done++; if (done % 20 === 0) console.log(`  ${done}/${items.length}…`);
  if (!m) { review.push({ titulo_na_lista: it.title, problema: 'não encontrado no TMDB' }); return; }
  const f = filmFromDetails(await details(m.id), { listTitle: it.title, confidence: m.confidence, year: YEAR });
  if (it.anim) f.animacao = true;
  if (it.brasil) f.submissao_brasil = true;
  if (it.country) f.pais_submissao = it.country; // o país que inscreveu o filme em Filme Internacional
  const rn = renames[it.title] || renames[String(f.tmdb)]; if (rn) { f.titulo = rn; f.titulo_br_oficial = true; }
  films.push(f);
  if (m.confidence !== 'ok') review.push({ titulo_na_lista: it.title, problema: `conferir: achei "${m.found}" (${m.year || 'sem ano'})`, tmdb: f.tmdb, link: `https://www.themoviedb.org/movie/${f.tmdb}` });
  if (!f.titulo_br_oficial) review.push({ titulo_na_lista: it.title, problema: 'sem título brasileiro no TMDB (usando o em inglês)', tmdb: f.tmdb, link: `https://www.themoviedb.org/movie/${f.tmdb}` });
});
// O mesmo filme achado por dois títulos da lista entra uma vez só
const uniq = [...new Map(films.map(f => [f.tmdb, f])).values()].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'));
const db = buildDb(uniq, { atuacao, cancoes, ajustesRoteiro: ajustes.roteiro || {}, creditos: ajustes.creditos || {} });

const js = `// Gerado por scripts/build-db.mjs em ${new Date().toISOString()} a partir da lista da Academia (${uniq.length} filmes, ano ${YEAR}).
// Não edite à mão: rode o gerador de novo (as correções vão em dados/ajustes.json).
export const DB_TMDB = ${JSON.stringify({ geradoEm: new Date().toISOString(), ano: YEAR, pools: db.pools, images: db.images, people: db.people, meta: db.meta, aliases: db.aliases, roteiro: db.roteiroTipo, compositores: { ...db.compositores, ...(ajustes.compositores || {}) } })};
`;
await writeFile(path.resolve(ROOT, opt('saida', 'web/js/data-tmdb.js')), js);
await writeFile(path.join(DIR, 'filmes.json'), JSON.stringify(uniq, null, 2));
await writeFile(path.join(DIR, 'filmes.csv'), toCsv(uniq, [
  ['nome_app', 'Título no app'], ['titulo_en', 'Título em inglês'], ['titulo_original', 'Título original'], ['ano', 'Ano'], ['estreia', 'Estreia'],
  [f => f.brasileiro || f.submissao_brasil, 'Brasileiro'], ['animacao', 'Animação'], [f => (f.roteiro === 'radap' ? 'Adaptado' : 'Original'), 'Roteiro'], ['roteiro_motivo', 'Por quê'],
  ['direcao', 'Direção'], ['producao', 'Produção'], ['roteiristas', 'Roteiro'], ['autores_obra', 'Autores da obra'], [f => f.elenco.slice(0, 6).map(c => c.nome), 'Elenco'], ['imdb', 'IMDb'], ['letterboxd', 'Letterboxd'], ['tmdb', 'TMDB'],
  ['titulo_na_lista', 'Título na lista da Academia'], ['confianca', 'Confiança'],
]));
await writeFile(path.join(DIR, 'revisar.csv'), toCsv(review, [['titulo_na_lista', 'Título na lista'], ['problema', 'O que conferir'], ['tmdb', 'TMDB'], ['link', 'Link']]));
const c = Object.fromEntries(Object.entries(db.pools).map(([k, v]) => [k, v.length]));
console.log(`\nPronto: ${uniq.length} filmes.`);
console.log(`Categorias: filme ${c.filme}, brasileiro ${c.br}, internacional ${c.intl}, animação ${c.anim}, documentário ${c.doc}, ator ${c.ator}, atriz ${c.atriz}, direção ${c.direcao}, roteiro original ${c.rorig}, adaptado ${c.radap}, canção ${c.cancao}.`);
console.log(`Para conferir: ${review.length} item(ns) em dados/revisar.csv. Tabela completa em dados/filmes.csv.`);
