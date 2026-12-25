// ===== Motor da premiação: a identidade, as categorias e as regras de cada uma =====
// Tudo o que muda de uma premiação (ou de um ano) para outra fica aqui, num objeto só (AWARD), que o admin edita em
// Configurações → Premiação e fica salvo no banco (settings.award). Sem nada salvo, vale o padrão do Nauan Awards.
// CATS, ORDER e CEREMONY_ORDER são "vivos": os outros módulos importam estes mesmos objetos, e applyAward troca o
// conteúdo deles no lugar (sem trocar a referência), então quem já importou vê a configuração nova.
import { setBrand } from './icons.js';

// d: o que a categoria premia · av: o que avaliar · el: quem pode concorrer · f: formato da resposta · ex: exemplo
const BASE_TEXTS = {
  filme:  { n: 'Melhor Filme', d: 'O melhor filme do ano.', av: 'O conjunto: história, atuações, direção, imagem e som.', f: 'Filme', ex: 'Central do Brasil', max: 10, req: true },
  br:     { n: 'Melhor Filme Brasileiro', d: 'O melhor filme brasileiro do ano.', av: 'O conjunto: história, atuações, direção, imagem e som.', el: 'Filmes brasileiros de qualquer gênero. Coproduções do Brasil com outros países também valem.', f: 'Filme', ex: 'Central do Brasil' },
  intl:   { n: 'Melhor Filme Internacional', d: 'O melhor filme de fora do Brasil, de qualquer país (inclusive dos Estados Unidos).', av: 'O conjunto, e o quanto o filme te levou a outra cultura.', el: 'Só a pré-lista da temporada. Todo filme de fora do Brasil vale, inclusive os americanos.', f: 'Filme', ex: 'Parasita' },
  anim:   { n: 'Melhor Filme de Animação', d: 'O melhor longa de animação.', av: 'A história e o que só a animação faz: estilo, movimento, criatividade.', el: 'Desenho, 3D ou stop-motion.', f: 'Filme', ex: 'O Menino e o Mundo' },
  doc:    { n: 'Melhor Documentário', d: 'O melhor longa documental (não ficção).', av: 'O tema e como a história real é contada.', el: 'Documentários de longa-metragem, de qualquer país.', f: 'Filme', ex: 'No Other Land' },
  ator:   { n: 'Melhor Ator', d: 'A melhor atuação masculina principal.', av: 'Presença, emoção e o quanto ele convence.', el: 'Papéis principais masculinos.', f: 'Ator - Filme', ex: 'Wagner Moura - Tropa de Elite' },
  atriz:  { n: 'Melhor Atriz', d: 'A melhor atuação feminina principal.', av: 'Presença, emoção e o quanto ela convence.', el: 'Papéis principais femininos.', f: 'Atriz - Filme', ex: 'Fernanda Montenegro - Central do Brasil' },
  atorc:  { n: 'Melhor Ator Coadjuvante', d: 'A melhor atuação masculina de apoio.', av: 'O quanto marca a história, mesmo aparecendo pouco.', el: 'Papéis de apoio masculinos.', f: 'Ator - Filme', ex: 'Othon Bastos - Central do Brasil' },
  atrizc: { n: 'Melhor Atriz Coadjuvante', d: 'A melhor atuação feminina de apoio.', av: 'O quanto marca a história, mesmo aparecendo pouco.', el: 'Papéis de apoio femininos.', f: 'Atriz - Filme', ex: 'Marília Pêra - Central do Brasil' },
  direcao:{ n: 'Melhor Direção', d: 'Quem comandou o filme. Quem dirigiu junto concorre junto.', av: 'Como a história foi contada: câmera, ritmo, clima e atuações.', f: 'Diretor(a) - Filme', ex: 'Walter Salles - Central do Brasil' },
  roteiro:{ n: 'Melhor Roteiro', d: 'A história, a estrutura e os diálogos.', av: 'A ideia (ou a adaptação), a estrutura e os diálogos.', el: 'Originais e adaptados juntos; na votação, viram duas categorias.', f: 'Filme', ex: 'Central do Brasil' },
  rorig:  { n: 'Melhor Roteiro Original', d: 'A melhor história criada para o filme.', av: 'A ideia, a estrutura e os diálogos.', el: 'Roteiros escritos para o filme.', f: 'Filme', ex: 'Central do Brasil' },
  radap:  { n: 'Melhor Roteiro Adaptado', d: 'A melhor história baseada em outra obra.', av: 'O que foi mantido, o que mudou e se o filme ganhou vida própria.', el: 'Baseados em livro, peça, HQ, reportagem ou outro filme.', f: 'Filme', ex: 'Ainda Estou Aqui' },
  cancao: { n: 'Melhor Canção Original', d: 'Uma música composta para o filme.', av: 'A canção e o momento em que ela aparece.', el: 'Canções compostas para o filme.', f: 'Canção - Filme', ex: "I'm Just Ken - Barbie" },
};

