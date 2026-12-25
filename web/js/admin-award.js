// ===== Painel do admin · Configurações → Premiação =====
// Onde o admin muda a premiação inteira sem mexer no código: o nome e a marca, o ícone, as categorias (com as
// regras de cada uma), a ordem da cerimônia, os prêmios especiais, as performances, a música de fundo e quem é
// administrador. Tudo vira um objeto só (o rascunho), que vai para o banco em settings.award ao salvar.
//
// Uma regra de segurança: categoria que já recebeu votos não pode ser removida nem mudar de regra (tipo, fases,
// número de indicações, forma de votar), para não estragar a apuração. Nome e textos continuam livres.
import { sb } from './api.js';
import { esc } from './util.js';
import { I, ICONS, iconSvg } from './icons.js';
import { AUTO_T, AWARD, CATS, applyAward, defaultAward, CATALOG, VOTOS, TIPOS, GENEROS, nounsFor, Obra, XPHASES } from './award.js';
import { putMedia, mediaUrl, shrinkImage } from './media.js';
import { trimVideo, trimText } from './trim.js';
import { clipVideo } from './clip.js';
import { takePasted } from './paste.js';
import { ELIGIBILITY } from './data.js';
// os modelos de outras premiações (52 KB) só carregam quando a aba Premiação abre
let PRESETS = [];
const loadPresets = () => (PRESETS.length ? Promise.resolve() : import('./presets.js').then(m => { PRESETS = m.PRESETS; }));
// as categorias de um modelo, com as regras de uma categoria comum (todas as fases, 5 indicados)
const RULES0 = { fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples' };
const presetCats = p => p.cats.map(c => ({ ...RULES0, ...c }));
// o catálogo inteiro: o do Oscar e o de cada modelo (para pegar categorias soltas)
const ALLCATS = () => [...CATALOG(), ...PRESETS.flatMap(presetCats)];
import { toast, openPop, swRow } from './ui.js';

let ctx = null; // { A, el, render, refresh }
export function initAwardTab(c) { ctx = c; }
// salvar sem o pop-up de confirmação (o pop-up de quem chama já perguntou): usado ao sair para a apresentação ao vivo
export const saveAward = () => save();

const clone = o => JSON.parse(JSON.stringify(o));
const INDIC = { pref: 'Preferencial (a ordem conta, como no Oscar)', mais: 'Os mais citados (cada nome vale 1)' };
// botão só com ícone, com a dica ao passar o mouse
const ibA = (a, icon, tip, k) => `<button class="btn icon tipb" data-a="${a}" data-k="${esc(k)}" aria-label="${esc(tip)}" data-tip="${esc(tip)}">${icon}</button>`;
const draft = () => (ctx.A.aw ||= clone({ ...defaultAward(), ...AWARD, cats: AWARD.cats || [] }));
const dirty = () => { ctx.A.awDirty = true; };
// a categoria já tem votos? (aí só os textos podem mudar)
const used = k => !!ctx.A.data?.votes?.some(v => v.category === k);
const slug = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^melhor(es)?\s+/, '').replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'categoria';
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- pedacinhos de formulário ----------
// def: o texto padrão já aparece escrito, para só editar; apagar tudo volta ao padrão
const inp = (path, label, val, ph = '', extra = '', def = '') => `<label>${label}<input class="f" data-aw="${path}" value="${esc(val || def || '')}" placeholder="${esc(ph)}" ${def ? `data-def="${esc(def)}"` : ''} ${extra}></label>`;
const area = (path, label, val, ph = '', cls = '', def = '') => `<label class="${cls}">${label}<textarea class="f grow" data-aw="${path}" placeholder="${esc(ph)}" ${def ? `data-def="${esc(def)}"` : ''}>${esc(val || def || '')}</textarea></label>`;
// Sim/Não (e Ligada/Desligada): um ajuste em destaque com a chave; o resto, uma lista com o título em cima
const selHtml = (path, val, opts, dis) => `<select class="f" data-aw="${path}" ${dis ? 'disabled' : ''}>${Object.entries(opts).map(([v, t]) => `<option value="${esc(v)}" ${String(val) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const isBool = opts => Object.keys(opts).length === 2 && Object.keys(opts).every(k => k === 'true' || k === 'false');
const sel = (path, label, val, opts, dis = false, icon = '') => isBool(opts) ? swRow(label, selHtml(path, val, opts, dis), icon) : `<label>${label}<select class="f" data-aw="${path}" ${dis ? 'disabled' : ''}>${Object.entries(opts).map(([v, t]) => `<option value="${esc(v)}" ${String(val) === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const yesno = (path, label, val, dis = false, icon = '') => sel(path, label, val ? 'true' : 'false', { true: 'Sim', false: 'Não' }, dis, icon);
const num = (path, label, val, lo, hi, dis = false) => `<label>${label}<span class="stepper"><button class="btn icon" data-a="awstep" data-p="${path}" data-d="-1" data-lo="${lo}" data-hi="${hi}" aria-label="Menos" ${dis ? 'disabled' : ''}>${I.minus || '−'}</button><b>${val}</b><button class="btn icon" data-a="awstep" data-p="${path}" data-d="1" data-lo="${lo}" data-hi="${hi}" aria-label="Mais" ${dis ? 'disabled' : ''}>${I.plus}</button></span></label>`;
const sec = (h, body, note = '') => `<section class="panel"><div class="panel-h"><h3>${h}</h3></div>${note ? `<p class="hint">${note}</p>` : ''}${body}</section>`;
// as fases, na ordem em que acontecem (as novas, como uma pré-lista, entre as Indicações e a Votação)
const FASES = () => [['ind', 'Indicações'], ...XPHASES.map(f => [f.code, f.name]), ['win', 'Votação'], ['bolao', 'Bolão']];

// ---------- a aba ----------
// part: a parte da premiação que a tela mostra (cada uma é um cartão em Configurações ou nos Ajustes da apresentação)
export function tabPremiacao(part = 'ident', extra = '') {
  if (!PRESETS.length) loadPresets().then(() => ctx.render());
  const a = draft(); const A = ctx.A;
  const catName = k => a.cats.find(c => c.k === k)?.n || k;
  const winCats = a.cats.filter(c => c.fases?.includes('win'));

  // 1. Identidade
  const icons = Object.entries(ICONS).map(([id, ic]) => `<button class="aw-icon ${a.icone === id ? 'on' : ''}" data-a="awicon" data-v="${id}" aria-pressed="${a.icone === id}" aria-label="${esc(ic.n)}" data-tip="${esc(ic.n)}">${iconSvg(id)}</button>`).join('');
  const ident = sec('Identidade', `<div class="form">
      ${inp('nome', 'Nome da premiação', a.nome, 'Ex.: Nauan Awards')}
      ${inp('forte', 'Marca: parte em negrito', a.forte, 'NAUAN')}
      ${inp('fino', 'Marca: parte fina', a.fino, 'AWARDS')}
      ${yesno('iconeNoA', 'O A maiúsculo do nome vira o ícone (sem A, o ícone fica ao lado)', a.iconeNoA !== false, false, 'sparkles')}
      ${inp('dono', 'Quem organiza (aparece nos textos)', a.dono, 'Ex.: Nauan')}
      ${inp('obra', 'O que concorre (no singular)', a.obra, 'Ex.: filme, série, livro, álbum', 'maxlength="24"', 'filme')}
      ${inp('obras', 'O que concorre (no plural)', a.obras, 'Ex.: filmes, séries, livros, álbuns', 'maxlength="24"', 'filmes')}
      ${sel('principal', 'Categoria principal (a de destaque)', a.principal, Object.fromEntries(winCats.map(c => [c.k, c.n])))}
      ${inp('elegCurto', 'Quem pode concorrer (curto)', a.elegCurto, ELIGIBILITY.short, '', ELIGIBILITY.short)}
      ${area('elegLongo', 'Quem pode concorrer (completo, nas regras)', a.elegLongo, ELIGIBILITY.long, 'full', ELIGIBILITY.long)}
    </div>
    <div class="aw-mark"><span class="brand">${markPreview(a)}</span><span class="hint">Como a marca vai aparecer</span></div>
    <p class="label">Ícone (vazado no triângulo, como a estatueta do Oscar)</p><div class="aw-icons">${icons}</div>`,
    'O nome e a marca aparecem no site, no painel, na apresentação e nas imagens de divulgação.');

  // 2. Categorias
  const free = list => list.filter(c => !a.cats.some(x => x.k === c.k));
  const groups = [['Oscar', free(CATALOG())], ...PRESETS.map(p => [p.nome, free(presetCats(p))])].filter(([, l]) => l.length);
  const avail = groups.flatMap(([, l]) => l);
  const cards = a.cats.map((c, i) => catCard(c, i, a)).join('');
  // um modelo inteiro (troca as categorias) ou do zero; e, embaixo, categorias soltas de qualquer modelo
  const model = `<div class="aw-add"><select class="f" id="awpreset" aria-label="Modelo de premiação"><option value="oscar" data-icon="trophy">Oscar (o padrão do app)</option>${PRESETS.map(p => `<option value="${esc(p.k)}" data-icon="${{ emmyint: "tv", emmy: "tv", tony: "drama", pulitzer: "book", grammy: "music", grammylat: "music", brasil: "flag" }[p.k] || "trophy"}">${esc(p.nome)} · ${esc(p.area)} (${p.cats.length} categorias)</option>`).join('')}</select>
    <button class="btn" data-a="awpreset">${I.grid}<span class="bl">Usar este modelo</span></button>
    <button class="btn" data-a="awzero">${I.refresh}<span class="bl">Começar do zero</span></button></div>`;
  const add = `<div class="aw-add"><select class="f" id="awcat" aria-label="Categoria do catálogo">${groups.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(c => `<option value="${esc(c.k)}">${esc(c.n)}</option>`).join('')}</optgroup>`).join('') || '<option value="">Todas do catálogo já estão em uso</option>'}</select>
    <button class="btn" data-a="awcatadd" ${avail.length ? '' : 'disabled'}>${I.plus}<span class="bl">Adicionar do catálogo</span></button>
    <button class="btn" data-a="awcatnew">${I.plus}<span class="bl">Criar categoria nova</span></button></div>`;
  const cats = sec('Categorias', `${model}<div class="aw-cats">${cards}</div>${add}`,
    'Comece de um modelo (Oscar, Grammy, Tony, Emmy, Pulitzer, Grammy Latino, Emmy Internacional ou a Adaptação Brasil, todos já adaptados para o Brasil) ou do zero; depois adicione, remova, renomeie e mude a ordem à vontade. O catálogo tem as categorias de todos os modelos. Categoria que já recebeu votos não pode ser removida nem mudar de regra: só o nome e os textos.');

  // 3. Ordem da cerimônia
  const cer = sec('Ordem da cerimônia', `<div class="aw-order">${a.cer.map((k, i) => `<div class="aw-row"><span class="rk">${i + 1}º</span><span class="nm">${esc(catName(k))}</span>
      ${ibA('awcername', I.pencil, 'Mudar o nome', k)}${ibA('awcerswap', I.swap, 'Trocar por outra categoria', k)}${ibA('awcerhide', I.eyeOff, 'Tirar da apresentação (ocultar)', k)}
      <button class="btn icon" data-a="awcer" data-i="${i}" data-d="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${I.up || '↑'}</button><button class="btn icon" data-a="awcer" data-i="${i}" data-d="1" aria-label="Descer" ${i < a.cer.length - 1 ? '' : 'disabled'}>${I.down || '↓'}</button></div>`).join('')}</div>`,
    'A sequência das categorias na apresentação ao vivo (a última é a mais esperada).');

  // 4. Prêmios especiais e homenagens
  const where = { '': 'Só na divulgação', inicio: 'Na cerimônia: logo na abertura', fim: 'Na cerimônia: no fim', ...Object.fromEntries(a.cer.map(k => [k, `Na cerimônia: antes de ${catName(k)}`])) };
  const esp = sec('Prêmios especiais e homenagens', `${a.especiais.map((e, i) => `<div class="aw-item">
      <div class="form">${inp(`especiais.${i}.titulo`, 'Título', e.titulo, 'Ex.: Prêmio Especial, Homenagem')}${inp(`especiais.${i}.nome`, 'Para quem', e.nome, 'Ex.: Fernanda Montenegro')}
      ${area(`especiais.${i}.texto`, 'Texto', e.texto, 'Uma ou duas frases sobre o prêmio', 'full')}${sel(`especiais.${i}.onde`, 'Onde aparece', e.onde || '', where)}</div>
      ${mediaSlot(`especiais.${i}.foto`, e.foto, 'image', 'Foto')}
      <div class="row start"><button class="btn" data-a="awdel" data-p="especiais" data-i="${i}">${I.trash || I.x}<span class="bl">Remover</span></button></div></div>`).join('')}
    <div class="row start"><button class="btn" data-a="awadd" data-p="especiais">${I.plus}<span class="bl">Adicionar prêmio especial ou homenagem</span></button></div>`,
    'Cada um vira uma imagem de divulgação e, se você quiser, uma tela na apresentação ao vivo.');

  // 5. Performances
  const perf = sec('Performances', `${a.perfs.map((p, i) => `<div class="aw-item">
      <div class="form">${sel(`perfs.${i}.antes`, 'Antes de qual categoria', p.antes || '', { '': 'No fim da cerimônia', ...Object.fromEntries(a.cer.map(k => [k, catName(k)])) })}
      ${inp(`perfs.${i}.cancao`, 'Canção', p.cancao, 'Ex.: El Mal')}${inp(`perfs.${i}.filme`, Obra(), p.filme, 'Ex.: Emilia Pérez')}
      ${inp(`perfs.${i}.autores`, 'Composta por', p.autores, 'Ex.: Clément Ducol e Camille')}${inp(`perfs.${i}.interpretes`, 'Quem canta', p.interpretes, 'Ex.: Zoe Saldaña (ao vivo: o nome de quem vai cantar)')}</div>
      ${mediaSlot(`perfs.${i}.video`, p.video, 'video', 'Vídeo da performance (opcional: sem vídeo, aparece o aviso para a performance ao vivo)')}
      <div class="row start"><button class="btn" data-a="awdel" data-p="perfs" data-i="${i}">${I.trash || I.x}<span class="bl">Remover</span></button></div></div>`).join('')}
    <div class="row start"><button class="btn" data-a="awadd" data-p="perfs">${I.plus}<span class="bl">Adicionar performance</span></button></div>`,
    'Uma tela com a canção, de onde ela é, quem compôs e quem canta. Com vídeo, ele toca com som; sem vídeo, a tela fica parada para a apresentação ao vivo.');

  // 6. Som da apresentação
  const som = sec('Som da apresentação', `<div class="form">
      ${sel('narrarCategoria', 'Narração da abertura da categoria', a.narrarCategoria ? 'true' : 'false', { false: 'Desligada (padrão)', true: 'Ligada (nome da categoria, apresentador…)' }, false, 'mic')}
      ${sel('narrar', 'Narração dos indicados', a.narrar ? 'true' : 'false', { true: 'Ligada (padrão)', false: 'Desligada (alguém apresenta ao vivo)' }, false, 'mic')}
      ${sel('narrarAnuncio', 'Narração do anúncio do vencedor', a.narrarAnuncio ? 'true' : 'false', { false: 'Desligada (padrão)', true: 'Ligada (opcional em cada categoria)' }, false, 'mic')}
      ${sel('narrarTelaVencedor', 'Narração na tela do vencedor', a.narrarTelaVencedor ? 'true' : 'false', { true: 'Ligada (padrão · opcional em cada categoria)', false: 'Desligada' }, false, 'mic')}
      ${sel('videoInteiro', 'Guardar o vídeo inteiro (dá para trocar o trecho depois, mas ocupa mais espaço no banco)', a.videoInteiro ? 'true' : 'false', { false: 'Desligado: só o trecho escolhido vai para o banco', true: 'Ligado: o vídeo inteiro vai para o banco' }, false, 'video')}
      ${sel('musicaVol', 'Volume da música de fundo', a.musicaVol || 'baixo', { baixo: 'Bem baixinho', medio: 'Baixo' })}
      ${sel('narraVideo', 'Vídeo do indicado enquanto a narração fala', a.narraVideo || 'baixo', { baixo: 'Som do vídeo bem baixo, e sobe depois', mudo: 'Vídeo mudo, e o som entra depois' }, !a.narrar)}</div>
      ${mediaSlot('musica', a.musica, 'audio', 'Música de fundo (toca em loop e abaixa sozinha quando há narração ou vídeo)')}`,
    'Cada momento pode ser ligado ou desligado à parte. Os textos, vozes e vídeos de cada categoria ficam em Apresentação → Conteúdo.');

  // 6b. Passagem das telas (apresentação automática)
  const AUTO_OPTS = { 0: 'Manual (você passa)', ...Object.fromEntries([3, 4, 5, 6, 8, 10, 12, 15, 20, 30, 45, 60].map(n => [n, `${n} segundos`])) };
  const KINDS = [['abertura', 'Abertura'], ['transicao', 'Transição com o nome da premiação'], ['categoria', 'Nome da categoria'], ['indicado', 'Cada indicado'], ['envelope', 'Todos os indicados (leitura do envelope)'], ['vencedor', 'Vencedor'], ['bolao', 'Pódio do bolão (cada etapa)']];
  const auto = sec('Passagem das telas', `<div class="form">${sel('autoOn', 'Apresentação automática', a.autoOn ? 'true' : 'false', { false: 'Desligada', true: 'Ligada' }, false, 'play')}
      ${KINDS.map(([k, l]) => sel('autoT.' + k, l, String(a.autoT?.[k] ?? AUTO_T[k]), AUTO_OPTS, !a.autoOn)).join('')}</div>`,
    'Desligada, você passa cada tela; os vídeos passam sozinhos quando terminam. Ligada, cada tela fica o tempo escolhido e passa sozinha, e as marcadas como Manual esperam você. Se a narração for mais longa que o tempo da tela, ela fala mais rápido para caber.');

  // 7. Administradores
  const adm = sec('Administradores', `<div class="aw-code"><span class="label">Código de administrador</span><b class="code">${esc(A.admCode || '••••-••••')}</b>
      <button class="btn" data-a="admcode">${I.eye || I.lock}<span class="bl">${A.admCode ? 'Atualizar' : 'Mostrar'}</span></button>
      <button class="btn" data-a="admnew">${I.refresh || I.plus}<span class="bl">Criar código novo</span></button></div>
      ${A.admins ? `<div class="aw-order">${A.admins.map(x => `<div class="aw-row"><span class="nm">${esc(x.email)}${x.me ? ' (você)' : ''}</span>${x.me ? '' : `<button class="btn" data-a="admdel" data-v="${esc(x.id)}">${I.x}<span class="bl">Tirar acesso</span></button>`}</div>`).join('')}</div>`
        : `<div class="row start"><button class="btn" data-a="admlist">${I.users}<span class="bl">Ver administradores</span></button></div>`}`,
    'Para outra pessoa virar admin: ela abre o painel, toca em "Primeiro acesso", cria a conta e digita este código. Depois de usar, você pode criar um código novo (o antigo para de valer).');

  const bar = `<div class="row aw-save"><button class="btn accent" data-a="awsave" ${A.awDirty ? '' : 'disabled'}><span class="bl">Salvar</span>${I.check}</button>
    <button class="btn" data-a="awreset" ${A.awDirty ? '' : 'disabled'}>${I.x}<span class="bl">Desfazer mudanças</span></button></div>`;
  // a tela já tem o nome da parte no título: o painel não repete
  const one = ({ ident, cats, ordem: cer, esp, perf, som, auto, adm }[part] || ident).replace(/<div class="panel-h"><h3>[^<]*<\/h3><\/div>/, '');
  return one + extra + (part === 'adm' ? '' : bar);
}

// a marca como vai ficar (com o ícone escolhido nas letras A)
function markPreview(a) {
  const A_ = iconSvg(a.icone);
  const forte = String(a.forte || ''); const temA = a.iconeNoA !== false && forte.includes('A');
  const strong = [...forte].map(c => (temA && c === 'A' ? A_ : esc(c))).join('');
  return `<span class="wm">${temA ? '' : `<span class="wm-ic">${A_}</span>`}<b>${strong}</b>${a.fino ? `<span class="lt">${esc(a.fino)}</span>` : ''}</span>`;
}

// o cartão de uma categoria: nome e regras; abre para editar os textos
function catCard(c, i, a) {
  const lock = used(c.k); const p = `cats.${i}`; const n = a.cats.length;
  // em que fases a categoria aparece: uma chave para cada fase (como os outros ajustes)
  const fases = FASES().map(([f, l]) => { const on = !!c.fases?.includes(f);
    return swRow(l, `<select class="f" data-awf="${i}:${f}" ${lock ? 'disabled' : ''}><option value="true" ${on ? 'selected' : ''}>Sim</option><option value="false" ${on ? '' : 'selected'}>Não</option></select>`, { ind: 'list', win: 'vote', bolao: 'chart' }[f] || 'ordered'); }).join('');
  const rule = [c.fases?.includes('ind') ? `até ${c.max} indicações` : 'sem indicações', `${c.fin} finalistas`, (VOTOS[c.voto] || '').split(' (')[0]].join(' · ');
  return `<details class="aw-cat ${c.oculta ? 'oculta' : ''}" ${ctx.A.awOpen === c.k ? 'open' : ''} data-k="${esc(c.k)}"><summary><span class="rk">${i + 1}</span><span class="nm">${esc(c.n)}</span><span class="hint">${c.oculta ? 'Oculta · ' : ''}${esc(rule)}${lock ? ' · com votos' : ''}</span>
      <span class="aw-acts"><button class="btn icon tipb" data-a="awhide" data-i="${i}" aria-label="${c.oculta ? 'Exibir' : 'Ocultar'}" data-tip="${c.oculta ? 'Exibir (volta ao site e à apresentação)' : 'Ocultar (sai do site e da apresentação, sem apagar)'}">${c.oculta ? I.eyeOff : I.eye}</button><button class="btn icon" data-a="awmove" data-i="${i}" data-d="-1" aria-label="Subir" ${i ? '' : 'disabled'}>${I.up || '↑'}</button><button class="btn icon" data-a="awmove" data-i="${i}" data-d="1" aria-label="Descer" ${i < n - 1 ? '' : 'disabled'}>${I.down || '↓'}</button></span></summary>
    <div class="form">
      ${inp(`${p}.n`, 'Nome', c.n)}
      ${sel(`${p}.tipo`, 'Formato da resposta', c.tipo, TIPOS, lock)}
      ${c.tipo === 'par' ? yesno(`${p}.pessoa`, 'A foto é da pessoa', c.pessoa !== false, lock, 'user') : ''}
      ${sel(`${p}.genero`, 'Na tela do vencedor', c.genero || 'm', { m: 'Vencedor', f: 'Vencedora', n: 'Vencedor(a)' })}
      <div class="full aw-fases"><span class="label">Aparece em</span>${fases}</div>
      ${num(`${p}.max`, 'Indicações por pessoa', c.max, 1, 20, lock)}
      ${num(`${p}.fin`, 'Finalistas', c.fin, 2, 20, lock)}
      ${c.fases?.includes('ind') ? sel(`${p}.indic`, 'Como saem os finalistas', c.indic || 'pref', INDIC, lock) : ''}
      ${sel(`${p}.voto`, 'Como se decide o vencedor', c.voto, VOTOS, lock)}
      ${yesno(`${p}.req`, 'Obrigatória', c.req, false, 'check')}
      ${inp(`${p}.grupo`, 'Grupo (nas imagens de 4 vencedores)', c.grupo, 'Ex.: atuacao, filmes, tecnicas')}
      ${inp(`${p}.f`, 'Como digitar', c.f, 'Ex.: Filme · Ator - Filme')}
      ${inp(`${p}.ex`, 'Exemplo', c.ex, 'Ex.: Central do Brasil')}
      ${area(`${p}.d`, 'O que premia', c.d, '', 'full')}
      ${area(`${p}.av`, 'O que avaliar', c.av, '', 'full')}
      ${area(`${p}.el`, 'Quem pode concorrer (além do geral)', c.el, '', 'full')}
      ${area(`${p}.lista`, 'Opções (uma por linha; vazio = banco de sugestões)', (c.lista || []).join('\n'), '', 'full')}
      ${yesno(`${p}.fechada`, 'Só dá para escolher entre as opções', c.fechada, false, 'list')}
    </div>
    <div class="row start"><button class="btn" data-a="awcatdel" data-i="${i}" ${lock ? 'disabled' : ''}>${I.trash || I.x}<span class="bl">${lock ? 'Com votos: não dá para remover' : 'Remover categoria'}</span></button></div></details>`;
}

// um arquivo (foto, vídeo ou música) do rascunho: mostra, troca e tira
// o trecho escolhido de um vídeo fica ao lado dele: perfs.0.video → perfs.0.trecho
const trechoPath = path => path.replace(/\.video$/, '.trecho');
function mediaSlot(path, ref, kind, label) {
  const busy = ctx.A.awBusy === path; const tr = kind === 'video' && ref ? getPath(draft(), trechoPath(path)) : null;
  const show = ref ? (kind === 'image' ? `<span class="mimg" data-media="${esc(ref)}"></span>` : kind === 'video' ? `<video data-media-video="${esc(ref)}" controls preload="metadata" playsinline></video>` : `<audio data-media-audio="${esc(ref)}" controls preload="none"></audio>`) : '';
  return `<div class="aw-media"><span class="label">${esc(label)}</span>${show}<div class="row start">
    <button class="btn" data-a="awfile" data-p="${path}" data-kind="${kind}">${busy ? '<span class="bl">Enviando…</span>' : `${kind === 'video' ? I.video : kind === 'audio' ? I.music || I.upload : I.image}<span class="bl">${ref ? 'Trocar' : 'Enviar'}</span>`}</button>
    ${kind === 'video' && ref && !tr?.clip ? `<button class="btn" data-a="awtrim" data-p="${path}">${I.cut}<span class="bl">Escolher o trecho</span></button>` : ''}
    ${ref ? `<button class="btn" data-a="awclear" data-p="${path}">${I.x}<span class="bl">Tirar</span></button>` : ''}</div>${tr?.end ? `<span class="hint">${esc(trimText(tr))}</span>` : ''}</div>`;
}
// depois de desenhar: as fotos, vídeos e músicas do rascunho (endereços do Storage ou deste navegador)
export async function hydrateAward(root) {
  for (const n of root.querySelectorAll('.aw-media [data-media]')) { const u = await mediaUrl(n.dataset.media); if (u) n.style.backgroundImage = `url('${u}')`; }
  for (const n of root.querySelectorAll('.aw-media [data-media-video]')) n.src = await mediaUrl(n.dataset.mediaVideo);
  for (const n of root.querySelectorAll('.aw-media [data-media-audio]')) n.src = await mediaUrl(n.dataset.mediaAudio);
}

// ---------- mudanças ----------
const setPath = (obj, path, v) => { const ks = path.split('.'); let o = obj; ks.slice(0, -1).forEach(k => { o = o[k]; }); o[ks.at(-1)] = v; };
const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
const BOOL = new Set(['autoOn', 'narrarCategoria', 'narrar', 'narrarAnuncio', 'narrarTelaVencedor', 'iconeNoA', 'pessoa', 'req', 'fechada', 'videoInteiro']);
export function awardChange(t) {
  const a = draft();
  if (t.dataset.awf) { // as fases (caixinhas)
    const [i, f] = t.dataset.awf.split(':'); const c = a.cats[+i];
    const on = t.type === 'checkbox' ? t.checked : t.value === 'true';
    // (uma fase que ainda não chegou do banco continua marcada)
    c.fases = [...FASES().map(x => x[0]).filter(x => (x === f ? on : c.fases.includes(x))), ...c.fases.filter(x => !FASES().some(y => y[0] === x))];
    syncCer(a); dirty(); return true;
  }
  const path = t.dataset.aw; if (!path) return false;
  const key = path.split('.').at(-1); let v = t.value;
  // igual ao padrão (ou vazio): guarda vazio, e o campo volta a mostrar o padrão
  if (t.dataset.def != null && (!v.trim() || v.trim() === t.dataset.def.trim())) { v = ''; t.value = t.dataset.def; t.dispatchEvent(new Event('input')); }
  if (BOOL.has(key)) v = v === 'true';
  else if (path.startsWith('autoT.')) v = +v || 0;
  else if (key === 'lista') v = v.split('\n').map(x => x.trim()).filter(Boolean);
  setPath(a, path, v); dirty();
  // escolhas que mudam o que aparece no formulário: redesenha
  return ['autoOn', 'narrarCategoria', 'narrar', 'narrarAnuncio', 'narrarTelaVencedor', 'tipo', 'principal', 'fechada', 'onde', 'antes', 'iconeNoA'].includes(key) || ['forte', 'fino'].includes(path);
}
// a ordem da cerimônia acompanha as categorias que estão na votação
function syncCer(a) {
  const win = a.cats.filter(c => c.fases.includes('win') && !c.oculta).map(c => c.k);
  a.cer = [...a.cer.filter(k => win.includes(k)), ...win.filter(k => !a.cer.includes(k))];
  if (!win.includes(a.principal)) a.principal = win[0];
}
function move(list, i, d) { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; }

// os botões da aba (devolve true se tratou o clique)
export async function awardClick(a_, b) {
  const a = draft(); const A = ctx.A;
  switch (a_) {
    case 'awicon': a.icone = b.dataset.v; dirty(); break;
    case 'awmove': move(a.cats, +b.dataset.i, +b.dataset.d); dirty(); break;
    case 'awhide': { const c = a.cats[+b.dataset.i]; if (!c) return true; c.oculta = !c.oculta; syncCer(a); dirty(); break; }
    // na ordem da cerimônia: renomear, trocar por outra do catálogo ou tirar
    case 'awcername': { const c = a.cats.find(x => x.k === b.dataset.k); if (!c) return true;
      return openPop({ anchor: b, title: 'Nome da categoria', input: { value: c.n, placeholder: 'Ex.: Melhor Filme' },
        actions: [{ label: 'Salvar', icon: I.check, cls: 'accent', run: v => { const n = String(v || '').trim(); if (!n) return; c.n = n; dirty(); ctx.render(); } }, { label: 'Cancelar', icon: I.x }] }), true; }
    case 'awcerswap': { const c = a.cats.find(x => x.k === b.dataset.k); if (!c) return true;
      if (used(c.k)) return toast('Esta categoria já tem votos: dá para mudar o nome, mas não trocar por outra.'), true;
      const free = ALLCATS().filter(x => !a.cats.some(y => y.k === x.k));
      return openPop({ anchor: b, title: `Trocar ${c.n} por`, options: free.map(x => ({ label: x.n, value: x.k, icon: I[x.k] })),
        onPick: k => { const n = clone(ALLCATS().find(x => x.k === k)); const i = a.cats.indexOf(c); a.cats.splice(i, 1, n);
          a.cer = a.cer.map(x => (x === c.k ? n.k : x)); if (a.principal === c.k) a.principal = n.k; syncCer(a); dirty(); ctx.render(); } }), true; }
    case 'awcerhide': { const c = a.cats.find(x => x.k === b.dataset.k); if (!c) return true; c.oculta = true; syncCer(a); dirty(); toast(`${c.n} oculta. Para exibir de novo, use o olho em Categorias.`); break; }
    case 'awcer': move(a.cer, +b.dataset.i, +b.dataset.d); dirty(); break;
    case 'awstep': { const p = b.dataset.p; const v = Math.max(+b.dataset.lo, Math.min(+b.dataset.hi, (+getPath(a, p) || 0) + +b.dataset.d)); setPath(a, p, v); dirty(); break; }
    case 'awpreset': case 'awzero': {
      const locked = a.cats.filter(c => used(c.k));
      const p = b.dataset.a === 'awzero' ? null : ctx.el.querySelector('#awpreset')?.value;
      const next = p === 'oscar' ? clone(defaultAward().cats) : p ? presetCats(PRESETS.find(x => x.k === p)) : [];
      const nome = p === 'oscar' ? 'Oscar' : p ? PRESETS.find(x => x.k === p).nome : '';
      return openPop({ anchor: b, title: p ? `Usar o modelo ${nome}?` : 'Começar do zero?',
        text: (p ? 'As categorias de agora saem e entram as do modelo, já adaptadas para o Brasil.' : 'As categorias de agora saem; fica uma categoria nova para você preencher.') + (locked.length ? ` As que já têm votos ficam (${locked.map(c => c.n).join(', ')}).` : '') + ' Nada é gravado até você salvar.',
        actions: [{ label: p ? 'Usar modelo' : 'Começar do zero', icon: p ? I.grid : I.refresh, cls: 'accent', run: () => {
          let cats = [...locked, ...next.filter(c => !locked.some(x => x.k === c.k))];
          if (!cats.length) cats = [{ k: 'nova', n: 'Nova categoria', d: '', av: '', f: Obra(), ex: '', tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', genero: 'm', grupo: '' }];
          a.cats = cats.map(c => clone(c)); a.cer = p === 'oscar' ? clone(defaultAward().cer).filter(k => a.cats.some(c => c.k === k)) : [];
          a.principal = a.cats[0].k; a.preset = p || 'zero'; [a.obra, a.obras] = nounsFor(a.preset); syncCer(a); A.awOpen = null; dirty(); ctx.render(); } }, { label: 'Cancelar', icon: I.x }] }), true;
    }
    case 'awcatadd': { const k = ctx.el.querySelector('#awcat')?.value; const c = ALLCATS().find(x => x.k === k); if (!c) return true; a.cats.push(clone(c)); a.removidas = (a.removidas || []).filter(x => x !== k); syncCer(a); A.awOpen = k; dirty(); break; }
    case 'awcatnew': {
      let k = 'nova'; for (let n = 2; a.cats.some(c => c.k === k); n++) k = 'nova' + n;
      a.cats.push({ k, n: 'Nova categoria', d: '', av: '', f: Obra(), ex: '', tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', genero: 'm', grupo: '' });
      syncCer(a); A.awOpen = k; dirty(); break;
    }
    case 'awcatdel': {
      const i = +b.dataset.i; const c = a.cats[i]; if (!c || used(c.k)) return true;
      return openPop({ anchor: b, title: `Remover ${c.n}?`, text: 'Ela sai do site, da apresentação e da divulgação, e volta para o catálogo (dá para adicionar de novo depois).',
        actions: [{ label: 'Remover', icon: I.x, cls: 'accent', run: () => { a.cats.splice(i, 1); a.removidas = [...new Set([...(a.removidas || []), c.k])]; a.cats.forEach(x => { if (x.de === c.k) delete x.de; if (x.divide) x.divide = x.divide.filter(k => k !== c.k); }); syncCer(a); dirty(); ctx.render(); } }, { label: 'Cancelar', icon: I.x }] }), true;
    }
    case 'awadd': a[b.dataset.p].push(b.dataset.p === 'perfs' ? { id: uid(), antes: a.cer.find(k => /cancao/.test(k)) || '', cancao: '', filme: '', autores: '', interpretes: '', video: '' } : { id: uid(), titulo: 'Prêmio Especial', nome: '', texto: '', foto: '', onde: '' }); dirty(); break;
    case 'awdel': a[b.dataset.p].splice(+b.dataset.i, 1); dirty(); break;
    case 'awclear': setPath(a, b.dataset.p, b.dataset.p === 'musica' ? null : ''); if (b.dataset.p.endsWith('.video')) setPath(a, trechoPath(b.dataset.p), null); dirty(); break;
    case 'awfile': return pickFile(b.dataset.p, b.dataset.kind), true;
    case 'awtrim': { const p = b.dataset.p; const ref = getPath(draft(), p); if (!ref) return true;
      const cut = await trimIn(p, await mediaUrl(ref), getPath(draft(), trechoPath(p)) || {}); if (!cut) return true;
      setPath(draft(), trechoPath(p), { start: cut.start, end: cut.end }); dirty(); break; }
    case 'awreset': A.aw = null; A.awDirty = false; break;
    case 'awsave': return openPop({ anchor: b, title: 'Salvar a premiação?', text: 'As categorias, as regras, a ordem e a identidade passam a valer na hora no site, na apresentação e na divulgação.',
      actions: [{ label: 'Salvar', icon: I.check, cls: 'accent', run: () => save() }, { label: 'Cancelar', icon: I.x }] }), true;
    case 'admcode': { const r = await sb.rpc('admin_code'); if (r.error) return toast(needSql(r.error)), true; A.admCode = r.data; break; }
    case 'admnew': return openPop({ anchor: b, title: 'Criar um código novo?', text: 'O código de hoje para de valer. Quem já é admin continua sendo.',
      actions: [{ label: 'Criar código novo', icon: I.check, cls: 'accent', run: async () => { const r = await sb.rpc('new_admin_code'); if (r.error) return toast(needSql(r.error)); A.admCode = r.data; ctx.render(); } }, { label: 'Cancelar', icon: I.x }] }), true;
    case 'admlist': { const r = await sb.rpc('list_admins'); if (r.error) return toast(needSql(r.error)), true; A.admins = r.data; break; }
    case 'admdel': { const r = await sb.rpc('remove_admin', { p_id: b.dataset.v }); if (r.error) return toast(/ultimo_admin/.test(r.error.message) ? 'Precisa ficar pelo menos um administrador.' : r.error.message), true; A.admins = (await sb.rpc('list_admins')).data; break; }
    default: return false;
  }
  ctx.render(); return true;
}
const needSql = e => (/Could not find|does not exist|admin_code|list_admins/i.test(e.message) ? 'Falta preparar o banco: rode supabase/04_premiacao.sql no SQL Editor do Supabase.' : e.message);

// o quadro para escolher o trecho: abre no lugar do vídeo do campo, com o tamanho de um quadro 16:9
async function trimIn(path, src, vi = {}) {
  const slot = document.querySelector(`[data-a=awfile][data-p="${path}"]`)?.closest('.aw-media'); if (!slot) return null;
  const old = slot.querySelector('video'); old?.pause(); if (old) old.hidden = true;
  const fig = document.createElement('figure'); fig.className = 'mtile aw-trim'; fig.innerHTML = '<div class="mbox" style="aspect-ratio:16/9"></div>';
  slot.querySelector('.row').before(fig); slot.querySelector('.row').hidden = true;
  const cut = await trimVideo(src, { host: fig.querySelector('.mbox'), start: vi.start, end: vi.end });
  setTimeout(() => { fig.remove(); if (old) old.hidden = false; const row = slot.querySelector('.row'); if (row) row.hidden = false; }, 230);
  return cut;
}
// enviar um arquivo para o rascunho (fotos ficam leves; vídeos e músicas vão como estão)
function pickFile(path, kind) {
  const pasted = takePasted(`${kind}/*`);
  const f = pasted ? { files: [pasted] } : document.createElement('input'); f.type = 'file'; f.accept = kind === 'image' ? 'image/*' : kind === 'video' ? 'video/*' : 'audio/*';
  f.onchange = async () => {
    const file = f.files?.[0]; if (!file) return;
    // vídeo: antes de enviar, escolher o trecho (como nos vídeos da Apresentação → Conteúdo)
    let cut = null; if (kind === 'video') { cut = await trimIn(path, file); if (!cut) return; }
    ctx.A.awBusy = path; ctx.render();
    try {
      // vídeo: por padrão, só o trecho escolhido vai para o banco (Som da apresentação → Guardar o vídeo inteiro)
      let up = file, ext = (file.name.split('.').pop() || (kind === 'video' ? 'mp4' : 'mp3')).toLowerCase().slice(0, 5);
      if (kind === 'video' && cut && !draft().videoInteiro) { const c = await clipVideo(file, cut.start, cut.end).catch(() => null); if (c) { up = c.blob; ext = 'mp4'; cut = { start: c.start, end: c.end, clip: true }; } }
      if (kind === 'video' && up.size > 50 * 1024 * 1024) throw new Error(up === file ? 'Vídeo grande demais: o limite do Supabase grátis é 50 MB por arquivo. Escolha um trecho menor ou comprima o vídeo.' : 'Mesmo só o trecho passa de 50 MB, o limite do Supabase grátis. Escolha um trecho menor.');
      const ref = kind === 'image' ? await putMedia(await shrinkImage(file), 'jpg') : await putMedia(up, ext);
      setPath(draft(), path, ref); if (kind === 'video' && path.endsWith('.video')) setPath(draft(), trechoPath(path), cut ? { start: cut.start, end: cut.end, ...(cut.clip ? { clip: true } : {}) } : null); dirty();
    } catch (e) { toast(e.message || 'Não deu para enviar.'); }
    ctx.A.awBusy = null; ctx.render();
  };
  if (pasted) f.onchange(); else f.click();
}

// salvar: confere o básico, grava em settings.award e aplica em todo o painel
async function save() {
  const a = draft(); const A = ctx.A;
  // chave de cada categoria nova: tirada do nome (e única)
  a.cats.forEach(c => {
    if (!/^nova\d*$/.test(c.k) || used(c.k)) return;
    let k = slug(c.n); for (let n = 2; a.cats.some(x => x !== c && x.k === k); n++) k = slug(c.n) + n;
    if (a.cer.includes(c.k)) a.cer[a.cer.indexOf(c.k)] = k; if (a.principal === c.k) a.principal = k; c.k = k;
  });
  const keys = a.cats.map(c => c.k); const dup = keys.find((k, i) => keys.indexOf(k) !== i);
  if (dup) return toast('Duas categorias ficaram com o mesmo nome curto. Mude o nome de uma delas.');
  if (!a.nome?.trim()) return toast('Dê um nome para a premiação.');
  if (!a.cats.some(c => c.fases.includes('win'))) return toast('Pelo menos uma categoria precisa estar na votação.');
  const { error } = await sb.from('settings').update({ award: a, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) return toast(/award/.test(error.message) ? 'Falta preparar o banco: rode supabase/04_premiacao.sql no SQL Editor do Supabase e salve de novo.' : error.message);
  A.aw = null; A.awDirty = false; await ctx.refresh(); applyAward(A.data.settings.award);
  toast('Premiação salva. O site, a apresentação e a divulgação já usam as mudanças.');
  return true;
}
// configuração inicial: nome, marca e modelo escolhidos no passo a passo, gravados de uma vez
export async function setupAward({ nome, forte, fino, dono, preset }) {
  await loadPresets();
  ctx.A.aw = null; const a = draft();
  Object.assign(a, { nome, forte, fino, dono });
  if (preset !== 'oscar') {
    a.cats = preset === 'zero' ? [{ k: 'nova', n: 'Nova categoria', d: '', av: '', f: Obra(), ex: '', tipo: 'obra', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples', genero: 'm', grupo: '' }]
      : presetCats(PRESETS.find(x => x.k === preset)).map(c => clone(c));
    a.cer = []; a.principal = a.cats[0].k; syncCer(a);
  }
  a.preset = preset; [a.obra, a.obras] = nounsFor(preset);
  return save();
}
