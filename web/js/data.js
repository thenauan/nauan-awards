// Categorias, ordem e banco de sugestões.
// O banco de verdade vem de data-tmdb.js, gerado por scripts/build-db.mjs a partir da lista da Academia e do TMDB.
// Enquanto ele não existe, o app usa o banco de EXEMPLO abaixo.
import { DB_TMDB } from './data-tmdb.js';
// O banco padrão de filmes e pessoas (convertido de uma planilha por scripts/banco-planilha.mjs).
// O admin pode trocar por outra planilha em Configurações → Dados; ela vem de settings.award.banco.
import { CATALOG_DEFAULT } from './catalog-default.js';

// As categorias, a ordem e as regras ficam no motor da premiação (award.js), editáveis no painel.
import { CATS, ORDER, CEREMONY_ORDER, AWARD, isPair, isPerson, principal, isExtra } from './award.js';
import { bySort, sortKey, norm, split } from './util.js';
export { CATS, ORDER, CEREMONY_ORDER };


// Período de elegibilidade (o mesmo do Oscar 2027, 99ª edição). Vale a data do lançamento internacional.
export const ELIGIBILITY = {
  short: 'Lançados em 2026 (vale a estreia internacional).',
  long: 'Lançados de 1º/1 a 31/12/2026, pela estreia internacional (como o Oscar 2027). Em Filme Brasileiro vale a estreia no Brasil.',
  br: 'Lançados no Brasil em 2026 (vale a estreia aqui).',
};

// Recorde histórico de indicações num só ano. Se um filme passar dele, o painel gera a imagem de "mais indicado da história".
// Quando o recorde mudar, atualize aqui.
export const RECORD = { film: 'Pobres Criaturas', noms: 7, year: 2024, bestPicture: true }; // ano da edição (o mesmo do Oscar)

// Melhor Filme Internacional: nas indicações, escolhe-se só entre os pré-selecionados (até 5, em ordem).
// COLE AQUI os 15 pré-selecionados, com o título como aparece no app e o país de origem, assim:
//   { t: 'O Agente Secreto', pais: 'Brasil' },
// Enquanto a lista estiver vazia, o app usa os filmes do banco nesta categoria.
const INTL_PRESELECTED = [];

// Regras (o texto muda conforme a fase: nas indicações se indica; na votação e no bolão se vota)
export const rulesFor = phase => {
  // fase nova (pré-lista): escolhe-se da lista que saiu das indicações, em ordem de preferência
  if (isExtra(phase)) return [
    { t: 'Quem participa', d: 'Quem o organizador chamou para esta fase. Você vê só as categorias em que vota.' },
    { t: 'Quem concorre', d: 'Só os nomes da lista de cada categoria, que saiu das indicações.' },
    { t: 'Obrigatório', d: 'Nada: escolha nas categorias que quiser.' },
    { t: 'A ordem importa', d: 'O 1º é o favorito; se ele não precisar do seu voto, o voto passa ao próximo.' },
    { t: 'Editar', d: 'Até o fim da fase, com e-mail e PIN.' },
    { t: 'Sigilo', d: `Só ${AWARD.dono || 'quem organiza'} vê, na apuração.` },
  ];
  const ind = phase === 'ind';
  const req = ORDER[phase]?.filter(k => CATS[k].req).map(k => CATS[k].n) || [];
  const closed = ind ? ORDER.ind.filter(k => CATS[k].fechada).map(k => `${CATS[k].n.replace(/^Melhor /, '')}: só os ${listOf(k).length} pré-selecionados.`).join(' ') : '';
  const ranked = phase === 'win' ? ORDER.win.filter(k => CATS[k].voto !== 'simples').map(k => ` Em ${CATS[k].n}, ordene todos.`).join('') : '';
  return [
    { t: 'Quem participa', d: 'Qualquer pessoa com o link, uma conta por pessoa.' },
    phase === 'bolao' ? { t: 'Os indicados', d: 'Os finalistas das indicações.' } : { t: 'Quem concorre', d: AWARD.elegLongo || ELIGIBILITY.long },
    { t: 'Obrigatório', d: req.length ? `Só ${req.join(' e ')}.` : 'Nada: participe do que quiser.' },
    ind ? { t: 'A ordem importa', d: ('O 1º é o favorito; se ele não precisar do seu voto, o voto passa ao próximo. ' + closed).trim() }
      : phase === 'win' ? { t: 'Um voto por categoria', d: 'Escolha seu favorito.' + ranked }
      : { t: 'Bolão', d: 'Cada acerto vale 1 ponto. No empate, vence quem fechou antes.' },
    { t: 'Editar', d: 'Até o fim da fase, com e-mail e PIN.' },
    { t: 'Sigilo', d: `Só ${AWARD.dono || 'quem organiza'} vê, na apuração.` },
  ];
};