// As regras de cada categoria (os campos que o admin edita, além dos textos):
//   tipo     'obra' (só o título) ou 'par' ("Nome - Obra": pessoas e canções)
//   pessoa   no 'par', a foto é da pessoa (e não da obra)
//   genero   a palavra do vencedor: 'm' Vencedor (obras e atuações masculinas), 'f' Vencedora (atuações femininas),
//            'n' Vencedor(a) (categorias de pessoas que podem ser de qualquer gênero, como Direção)
//   fases    em quais fases a categoria aparece: ind (indicações), win (votação), bolao e as fases novas (o código
//            de cada uma, como uma pré-lista: veja XPHASES)
//   max      quantos cada pessoa pode indicar                     req   obrigatória
//   fin      quantos finalistas saem das indicações
//   voto     como se decide o vencedor: 'simples' (mais votado), 'ranking' (ordena todos; elimina o último e passa
//            os votos adiante, como Melhor Filme no Oscar) ou 'pontos' (ordena todos; 1º vale mais pontos)
//   lista    opções fixas (uma por linha no painel); fechada = só dá para escolher entre elas
//   pre      usa a pré-lista da temporada (Filme Internacional, em data.js) quando a lista estiver vazia
//   divide   nas indicações, a categoria se divide em outras na votação (Roteiro → Original e Adaptado)
//   de       os finalistas vêm das indicações desta outra categoria (as metades de "divide")
//   grupo    junta as categorias nas imagens de divulgação de 4 vencedores     look   o ícone no site
//   eleg     o texto de elegibilidade próprio da categoria (senão vale o geral)
const RULES = {
  filme:   { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 10, fin: 10, voto: 'ranking', req: true, grupo: '' },
  br:      { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'filmes', eleg: 'br' },
  intl:    { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'filmes', pre: true, fechada: true },
  anim:    { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'filmes' },
  doc:     { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'filmes' },
  ator:    { tipo: 'par', pessoa: true, genero: 'm', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'atuacao' },
  atriz:   { tipo: 'par', pessoa: true, genero: 'f', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'atuacao' },
  atorc:   { tipo: 'par', pessoa: true, genero: 'm', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'atuacao' },
  atrizc:  { tipo: 'par', pessoa: true, genero: 'f', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'atuacao' },
  direcao: { tipo: 'par', pessoa: true, genero: 'n', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'filmes' },
  roteiro: { tipo: 'obra', fases: ['ind'], max: 5, fin: 5, voto: 'simples', divide: ['rorig', 'radap'] },
  rorig:   { tipo: 'obra', fases: ['win', 'bolao'], max: 5, fin: 5, voto: 'simples', de: 'roteiro', grupo: 'outros' },
  radap:   { tipo: 'obra', fases: ['win', 'bolao'], max: 5, fin: 5, voto: 'simples', de: 'roteiro', grupo: 'outros' },
  cancao:  { tipo: 'par', pessoa: false, fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'outros' },
};
// a ordem no site (cada fase usa as que aparecem nela) e a ordem da cerimônia (definida pelo Nauan: Canção,
// Documentário, Animação, Internacional, os Roteiros, as atuações coadjuvantes e principais, Direção, Brasileiro, Filme)
const SITE_ORDER = ['filme', 'br', 'intl', 'anim', 'doc', 'ator', 'atriz', 'atorc', 'atrizc', 'direcao', 'roteiro', 'rorig', 'radap', 'cancao'];
const CER_ORDER = ['cancao', 'doc', 'anim', 'intl', 'rorig', 'radap', 'atrizc', 'atorc', 'atriz', 'ator', 'direcao', 'br', 'filme'];

