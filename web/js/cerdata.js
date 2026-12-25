// ===== Apresentação ao vivo: o que aparece de cada indicado =====
// Compartilhado pelo painel do admin (onde se edita) e pela cerimônia (onde se apresenta).
// Cada campo vem do que o admin editou (tabela ceremony_items); o que ficou em branco usa o padrão do banco de filmes.
import { CATS, CEREMONY_ORDER, IMAGES, META, peoplePhoto, credits, directorsOf, countryOf, sortNominees, creditsOf, songwritersOf, andList as andL, akey, dirCat, scriptCat, baseLine } from './data.js';
import { split, norm } from './util.js';

export const CAT_KEY = '#cat';
export const WIN_KEY = '#win';
export const WIN_AFTER_KEY = '#win_after';
// fotos e vídeo do filme, valendo em todas as categorias em que ele concorre (value = o filme)
export const FILM_KEY = '#obra';
export const BOLAO_KEY = '#bolao'; // a foto de quem ficou no pódio do bolão (value = id do votante, a foto em promo) // linha da abertura da categoria (só o texto lido e a voz)
import { AWARD, isPair, isPerson, isSong, finCount, principal } from './award.js';

// As vozes da IA: [id, nome, idioma de origem, multilíngue]. As multilíngues também falam outros idiomas (ajuda nos
// títulos e nomes estrangeiros); as outras leem tudo como português.
export const VOICES = [
  ['pt-BR-ThalitaMultilingualNeural', 'Thalita', 'Português do Brasil', true],
  ['pt-BR-FranciscaNeural', 'Francisca', 'Português do Brasil', false],
  ['pt-BR-AntonioNeural', 'Antônio', 'Português do Brasil', false],
  ['en-US-AndrewMultilingualNeural', 'Andrew', 'Inglês dos EUA', true],
  ['en-US-AvaMultilingualNeural', 'Ava', 'Inglês dos EUA', true],
  ['en-US-BrianMultilingualNeural', 'Brian', 'Inglês dos EUA', true],
  ['en-US-EmmaMultilingualNeural', 'Emma', 'Inglês dos EUA', true],
];
// "Português do Brasil · multilíngue": o idioma e se fala outros (o sotaque é sempre o do idioma de origem)
export const voiceInfo = v => { const x = VOICES.find(y => y[0] === v); return x ? `${x[2]} · ${x[3] ? 'multilíngue' : 'só português'}` : ''; };

// Indicados de cada categoria na apresentação: os finalistas publicados; sem eles, os eleitos na apuração.
// Sempre em ordem alfabética (sortNominees: sobrenome, país ou título, conforme a categoria)
export function nomineesOf(data, noms, k) {
  const fin = data.finalists.filter(f => f.category === k).sort((a, b) => a.position - b.position).map(f => f.value);
  return sortNominees(k, (fin.length ? fin : (noms?.[k]?.elected || [])).slice(0, finCount(k)));
}

export function defaults(k, v) {
  if (v === CAT_KEY) return { title: CATS[k]?.n || k, subtitle: '', photo_full: '', photo_card: '', photo_win: '', speech: `${CATS[k].n}.\nOs indicados são:` };
  if (v === WIN_KEY || v === WIN_AFTER_KEY) return { title: '', subtitle: '', photo_full: '', photo_card: '', photo_win: '', speech: '' };
  const p = split(v); const film = isPair(k) ? p.sub : v;
  const person = isPerson(k) ? peoplePhoto(p.main) : '';
  const img = IMAGES[film] || {};
  const subtitle = credits(k, v);
  return {
    title: p.main, subtitle,
    photo_full: img.backdrop || person || img.poster || '',
    photo_card: person || img.poster || img.backdrop || '',
    photo_win: img.backdrop || person || img.poster || '',
    speech: narration(k, p, film),
  };
}