// Banco de sugestões de EXEMPLO (usado até gerar o banco real). Formato de pessoas/canções: "Nome - Filme".
const EXEMPLO = {
  filme:  ['Ainda Estou Aqui','Anora','O Brutalista','Um Completo Desconhecido','Conclave','Duna: Parte Dois','Emilia Pérez','Nickel Boys','A Substância','Wicked'],
  br:     ['Ainda Estou Aqui','O Agente Secreto','Malu','Manas','Motel Destino','Baby'],
  intl:   ['Anora','O Brutalista','Conclave','Emilia Pérez','Flow','A Semente do Fruto Sagrado','A Garota da Agulha'],
  anim:   ['Arco','Demon Slayer: Castelo Infinito','Guerreiras do K-Pop','Ne Zha 2','Zootopia 2','Elio'],
  doc:    ['No Other Land','Porcelain War','Sugarcane','Black Box Diaries',"Soundtrack to a Coup d'Etat",'Apocalipse nos Trópicos'],
  ator:   ['Adrien Brody - O Brutalista','Timothée Chalamet - Um Completo Desconhecido','Colman Domingo - Sing Sing','Ralph Fiennes - Conclave','Sebastian Stan - O Aprendiz','Selton Mello - Ainda Estou Aqui'],
  atriz:  ['Cynthia Erivo - Wicked','Karla Sofía Gascón - Emilia Pérez','Mikey Madison - Anora','Demi Moore - A Substância','Fernanda Torres - Ainda Estou Aqui'],
  atorc:  ['Yura Borisov - Anora','Kieran Culkin - A Verdadeira Dor','Edward Norton - Um Completo Desconhecido','Guy Pearce - O Brutalista','Jeremy Strong - O Aprendiz'],
  atrizc: ['Monica Barbaro - Um Completo Desconhecido','Ariana Grande - Wicked','Felicity Jones - O Brutalista','Isabella Rossellini - Conclave','Zoe Saldaña - Emilia Pérez'],
  direcao:['Sean Baker - Anora','Brady Corbet - O Brutalista','Jacques Audiard - Emilia Pérez','Coralie Fargeat - A Substância','James Mangold - Um Completo Desconhecido','Walter Salles - Ainda Estou Aqui','Edward Berger - Conclave','Denis Villeneuve - Duna: Parte Dois'],
  rorig:  ['Anora','O Brutalista','A Verdadeira Dor','Setembro 5','A Substância'],
  radap:  ['Um Completo Desconhecido','Conclave','Emilia Pérez','Nickel Boys','Sing Sing'],
  cancao: ['El Mal - Emilia Pérez','The Journey - Diane Warren: Relentless','Like a Bird - Sing Sing','Mi Camino - Emilia Pérez','Never Too Late - Elton John: Never Too Late'],
};
const GEN = DB_TMDB.pools;
// Banco em uso: o gerado (quando existe) ou o de exemplo. Canções vêm do gerado só se houver cancoes.txt
export const USING_REAL_DB = !!(GEN && GEN.filme && GEN.filme.length);
export const POOLS = USING_REAL_DB ? { ...EXEMPLO, ...GEN } : { ...EXEMPLO };
// Pré-lista de Filme Internacional (as indicações escolhem só entre estes)
const INTL_SHORTLIST_DEF = (INTL_PRESELECTED.length ? INTL_PRESELECTED.map(x => (typeof x === 'string' ? x : x.t)) : POOLS.intl).slice(0, 15);
export const INTL_SHORTLIST = INTL_SHORTLIST_DEF; // muda no lugar quando o banco muda
// As opções de uma categoria: a lista própria (do painel), a pré-lista da temporada ou o banco de sugestões.
// Categorias novas sem banco usam o banco da categoria principal (no 'par', ficam só com o que se digita).
export const listOf = k => (CATS[k]?.lista?.length ? CATS[k].lista : CATS[k]?.pre ? INTL_SHORTLIST_DEF : null);
export const poolOf = k => listOf(k) || POOLS[k] || (isPair(k) ? [] : POOLS[principal()] || POOLS.filme || []);
POOLS.roteiro = [...new Set([...(USING_REAL_DB ? GEN.roteiro || [] : []), ...(POOLS.rorig || []), ...(POOLS.radap || [])])];
// Documentário é não ficção: não concorre em roteiro
{ const docs = new Set(POOLS.doc || []); for (const k of ['rorig', 'radap', 'roteiro']) if (POOLS[k]) POOLS[k] = POOLS[k].filter(t => !docs.has(t)); }

// Tipo de roteiro de cada filme (separa Original e Adaptado na final)
export const ROTEIRO_TIPO = USING_REAL_DB && DB_TMDB.roteiro ? { ...DB_TMDB.roteiro } : Object.fromEntries([
  ...POOLS.rorig.map(t => [t, 'rorig']),
  ...POOLS.radap.map(t => [t, 'radap']),
]);

// Imagens por título de filme ({ poster, backdrop }) e fotos de pessoas (pelo nome); vêm do TMDB.
// Para acrescentar à mão (ex.: fotos dos indicados), coloque em IMAGES_EXTRA / PEOPLE_EXTRA.
const IMAGES_EXTRA = {};
const PEOPLE_EXTRA = {};
export const IMAGES = { ...(DB_TMDB.images || {}), ...IMAGES_EXTRA };
// Títulos em outros idiomas, ano, país, direção e links (IMDb, Letterboxd) de cada filme
export const META = DB_TMDB.meta || {};
// País de origem à mão (vale sobre o do banco); os da pré-lista de Filme Internacional entram aqui sozinhos
const PAIS_EXTRA = USING_REAL_DB ? {} : { 'Anora': 'Estados Unidos', 'O Brutalista': 'Estados Unidos', 'Conclave': 'Reino Unido', 'Emilia Pérez': 'França', 'Flow': 'Letônia', 'A Semente do Fruto Sagrado': 'Irã', 'A Garota da Agulha': 'Dinamarca' };
INTL_PRESELECTED.forEach(x => { if (x && typeof x === 'object' && x.pais) PAIS_EXTRA[x.t] = x.pais; });