// Catálogo: as categorias do Oscar que o Nauan Awards não usa (ainda). Junto com as padrão, formam a lista de onde o
// admin adiciona categorias; uma categoria removida volta para cá. Dá para criar categorias que não estão aqui também.
const AV_TEC = 'Pense em como o trabalho ajuda a contar a história e no que ficou na memória depois do filme.';
const EXTRA = {
  fotografia: { n: 'Melhor Fotografia', d: 'Premia a direção de fotografia: luz, enquadramento e movimento de câmera.', av: 'Pense na beleza e na força das imagens, e em como elas criam o clima do filme.', f: 'Filme', ex: 'Ainda Estou Aqui' },
  montagem: { n: 'Melhor Montagem', d: 'Premia a edição: a escolha e a ordem dos planos e o ritmo do filme.', av: 'Pense no ritmo, na clareza da história e nos cortes que te marcaram.', f: 'Filme', ex: 'Anora' },
  trilha: { n: 'Melhor Trilha Sonora Original', d: 'Premia a música instrumental composta para o filme.', av: 'Pense em como a música conduz a emoção e se ela ficou na sua cabeça.', f: 'Filme', ex: 'O Brutalista' },
  som: { n: 'Melhor Som', d: 'Premia a mixagem e a edição de som: vozes, ruídos, ambiente e música juntos.', av: AV_TEC, f: 'Filme', ex: 'Duna: Parte Dois' },
  efeitos: { n: 'Melhores Efeitos Visuais', d: 'Premia os efeitos visuais: o que foi criado ou transformado digitalmente.', av: 'Pense no quanto os efeitos convencem e servem à história.', f: 'Filme', ex: 'Duna: Parte Dois' },
  figurino: { n: 'Melhor Figurino', d: 'Premia as roupas e acessórios dos personagens.', av: AV_TEC, f: 'Filme', ex: 'Wicked' },
  maquiagem: { n: 'Melhor Maquiagem e Penteados', d: 'Premia a maquiagem, as próteses e os penteados.', av: AV_TEC, f: 'Filme', ex: 'A Substância' },
  design: { n: 'Melhor Design de Produção', d: 'Premia os cenários e a direção de arte: os lugares onde a história acontece.', av: AV_TEC, f: 'Filme', ex: 'Wicked' },
  elenco: { n: 'Melhor Escalação de Elenco', d: 'Premia a escolha dos atores para cada papel.', av: 'Pense no elenco como um todo: se cada pessoa parece ter nascido para o papel.', f: 'Filme', ex: 'Anora' },
  curta: { n: 'Melhor Curta-Metragem', d: 'Premia o melhor curta de ficção (até 40 minutos).', av: 'Pense na história e no que o filme consegue fazer em pouco tempo.', f: 'Filme', ex: "I'm Not a Robot" },
  curtaanim: { n: 'Melhor Curta de Animação', d: 'Premia o melhor curta feito com animação.', av: 'Pense na história, no estilo visual e na criatividade.', f: 'Filme', ex: 'In the Shadow of the Cypress' },
  curtadoc: { n: 'Melhor Curta Documentário', d: 'Premia o melhor curta de não ficção.', av: 'Pense no tema e na forma como a história real é contada.', f: 'Filme', ex: 'The Only Girl in the Orchestra' },
};
const EXTRA_RULES = { tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', grupo: 'tecnicas' };
// todas as categorias conhecidas (as padrão e as do catálogo), prontas para adicionar
export const CATALOG = () => [...SITE_ORDER.map(k => ({ k, ...BASE_TEXTS[k], ...RULES[k] })), ...Object.entries(EXTRA).map(([k, t]) => ({ k, ...t, ...EXTRA_RULES }))];
export const available = () => CATALOG().filter(c => !CATS[c.k]);

export const VOTOS = { simples: 'O mais votado vence', ranking: 'Ranking com eliminação (como Melhor Filme no Oscar)', pontos: 'Ranking por pontos (o 1º vale mais)' };
export const TIPOS = { obra: 'Só o título (ex.: o filme)', par: 'Nome e obra (ex.: "Ator - Filme")' };

// O padrão (o Nauan Awards). Os textos gerais que citam o organizador usam "dono".
// tempo padrão de cada tipo de tela na apresentação automática (0 = manual)
export const AUTO_T = { abertura: 8, transicao: 4, categoria: 5, indicado: 8, envelope: 0, vencedor: 12, bolao: 6 };
export function defaultAward() {
  return {
    v: 2, nome: 'Nauan Awards', forte: 'NAUAN', fino: 'AWARDS', iconeNoA: true, icone: 'estatueta', dono: 'Nauan',
    obra: 'filme', obras: 'filmes', principal: 'filme',
    cats: SITE_ORDER.map(k => ({ k, ...BASE_TEXTS[k], ...RULES[k] })), cer: [...CER_ORDER],
    especiais: [], perfs: [], musica: null, musicaVol: 'baixo', videoInteiro: false, narraVideo: 'baixo', narrarCategoria: false, narrar: true, narrarAnuncio: false, narrarTelaVencedor: true,
    // apresentação automática: segundos de cada tipo de tela (0 = o administrador passa)
    autoOn: false, autoT: { ...AUTO_T },
  };
}

export const AWARD = {};
export const CATS = {};
export const ORDER = { ind: [], win: [], bolao: [] };
// Fases novas (pré-listas): ficam entre as Indicações e a Votação, na ordem de "position". Vêm do banco (tabela phases,
// pelo public_settings no site e pela tabela no painel). Cada uma: { code, name, position, start_at, end_at,
// size (quantos nomes entram na lista de cada categoria), picks (quantos cada pessoa escolhe; vazio = os finalistas) }.
export const XPHASES = [];
const BUILTIN = ['ind', 'win', 'bolao'];
export const BUILTIN_NAMES = { ind: 'Indicações', win: 'Votação', bolao: 'Bolão' };
export const isExtra = p => XPHASES.some(f => f.code === p);
export const phaseRow = p => XPHASES.find(f => f.code === p);
// todas as fases, na ordem em que acontecem
export const phaseList = () => ['ind', ...XPHASES.map(f => f.code), 'win', 'bolao'];
export const phaseName = p => BUILTIN_NAMES[p] || phaseRow(p)?.name || p;
// início e fim de uma fase: as três de sempre ficam nas configurações; as novas, na própria fase
export const phaseDates = (s, p) => (isExtra(p) ? [phaseRow(p).start_at || null, phaseRow(p).end_at || null] : [s?.[p + '_start'] || null, s?.[p + '_end'] || null]);
let liveCats = [];
const rebuildOrder = () => {
  for (const p of Object.keys(ORDER)) if (!BUILTIN.includes(p) && !isExtra(p)) delete ORDER[p];
  for (const p of phaseList()) { ORDER[p] ||= []; replaceArr(ORDER[p], liveCats.filter(c => c.fases.includes(p)).map(c => c.k)); }
};
const num0 = (v, d, lo, hi) => { const n = Math.round(+v); return v !== null && v !== '' && Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
// aplica as fases novas (as linhas do banco) em todos os módulos
export function applyPhases(rows, { remember = true } = {}) {
  const list = (Array.isArray(rows) ? rows : []).filter(f => f && KEY_RE.test(f.code) && !BUILTIN.includes(f.code))
    .map(f => ({ code: f.code, name: String(f.name || f.code).trim().slice(0, 60), position: +f.position || 0, start_at: f.start_at || null, end_at: f.end_at || null,
      size: num0(f.size, 15, 2, 60), picks: num0(f.picks, null, 1, 20), created_at: f.created_at || '' }))
    .sort((a, b) => a.position - b.position || String(a.created_at).localeCompare(String(b.created_at)));
  replaceArr(XPHASES, list);
  rebuildOrder();
  if (remember) try { localStorage.setItem('na-phases', JSON.stringify(list)); } catch {}
  listeners.forEach(fn => { try { fn(AWARD); } catch {} });
  return XPHASES;
}
export function applyRememberedPhases() { let r = []; try { r = JSON.parse(localStorage.getItem('na-phases') || '[]'); } catch {} applyPhases(r, { remember: false }); }
export const CEREMONY_ORDER = [];
const listeners = new Set();
export const onAward = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const replace = (obj, next) => { Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, next); };
const replaceArr = (arr, next) => { arr.splice(0, arr.length, ...next); };
const KEY_RE = /^[a-z0-9_]{1,24}$/;
// confere e completa uma categoria (valores estranhos voltam ao padrão)
function cleanCat(c) {
  // as três de sempre na ordem certa, mais as fases novas (guardadas mesmo antes de as fases chegarem do banco,
  // para o painel não apagar a marcação ao salvar a premiação)
  const fases = [...BUILTIN.filter(p => (c.fases || []).includes(p)), ...(c.fases || []).filter(p => !BUILTIN.includes(p) && KEY_RE.test(p))];
  const num = (v, d, lo, hi) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };
  return {
    ...c, k: c.k, n: String(c.n || c.k).trim(), tipo: c.tipo === 'par' ? 'par' : 'obra', pessoa: c.tipo === 'par' && c.pessoa !== false,
    genero: ['m', 'f', 'n'].includes(c.genero) ? c.genero : c.fem ? 'f' : (c.tipo === 'par' && c.pessoa !== false ? 'n' : 'm'),
    fases: fases.some(p => BUILTIN.includes(p)) ? fases : ['win', 'bolao', ...fases], max: num(c.max, 5, 1, 20), fin: num(c.fin, 5, 2, 20), voto: VOTOS[c.voto] ? c.voto : 'simples', req: !!c.req,
    lista: Array.isArray(c.lista) ? c.lista.map(x => String(x).trim()).filter(Boolean).slice(0, 200) : [], fechada: !!c.fechada, pre: !!c.pre,
  };
}
// aplica a premiação salva (ou o padrão) em todos os módulos
export function applyAward(raw, { remember = true } = {}) {
  const def = defaultAward(); const a = { ...def, ...(raw && typeof raw === 'object' ? raw : {}) };
  let cats = (Array.isArray(a.cats) && a.cats.length ? a.cats : def.cats).filter(c => c && KEY_RE.test(c.k)).map(cleanCat);
  // categorias que entraram no padrão depois (v2: Melhor Documentário): quem salvou antes ganha elas também,
  // a não ser que tenha removido de propósito
  if (raw && (+raw.v || 1) < 2 && !raw.preset) {
    const gone = new Set(raw.removidas || []);
    for (const k of ['doc']) if (!cats.some(c => c.k === k) && !gone.has(k)) {
      const at = cats.findIndex(c => c.k === 'anim'); cats.splice(at < 0 ? cats.length : at + 1, 0, cleanCat({ k, ...BASE_TEXTS[k], ...RULES[k] }));
      if (Array.isArray(a.cer) && !a.cer.includes(k)) { const ci = a.cer.indexOf('cancao'); a.cer = [...a.cer]; a.cer.splice(ci + 1, 0, k); }
    }
    // Direção passou para o grupo dos filmes (nas imagens de 4 vencedores)
    const d = cats.find(c => c.k === 'direcao'); if (d && d.grupo === 'outros') d.grupo = 'filmes';
    a.v = 2;
  }
  const seen = new Set(); cats = cats.filter(c => !seen.has(c.k) && seen.add(c.k));
  // "divide"/"de" só valem entre categorias que existem
  cats.forEach(c => { if (c.de && !seen.has(c.de)) delete c.de; if (c.divide) c.divide = c.divide.filter(k => seen.has(k)); if (c.divide && !c.divide.length) delete c.divide; });
  a.cats = cats;
  // as ocultas ficam guardadas (o admin pode exibir de novo), mas saem do site, da apresentação e da divulgação
  const live = cats.filter(c => !c.oculta); const liveK = new Set(live.map(c => c.k));
  a.cer = [...(Array.isArray(a.cer) ? a.cer : []).filter(k => liveK.has(k) && cats.find(c => c.k === k).fases.includes('win')), ...live.filter(c => c.fases.includes('win') && !(a.cer || []).includes(c.k)).map(c => c.k)];
  if (!liveK.has(a.principal)) a.principal = live.find(c => c.fases.includes('win'))?.k || live[0]?.k || cats[0]?.k;
  ['especiais', 'perfs'].forEach(f => { if (!Array.isArray(a[f])) a[f] = []; });
  replace(AWARD, a);
  replace(CATS, Object.fromEntries(live.map(c => [c.k, c])));
  liveCats = live; rebuildOrder();
  replaceArr(CEREMONY_ORDER, a.cer);
  setBrand({ forte: a.forte, fino: a.fino, icone: a.icone, iconeNoA: a.iconeNoA });
  if (remember) try { localStorage.setItem('na-award', JSON.stringify(raw || null)); } catch {}
  // o ícone do app (aba, app instalado e atalho do computador) acompanha o da premiação
  if (raw && typeof document !== 'undefined') import('./appicon.js').then(m => m.applyAppIcon(a.icone, a.nome)).catch(() => {});
  listeners.forEach(fn => { try { fn(AWARD); } catch {} });
  return AWARD;
}
// na abertura: a última premiação vista neste navegador (antes de o banco responder), para não piscar
export function applyRememberedAward() { let r = null; try { r = JSON.parse(localStorage.getItem('na-award') || 'null'); } catch {} applyAward(r, { remember: false }); }
applyAward(null, { remember: false });

