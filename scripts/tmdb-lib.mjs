// ===== Funções do gerador do banco de filmes (sem acesso à internet; testáveis sozinhas) =====
// Lê as listas oficiais da Academia (texto extraído do PDF), escolhe o filme certo nos resultados do TMDB
// e monta as listas de sugestões de cada categoria do app.

export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[’'`´]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

function bigrams(s) { const a = []; for (let i = 0; i < s.length - 1; i++) a.push(s.slice(i, i + 2)); return a; }
export function similarity(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a), B = bigrams(b), m = {};
  B.forEach(x => { m[x] = (m[x] || 0) + 1; });
  let hit = 0; A.forEach(x => { if (m[x] > 0) { hit++; m[x]--; } });
  return 2 * hit / (A.length + B.length);
}

// ---------- listas da Academia ----------
// Linhas que não são títulos: cabeçalhos, rodapés, números de página, letras de seção, datas
const NOISE = [
  /^\d+$/, /^page \d+/i, /^\d+ of \d+$/i, /^-+\s*\d+\s*-+$/, /^[a-z]$/i, /^#$/,
  /academy awards?/i, /reminder list/i, /eligible (for|in)/i, /^oscars?(\.org)?$/i, /academy of motion picture/i,
  /^(january|february|march|april|may|june|july|august|september|october|november|december)\b.*\d{4}$/i,
  /©|®|™/, /^(title|film|country|distributor|feature|productions?)s?:?$/i, /^\(continued\)$/i,
];
const toTitleCase = s => s.toLowerCase().replace(/(^|[\s:(\-–—"“/])([a-zà-ÿ])/g, (m, p, c) => p + c.toUpperCase());
export function cleanTitle(line) {
  let t = String(line).replace(/\s+/g, ' ').trim();
  t = t.replace(/^[•·▪\-–—*]\s*/, '').replace(/^\d+[.)]\s+/, '');      // marcadores e numeração
  t = t.replace(/\s*\[[^\]]*\]\s*$/, '').trim();                          // [distribuidora] no fim
  if (t.length > 3 && t === t.toUpperCase() && /[A-Z]/.test(t)) t = toTitleCase(t); // TÍTULO EM CAIXA ALTA
  return t;
}
export function parseTitles(text) {
  const seen = new Set(); const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const t = cleanTitle(raw);
    if (t.length < 2 || NOISE.some(r => r.test(t))) continue;
    const k = norm(t); if (!k || seen.has(k)) continue;
    seen.add(k); out.push(t);
  }
  return out;
}
// Filme Internacional: cada linha traz o país e o título ("Brazil – The Secret Agent", "Brazil: ...",
// "The Secret Agent (Brazil)" ou "Brazil, The Secret Agent")
export function parseIntl(text) {
  const out = []; const seen = new Set();
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim(); if (!line || NOISE.some(r => r.test(line))) continue;
    let country = '', title = '';
    let m = line.match(/^(.+?)\s*[–—:]\s+(.+)$/) || line.match(/^(.+?)\s+-\s+(.+)$/);
    if (m) { country = m[1]; title = m[2]; }
    else if ((m = line.match(/^(.+)\s+\(([^)]+)\)$/))) { title = m[1]; country = m[2]; }
    else if ((m = line.match(/^([A-Z][A-Za-z .'’]+),\s+(.+)$/))) { country = m[1]; title = m[2]; }
    else continue;
    title = cleanTitle(title); const k = norm(title);
    if (!k || seen.has(k)) continue; seen.add(k);
    out.push({ country: country.trim(), title });
  }
  return out;
}
// Atuação e canções (opcionais): "Nome - Filme" por linha
export function parsePairs(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim(); if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(.+?)\s+[-–—]\s+(.+)$/); if (!m) continue;
    out.push({ name: m[1].trim(), film: m[2].trim() });
  }
  return out;
}
// Planilha simples (CSV com ; ou ,): usa a primeira coluna como título, ou a coluna "titulo"/"title"
export function parseCsvTitles(text) {
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter(Boolean); if (!lines.length) return [];
  const sep = (lines[0].match(/;/g) || []).length >= (lines[0].match(/,/g) || []).length ? ';' : ',';
  const head = lines[0].split(sep).map(h => norm(h));
  const col = Math.max(0, head.findIndex(h => ['titulo', 'title', 'filme', 'film'].includes(h)));
  const start = head.some(h => ['titulo', 'title', 'filme', 'film'].includes(h)) ? 1 : 0;
  return parseTitles(lines.slice(start).map(l => (l.split(sep)[col] || '').replace(/^"|"$/g, '')).join('\n'));
}

// ---------- escolher o filme certo na busca do TMDB ----------
// Nota: título igual (no idioma da lista ou no original) vale mais; estreia no ano da temporada também.
export function pickMatch(query, results, year) {
  let best = null;
  for (const r of results || []) {
    const sim = Math.max(similarity(query, r.title), similarity(query, r.original_title));
    const y = +(r.release_date || '').slice(0, 4);
    const yearScore = !y ? 0 : y === year ? 0.25 : Math.abs(y - year) === 1 ? 0.12 : -0.3;
    const pop = Math.min(0.1, Math.log10(1 + (r.vote_count || 0)) / 40);
    const score = sim + yearScore + pop;
    if (!best || score > best.score) best = { r, score, sim, y };
  }
  if (!best) return null;
  const confidence = best.sim === 1 && best.y && Math.abs(best.y - year) <= 1 ? 'ok' : best.sim >= 0.8 ? 'provavel' : 'revisar';
  return { id: best.r.id, confidence, score: +best.score.toFixed(3), found: best.r.title, year: best.y || null };
}

// ---------- montar o filme a partir dos detalhes do TMDB ----------
const ADAPT_JOBS = ['novel', 'book', 'comic book', 'characters', 'play', 'short story', 'graphic novel', 'source material', 'based on', 'author', 'musical', 'theatre play', 'idea'];
const ADAPT_KEYWORDS = /based on (novel|book|comic|manga|play|musical|short story|graphic novel|memoir|video game|tv series|song|poem|article|children'?s book|young adult novel)|remake|sequel|adaptation|live action remake|literary adaptation/i;
const IMG = (p, size) => p ? `https://image.tmdb.org/t/p/${size}${p}` : null;
export function filmFromDetails(det, { listTitle = '', confidence = 'ok', year } = {}) {
  const tr = det.translations?.translations || [];
  const trTitle = (lang, region) => tr.find(t => t.iso_639_1 === lang && t.iso_3166_1 === region)?.data?.title?.trim() || '';
  const altBR = (det.alternative_titles?.titles || []).find(t => t.iso_3166_1 === 'BR')?.title?.trim() || '';
  const en = trTitle('en', 'US') || (det.original_language === 'en' ? det.original_title : '') || det.title_en || '';
  const ptBR = trTitle('pt', 'BR') || altBR;
  const crew = det.credits?.crew || []; const cast = (det.credits?.cast || []).slice().sort((a, b) => a.order - b.order);
  const writing = crew.filter(c => c.department === 'Writing');
  const keywords = (det.keywords?.keywords || det.keywords?.results || []).map(k => k.name);
  const adapted = writing.some(c => ADAPT_JOBS.includes(String(c.job).toLowerCase())) || keywords.some(k => ADAPT_KEYWORDS.test(k));
  const countries = (det.production_countries || []).map(c => c.iso_3166_1);
  return {
    tmdb: det.id,
    titulo: ptBR || en || det.original_title,           // como aparece no app (português do Brasil quando existe)
    titulo_br_oficial: !!ptBR,
    titulo_en: en || det.original_title,
    titulo_original: det.original_title,
    idioma_original: det.original_language,
    ano: +(det.release_date || '').slice(0, 4) || year || null,
    estreia: det.release_date || '',
    paises: countries,
    brasileiro: countries.includes('BR'),
    animacao: (det.genres || []).some(g => g.id === 16),
    documentario: (det.genres || []).some(g => g.id === 99),
    roteiro: adapted ? 'radap' : 'rorig',
    roteiro_motivo: adapted ? (writing.find(c => ADAPT_JOBS.includes(String(c.job).toLowerCase()))?.job || keywords.find(k => ADAPT_KEYWORDS.test(k))) : '',
    direcao: crew.filter(c => c.job === 'Director').map(c => c.name),
    fotos: Object.fromEntries([...cast.slice(0, 10), ...crew.filter(c => c.job === 'Director')].filter(c => c.profile_path).map(c => [c.name, IMG(c.profile_path, 'w342')])),
    roteiristas: [...new Set(writing.filter(c => ['Screenplay', 'Writer', 'Script'].includes(c.job)).map(c => c.name))],
    autores_obra: [...new Set(writing.filter(c => ADAPT_JOBS.includes(String(c.job).toLowerCase()) && !['idea', 'characters'].includes(String(c.job).toLowerCase())).map(c => c.name))],
    producao: [...new Set(crew.filter(c => c.job === 'Producer').map(c => c.name))],
    produtoras: (det.production_companies || []).map(c => c.name).slice(0, 2),
    elenco: cast.slice(0, 10).map(c => ({ nome: c.name, genero: c.gender === 1 ? 'f' : c.gender === 2 ? 'm' : '', ordem: c.order })),
    imdb: det.external_ids?.imdb_id || det.imdb_id || '',
    wikidata: det.external_ids?.wikidata_id || '',
    letterboxd: `https://letterboxd.com/tmdb/${det.id}`,
    poster: IMG(det.poster_path, 'w500'),
    backdrop: IMG(det.backdrop_path, 'w1280'),
    titulo_na_lista: listTitle,
    confianca: confidence,
  };
}

const PAISES = (() => { try { return new Intl.DisplayNames(['pt-BR'], { type: 'region' }); } catch { return null; } })();
const paisPt = iso => { try { return PAISES?.of(iso) || iso; } catch { return iso; } };

// ---------- montar as listas do app ----------
// filmes: saída de filmFromDetails; extras: { intl:[títulos], anim:[títulos], atuacao:[{name,film}], cancoes:[{name,film}] }
// creditos: correções à mão por filme ({ producao, roteiro, baseado, distribuidora }), de dados/ajustes.json
export function buildDb(films, { atuacao = [], cancoes = [], elencoPorFilme = 8, ajustesRoteiro = {}, creditos = {} } = {}) {
  // Títulos únicos: dois filmes com o mesmo nome em português ganham o ano entre parênteses
  const byTitle = new Map(); films.forEach(f => { const k = norm(f.titulo); byTitle.set(k, (byTitle.get(k) || 0) + 1); });
  films.forEach(f => { f.nome_app = byTitle.get(norm(f.titulo)) > 1 ? `${f.titulo} (${f.ano})` : f.titulo; });
  const aliases = {}; // título normalizado em qualquer idioma -> nome no app
  const addAlias = (a, to) => { const k = norm(a); if (k && !(k in aliases)) aliases[k] = to; };
  films.forEach(f => [f.nome_app, f.titulo, f.titulo_en, f.titulo_original, f.titulo_na_lista].forEach(a => addAlias(a, f.nome_app)));
  const filmName = t => aliases[norm(t)] || t;

  const pools = { filme: [], br: [], intl: [], anim: [], doc: [], ator: [], atriz: [], atorc: [], atrizc: [], direcao: [], roteiro: [], rorig: [], radap: [], cancao: [] };
  const images = {}, meta = {}, roteiroTipo = {}, people = {};
  const push = (k, v) => { if (v && !pools[k].includes(v)) pools[k].push(v); };
  for (const f of films) {
    const t = f.nome_app;
    push('filme', t); push('roteiro', t);
    if (f.brasileiro || f.submissao_brasil) push('br', t); else push('intl', t);
    if (f.animacao) push('anim', t);
    if (f.documentario) push('doc', t);
    const tipo = ajustesRoteiro[t] || ajustesRoteiro[f.titulo_na_lista] || f.roteiro; roteiroTipo[t] = tipo; push(tipo, t);
    f.direcao.forEach(d => push('direcao', `${d} - ${t}`));
    if (!atuacao.length) f.elenco.slice(0, elencoPorFilme).forEach(c => {
      const v = `${c.nome} - ${t}`;
      if (c.genero !== 'm') { push('atriz', v); push('atrizc', v); }  // sem gênero informado: entra nas duas
      if (c.genero !== 'f') { push('ator', v); push('atorc', v); }
    });
    images[t] = { poster: f.poster, backdrop: f.backdrop };
    Object.entries(f.fotos || {}).forEach(([n, url]) => { if (!people[norm(n)]) people[norm(n)] = url; });
    // país de origem (o que inscreveu o filme, quando veio da lista internacional; senão o 1º país de produção) e direção
    const pais = f.pais_submissao || (f.paises?.[0] ? paisPt(f.paises[0]) : '');
    // créditos para a apresentação e os envelopes: produção (Melhor Filme), roteiro e os autores da obra adaptada
    const cr = creditos[t] || creditos[f.titulo_na_lista] || {};
    meta[t] = { en: f.titulo_en, original: f.titulo_original, ano: f.ano, tmdb: f.tmdb, imdb: f.imdb, letterboxd: f.letterboxd, pais, direcao: (f.direcao || []).join(', '),
      producao: cr.producao || (f.producao || []).join(', '), roteiro: cr.roteiro || (f.roteiristas || []).join(', '), autores: (f.autores_obra || []).join(', '), ...(cr.baseado ? { baseado: cr.baseado } : {}),
      ...(cr.distribuidora || f.produtoras?.length ? { distribuidora: cr.distribuidora || f.produtoras.join(', ') } : {}) };
  }
  // Lista oficial de atuação (quando existe): "Nome - Filme", o filme em qualquer idioma
  for (const p of atuacao) {
    const v = `${p.name} - ${filmName(p.film)}`;
    const g = films.find(f => f.nome_app === filmName(p.film))?.elenco.find(c => norm(c.nome) === norm(p.name))?.genero || '';
    if (g !== 'm') { push('atriz', v); push('atrizc', v); }
    if (g !== 'f') { push('ator', v); push('atorc', v); }
  }
  // canções: "Canção - Filme", ou "Canção - Filme | Compositores" para os créditos
  const compositores = {};
  for (const c of cancoes) {
    const [film, by] = c.film.split(/\s*\|\s*/); const v = `${c.name} - ${filmName(film)}`;
    push('cancao', v); if (by) compositores[v] = by;
  }
  return { pools, images, meta, aliases, roteiroTipo, people, compositores };
}

// ---------- CSV (abre direto no Excel em português: ponto e vírgula e acentos) ----------
export function toCsv(rows, cols) {
  const cell = v => { const s = Array.isArray(v) ? v.join(', ') : v === true ? 'sim' : v === false ? 'não' : String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '﻿' + [cols.map(c => c[1]).join(';'), ...rows.map(r => cols.map(c => cell(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(';'))].join('\r\n') + '\r\n';
}