// ---------- narração ----------
// Como um apresentador: cada linha é gerada separadamente, para a voz acertar o idioma de cada uma
// (o título estrangeiro fica sozinho na sua linha).
const andList = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '');
// "da Espanha", "do Brasil", "dos Estados Unidos", "de Portugal"
const DO = 'Brasil Irã Japão Canadá Chile México Peru Uruguai Paraguai Equador Panamá Haiti Egito Marrocos Líbano Senegal Reino Unido Vietnã Camboja Nepal Butão Iraque Iêmen Cazaquistão Quirguistão Tajiquistão Uzbequistão Turcomenistão Afeganistão Paquistão Bangladesh Sudão Chade Congo Gabão Quênia Catar Kuwait Omã Sri Lanka Togo Benim Zimbábue Malawi Mali Níger Camarões Burundi Kosovo Montenegro Luxemburgo Laos Mianmar Azerbaijão Butão Brunei Suriname'.split(' ');
const DO_MULTI = ['Reino Unido', 'Sri Lanka'];
const DOS = ['Estados Unidos', 'Países Baixos', 'Emirados Árabes Unidos'];
const DAS = ['Filipinas', 'Bahamas', 'Ilhas Maurício'];
const DE = ['Portugal', 'Israel', 'Cuba', 'Taiwan', 'Singapura', 'Hong Kong', 'Mônaco', 'Malta', 'Moçambique', 'Angola', 'Cabo Verde', 'Andorra', 'Timor-Leste', 'Madagascar', 'Porto Rico', 'Macau', 'Chipre', 'San Marino', 'Barein', 'Granada', 'Santa Lúcia', 'São Tomé e Príncipe', 'Guiné-Bissau'];
export function fromCountry(c) {
  if (!c) return '';
  if (DOS.includes(c)) return 'dos ' + c;
  if (DAS.includes(c)) return 'das ' + c;
  if (DE.includes(c)) return 'de ' + c;
  if (DO_MULTI.includes(c) || DO.includes(c.split(' ')[0]) && !c.includes(' do ') || DO.includes(c)) return 'do ' + c;
  return 'da ' + c;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// O título é estrangeiro (lido com a pronúncia de origem) ou já está em português?
// Em português: tem título no Brasil, ou o filme é do Brasil ou de Portugal.
const lusoTitle = film => { const m = META[film]; if (!m) return true; return !!m.br || /^(brasil|portugal)/.test(akey(m.pais || '')); };
// A voz multilíngue escolhe o idioma pelo texto de cada linha. Por isso:
//  · título em português vai na mesma frase do resto ("Conclave, com direção de Edward Berger."), e a frase toda sai
//    em português (um título como "Conclave" sozinho seria lido em inglês);
//  · título estrangeiro fica sozinho numa linha (com a pronúncia de origem), e a linha seguinte usa palavras que só
//    existem em português ("direção", "roteiro", "composta", "documentário"), para não virar espanhol.
function narration(k, p, film) {
  const dirs = andList(directorsOf(film));
  const join = (title, rest) => (lusoTitle(film) ? [title + (rest ? ', ' + rest.charAt(0).toLowerCase() + rest.slice(1) : '.')] : [title + (rest ? ',' : '.'), rest ? cap(rest) : '']).filter(Boolean).join('\n');
  if (k === 'intl') { const c = countryOf(film); const tail = [c ? cap(fromCountry(c)) : '', dirs ? `com direção de ${dirs}` : ''].filter(Boolean).join(', '); return join(p.main, tail ? tail + '.' : ''); }
  if (k === 'cancao') { const by = songwritersOf(p.main + ' - ' + p.sub); return [p.main + (p.sub ? ',' : '.'), p.sub ? `do filme ${p.sub}${by ? `, composta por ${by}.` : '.'}` : ''].filter(Boolean).join('\n'); }
  if (scriptCat(k)) { const cr = creditsOf(film); const w = andL(cr.roteiro); const src = k !== 'rorig' ? baseLine(cr) : ''; return join(p.main, [w ? `com roteiro de ${w}` : '', src ? src.charAt(0).toLowerCase() + src.slice(1) : ''].filter(Boolean).join(', ') + (w || src ? '.' : '')); }
  if (isPair(k)) return [p.main + (p.sub ? ',' : '.'), p.sub ? `em ${p.sub}.` : ''].filter(Boolean).join('\n');
  if (k === 'doc') return join(p.main, dirs ? `um documentário com direção de ${dirs}.` : '');
  if (k === 'anim') return join(p.main, dirs ? `uma animação com direção de ${dirs}.` : '');
  return join(p.main, dirCat(k) && dirs ? `com direção de ${dirs}.` : '');
}

// O item como vai para a tela: o editado vale sobre o padrão
// As fotos são do filme, não da categoria: a enviada numa categoria vale em todas as outras em que o mesmo filme
// concorre como obra (Melhor Filme, Brasileiro, Internacional, Roteiro...), até alguém enviar outra ali.
const FILM_PHOTOS = ['photo_full', 'photo_card', 'photo_win', 'photo_vote']; // photo_vote: a capa no site da votação (sem ela, vale o oval)
// o que é do filme (e não da categoria): as fotos e o vídeo. Enviados "em todas as categorias" ficam na linha do filme
// (FILM_KEY); "só nesta categoria" ficam na linha da categoria, marcados em local, e as outras não os pegam.
export const FILM_MEDIA = [...FILM_PHOTOS, 'video'];
const isMetaKey = v => v === CAT_KEY || v === WIN_KEY || v === WIN_AFTER_KEY;
export const filmShare = (k, v) => !isPair(k) && !isMetaKey(v) && k !== FILM_KEY && k !== BOLAO_KEY;
function shared(rows, k, v, f) {
  if (!rows || isPair(k) || isMetaKey(v)) return '';
  const pr = principal && principal();
  const keys = [pr, ...Object.keys(CATS).filter(c => c !== pr && c !== k && !isPair(c))];
  for (const c of keys) { const row = rows.get(c + '|' + v); const x = row?.[f]; if (x && !row.local?.[f] && (typeof x !== 'string' || x.trim())) return x; }
  return '';
}
export function itemOf(rows, k, v) {
  const d = defaults(k, v); const r = rows?.get(k + '|' + v) || {};
  const own = f => (r[f] && String(r[f]).trim()) || '';
  const pick = f => own(f) || d[f];
  // fotos e vídeo: os desta categoria (só nesta) > os do filme (em todas) > os enviados antes noutra categoria > o padrão.
  // src diz de onde veio cada um: 'one' (só nesta categoria), 'all' (do filme, em todas), '' (o padrão)
  const share = filmShare(k, v); const fr = share ? rows?.get(FILM_KEY + '|' + v) || {} : {}; const local = r.local || {}; const src = {};
  const media = f => {
    if (local[f]) { src[f] = 'one'; return own(f) || (f === 'video' ? '' : d[f] || ''); } // só nesta (vazio: sem vídeo ou foto padrão aqui)
    if (own(f)) { src[f] = 'one'; return own(f); }
    if (share && fr[f]) { src[f] = 'all'; return fr[f]; }
    const sh = share && f !== 'video' && shared(rows, k, v, f); if (sh) { src[f] = 'all'; return sh; }
    src[f] = ''; return f === 'video' ? '' : d[f] || '';
  };
  const photo_full = media('photo_full'), photo_card = media('photo_card'), photo_win = media('photo_win'), video = media('video');
  const photo_vote = media('photo_vote') || photo_card; // a capa da votação: a enviada para ela ou, sem ela, o oval
  // o trecho e o enquadramento vão junto com o vídeo
  const vi = { ...(r.video_info || {}) }; if (src.video === 'all') vi.video = fr.video_info?.video || null;
  return { k, v, title: pick('title'), subtitle: pick('subtitle'), photo_full, photo_card, photo_win, photo_vote, speech: pick('speech'), voice: r.voice || '', audio: r.audio || '', video, video_win: r.video_win || '', promo: r.promo || (!isPair(k) && !isMetaKey(v) && shared(rows, k, v, 'promo')) || null, presenters: Array.isArray(r.presenters) ? r.presenters : [], video_info: Object.values(vi).some(Boolean) ? vi : null, src, row: r, def: d };
}

export const rowsMap = list => new Map((list || []).map(r => [r.category + '|' + r.value, r]));

// Texto lido padrão da abertura da categoria: inclui o(s) apresentador(es) se preenchido(s)
export function catSpeech(k, it) {
  const names = (it?.presenters || []).map(p => String(p?.name || '').trim()).filter(Boolean);
  const name = CATS[k]?.n || k;
  if (names.length) return `${name}.\nCom vocês, ${andList(names)}.`;
  return `${name}.\nOs indicados são:`;
}

const ORD_M = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono', 'décimo'];
const ordM = n => ORD_M[n] || `${n}º`;
const filmOfVal = (k, v) => (isPair(k) ? split(v).sub : v);

// Texto automático para o anúncio e a tela do vencedor (considera a ordem da cerimônia, prêmios já ganhos na edição e indicações).
// O administrador pode editar à vontade e acrescentar curiosidades (ex.: primeira vitória após X indicações).
export function winnerSpeech(k, data, noms, wins) {
  const r = wins?.[k];
  const w = r?.winner;
  if (!w) return { announce: '', screen: '' };
  const ws = r.tie && r.tied?.length > 1 ? r.tied : [w];
  const awardName = AWARD.nome || 'prêmio';

  // 1. Anúncio do vencedor (na tela de todos os indicados)
  let announce = '';
  if (ws.length > 1) {
    announce = `Temos um empate!\nE o ${awardName} vai para:\n${andList(ws.map(x => split(x).main))}.`;
  } else {
    const p = split(w);
    if (isPair(k) && p.sub) announce = `E o ${awardName} vai para:\n${p.main}, ${isSong(k) ? 'de' : 'por'} ${p.sub}.`;
    else announce = `E o ${awardName} vai para:\n${p.main}.`;
  }

  // 2. Tela do vencedor (enquanto o vencedor aparece)
  const p = split(w);
  const film = filmOfVal(k, w);
  const idxK = CEREMONY_ORDER.indexOf(k);
  const upToK = idxK >= 0 ? CEREMONY_ORDER.slice(0, idxK + 1) : [k];

  // prêmios já vencidos até esta categoria na ordem da cerimônia
  let filmWins = 0, personWins = 0;
  for (const ck of upToK) {
    const wr = wins?.[ck];
    const cws = wr?.tie && wr.tied?.length > 1 ? wr.tied : (wr?.winner ? [wr.winner] : []);
    for (const v of cws) {
      if (film && norm(filmOfVal(ck, v)) === norm(film)) filmWins++;
      if (isPerson(k) && isPerson(ck) && norm(split(v).main) === norm(p.main)) personWins++;
    }
  }
  // total de indicações do filme (e da pessoa) nesta edição
  let filmNoms = 0, personNoms = 0;
  for (const ck of CEREMONY_ORDER) {
    const list = nomineesOf(data, noms, ck);
    for (const v of list) {
      if (film && norm(filmOfVal(ck, v)) === norm(film)) filmNoms++;
      if (isPerson(k) && isPerson(ck) && norm(split(v).main) === norm(p.main)) personNoms++;
    }
  }

  let screen = '';
  if (ws.length > 1) {
    screen = `Vitória empatada entre ${andList(ws.map(x => split(x).main))} em ${CATS[k]?.n || k}.`;
  } else if (isPerson(k)) {
    const parts = [];
    if (personWins >= 2) parts.push(`Este é o ${ordM(personWins)} prêmio de ${p.main} nesta edição.`);
    else if (personNoms >= 2) parts.push(`Este é o primeiro prêmio de ${p.main} nesta edição, entre ${personNoms} indicações.`);
    else parts.push(`Este é o primeiro prêmio de ${p.main} nesta edição.`);
    if (film && filmWins >= 2) parts.push(`Com esta vitória, ${film} chega ao seu ${ordM(filmWins)} prêmio na noite.`);
    screen = parts.join('\n');
  } else if (film) {
    if (filmWins >= 2) screen = `Este é o ${ordM(filmWins)} prêmio de ${film} nesta edição${filmNoms > filmWins ? `, de ${filmNoms} indicações` : ''}.`;
    else if (filmNoms >= 2) screen = `Este é o primeiro prêmio de ${film} nesta edição, entre ${filmNoms} indicações.`;
    else screen = `Este é o primeiro prêmio de ${film} nesta edição.`;
  }
  return { announce, screen };
}