// ---------- regras prontas para usar ----------
export const isPair = k => CATS[k]?.tipo === 'par';
export const isPerson = k => isPair(k) && CATS[k].pessoa;
export const isRank = k => ['ranking', 'pontos'].includes(CATS[k]?.voto);
export const isFem = k => CATS[k]?.genero === 'f';
export const GENEROS = { m: 'Vencedor', f: 'Vencedora', n: 'Vencedor(a)' };
export const winWord = k => GENEROS[CATS[k]?.genero] || 'Vencedor';
export const principal = () => AWARD.principal;
// O que concorre (para os textos do app se adaptarem a outras premiações): "filme/filmes", "série/séries"...
// Cada modelo já vem com o seu; o admin troca em Premiação → Identidade.
const NOUNS = { oscar: ['filme', 'filmes'], emmy: ['série', 'séries'], emmyint: ['série', 'séries'], tony: ['espetáculo', 'espetáculos'],
  pulitzer: ['obra', 'obras'], grammy: ['álbum', 'álbuns'], grammylat: ['álbum', 'álbuns'], brasil: ['obra', 'obras'], zero: ['obra', 'obras'] };
export const nounsFor = preset => NOUNS[preset] || ['obra', 'obras'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const obra = () => String(AWARD.obra || 'filme').trim() || 'filme';
export const obras = () => String(AWARD.obras || (AWARD.obra ? AWARD.obra + 's' : 'filmes')).trim() || 'filmes';
export const Obra = () => cap(obra());
export const Obras = () => cap(obras());
export const isCinema = () => /^filme$/i.test(obra());
// categoria de canção: o indicado pode ter um clipe longo (a apresentação da música), não só um vídeo curto
export const isSong = k => /cancao|song|musica/.test(k) || /(canç|músic|music|song)/i.test(CATS[k]?.n || '');
export const finCount = k => CATS[k]?.fin || 5;
// quantos itens cada pessoa coloca na categoria, em cada fase
// (numa fase nova: o "picks" da fase ou, sem ele, o número de finalistas; nunca mais que o tamanho da lista)
export const maxIn = (k, phase) => (phase === 'ind' ? CATS[k]?.max || 5 : phase === 'win' && isRank(k) ? finCount(k)
  : isExtra(phase) ? Math.min(phaseRow(phase).picks || finCount(k), phaseRow(phase).size) : 1);
// a categoria das indicações que dá os finalistas desta (ela mesma, ou a que se divide)
export const sourceOf = k => CATS[k]?.de || k;