// ---------- títulos em qualquer idioma levam ao mesmo filme ----------
// Mesma normalização do gerador: sem acentos, minúsculas, só letras e números
export const akey = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`´]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const ALIASES = DB_TMDB.aliases || {};
const PEOPLE = Object.fromEntries(Object.entries({ ...(DB_TMDB.people || {}), ...PEOPLE_EXTRA }).map(([k, v]) => [akey(k), v]));
export const peoplePhoto = name => PEOPLE[akey(name)] || null;
// ---------- fotos dos filmes e das pessoas (Configurações → Fotos) ----------
// Um arquivo JSON no Storage, apontado em settings.award.fotos.ref: { em, filmes: { "Título no app": { p: pôster, b: fundo } },
// pessoas: { "Nome": foto } }. Vem do TMDB e o admin pode trocar qualquer uma. Vale sobre o banco gerado (data-tmdb.js).
export const PHOTOS = { filmes: {}, pessoas: {}, manual: {} };
const BASE_IMAGES = { ...IMAGES }; const BASE_PEOPLE = { ...PEOPLE };
export function applyPhotos(map) {
  PHOTOS.filmes = map?.filmes || {}; PHOTOS.pessoas = map?.pessoas || {}; PHOTOS.manual = map?.manual || {}; // manual: as trocadas à mão
  Object.keys(IMAGES).forEach(k => delete IMAGES[k]); Object.assign(IMAGES, BASE_IMAGES);
  Object.keys(PEOPLE).forEach(k => delete PEOPLE[k]); Object.assign(PEOPLE, BASE_PEOPLE);
  for (const [t, f] of Object.entries(PHOTOS.filmes)) if (f?.p || f?.b) IMAGES[t] = { ...(IMAGES[t] || {}), ...(f.p ? { poster: f.p } : {}), ...(f.b ? { backdrop: f.b } : {}) };
  for (const [n, u] of Object.entries(PHOTOS.pessoas)) if (u) PEOPLE[akey(n)] = u;
}
let photosRef = null;
export async function loadPhotos(award) {
  const ref = award?.fotos?.ref || '';
  if (ref === photosRef) return; photosRef = ref;
  if (!ref) return applyPhotos(null);
  try { const { mediaText } = await import('./media.js'); applyPhotos(JSON.parse(await mediaText(ref))); } catch { photosRef = null; }
}
// a chave de um título: sem acento e sem maiúsculas; em outros alfabetos (japonês, coreano, árabe…), o próprio texto
const fkey = s => akey(s) || String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
export const canonFilm = t => ALIASES[fkey(t)] || t;
// Valor como o app guarda: filme pelo título no app; pessoa/canção como "Nome - Filme" (com o filme no título do app)
// Linha de descrição de cada indicado, como no Oscar: a pessoa ou a canção leva o filme; o Filme Internacional,
// o país de origem; os demais filmes, a direção (ou o ano, quando a direção não é conhecida)
let DIRECTORS = {};
const indexDirectors = () => { const m = {}; (POOLS.direcao || []).forEach(x => { const i = x.indexOf(' - '); if (i > 0) (m[x.slice(i + 3)] ||= []).push(...x.slice(0, i).split(/\s*,\s*|\s+e\s+/)); }); DIRECTORS = m; };
indexDirectors();
// Filme Internacional: um país só, o que escolheu o filme (o do comitê, na pré-lista; senão o primeiro país de origem)
const firstOf = v => String(v || '').split(/\s*[,/;]\s*/)[0].replace(/\s*\(.*?\)\s*/g, '').trim();
export const countryOf = film => firstOf(PAIS_EXTRA[film] || META[film]?.paisIntl || META[film]?.pais || '');
export const directorsOf = film => (META[film]?.direcao ? META[film].direcao.split(/\s*,\s*/) : (DIRECTORS[film] || []));
export function describe(cat, v) {
  if (isPair(cat)) { const i = String(v).indexOf(' - '); return i > 0 ? String(v).slice(i + 3) : ''; }
  const film = canonFilm(v);
  if (cat === 'intl') return countryOf(film);
  const c = creditsOf(film); const year = c.ano ? String(c.ano) : '';
  // roteiro: quem escreveu e, embaixo, no adaptado, a obra de origem (a mesma legenda da apresentação)
  if (scriptCat(cat)) return [c.roteiro && 'Escrito por ' + andList(c.roteiro), cat !== 'rorig' && baseLine(c)].filter(Boolean).join('\n') || year;
  const d = dirCat(cat) ? andList(directorsOf(film)) : '';
  return d ? 'Dirigido por ' + d : (prodLine(c) || year);
}
// Como no Oscar: a direção só aparece onde o filme é premiado como obra de quem dirigiu (Internacional,
// Animação, Documentário e os curtas); no roteiro aparece quem escreveu; nos demais, a produção.
export const dirCat = k => k === 'intl' || k === 'anim' || k === 'doc' || /^curta/.test(k);
export const scriptCat = k => k === 'rorig' || k === 'radap' || k === 'roteiro';
const prodLine = c => c.producao ? 'Produzido por ' + andList(c.producao) : firstOf(c.estudio) ? 'Produzido por ' + firstOf(c.estudio) : firstOf(c.distribuidora) ? 'Distribuído por ' + firstOf(c.distribuidora) : '';

// ---------- créditos completos (apresentação ao vivo, cartões dos envelopes, divulgação) ----------
// Até duas linhas, separadas por "\n":
//   Melhor Filme      Produzido por… (nunca a direção, como no Oscar)
//   Internacional     o país / Dirigido por…
//   Animação, Doc.    Dirigido por… / Produzido por… (e os curtas)
//   Roteiro Original  Escrito por…
//   Roteiro Adaptado  Escrito por… / Baseado no livro…, de…
//   Canção            o filme / Composta por…
//   atuação, direção  o filme
//   os demais filmes  Produzido por… (ou o ano)
// Os créditos vêm do banco gerado (produção, roteiro e autores da obra, pelo TMDB) e das correções à mão:
// dados/ajustes.json no banco real, ou CREDITS_EXTRA / SONGS_EXTRA aqui. O admin ainda pode reescrever o
// subtítulo de cada indicado na aba Apresentação.
export const andList = v => { const a = (Array.isArray(v) ? v : String(v || '').split(/\s*,\s*/)).filter(Boolean); return a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || ''; };
// Por filme: producao e roteiro (nomes separados por vírgula), baseado (o que vem depois de "Baseado ")
// e distribuidora (ou produtora: o subtítulo de Melhor Filme e dos filmes nas imagens de divulgação).
const CREDITS_EXTRA = USING_REAL_DB ? {} : {
  'Anora': { distribuidora: 'Neon', producao: 'Alex Coco, Samantha Quan, Sean Baker', roteiro: 'Sean Baker' },
  'O Brutalista': { distribuidora: 'A24', producao: 'Nick Gordon, Brian Young, Andrew Morrison, D.J. Gugenheim, Brady Corbet', roteiro: 'Brady Corbet, Mona Fastvold' },
  'Conclave': { distribuidora: 'Focus Features', producao: 'Tessa Ross, Juliette Howell, Michael A. Jackman', roteiro: 'Peter Straughan', baseado: 'no livro Conclave, de Robert Harris' },
  'Ainda Estou Aqui': { distribuidora: 'Sony Pictures', producao: 'Maria Carlota Bruno, Rodrigo Teixeira', roteiro: 'Murilo Hauser, Heitor Lorega', baseado: 'no livro Ainda Estou Aqui, de Marcelo Rubens Paiva' },
  'Um Completo Desconhecido': { distribuidora: 'Searchlight Pictures', producao: 'Fred Berger, James Mangold, Alex Heineman', roteiro: 'James Mangold, Jay Cocks', baseado: 'no livro Dylan Goes Electric!, de Elijah Wald' },
  'Emilia Pérez': { distribuidora: 'Netflix', producao: 'Pascal Caucheteux, Jacques Audiard', roteiro: 'Jacques Audiard', baseado: 'no livro Écoute, de Boris Razon' },
  'Nickel Boys': { distribuidora: 'Amazon MGM Studios', producao: 'Dede Gardner, Jeremy Kleiner, Joslyn Barnes', roteiro: 'RaMell Ross, Joslyn Barnes', baseado: 'no livro O Reformatório Nickel, de Colson Whitehead' },
  'Sing Sing': { roteiro: 'Clint Bentley, Greg Kwedar', baseado: 'no artigo The Sing Sing Follies, de John H. Richardson' },
  'A Substância': { distribuidora: 'Mubi', producao: 'Coralie Fargeat, Tim Bevan, Eric Fellner', roteiro: 'Coralie Fargeat' },
  'A Verdadeira Dor': { roteiro: 'Jesse Eisenberg' },
  'Setembro 5': { roteiro: 'Moritz Binder, Tim Fehlbaum' },
  'Duna: Parte Dois': { distribuidora: 'Warner Bros.', producao: 'Mary Parent, Cale Boyter, Tanya Lapointe, Denis Villeneuve' },
  'Wicked': { distribuidora: 'Universal Pictures', producao: 'Marc Platt' },
};
// Por canção ("Canção - Filme", como no app): quem compôs
const SONGS_EXTRA = USING_REAL_DB ? {} : {
  'El Mal - Emilia Pérez': 'Clément Ducol, Camille, Jacques Audiard',
  'Mi Camino - Emilia Pérez': 'Camille, Clément Ducol',
  'The Journey - Diane Warren: Relentless': 'Diane Warren',
  'Like a Bird - Sing Sing': 'Abraham Alexander, Adrian Quesada',
  'Never Too Late - Elton John: Never Too Late': 'Elton John, Brandi Carlile, Andrew Watt, Bernie Taupin',
};
const SONGS = Object.fromEntries(Object.entries({ ...(DB_TMDB.compositores || {}), ...SONGS_EXTRA }).map(([k, v]) => [akey(k), v]));
// a obra de origem que veio do banco (a aba de obras de origem da planilha) vale mais que a do TMDB e a do exemplo
const BASE = {};
// a obra que veio escrita no próprio indicado, numa planilha de votos ("A Odisseia (baseado em Odisseia, de Homero)"):
// vale só quando o banco não tem a obra daquele filme
const BASE_FB = {};
const RE_BASE = /\s*\((?:baseado|baseada|based)\s+(.+)\)\s*$/i;
// separa o indicado da obra escrita junto: ["A Odisseia", "em Odisseia, de Homero"]
export function splitBase(v) {
  const s = String(v ?? ''); const m = s.match(RE_BASE); if (!m) return [s, ''];
  const clean = s.slice(0, m.index).trim(); const t = m[1].trim();
  if (clean) BASE_FB[canonFilm(clean)] ||= /^on\s/i.test(t) ? 'em ' + t.slice(3) : t;
  return [clean || s, t];
}
const baseOf = film => BASE[film] || BASE_FB[film];
export const creditsOf = film => ({ ...(META[film] || {}), ...(CREDITS_EXTRA[film] || {}), ...(baseOf(film) ? { baseado: baseOf(film) } : {}) });
// "no livro Conclave, de Robert Harris": o artigo vem do tipo da obra (no livro, na peça, nas memórias…);
// sem tipo conhecido, "em"; sem título, "na obra de Fulano"; quem já escreveu a frase toda ("Baseado em…") fica com ela
const OBRA_G = { livro: 'o', romance: 'o', conto: 'o', artigo: 'o', filme: 'o', curta: 'o', jogo: 'o', game: 'o', videogame: 'o', musical: 'o', poema: 'o', ensaio: 'o',
  manga: 'o', anime: 'o', podcast: 'o', quadrinho: 'o', personagem: 'o', programa: 'o', documentario: 'o', relato: 'o', diario: 'o', roteiro: 'o', seriado: 'o', brinquedo: 'o',
  quadrinhos: 'os', contos: 'os', personagens: 'os', livros: 'os', diarios: 'os', relatos: 'os', poemas: 'os', artigos: 'os', jogos: 'os', filmes: 'os',
  peca: 'a', hq: 'a', serie: 'a', minisserie: 'a', graphic: 'a', reportagem: 'a', materia: 'a', novela: 'a', biografia: 'a', autobiografia: 'a', historia: 'a', obra: 'a',
  cronica: 'a', musica: 'a', cancao: 'a', opera: 'a', lenda: 'a', fabula: 'a', saga: 'a', trilogia: 'a', revista: 'a', tirinha: 'a', webcomic: 'a', novelization: 'a',
  franquia: 'a', linha: 'a', webserie: 'a', colecao: 'a', coletanea: 'a', light: 'a', reimaginacao: 'a', adaptacao: 'a', versao: 'a', ideia: 'a', vida: 'a', trajetoria: 'a',
  episodio: 'o', arco: 'o', 'curta-metragem': 'o', 'longa-metragem': 'o', universo: 'o', caso: 'o', mito: 'o', folheto: 'o', cordel: 'o', site: 'o', blog: 'o', fato: 'o',
  fatos: 'os', acontecimentos: 'os', eventos: 'os', episodios: 'os',
  memorias: 'as', historias: 'as', cronicas: 'as', cartas: 'as', pecas: 'as', series: 'as', lendas: 'as', reportagens: 'as', obras: 'as' };
const PREP = { o: 'no', a: 'na', os: 'nos', as: 'nas' };
const authorsOf = s => String(s || '').split(/\s*[,;/&]\s*|\s+e\s+/).map(x => x.trim()).filter(Boolean);
// "Título" vira “Título”; aspas já curvas ficam
const curly = s => s.replace(/"([^"]*)"/g, '“$1”');
// a primeira letra em minúscula, menos em siglas (HQ, TV…)
const lowFirst = s => /^\p{Lu}{2}/u.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const artOf = s => PREP[OBRA_G[akey(s).split(/\s+/)[0]]];
// o texto livre de uma célula ("Romance "Klara e o Sol", de Kazuo Ishiguro; filme "X" (2010), de Y"): cada obra,
// separada por ";" fora das aspas e dos parênteses, ganha o artigo pela primeira palavra (no romance, na peça…)
function freeObra(t) {
  const segs = []; let cur = '', q = false, p = 0;
  for (const ch of t) { if (ch === '"' || ch === '“' || ch === '”') q = ch === '“' ? true : ch === '”' ? false : !q; else if (!q && ch === '(') p++; else if (!q && ch === ')') p = Math.max(0, p - 1);
    if (ch === ';' && !q && !p) { segs.push(cur); cur = ''; } else cur += ch; }
  segs.push(cur);
  return segs.map(x => x.trim()).filter(x => x && !/^(sem obra|nenhuma|n[aã]o (h[aá]|tem|se aplica)|original\b)/i.test(x))
    .map(x => { const art = artOf(x); return `${art || 'em'} ${curly(lowFirst(x))}`; });
}
export function obraLine(list) {
  const parts = list.flatMap(({ ob = '', tp = '', a = '' }) => {
    ob = ob.trim(); tp = tp.trim();
    if (/^baseado\s/i.test(ob) && !tp && !a) return ob.replace(/^baseado\s+/i, '');
    if (ob && !tp && !a) return freeObra(ob);
    const de = authorsOf(a).length ? andList(authorsOf(a)) : '';
    const tipo = tp && tp !== tp.toUpperCase() ? tp.charAt(0).toLowerCase() + tp.slice(1) : tp; // HQ fica HQ
    const g = OBRA_G[akey(tp).split(' ')[0]];
    if (!ob) return de ? `${tipo ? `${PREP[g] || 'em'} ${tipo}` : 'na obra'} de ${de}` : '';
    return `${tipo ? (g ? `${PREP[g]} ${tipo}` : `em ${tipo}`) : 'em'} ${curly(ob)}${de ? ', de ' + de : ''}`;
  }).filter(Boolean);
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ', e ' + parts.at(-1) : parts[0] || '';
}
export const songwritersOf = v => andList(SONGS[akey(v)] || SONGS[akey(canonical('cancao', v))]);
export const baseLine = c => c.baseado ? 'Baseado ' + c.baseado : c.autores ? 'Baseado na obra de ' + andList(c.autores) : '';
export function credits(cat, v) {
  const s = String(v); const i = s.indexOf(' - ');
  // canção: primeiro quem compôs, depois o filme
  if (cat === 'cancao') { const by = songwritersOf(s); return [by && 'Composta por ' + by, i > 0 ? s.slice(i + 3) : ''].filter(Boolean).join('\n'); }
  if (isPair(cat)) return i > 0 ? s.slice(i + 3) : '';
  const film = canonFilm(v); const c = creditsOf(film);
  const dir = andList(directorsOf(film)); const dirL = dir ? 'Dirigido por ' + dir : '';
  const year = c.ano ? String(c.ano) : '';
  const prod = prodLine(c);
  if (cat === 'intl') return [countryOf(film), dirL].filter(Boolean).join('\n');
  // roteiro: quem escreveu e, no adaptado, a obra de origem ("Baseado no livro X, de Y"); nunca a direção
  if (scriptCat(cat)) return [c.roteiro && 'Escrito por ' + andList(c.roteiro), cat !== 'rorig' && baseLine(c)].filter(Boolean).join('\n') || year;
  if (dirCat(cat)) return [dirL, prod].filter(Boolean).join('\n') || year;
  // Melhor Filme, Brasileiro, técnicas e as categorias novas: a produção
  return prod || year;
}
// Nas imagens de divulgação, os mesmos subtítulos da apresentação (até duas linhas)
export const promoCredits = (cat, v) => credits(cat, v);
export function canonical(cat, v) {
  if (isPair(cat)) { const i = String(v).indexOf(' - '); return i > 0 ? v.slice(0, i) + ' - ' + canonFilm(v.slice(i + 3)) : v; }
  return canonFilm(v);
}
// Textos que encontram cada sugestão: o título no app, em inglês e o original
// Textos que encontram cada sugestão: o título no app e os outros (original, inglês, Brasil e as formas
// separadas por " / ", como "Soudain / 急に…"). Nas pessoas, o nome sozinho também encontra.
const formsOf = m => (m ? [m.original, m.en, m.br, ...(m.formas || [])].filter(Boolean) : []);
export function searchKeys(cat, x) {
  if (isPair(cat)) { const i = x.indexOf(' - '); if (i < 0) return [x]; const nm = x.slice(0, i), f = x.slice(i + 3); return [x, nm, ...formsOf(META[f]).map(t => `${nm} - ${t}`)]; }
  return [x, ...formsOf(META[x])];
}
// Os títulos de um filme nos outros idiomas, para mostrar embaixo da sugestão:
// [["Original", "La bola negra"], ["Inglês", "The Black Ball"]] (sem repetir o que já aparece)
export function titlesOf(film) {
  const m = META[film]; if (!m) return [];
  // a chave compara sem acento e sem maiúsculas; títulos em outros alfabetos (japonês, russo...) valem como estão
  const key = t => akey(t) || String(t).trim(); const out = []; const seen = new Set([key(film)]);
  const add = (l, t) => { if (!t) return; if (seen.has(key(t))) { const o = out.find(x => key(x[1]) === key(t)); if (o && !o[0].includes(l)) o[0] += ' e ' + l.toLowerCase(); return; } seen.add(key(t)); out.push([l, t]); };
  add('Original', m.original); add('Inglês', m.en); add('Brasil', m.br);
  return out;
}

// ---------- o banco de filmes e pessoas (planilha) ----------
const RANK = {};
// as opções de uma categoria na ordem da planilha (para a demonstração); sem banco, a ordem de sempre
export const demoPool = k => { const l = poolOf(k).slice(); const r = x => RANK[akey(x)] ?? 9e9; return Object.keys(RANK).length ? l.sort((a, b) => r(a) - r(b)) : l; };
export const CATALOG = { fonte: '', em: '', filmes: 0, pessoas: 0, pre: 0, enviado: false };
let RAW = null; export const catalogRaw = () => RAW; // o banco em uso, como veio da planilha
const uniq = a => [...new Set(a.filter(Boolean))];
const fill = (key, list) => { POOLS[key] = list; };
export function applyCatalog(cat, { enviado = false } = {}) {
  if (!cat || !Array.isArray(cat.filmes) || !cat.filmes.length) return false;
  // o título no app: o do Brasil; sem ele, o internacional; sem ele, o original (a primeira forma)
  const first = t => String(t || '').split(' / ')[0].trim();
  const lusofono = f => /^(brasil|portugal)/.test(akey(f.pais || ''));
  const title = f => f.br || (lusofono(f) ? first(f.o) : f.en || first(f.o));
  const byKey = new Map();
  for (const f of cat.filmes) {
    const t = title(f); const formas = uniq([f.o, f.en, f.br, ...String(f.o || '').split(' / ').map(s => s.trim())]);
    formas.forEach(x => { const k = fkey(x); if (k && !byKey.has(k)) byKey.set(k, t); });
    if (fkey(t)) byKey.set(fkey(t), t);
    META[t] = { ...(META[t] || {}), original: f.o, en: f.en || f.o, br: f.br || '', formas, pais: f.pais || META[t]?.pais || '', paisIntl: f.pi || '', direcao: f.dir || META[t]?.direcao || '',
      roteiro: f.rot ? f.rot.split(/\s*,\s*/) : META[t]?.roteiro, distribuidora: f.dist || META[t]?.distribuidora || '', estudio: f.est || '', formato: f.fmt || '', grupo: f.g || '' };
  }
  Object.keys(ALIASES).forEach(k => delete ALIASES[k]);
  byKey.forEach((t, k) => { ALIASES[k] = t; });
  const films = cat.filmes; const T = f => title(f); const has = (f, re) => re.test(akey(f.g || '') + ' ' + akey(f.pais || ''));
  fill('filme', uniq(films.map(T)).sort(bySort));
  fill('anim', uniq(films.filter(f => f.fmt === 'a').map(T)).sort(bySort));
  fill('doc', uniq(films.filter(f => f.fmt === 'd').map(T)).sort(bySort));
  fill('br', uniq(films.filter(f => has(f, /brasil/)).map(T)).sort(bySort));
  fill('rorig', uniq(films.filter(f => f.tr !== 'a' && f.fmt !== 'd').map(T)).sort(bySort));
  fill('radap', uniq(films.filter(f => f.tr !== 'o' && f.fmt !== 'd').map(T)).sort(bySort));
  POOLS.roteiro = uniq(films.filter(f => f.fmt !== 'd').map(T)).sort(bySort);
  // direção: quem dirigiu junto concorre junto (uma indicação só, com os dois nomes)
  fill('direcao', uniq(films.filter(f => f.dir).map(f => `${andList(f.dir)} - ${T(f)}`)).sort(bySort));
  // atuações: "Nome - Filme", com o filme no título do app
  const filmOf = t => byKey.get(fkey(t)) || byKey.get(fkey(first(t))) || first(t);
  const people = cat.pessoas || [];
  const pair = p => `${p.n} - ${filmOf(p.f)}`;
  const men = uniq(people.filter(p => p.g !== 'f').map(pair)).sort(bySort), women = uniq(people.filter(p => p.g !== 'm').map(pair)).sort(bySort);
  fill('ator', men); fill('atorc', men.slice()); fill('atriz', women); fill('atrizc', women.slice());
  // canções: "Canção - Filme", e quem compôs (o subtítulo na apresentação e na divulgação)
  const songs = (cat.cancoes || []).map(c => ({ v: `${c.n} - ${filmOf(c.f)}`, c: c.c }));
  if (songs.length) fill('cancao', uniq(songs.map(s => s.v)).sort(bySort));
  songs.forEach(s => { if (s.c) SONGS[akey(s.v)] = s.c; });
  // Filme Internacional: a pré-lista (quando há); sem ela, os marcados como internacional
  const pre = (cat.pre || []).map(p => byKey.get(fkey(first(p.o))) || byKey.get(fkey(p.en)) || title(p));
  // sem pré-lista: todo filme que não é do Brasil (a premiação é brasileira: os americanos também são internacionais)
  fill('intl', pre.length ? uniq(pre) : uniq(films.filter(f => !has(f, /brasil/)).map(T)).sort(bySort));
  INTL_SHORTLIST.splice(0, INTL_SHORTLIST.length, ...(pre.length ? POOLS.intl.slice(0, 15) : POOLS.intl));
  // tipo de roteiro (separa Original e Adaptado na apuração)
  Object.keys(ROTEIRO_TIPO).forEach(k => delete ROTEIRO_TIPO[k]);
  films.forEach(f => { if (f.tr) ROTEIRO_TIPO[T(f)] = f.tr === 'a' ? 'radap' : 'rorig'; });
  indexDirectors();
  // obras de origem (roteiro adaptado): o "Baseado no livro X, de Fulano" de cada filme
  Object.keys(BASE).forEach(k => delete BASE[k]);
  const byFilm = new Map(); for (const o of cat.obras || []) { const t = filmOf(o.f); (byFilm.get(t) || byFilm.set(t, []).get(t)).push(o); }
  byFilm.forEach((l, t) => { const s = obraLine(l); if (s) BASE[t] = s; });
  // a ordem da planilha (quem a montou põe os mais fortes primeiro), com os da temporada do Oscar na frente:
  // a demonstração escolhe por ela, e não pela ordem alfabética das sugestões
  Object.keys(RANK).forEach(k => delete RANK[k]);
  const fr = new Map(); films.forEach((f, i) => { const t = T(f); if (!fr.has(t)) fr.set(t, (/oscar/i.test(f.g || '') ? 0 : 1e5) + i); });
  fr.forEach((v, t) => { RANK[akey(t)] = v; });
  films.forEach(f => { if (f.dir) RANK[akey(`${andList(f.dir)} - ${T(f)}`)] = fr.get(T(f)); });
  people.forEach((p, i) => { const k = akey(pair(p)); if (!(k in RANK)) RANK[k] = (fr.get(filmOf(p.f)) ?? 2e5) * 1e3 + i; });
  songs.forEach((s, i) => { RANK[akey(s.v)] = i; });
  Object.assign(CATALOG, { fonte: cat.fonte || '', em: cat.em || '', filmes: films.length, pessoas: people.length, pre: pre.length, enviado }); RAW = cat;
  return true;
}
applyCatalog(CATALOG_DEFAULT);
// Os bancos em uso: o padrão do app (ligado ou não) e as planilhas enviadas pelo admin (cada uma ligada ou não).
// Ficam em settings.award: bancoPadrao (false = desligado) e bancos [{ref, fonte, em, filmes, pessoas, pre, on}].
// O antigo settings.award.banco (uma planilha só, que trocava o padrão) vira uma lista de um.
export function bancosOf(award) {
  const list = Array.isArray(award?.bancos) ? award.bancos : award?.banco?.ref ? [{ ...award.banco, on: true }] : [];
  const padrao = Array.isArray(award?.bancos) ? award?.bancoPadrao !== false : !award?.banco?.ref;
  return { padrao, list };
}
// junta vários bancos num só: um filme que aparece em mais de um fica com os dados do último (os vazios não apagam)
export function mergeCatalogs(cats) {
  const out = { filmes: [], pessoas: [], pre: [], cancoes: [], obras: [] }; const films = new Map(); const obras = new Map(); const seen = { pessoas: new Set(), pre: new Set(), cancoes: new Set() };
  // a chave de comparação: sem acento e sem maiúsculas; títulos e nomes em outros alfabetos (árabe, japonês, russo…)
  // não viram letras latinas, então valem como estão (antes ficavam vazios e o filme sumia do banco)
  const kk = s => akey(s) || String(s ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  const fk = f => akey(f.o) || akey(f.en) || akey(f.br) || kk(f.o || f.en || f.br);
  for (const c of cats) {
    for (const f of c.filmes || []) { const k = fk(f); if (!k) continue; const cur = films.get(k) || {};
      films.set(k, { ...cur, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v !== '' && v != null)) }); }
    for (const p of c.pessoas || []) { const k = kk(p.n) + '|' + kk(p.f); if (!seen.pessoas.has(k)) { seen.pessoas.add(k); out.pessoas.push(p); } }
    for (const p of c.pre || []) { const k = akey(p.o) || akey(p.en) || kk(p.o || p.en || p.br); if (!seen.pre.has(k)) { seen.pre.add(k); out.pre.push(p); } }
    for (const s of c.cancoes || []) { const k = kk(s.n) + '|' + kk(s.f); if (!seen.cancoes.has(k)) { seen.cancoes.add(k); out.cancoes.push(s); } }
    // obras de origem: o arquivo mais novo que fala de um filme fica com todas as obras dele
    const mine = new Map(); for (const o of c.obras || []) { const k = kk(o.f); if (k) (mine.get(k) || mine.set(k, []).get(k)).push(o); }
    mine.forEach((l, k) => obras.set(k, l));
  }
  out.filmes = [...films.values()]; out.obras = [...obras.values()].flat();
  return out;
}
let loadedKey = null; const texts = new Map();
export async function loadCatalog(award) {
  await loadPhotos(award); // as fotos dos filmes e das pessoas vêm junto
  const { padrao, list } = bancosOf(award); const on = list.filter(b => b.on !== false && b.ref);
  const key = JSON.stringify([padrao, on.map(b => b.ref)]);
  if (key === loadedKey) return;
  if (!on.length) { loadedKey = key; applyCatalog(CATALOG_DEFAULT); return; } // nenhum arquivo ligado: o padrão (o site nunca fica sem sugestões)
  try {
    const { mediaText } = await import('./media.js');
    const files = await Promise.all(on.map(async b => { if (!texts.has(b.ref)) texts.set(b.ref, JSON.parse(await mediaText(b.ref))); return texts.get(b.ref); }));
    const merged = mergeCatalogs([...(padrao ? [CATALOG_DEFAULT] : []), ...files]);
    merged.fonte = [...(padrao ? ['banco padrão'] : []), ...on.map(b => b.fonte)].join(' + ');
    if (applyCatalog(merged, { enviado: true })) loadedKey = key;
  } catch { /* algum arquivo não abriu: fica o que estava */ }
}

// ---------- a ordem dos indicados (em todo lugar: site, apresentação, divulgação) ----------
// Alfabética. Pessoas pelo sobrenome (o último nome; Jr., Filho e afins não contam); Filme Internacional pelo país
// de origem; o resto pelo título (sem os artigos do começo, como "O", "A", "The").
const SUFIXOS = new Set(['jr', 'junior', 'filho', 'neto', 'sobrinho', 'ii', 'iii', 'sr']);
export function surnameKey(name) {
  const first = String(name || '').split(/\s+e\s+|,|&/)[0]; // de várias pessoas, a primeira
  const w = norm(first).replace(/\./g, '').split(' ').filter(Boolean);
  while (w.length > 1 && SUFIXOS.has(w.at(-1))) w.pop();
  const last = w.pop() || ''; return `${last} ${w.join(' ')}`.trim();
}
const isIntl = k => k === 'intl' || /internacional|estrangeir/i.test(CATS[k]?.n || '');
export function nomineeKey(k, v) {
  const p = split(v);
  if (isPerson(k)) return `${surnameKey(p.main)}|${sortKey(p.sub)}`;
  if (isIntl(k)) return `${sortKey(countryOf(p.sub || v))}|${sortKey(p.main)}`;
  return `${sortKey(p.main)}|${sortKey(p.sub)}`;
}
export const sortNominees = (k, list) => [...list].sort((a, b) => nomineeKey(k, a).localeCompare(nomineeKey(k, b), 'pt'));

