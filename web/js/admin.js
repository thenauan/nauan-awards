// ===== Nauan Awards · painel do admin =====
// Mesmo design do site: menu lateral com as abas (no computador começa aberto; no celular é a gaveta),
// cabeçalho fantasma com desfoque, painéis sem contorno, avisos e confirmações que nascem do botão.
import { sb, allowNewPin, DEMO_ENABLED, DEMO, CONFIGURED, enterDemo } from './api.js';
import { CATS, ORDER, POOLS, canonical, akey, CEREMONY_ORDER, RECORD, CATALOG as BANCO, catalogRaw, loadCatalog, bancosOf } from './data.js';
import { CATALOG_DEFAULT } from './catalog-default.js';
import { readCatalogFile } from './catalog.js';
import { nomineesOf, itemOf, rowsMap, CAT_KEY, WIN_KEY, WIN_AFTER_KEY, BOLAO_KEY, FILM_KEY, FILM_MEDIA, filmShare, VOICES, voiceInfo, winnerSpeech, catSpeech } from './cerdata.js';
import { mediaUrl, putMedia, delMedia, mediaBlob, shrinkImage } from './media.js';
import { trimVideo, trimText, frameCss } from './trim.js';
import { clipVideo } from './clip.js';
import { takePasted } from './paste.js';
import { toBlob, deliver, fitRect, ROUND_Y } from './share.js';
import { HELP, HELP_SECS, TUTORIAL_UPDATED } from './tutorial.js';
import { esc, fmtDateTime, fmtWhen, applyLite, norm, split } from './util.js';
import { I, BRAND, ICONS, iconSvg } from './icons.js';
import { AWARD, applyAward, applyRememberedAward, defaultAward, CATALOG, available, VOTOS, TIPOS, GENEROS, winWord, isRank, isSong, obra, obras, Obra, isCinema } from './award.js';
import { TEMPLATES, tplOf, tplIcon, renderPhotos, loadFile, toJpeg } from './photos.js';
import { THEMES, INKS, FONTS, BGS, SHINES, TRS, LAYOUTS, SIZES, MARCAS, LETRAS, THEME_DEFAULT, themeOf, applyTheme, applyRememberedTheme } from './theme.js';
import { initAwardTab, tabPremiacao, awardClick, awardChange, hydrateAward, setupAward, saveAward } from './admin-award.js';
import { maybeNews } from './novidades.js';
import { ready as i18nReady, LANG, LANGS, setLang, LOCALE } from './i18n.js';
await i18nReady; // em inglês, o dicionário chega antes da primeira tela
import { isLite, setLite, liteRecommended } from './lite.js';
import { warmMedia, mediaUrlsIn } from './offline.js';
import { loadAll, nominations, stages, winners, bolaoBoard, ballots, planilhasOf, setWinPicks, winPick, TIE_KEY } from './results.js';
import { initPhases, tabFases, tabBancadas, tabQuem, phasesClick, phasesChange, phaseAlerts } from './admin-phases.js';
import { initPhotos, tabFotos, photosClick, photosInput, photoShow } from './admin-photos.js';
import { phaseList, phaseDates, phaseName, isExtra, XPHASES } from './award.js';
import { isMobile, bg, HBLUR, FBLUR, toast, fadeEdges, syncHeader, installScroll, setSide as setSideUI, openPop, closeTopPop, popOpen, switchHtml, swRow, patchHtml, setHtml, optIcon, pwField, friendlyError, flow } from './ui.js';

const el = document.getElementById('adm');
applyLite(); applyRememberedTheme(); applyRememberedAward();
const A = { tab: 'geral', phase: 'ind', data: null, noms: null, wins: null, showPins: false, pins: null, filterCat: ORDER.ind[0], filterPhase: 'ind', side: false, xlsxPins: false, bpDetail: false, source: null, promo: { list: null, counts: [], busy: false, key: '', edit: null, draft: new Map(), pres: null, env: false, envCards: null }, safe: { list: null, missing: false, busy: false },
  cer: { cat: CEREMONY_ORDER[0], rows: new Map(), missing: false, helper: null, voice: (() => { try { return localStorage.getItem('na-voice') || VOICES[0][0]; } catch { return VOICES[0][0]; } })(), busy: new Set(), playing: null } };
// as fases, na ordem (as novas, como uma pré-lista, entram entre as Indicações e a Votação ao carregar os dados)
const PH = { ind: 'Indicações', win: 'Votação', bolao: 'Bolão' };
const syncPH = () => { Object.keys(PH).forEach(k => delete PH[k]); phaseList().forEach(p => { PH[p] = phaseName(p); }); };
// fotos da festa (Divulgação → Fotos): ficam só neste navegador, não vão para o banco
A.fotos = { list: [], tpl: 'quatro-linhas', out: [], busy: false };
const TABS = [
  ['geral', 'Visão geral', I.grid, 'As fases, a participação e quem está na frente.'],
  ['apuracao', 'Apuração', I.chart, 'O resultado de cada fase.'],
  ['finalistas', 'Finalistas', I.trophy, 'Quem vai para a votação e o bolão.'],
  ['votos', 'Votos', I.vote, 'O que foi votado em cada categoria.'],
  ['votantes', 'Votantes', I.users, 'Cadastros, PINs e acessos.'],
  ['cerimonia', 'Apresentação', I.play, 'Conteúdo, ordem, prêmios especiais, performances e som.'],
  ['divulgacao', 'Divulgação', I.share, 'Imagens para os stories.'],
];
const FOOT_TABS = [['ajuda', 'Como usar', I.book, 'O passo a passo de tudo.'], ['config', 'Configurações', I.settings, 'Edição, premiação e dados.']];
// Telas de ajustes: um cartão para cada uma (como nos Ajustes do Audiobook Player e do Book Studio); a tela abre com
// o caminho de volta no alto. [id, nome, ícone, descrição, a tela de cartões de onde ela sai]
const PAGES = [
  ['cfg_edicao', 'Edição e datas', I.calendar, 'O ano, a pausa, as datas das fases e os informes.', 'config'],
  ['cfg_festa', 'Festa e convite', I.mail, 'Local, data e a frase do convite.', 'config'],
  ['cfg_look', 'Aparência', I.image, 'Cores, fonte e efeitos do site, da apresentação e da divulgação.', 'config'],
  ['aw_ident', 'Identidade', I.sparkles, 'Nome, marca, ícone e o que concorre.', 'config'],
  ['aw_cats', 'Categorias', I.grid, 'O modelo, as categorias e as regras de cada uma.', 'config'],
  ['aw_adm', 'Administradores', I.key, 'O código de acesso e quem é admin.', 'config'],
  ['cfg_fases', 'Fases', I.ordered, 'Fases novas, como uma pré-lista, e a lista de cada uma.', 'config'],
  ['cfg_bancadas', 'Bancadas e convites', I.users, 'Grupos de votantes e o código de cada pessoa.', 'config'],
  ['cfg_quem', 'Quem vota', I.vote, 'Quem vota em cada fase e categoria.', 'config'],
  ['cfg_app', 'Este aparelho', I.tv, 'Idioma e versão leve. Vale só aqui.', 'config'],
  ['dados_banco', 'Banco de sugestões', I.film, 'O que aparece quando alguém digita.', 'config'],
  ['dados_fotos', 'Fotos', I.image, 'Pôsteres dos filmes e fotos das pessoas.', 'config'],
  ['dados_planilhas', 'Planilhas', I.download, 'Exportar os dados ou importar uma planilha.', 'config'],
  ['seguranca', 'Cópias de segurança', I.lock, 'Baixar ou restaurar os dados.', 'config'],
  ['cer_conteudo', 'Conteúdo', I.image, 'Textos, fotos e vídeos de cada indicado.', 'cerimonia'],
  ['aw_ordem', 'Ordem da cerimônia', I.ordered, 'A sequência das categorias.', 'cerimonia'],
  ['aw_esp', 'Prêmios especiais', I.trophy, 'Homenagens e prêmios fora das categorias.', 'cerimonia'],
  ['aw_perf', 'Performances', I.music, 'Canções apresentadas na cerimônia.', 'cerimonia'],
  ['aw_som', 'Som e narração', I.volume, 'Música de fundo, narração e voz.', 'cerimonia'],
  ['aw_auto', 'Passagem das telas', I.clock, 'Apresentação automática: o tempo de cada tela.', 'cerimonia'],
  // telas de um item: o nome vem do item aberto (DYN)
  ['cer_cat', 'Categoria', I.play, '', 'cer_conteudo'],
  ['votos_cat', 'Categoria', I.vote, '', 'votos'],
  ['ap_fase', 'Fase', I.chart, '', 'apuracao'],
  ['dv_sec', 'Seção', I.share, '', 'divulgacao'],
  ['ajuda_t', 'Tópico', I.book, '', 'ajuda'],
];
const DYN = { cer_cat: () => CATS[A.cer.cat]?.n, votos_cat: () => CATS[A.filterCat]?.n, ap_fase: () => PH[A.phase], dv_sec: () => PSECS.find(x => x[0] === promoSec())?.[1], ajuda_t: () => helpTopic()?.t };
const HUB_SECS = { config: [['Edição', ['cfg_edicao', 'cfg_festa', 'cfg_look']], ['Votação', ['cfg_fases', 'cfg_bancadas', 'cfg_quem']], ['Premiação', ['aw_ident', 'aw_cats', 'aw_adm']], ['Dados', ['dados_banco', 'dados_fotos', 'dados_planilhas', 'seguranca']], ['App', ['cfg_app']]],
  cerimonia: [['', ['cer_conteudo', 'aw_ordem', 'aw_esp', 'aw_perf', 'aw_som', 'aw_auto']]] };
const pageOf = t => PAGES.find(p => p[0] === t);
const ALL_TABS = [...TABS, ...FOOT_TABS, ...PAGES];
// O menu: poucas entradas; as partes de um grupo ficam no submenu ou, nos grupos com barra, numa barra de filtro no alto
const GROUPS = [
  ['geral', 'Visão geral', I.grid, ['geral']],
  ['apuracao', 'Resultados', I.chart, ['apuracao', 'finalistas', 'votos']],
  ['pessoas', 'Votantes', I.users, ['votantes']],
  ['cerimonia', 'Apresentação', I.play, ['cerimonia']],
  ['divulgacao', 'Divulgação', I.share, ['divulgacao']],
];
const BAR_GROUPS = new Set(['apuracao']);
const FOOT_GROUPS = [['ajuda', 'Como usar', I.book, ['ajuda']], ['config', 'Configurações', I.settings, ['config']]];
// o título de cada tela diz o que ela é
const TITLES = { votantes: 'Votantes', cerimonia: 'Apresentação', config: 'Configurações' };
const SUBL = {};
// No celular, um grupo com partes abre uma tela com um cartão para cada parte (como os Ajustes do player);
// no computador, as partes ficam no submenu do menu lateral.
const HUB = g => 'hub_' + g;
const hubGroup = t => (String(t).startsWith('hub_') ? [...GROUPS, ...FOOT_GROUPS].find(g => HUB(g[0]) === t) : null);
// o grupo de uma tela: o dela ou, numa tela aberta por cartão, o da tela de onde ela sai (subindo quantos níveis for)
const groupOf = t => hubGroup(t) || [...GROUPS, ...FOOT_GROUPS].find(g => g[3].includes(t)) || (pageOf(t) ? groupOf(pageOf(t)[4]) : undefined);
// De onde cada tela sai: a tela de cartões (Configurações, Ajustes) ou, no celular, a tela de cartões do grupo
const parentOf = t => { const pg = pageOf(t); if (pg) return pg[4]; const g = groupOf(t);
  return isMobile() && g && !hubGroup(t) && g[3].length > 1 && !BAR_GROUPS.has(g[0]) ? HUB(g[0]) : ''; };
// o título que cada tela mostra; o voltar usa o mesmo nome (assim "Voltar para Resultados" leva à tela chamada Resultados)
const titleOf = t => { if (!t) return ''; const hg = hubGroup(t); if (hg) return hg[1]; const pg = pageOf(t);
  return DYN[t]?.() || (pg ? pg[1] : (TITLES[t] || groupOf(t)?.[1] || ALL_TABS.find(x => x[0] === t)?.[1] || '')); };
const nameOf = titleOf;
const depthOf = t => { let d = 0; for (let x = parentOf(t); x && d < 6; x = parentOf(x)) d++; return d; };
// Divulgação: os editores (uma imagem, os apresentadores, os cartões dos envelopes) abrem por cima da aba; o voltar os fecha
const edClose = () => (A.tab !== 'dv_sec' ? '' : A.promo.env ? 'envclose' : A.promo.pres ? 'prclose' : A.promo.edit != null ? 'peclose' : '');
const edSave = () => ({ envclose: hb('envprint', 'Imprimir', I.download, 'accent'), prclose: hb('prsave', 'Salvar e gerar de novo', I.check, `accent ${A.promo.busy ? 'off' : ''}`), peclose: hb('pesave', 'Salvar e gerar de novo', I.check, `accent ${A.promo.busy ? 'off' : ''}`) }[edClose()] || '');
// voltar uma tela (o botão de voltar, o voltar do navegador ou do Android e o gesto da borda)
function goBack() { if (edClose()) { el.querySelector('.hleft .back, .mback')?.click(); return true; } const p = parentOf(A.tab); if (!p) return false; A.tab = p; render(); return true; }
// Cada tela tem uma profundidade; o histórico do navegador acompanha (abrir um cartão empilha, voltar desempilha).
// O voltar do sistema fecha primeiro o pop-up ou a gaveta aberta e só depois volta de tela.
let browserDepth = 0, ignorePop = 0;
const swipe = { pendingBack: false, backAt: 0, edgeTouchAt: 0, from: 0 };
function syncHistory() {
  if (!history.pushState) return;
  const d = depthOf(A.tab) + (edClose() ? 1 : 0);
  while (browserDepth < d) { browserDepth++; history.pushState({ na: browserDepth }, ''); }
  if (d < browserDepth) { const n = browserDepth - d; browserDepth = d; ignorePop++; history.go(-n); }
}
addEventListener('popstate', () => {
  if (ignorePop > 0) { ignorePop--; return; }
  browserDepth = Math.max(0, browserDepth - 1);
  if (closeTopPop() || (A.side && isMobile() && (setSide(false), true))) return syncHistory();
  if (swipe.pendingBack) swipe.pendingBack = false;
  else if (Date.now() - swipe.backAt < 1200) return syncHistory();
  if (!goBack()) syncHistory();
});
// Arrastar da borda esquerda (celular): a tela acompanha o dedo e, ao soltar, termina de voltar
(function edgeSwipe() {
  let start = null, active = false, target = null;
  const reset = animate => {
    if (target) { const t = target; t.style.transition = animate ? 'transform .28s cubic-bezier(.22,1,.36,1)' : ''; t.style.transform = ''; setTimeout(() => { t.style.transition = ''; }, 300); }
    start = null; active = false; target = null;
  };
  document.addEventListener('touchstart', e => {
    if (!isMobile() || !(parentOf(A.tab) || edClose()) || A.side || popOpen() || e.touches.length !== 1) return;
    const x = e.touches[0].clientX; if (x > 24) return;
    if (e.target.closest?.('input, textarea')) return;
    swipe.edgeTouchAt = Date.now(); start = { x, y: e.touches[0].clientY, t: performance.now() };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!start) return;
    const dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
    if (!active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { start = null; return; }
      if (dx < 10) return;
      active = true; target = el.querySelector('.body');
    }
    if (e.cancelable) e.preventDefault();
    if (target) target.style.transform = `translateX(${Math.max(0, dx) * 0.85}px)`;
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!start || !active) return reset(false);
    const dx = (e.changedTouches[0]?.clientX ?? start.x) - start.x; const dt = Math.max(1, performance.now() - start.t);
    if (dx > innerWidth * 0.32 || (dx > 50 && dx / dt > 0.5)) {
      const t = target; swipe.pendingBack = true; swipe.backAt = Date.now(); swipe.from = dx * 0.85; start = null; active = false; target = null;
      if (t) { t.style.transition = ''; t.style.transform = ''; }
      history.back();
    } else reset(true);
  }, { passive: true });
  document.addEventListener('touchcancel', () => reset(true), { passive: true });
})();
const iconOf = t => ALL_TABS.find(x => x[0] === t)?.[2] || '';
function tabHub() {
  const g = hubGroup(A.tab);
  return `<div class="hub">${g[3].map((t, i) => { const [, , ic, d] = ALL_TABS.find(x => x[0] === t);
    return `<button class="hubrow" data-a="tab" data-v="${t}" style="--hg:${i % 4}"><span class="hub-ic">${ic}</span><span class="hub-tx"><span class="hub-t">${esc(SUBL[t] || t)}</span></span><span class="hub-go">${I.next}</span></button>`; }).join('')}</div>`;
}
// No computador o menu fica sempre aberto; no celular é a gaveta
// um cartão da lista: ícone, nome e a seta; abre a tela do item
const card = (attrs, icon, label, i) => `<button class="hubrow" ${attrs} style="--hg:${i % 4}"><span class="hub-ic">${icon}</span><span class="hub-tx"><span class="hub-t">${esc(label)}</span></span><span class="hub-go">${I.next}</span></button>`;
const catIc = k => optIcon(k, CATS[k]?.n);
// Conteúdo da apresentação: um cartão por categoria, na ordem da cerimônia
function tabCerCards() {
  const warn = A.cer.missing ? `<div class="panel note"><div class="panel-h"><h3>Falta preparar o banco</h3></div><p class="p">Rode <b>supabase/02_cerimonia.sql</b> no SQL Editor do Supabase para guardar as edições, as fotos e as vozes.</p></div>` : '';
  return warn + `<div class="hub cards">${CEREMONY_ORDER.map((k, i) => card(`data-a="open" data-t="cer_cat" data-cat="${k}"`, catIc(k), CATS[k].n, i)).join('')}</div>`;
}
// Votos: as categorias de cada fase, em seções
function tabVotosCards() {
  let n = 0;
  return Object.entries(PH).map(([ph, l]) => (ORDER[ph] || []).length ? `<section class="hub-sec"><h3 class="hub-h">${esc(l)}</h3><div class="hub cards">${ORDER[ph].map(k => card(`data-a="open" data-t="votos_cat" data-ph="${ph}" data-cat="${k}"`, catIc(k), CATS[k].n, n++)).join('')}</div></section>` : '').join('');
}
// Apuração: uma fase por cartão
const tabApCards = () => `<div class="hub cards">${Object.entries(PH).map(([ph, l], i) => card(`data-a="open" data-t="ap_fase" data-ph="${ph}"`, I[SEG_IC[ph]] || I.chart, l, i)).join('')}</div>`;
// Configurações e Ajustes da apresentação: cartões em seções; cada cartão abre a sua tela
function tabCards(h) {
  let n = 0;
  return HUB_SECS[h].map(([t, ids]) => `<section class="hub-sec">${t ? `<h3 class="hub-h">${esc(t)}</h3>` : ''}<div class="hub cards">${ids.map(id => { const [, l, ic, d] = pageOf(id);
    return `<button class="hubrow" data-a="tab" data-v="${id}" style="--hg:${n++ % 4}"><span class="hub-ic">${ic}</span><span class="hub-tx"><span class="hub-t">${esc(l)}</span></span><span class="hub-go">${I.next}</span></button>`; }).join('')}</div></section>`).join('');
}
const setSide = open => { if (!isMobile()) open = true; setSideUI(el, A, open); };
const sideOpen = () => A.side || !isMobile();
installScroll(el);
initAwardTab({ A, el, render: () => render(), refresh: () => refresh() });
initPhases({ A, render: () => render(), refresh: () => refresh(), hb: (...x) => hb(...x), saveAwardPart: p => saveAwardPart(p) });
initPhotos({ A, render: () => render(), hb: (...x) => hb(...x), seg: (...x) => seg(...x), saveAwardPart: p => saveAwardPart(p) });

// Refaz a apuração (inclusive as rodadas de Melhor Filme). Com uma planilha importada, usa os dados dela.
async function refresh() {
  if (!A.source) { A.data = await loadAll(); await loadCatalog(A.data.settings?.award); await loadCer(); }
  if (!A.thDraft) applyTheme(A.data.settings.theme); // o tema da edição também vale para o painel
  document.title = AWARD.nome + ' · Admin';
  // filtros que apontavam para uma categoria que saiu voltam para a primeira
  if (!ORDER[A.filterPhase]?.includes(A.filterCat)) A.filterCat = ORDER[A.filterPhase]?.[0];
  if (!CEREMONY_ORDER.includes(A.cer.cat)) A.cer.cat = CEREMONY_ORDER[0];
  recompute();
  render();
  keepForOffline();
}
// ---------- sem internet ----------
// o painel continua funcionando: as leituras vêm da cópia deste navegador e as mudanças esperam numa fila
const OFF = sb?.offline;
function offText() {
  if (!OFF) return '';
  const n = OFF.pending(); const p = n ? ` · ${n} ${n === 1 ? 'mudança' : 'mudanças'} para enviar` : '';
  return OFF.down() ? 'Sem internet' + p : n ? 'Enviando mudanças' : '';
}
const sideSub = () => (A.source ? 'Planilha importada' : offText() || 'Painel do admin');
function drawOff() { const e = el.querySelector('.side-sub'); if (e) e.textContent = sideSub(); }
OFF?.on(ev => {
  drawOff();
  if (ev === 'offline') toast('Sem internet: o painel continua funcionando e envia as mudanças quando a conexão voltar.');
  if (ev === 'synced') { const bad = OFF.failed(); toast(bad.length ? `Não deu para enviar ${bad.length} ${bad.length === 1 ? 'mudança' : 'mudanças'}: ${bad[0]}` : 'Mudanças enviadas ao servidor.'); if (A.data) refresh(); }
});
// com internet: guarda neste navegador as fotos, vídeos e áudios da apresentação (para ela rodar sem internet)
function keepForOffline() {
  if (!OFF || OFF.down() || !A.data || A.source) return;
  const urls = mediaUrlsIn(A.data.settings); mediaUrlsIn([...A.cer.rows.values()], urls);
  try { for (const k of CEREMONY_ORDER) for (const v of nomineesOf(A.data, A.noms, k)) { const it = itemOf(A.cer.rows, k, v); mediaUrlsIn([it.photo_full, it.photo_card, it.photo_win, it.photo_vote], urls); } } catch {}
  warmMedia(urls);
}
// Avisos automáticos: cadastros que parecem da mesma pessoa (mesmo nome na mesma fase, ou o mesmo e-mail com
// pequenas diferenças: pontos, +apelido, maiúsculas) e nomes digitados que não estão no banco de filmes
const simpleName = t => norm(String(t || '')).replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const simpleMail = e => { const [u = '', dm = ''] = String(e || '').toLowerCase().trim().split('@'); return u.split('+')[0].replace(/\./g, '') + '@' + dm.replace(/^(gmail|gmal|gmial|gnail|gamil)\.com?(\.br)?$/, 'gmail.com'); };
function findDupes(d) {
  const mail = id => d.voters.find(v => v.id === id)?.email || '';
  const groups = new Map();
  for (const r of d.regs.filter(r => r.status === 'valid')) {
    for (const key of [`n|${r.phase}|${simpleName(r.full_name)}`, `e|${r.phase}|${simpleMail(mail(r.voter_id))}`]) {
      if (key.endsWith('|') || key.endsWith('|@')) continue;
      if (!groups.has(key)) groups.set(key, []); groups.get(key).push(r);
    }
  }
  const out = []; const seen = new Set();
  for (const list of groups.values()) {
    const ids = [...new Set(list.map(r => r.voter_id))]; if (ids.length < 2) continue;
    const sig = list.map(r => r.id).sort().join(','); if (seen.has(sig)) continue; seen.add(sig);
    out.push(list);
  }
  return out;
}
function alerts(d) {
  const out = [];
  const dup = findDupes(d);
  if (dup.length) out.push({ tab: 'votantes', n: dup.length, text: `${dup.length} ${dup.length === 1 ? 'possível cadastro duplicado' : 'possíveis cadastros duplicados'}: ${dup.slice(0, 3).map(g => `${g[0].full_name} (${PH[g[0].phase]})`).join(', ')}${dup.length > 3 ? '…' : ''}. Confira e invalide o que sobrar.` });
  const unknown = d.votes.filter(v => v.phase === 'ind' && v.status === 'valid' && POOLS[v.category] && !inBank(v.category, v.value)).length;
  if (unknown) out.push({ tab: 'votos', n: unknown, text: `${unknown} ${unknown === 1 ? 'indicação com nome' : 'indicações com nomes'} fora do banco de sugestões. Veja se é erro de digitação.` });
  const ties = Object.entries(A.noms || {}).filter(([k, r]) => r?.tie && !tieDone(k));
  if (ties.length) out.push({ tab: 'finalistas', n: ties.length, text: `Empate na última vaga de ${ties.map(([k]) => CATS[k]?.n || k).join(', ')}: abra Resultados → Finalistas e toque em Desempatar.` });
  if (d.issues?.length) out.push({ tab: 'seguranca', n: d.issues.length, text: `Dados com problema ficaram de fora da apuração: ${d.issues.join('; ')}.` });
  out.push(...phaseAlerts(d)); // quem vota e as listas das fases novas
  return out;
}
function recompute() {
  // indicações → fases novas → finalistas (A.noms: de onde saem os finalistas; A.indNoms: a apuração das indicações)
  syncPH(); A.stages = stages(A.data); A.indNoms = A.stages.ind; A.noms = A.stages.noms;
  A.wins = winners(A.data, A.noms);
  A.dupes = findDupes(A.data); A.alerts = alerts(A.data);
  // avisa sozinho quando aparece um problema novo (uma vez por problema)
  const sig = A.alerts.map(a => a.tab + a.n).join('|');
  if (sig && sig !== A.alertSig) { const first = A.alerts[0]; setTimeout(() => toast(A.alerts.length > 1 ? `${A.alerts.length} coisas para conferir: veja a Visão geral.` : first.text.split('. ')[0] + '.'), 600); }
  A.alertSig = sig;
}
// Apresentação ao vivo: o que o admin editou de cada indicado
async function loadCer() {
  const { data, error } = await sb.from('ceremony_items').select('*');
  A.cer.missing = !!error; A.cer.rows = error ? new Map() : rowsMap(data); setWinPicks(error ? [] : data);
}

// Entrada do admin. Primeiro acesso: crie a conta (ou entre com uma que já existe) e digite o código de
// administrador, que aparece no fim do supabase/04_premiacao.sql e depois no painel (Configurações → Administradores).
// Primeiro acesso sem digitar de novo: depois de criar a conta, a tela espera a confirmação do e-mail e entra sozinha
// (tenta entrar com o e-mail e a senha que ficaram só na memória desta aba, a cada poucos segundos e ao voltar para ela)
const ADM_EMAIL_KEY = 'na-admin-email';
const lastEmail = () => { try { return localStorage.getItem(ADM_EMAIL_KEY) || ''; } catch { return ''; } };
const keepEmail = em => { try { localStorage.setItem(ADM_EMAIL_KEY, em); } catch {} };
let waitT = 0;
function stopWait() { clearInterval(waitT); waitT = 0; document.removeEventListener('visibilitychange', tryWait); window.removeEventListener('focus', tryWait); }
async function tryWait() {
  const c = A.pending; if (!c || document.hidden) return;
  const { error } = await sb.auth.signInWithPassword({ email: c.em, password: c.pw });
  if (!error) { stopWait(); A.pending = null; A.loginMode = 'entrar'; toast('E-mail confirmado.'); return start(); }
  if (!/confirm/i.test(error.message)) { stopWait(); A.pending = null; return vLogin(error.message, 'entrar'); }
}
function vWait(err = '') {
  const c = A.pending;
  el.innerHTML = bg() + flow({ title: 'Confirme o seu e-mail',
    sub: `Primeiro acesso: mandamos um link para <span style="color:var(--ink)">${esc(c.em)}</span>. Toque nele (pode ser no celular) e volte aqui: o painel entra sozinho, sem digitar de novo.`,
    body: `${err ? `<p class="err">${esc(friendlyError(err))}</p>` : ''}
    <p class="hint">Não chegou? Olhe a caixa de spam. O e-mail vem do Supabase, o serviço que guarda os dados da premiação.</p>`,
    foot: `<button class="btn" data-a="loginmode" data-v="entrar">${I.user}<span class="bl">Usar outra conta</span></button><button class="btn accent" data-a="resend">${I.mail}<span class="bl">Mandar de novo</span></button>` });
  if (!waitT) { waitT = setInterval(tryWait, 4000); document.addEventListener('visibilitychange', tryWait); window.addEventListener('focus', tryWait); }
}
function vLogin(err = '', mode = A.loginMode || 'entrar') {
  stopWait(); if (mode !== 'confirmar') A.pending = null;
  A.loginMode = mode;
  const code = mode === 'codigo';
  const enter = `<button class="btn accent big" data-a="${code ? 'claim' : 'login'}">${code ? I.check : I.lock}<span class="bl">${code ? 'Confirmar código' : 'Entrar'}</span></button>`;
  const site = `<a class="btn back" href="index.html" aria-label="Voltar para o site">${I.back}<span class="bt">Site</span></a>`;
  const sub = code ? 'Falta o código de administrador. Ele não chega por e-mail: quem criou o banco o vê no Supabase, no fim do resultado do supabase/instalar.sql; quem já é admin o vê em Configurações → Administradores.'
    : 'Digite o seu e-mail e a sua senha. Primeira vez? Escolha uma senha: o painel percebe sozinho e cria a sua conta.';
  const fields = code ? `<input class="field" id="code" placeholder="Código (ex.: ABCD-2345)" autocomplete="one-time-code" autocapitalize="characters" enterkeyhint="go">`
    : `<input class="field" id="em" type="email" placeholder="E-mail" autocomplete="username" value="${esc(lastEmail())}">
      ${pwField(`id="pw" placeholder="Senha (mínimo 8 caracteres)" autocomplete="current-password" enterkeyhint="go"`)}`;
  el.innerHTML = bg() + flow({ title: code ? 'Código de administrador' : 'Painel do admin', sub,
    body: `${fields}${err ? `<p class="err">${esc(friendlyError(err))}</p>` : ''}
    ${code ? '' : '<p class="hint">Na primeira vez, depois de confirmar o e-mail, o painel pede o código de administrador: ele aparece no fim do instalador (ou do supabase/instalar.sql). Para outra pessoa virar admin, passe o código de Configurações → Administradores.</p>'}`,
    foot: code ? `<button class="btn" data-a="logout">${I.logout}<span class="bl">Usar outra conta</span></button>${enter}`
      : `${site}<button class="btn" data-a="import">${I.upload}<span class="bl">Importar planilha</span></button>${DEMO_ENABLED ? `<button class="btn" data-a="demoenter">${I.play}<span class="bl">Modo de teste</span></button>` : ''}${enter}` });
  setTimeout(() => el.querySelector(code ? '#code' : lastEmail() ? '#pw' : '#em')?.focus(), 60);
}
// erros do acesso de administrador, em português
const AUTH_MSG = { codigo_incorreto: 'Código incorreto. Confira e tente de novo.', bloqueado: 'Muitas tentativas. Tente de novo em alguns minutos.', sem_login: 'Entre com a sua conta primeiro.' };
async function claimAdmin(code) {
  const { data, error } = await sb.rpc('claim_admin', { p_code: code });
  if (error) return vLogin(/claim_admin|Could not find|does not exist/i.test(error.message) ? 'Falta preparar o banco: rode o supabase/instalar.sql no SQL Editor do Supabase.' : error.message, 'codigo');
  if (data?.error) return vLogin(AUTH_MSG[data.error] || 'Não deu certo.', 'codigo');
  A.loginMode = 'entrar'; return start();
}

// ---------- resultados ----------
// Uma linha por concorrente: posição, nome, barra e votos. Dourado = indicado/vencedor; cinza = os demais.
const rrow = (rank, name, votes, max, win, extra = '') => `<div class="rrow ${win ? 'win' : ''}"><span class="rk">${rank}</span><span class="rv-name" title="${esc(name)}"><span class="nm">${esc(name)}</span>${extra}</span><span class="rv-bar"><i style="width:${max ? Math.max(2, votes / max * 100) : 0}%"></i></span><span class="rv-n">${fmtN(votes)}</span></div>`;
const fmtN = n => (Number.isInteger(n) ? n : n.toFixed(1)).toString().replace('.', ',');
// barra de filtro (como no Book Studio): ícone e texto; fica fixa no alto ao rolar, e só o destaque desliza
// Botões da direita do cabeçalho. No celular, como no Audiobook Player: no máximo dois, numa pílula só
// (Atualizar + três pontinhos); os três pontinhos encolhem a pílula numa bola e o menu nasce dela, com todas as ações
// (os botões de verdade ficam escondidos e o menu os aciona)
function hdrActions() {
  // no computador, todos os botões daqui são só ícone, com a legenda ao passar o mouse (o texto vira a legenda)
  const x = (A.hdrx || '').replace(/<button class="btn ([^"]*)"([^>]*?) aria-label="([^"]*)"/g, (m, c, mid, l) => /data-tip=/.test(mid) ? m : `<button class="btn icon tipb ${c}"${mid} aria-label="${l}" data-tip="${l}"`); const reload = ib('reload', I.refresh, 'Atualizar'); // só o ícone (a legenda aparece no hover)
  if (!x || !isMobile()) return x + reload;
  return `<div class="hdrx-hidden" hidden>${ib('reload', I.refresh, 'Atualizar')}${x}</div>
    <div class="hpill">${ib('reload', I.refresh, 'Atualizar', '', 'hp-q')}${ib('hdrmore', I.more, 'Mais opções', '', 'hp-d')}</div>`;
}
const hb = (a, label, icon, cls = '', attrs = '') => `<button class="btn ${cls}" data-a="${a}" aria-label="${esc(label)}" ${attrs}><span class="bl">${esc(label)}</span>${icon}</button>`;
const SEG_IC = { convite: 'mail', indicados: 'users', resultado: 'trophy', fotos: 'image', ind: 'list', win: 'vote', bolao: 'chart', apuracao: 'chart', finalistas: 'trophy', votos: 'vote', textos: 'pen', videos: 'video' };
const seg = (act, cur, opts) => `<div class="seg" role="tablist">${opts.map(([v, l]) => `<button class="${v === cur ? 'on' : ''}" role="tab" aria-selected="${v === cur}" data-a="${act}" data-v="${v}">${I[SEG_IC[v]] || (isExtra(v) ? I.ordered : '')}<span>${esc(l)}</span></button>`).join('')}</div>`;
// uma lista de opções (quando a página já tem a barra de filtro no alto)
const pick = (act, cur, opts, label) => `<select class="f" data-a="${act}" aria-label="${esc(label)}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const pct = (n, d) => (d ? (n / d * 100) : 0).toLocaleString(LOCALE, { maximumFractionDigits: 1 }) + '%';
const table = (head, rows) => `<div class="tbl"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const votesWord = n => `${n} ${n === 1 ? 'voto' : 'votos'}`;

// Visão geral: a situação de cada fase, a participação, quem está na frente e o que falta preparar
const DAY = 864e5;
const inTime = ms => { const h = Math.round(ms / 36e5); return h < 1 ? 'em menos de 1 hora' : h < 48 ? `em ${h} ${h === 1 ? 'hora' : 'horas'}` : `em ${Math.round(ms / DAY)} dias`; };
const dayLbl = t => new Date(t).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }).replace('.', '');
function phaseState(s, p, t = Date.now()) {
  const [d0, d1] = phaseDates(s, p); const a = Date.parse(d0), b = Date.parse(d1);
  if (!a || !b) return { st: 'none', text: 'Sem datas' };
  if (t > b) return { st: 'done', text: 'Encerrada', a, b };
  if (t < a) return { st: 'soon', text: `Abre ${inTime(a - t)}`, a, b };
  return s.paused ? { st: 'paused', text: 'Pausada', a, b } : { st: 'open', text: `Aberta · fecha ${inTime(b - t)}`, a, b };
}
function tabGeral() {
  const d = A.data; const s = d.settings; const t = Date.now();
  const st = Object.fromEntries(phaseList().map(p => [p, phaseState(s, p, t)]));
  const regs = p => d.regs.filter(r => r.phase === p && r.status === 'valid');
  // a fase em foco: a escolhida; senão a aberta; senão a última que encerrou; senão a primeira
  const p = (st[A.gph] && A.gph) || phaseList().find(x => st[x].st === 'open' || st[x].st === 'paused') || [...phaseList()].reverse().find(x => st[x].st === 'done') || 'ind';
  const R = regs(p); const ids = new Set(R.map(r => r.voter_id));
  const done = v => ORDER[p].filter(k => d.votes.some(x => x.voter_id === v && x.phase === p && x.category === k && x.status === 'valid')).length;
  const full = R.filter(r => done(r.voter_id) === ORDER[p].length).length;
  // as fases numa barra de filtro; os números da fase escolhida ficam no subtítulo, logo abaixo
  const nR = regs(p).length;
  const cards = `${seg('gph', p, phaseList().map(x => [x, PH[x]]))}<p class="hint gsub">${nR} ${nR === 1 ? 'cadastro' : 'cadastros'} · <span class="pst ${st[p].st}">${st[p].text}</span></p>`;

  // cadastros por dia, do início da fase até hoje (ou até o fim)
  const ph = st[p]; let chart = '<p class="hint">Defina as datas da fase para ver o gráfico.</p>';
  if (ph.a) {
    const start = new Date(ph.a); start.setHours(0, 0, 0, 0);
    const last = Math.min(t, ph.b); const days = [];
    for (let x = start.getTime(); x <= last; x += DAY) days.push({ x, n: 0 });
    for (const r of R) { const i = Math.floor((Date.parse(r.created_at) - start) / DAY); if (days[i]) days[i].n++; else if (i >= days.length && days.length) days[days.length - 1].n++; else if (days.length) days[0].n++; }
    const max = Math.max(1, ...days.map(x => x.n)); const peak = days.reduce((m, x) => x.n > m.n ? x : m, days[0] || { n: 0 });
    chart = days.length ? `<div class="gbars" style="--n:${days.length}">${days.map(x => `<span class="gbar tipb" data-tip="${dayLbl(x.x)} · ${x.n} ${x.n === 1 ? 'cadastro' : 'cadastros'}"><i style="height:${x.n ? Math.max(4, x.n / max * 100) : 0}%">${x === peak && x.n ? `<em>${x.n}</em>` : ''}</i></span>`).join('')}</div>
      <div class="gbars-x"><span>${dayLbl(days[0].x)}</span>${days.length > 1 ? `<span>${t < ph.b ? 'Hoje' : dayLbl(days[days.length - 1].x)}</span>` : ''}</div>` : '<p class="hint">A fase ainda não começou.</p>';
  }
  // quantos responderam cada categoria
  const cats = ORDER[p].map(k => { const n = new Set(d.votes.filter(x => x.phase === p && x.category === k && x.status === 'valid' && ids.has(x.voter_id)).map(x => x.voter_id)).size; return [k, n]; });
  const part = R.length ? `<div class="prows">${cats.map(([k, n]) => `<div class="prow tipb" data-tip="${n} de ${R.length}"><span class="nm">${esc(CATS[k].n)}</span><span class="rv-bar"><i style="width:${Math.max(2, n / R.length * 100)}%"></i></span><span class="rv-n">${pct(n, R.length)}</span></div>`).join('')}</div>`
    : '<p class="hint">Ninguém se cadastrou nesta fase ainda.</p>';
  // quem está na frente
  let lead = '', leadSub = p === 'bolao' ? 'Os 5 que mais acertaram' : '';
  if (p === 'bolao') {
    const board = bolaoBoard(d, A.wins).slice(0, 5); const anyWin = ORDER.win.some(k => A.wins[k]?.winner);
    lead = !board.length ? '<p class="hint">Sem apostas ainda.</p>' : `<div class="prows">${board.map((b, i) => `<div class="lrow"><span class="rk">${i + 1}º</span><span class="nm">${esc(b.name)}</span><span class="rv-n">${b.pts} ${b.pts === 1 ? 'acerto' : 'acertos'}</span></div>`).join('')}</div>${anyWin ? '' : '<p class="hint">Os acertos contam a partir dos vencedores da votação.</p>'}`;
  } else {
    // nas indicações e nas fases novas: o mais votado em 1º lugar; na votação, quem venceria agora
    const ix = p !== 'win';
    const rows = (p === 'ind' ? ORDER.ind.flatMap(k => CATS[k].divide || [k]) : ORDER[p] || []).map(k => {
      const r = p === 'ind' ? A.indNoms[k] : ix ? A.stages?.tallies?.[p]?.[k] : A.wins[k]; const top = ix ? r?.first?.[0] : r?.counts?.[0];
      if (!top) return '';
      const name = p === 'win' && r.tie ? r.tied.join(' e ') : p === 'win' && r.winner ? r.winner : top.value; const tie = p === 'win' ? r.tie : r.first[1] && r.first[1].votes === top.votes;
      return `<div class="lrow"><span class="cat">${esc(CATS[k]?.n || k)}</span><span class="nm" title="${esc(name)}">${esc(name)}</span><span class="rv-n">${tie ? 'Empate' : pct(top.votes, r.ballots)}</span></div>`;
    }).join('');
    leadSub = ix ? 'O mais votado em 1º lugar em cada categoria' : 'Quem vence se a votação acabasse agora';
    lead = rows ? `<div class="prows">${rows}</div>` : '<p class="hint">Sem votos ainda.</p>';
  }
  // o que falta preparar
  const fin = ORDER.win.filter(k => d.finalists.some(f => f.category === k)).length;
  const cer = CEREMONY_ORDER.map(k => [
    ...(AWARD.narrarCategoria ? [CAT_KEY] : []),
    ...(AWARD.narrar ? nomineesOf(d, A.noms, k) : []),
    ...(AWARD.narrarAnuncio ? [WIN_KEY] : []),
    ...(AWARD.narrarTelaVencedor ? [WIN_AFTER_KEY] : []),
  ].map(v => itemOf(A.cer.rows, k, v))).flat();
  const voices = cer.filter(i => i.audio).length; const vids = CEREMONY_ORDER.filter(k => itemOf(A.cer.rows, k, CAT_KEY).video).length;
  const check = [
    [phaseList().every(x => st[x].st !== 'none'), XPHASES.length ? 'Datas de todas as fases' : 'Datas das três fases', XPHASES.some(f => st[f.code].st === 'none') ? 'cfg_fases' : 'cfg_edicao'],
    [fin === ORDER.win.length, `Finalistas publicados: ${fin} de ${ORDER.win.length} categorias`, 'finalistas'],
    [cer.length ? voices === cer.length : null, cer.length ? `Narrações prontas: ${voices} de ${cer.length}` : 'Narrações desligadas (apresentação ao vivo)', cer.length ? 'cerimonia' : 'aw_som'],
    [null, `Vídeos de apresentador: ${vids} de ${CEREMONY_ORDER.length} categorias (opcional)`, 'cerimonia'],
    [!!(s.party_place && s.party_at), 'Local e horário da festa, para o convite', 'cfg_festa'],
  ].map(([ok, l, tab]) => `<div class="citem"><span class="cmark ${ok === null ? 'opt' : ok ? 'ok' : ''}">${ok ? I.check : ''}</span><p class="p">${esc(l)}</p>${ib('tab', I.next, 'Abrir', `data-v="${tab}"`)}</div>`).join('');
  const warn = A.alerts?.length ? `<div class="alist">${A.alerts.map(a => `<div class="aitem"><span class="adot"></span><p class="p">${esc(a.text)}</p>${ib('tab', I.next, 'Abrir', `data-v="${a.tab}"`)}</div>`).join('')}</div>`
    : '<p class="p">Tudo certo: nenhum cadastro duplicado e nenhum nome fora do banco.</p>';

  return `${cards}
  <div class="gcols">
    <div class="panel"><div class="panel-h"><h3>Cadastros por dia</h3><span class="hint">${PH[p]} · ${R.length} no total</span></div>${chart}</div>
    <div class="panel"><div class="panel-h"><h3>Para conferir</h3></div>${warn}</div>
    <div class="panel"><div class="panel-h"><h3>Participação por categoria</h3><span class="hint">${full} de ${R.length} responderam todas</span></div>${part}</div>
    <div class="panel"><div class="panel-h"><h3>${p === 'bolao' ? 'Ranking do bolão' : 'Na frente agora'}</h3>${leadSub ? `<span class="hint">${leadSub}</span>` : ''}</div>${lead}</div>
    <div class="panel"><div class="panel-h"><h3>Preparação</h3></div><div class="alist">${check}</div></div>
  </div>`;
}

function tabApuracao() {
  const p = A.phase; let h = '';
  // indicações e fases novas (pré-listas): a mesma apuração (preferencial ou os mais citados)
  const tallyNow = p === 'ind' ? A.indNoms : A.stages?.tallies?.[p] || {};
  if (p === 'ind' || isExtra(p)) {
    h += `<div class="legend"><span><i></i>${p === 'ind' ? 'Indicado' : 'Passa'}</span><span><i class="g"></i>${p === 'ind' ? 'Não indicado' : 'Não passa'}</span><span>Votos = 1º lugar nas cédulas</span></div>`;
    for (const k of p === 'ind' ? ORDER.ind.flatMap(k => CATS[k].divide || [k]) : ORDER[p] || []) {
      const r = tallyNow[k]; if (!r) continue;
      const first = new Map(r.first.map(x => [norm(x.value), x.votes]));
      // todos os que apareceram nas cédulas, inclusive quem não teve nenhum 1º lugar
      const all = [...new Set([...r.elected, ...r.first.map(x => x.value), ...(r.rounds?.[0]?.row || []).map(x => x.value)])];
      const rest = all.filter(v => !r.elected.includes(v)).sort((a, b) => (first.get(norm(b)) || 0) - (first.get(norm(a)) || 0));
      const max = Math.max(1, ...r.first.map(x => x.votes));
      // indicados primeiro (pelos votos de 1º lugar; no empate, a ordem da apuração), depois os demais
      const elected = r.elected.map((v, i) => [v, i]).sort((a, b) => (first.get(norm(b[0])) || 0) - (first.get(norm(a[0])) || 0) || a[1] - b[1]).map(x => x[0]);
      // empate na última vaga: os empatados ficam marcados (quem entra, o admin escolhe em Finalistas). O botão de
      // desempatar só aparece na etapa de onde saem os finalistas; numa etapa antes de uma pré-lista, todos os empatados entram na lista
      const tied = new Set(r.tie?.among || []);
      const picks = new Set(A.noms[k] === r ? tiePicks(k) : []);
      const rows = [...elected, ...rest].map((v, i) => rrow(i + 1 + 'º', v, first.get(norm(v)) || 0, max, r.elected.includes(v) || picks.has(v), picks.has(v) ? ' <span class="st">Escolhido no desempate</span>' : tied.has(v) ? ' <span class="st">Empate na última vaga</span>' : ''));
      h += `<div class="panel"><div class="panel-h"><h3>${esc(CATS[k].n)}${r.tie && A.noms[k] === r ? ` <button class="btn tiny accent tiebtn" data-a="tiepop" data-k="${esc(k)}" data-ph="ind"><span class="bl">${tieDone(k) ? 'Trocar o desempate' : 'Desempatar'}</span>${I.film}</button>` : ''}</h3><span class="hint">${r.ballots} ${r.ballots === 1 ? 'cédula' : 'cédulas'} · cota ${r.quota}</span></div>
        <div class="res">${rows.join('') || `<p class="hint">${p === 'ind' ? 'Sem indicações.' : 'Sem votos nesta fase.'}</p>`}</div></div>`;
    }
  } else if (p === 'win') {
    h += `<div class="legend"><span><i></i>Vencedor</span><span><i class="g"></i>Demais indicados</span></div>`;
    for (const k of ORDER.win) {
      const r = A.wins[k]; const tie = r.tie ? ` <span class="st">Empate: todos vencem</span> <button class="btn tiny accent tiebtn" data-a="tiepop" data-k="${esc(k)}" data-ph="win"><span class="bl">Escolher um vencedor</span>${I.trophy}</button>`
        : r.chosen ? ` <span class="st">Desempatado por você</span> <button class="btn tiny accent tiebtn" data-a="tiepop" data-k="${esc(k)}" data-ph="win"><span class="bl">Trocar</span>${I.swap}</button>` : '';
      if (CATS[k].voto === 'ranking') { h += bestPictureRounds(r, tie, k); continue; }
      const counts = r.counts || []; const max = Math.max(1, ...counts.map(x => x.votes));
      h += `<div class="panel"><div class="panel-h"><h3>${esc(CATS[k].n)}${tie}</h3><span class="hint">${votesWord(r.ballots)}${r.points ? ' · em pontos' : ''}</span></div>
        <div class="res">${counts.map((x, i) => rrow(i + 1 + 'º', x.value, x.votes, max, r.tie ? r.tied.includes(x.value) : x.value === r.winner)).join('') || '<p class="hint">Sem votos.</p>'}</div></div>`;
    }
  } else {
    const board = bolaoBoard(A.data, A.wins);
    h += `<div class="panel"><div class="panel-h"><h3>Placar do bolão</h3><span class="hint">1 ponto por acerto; no empate, ganha quem fechou antes</span></div>${table(['Posição', 'Nome', 'Pontos', 'Última alteração'],
      board.map((b, i) => `<tr><td>${i + 1}º</td><td>${esc(b.name)}</td><td>${b.pts}</td><td>${esc(fmtDateTime(b.last))}</td></tr>`))}</div>`;
  }
  return h;
}
// Melhor Filme (segundo turno instantâneo): cada rodada, quem saiu e para quem foram os votos dele
function bestPictureRounds(r, tie, k) {
  const rounds = r.rounds || [];
  if (!rounds.length) return `<div class="panel"><div class="panel-h"><h3>${esc(CATS[k].n)}</h3></div><p class="hint">Sem votos.</p></div>`;
  const total = rounds[0].reduce((s, x) => s + x.votes, 0); const max = Math.max(1, ...rounds.flat().map(x => x.votes));
  const html = rounds.map((row, n) => {
    const last = n === rounds.length - 1;
    const prev = n ? new Map(rounds[n - 1].map(x => [x.value, x.votes])) : null;
    // quem saiu nesta rodada: está nela e não está na próxima (no empate, não é necessariamente o último da lista)
    const nextVals = !last ? new Set(rounds[n + 1].map(x => x.value)) : null;
    const outs = !last ? row.filter(x => !nextVals.has(x.value)) : []; const out = outs[0] || null;
    const wset = last ? (r.tie ? r.tied : [r.winner]) : []; const won = v => wset.includes(v);
    const active = row.reduce((s, x) => s + x.votes, 0);
    const lines = row.map((x, i) => {
      const gain = prev ? x.votes - (prev.get(x.value) || 0) : 0;
      const tag = outs.some(o => o.value === x.value) ? ' <span class="st muted">Eliminado</span>' : '';
      return rrow(i + 1 + 'º', x.value, x.votes, max, last && won(x.value), (gain > 0 ? ` <span class="hint">+${gain}</span>` : '') + tag);
    }).join('');
    const names = outs.map(o => o.value); const nm = names.length > 1 ? names.slice(0, -1).join(', ') + ' e ' + names.at(-1) : names[0];
    const note = last ? (r.tie ? `Empate entre ${esc(r.tied.join(' e '))}: todos vencem` : r.chosen ? `Empate entre ${esc(r.chosen.join(' e '))}: você escolheu ${esc(r.winner)}` : r.winner ? `${esc(r.winner)} passou da metade (${active} votos em jogo)` : '')
      : names.length > 1 ? `${esc(nm)} empataram em último e saem juntos; os votos vão para a próxima escolha de cada cédula` : `${esc(nm || '')} sai; os votos dele vão para a próxima escolha de cada cédula`;
    return `<div class="round"><div class="round-h">Rodada ${n + 1}<span>${note}</span></div><div class="res">${lines}</div></div>`;
  }).join('');
  const btn = `<button class="btn tiny tog ${A.bpDetail ? 'on' : ''}" data-a="bpdetail" aria-pressed="${A.bpDetail}"><span class="bl">${A.bpDetail ? 'Ocultar detalhes' : 'Detalhes'}</span>${I.detail}</button>`;
  return `<div class="panel"><div class="panel-h"><h3>${esc(CATS[k].n)}${tie}</h3><span class="ph-r"><span class="hint">${votesWord(total)} · ${rounds.length} ${rounds.length === 1 ? 'rodada' : 'rodadas'}</span>${btn}</span></div>${bpSummaryHtml(A.bpLast = r)}${A.bpDetail ? bpDetail(r) : `<div class="rounds">${html}</div>`}</div>`;
}
// Resumo da apuração de Melhor Filme, rodada por rodada, em texto: quantas rodadas, quem saiu com quanto,
// para onde foram os votos de quem saiu e quem seguiu com quanto. Dá para copiar.
function bpSummary(r) {
  const rounds = r.rounds || []; const tr = r.transfers || []; const out = [];
  out.push(r.winner ? `${rounds.length} ${rounds.length === 1 ? 'rodada' : 'rodadas'} até ${r.winner} passar de 50% dos votos.` : `${rounds.length} rodadas, sem vencedor.`);
  rounds.forEach((row, n) => {
    const active = row.reduce((a, x) => a + x.votes, 0); const t = tr[n];
    const keep = row.filter(x => !t || !(t.outs || [t.out]).includes(x.value)).map(x => `${x.value} ${pct(x.votes, active)}`).join(', ');
    if (t) {
      const to = [...t.to.filter(x => x.votes).map(x => `${x.value} +${x.votes}`), ...(t.exhausted ? [`sem próxima escolha ${t.exhausted}`] : [])];
      out.push({ h: `Rodada ${n + 1} · ${votesWord(active)} em jogo`, l: [`${(t.outs || []).length > 1 ? 'Saem juntos (empate)' : 'Sai'} ${t.out}, com ${pct(t.votes, t.total)} (${votesWord(t.votes)}).`, t.votes ? `Os votos foram para: ${to.join(', ')}.` : 'Não tinha votos para passar adiante.', `Seguem: ${keep}.`] });
    } else if (r.winner) {
      const w = row.find(x => x.value === r.winner) || row[0];
      out.push({ h: `Rodada ${n + 1} · ${votesWord(active)} em jogo`, l: [`${r.winner} vence com ${pct(w.votes, active)} (${w.votes} de ${active}).`, `Placar final: ${row.map(x => `${x.value} ${pct(x.votes, active)}`).join(', ')}.`] });
    }
  });
  return out;
}
const bpSummaryText = r => bpSummary(r).map(x => typeof x === 'string' ? x : `\n${x.h}\n${x.l.map(l => '· ' + l).join('\n')}`).join('\n');
function bpSummaryHtml(r) {
  const [head, ...rs] = bpSummary(r);
  return `<div class="bsum"><div class="bsum-h"><b>Resumo</b><span>${esc(head)}</span>${ib('bpcopy', I.copy || I.download, 'Copiar o resumo')}</div>
    <ol>${rs.map(x => `<li><b>${esc(x.h)}</b>${x.l.map(l => `<span>${esc(l)}</span>`).join('')}</li>`).join('')}</ol></div>`;
}
// Detalhamento das rodadas: a fatia de cada filme (com a linha dos 50%), quem saiu com quanto,
// para onde foram os votos dele e quem passou para a rodada seguinte com quanto
function bpDetail(r) {
  const rounds = r.rounds || []; const tr = r.transfers || [];
  const bar = (p, cls = '') => `<span class="dbar ${cls}"><i style="width:${Math.min(100, p)}%"></i><b class="half" aria-hidden="true"></b></span>`;
  return `<div class="bpd"><p class="hint">Em cada rodada conta a escolha mais alta de cada cédula entre as opções que seguem. Vence quem passar de 50% dos votos em jogo. A linha marca os 50%.</p>
  ${rounds.map((row, n) => {
    const active = row.reduce((s, x) => s + x.votes, 0); const t = tr[n]; const last = n === rounds.length - 1;
    const prev = n ? new Map(rounds[n - 1].map(x => [x.value, x.votes])) : null;
    const lines = row.map(x => { const share = active ? x.votes / active * 100 : 0; const gain = prev ? x.votes - (prev.get(x.value) || 0) : 0;
      const isOut = t && (t.outs || [t.out]).includes(x.value); const isWin = last && (r.tie ? r.tied.includes(x.value) : x.value === r.winner);
      return `<div class="drow ${isOut ? 'out' : ''} ${isWin ? 'win' : ''}" title="${esc(x.value)}: ${x.votes} de ${active} votos (${pct(x.votes, active)})"><span class="dn"><span class="nm">${esc(x.value)}</span>${isOut ? '<span class="st muted">Sai</span>' : ''}${isWin ? '<span class="st">Vence</span>' : ''}</span>${bar(share, isWin ? 'gold' : '')}<span class="dv">${pct(x.votes, active)}<small>${x.votes}${gain > 0 ? ` · +${gain}` : ''}</small></span></div>`; }).join('');
    const move = t ? `<div class="dmove"><div class="dm-h"><b>${esc(t.out)}</b> ${(t.outs || []).length > 1 ? 'empataram em último e saem juntos com' : 'sai com'} ${pct(t.votes, t.total)} (${votesWord(t.votes)}).${t.votes ? ((t.outs || []).length > 1 ? ' Os votos deles foram para:' : ' Os votos dele foram para:') : ''}</div>
      ${t.to.map(x => `<div class="drow sm" title="${x.votes} de ${t.votes} votos de ${esc(t.out)}"><span class="dn"><span class="nm">${esc(x.value)}</span></span>${bar(x.votes / t.votes * 100, 'ink')}<span class="dv">${pct(x.votes, t.votes)}<small>${x.votes}</small></span></div>`).join('')}
      ${t.exhausted ? `<div class="drow sm"><span class="dn"><span class="nm">Sem próxima escolha</span></span>${bar(t.exhausted / t.votes * 100, 'ink')}<span class="dv">${pct(t.exhausted, t.votes)}<small>${t.exhausted}</small></span></div>` : ''}</div>`
      : r.tie ? `<div class="dmove"><div class="dm-h">Empate: <b>${esc(r.tied.join(' e '))}</b> ficaram com ${pct(row[0].votes, active)} cada e vencem juntos.</div></div>`
      : r.chosen ? `<div class="dmove"><div class="dm-h">Empate entre <b>${esc(r.chosen.join(' e '))}</b>, com ${pct(row[0].votes, active)} cada. Você escolheu <b>${esc(r.winner)}</b>.</div></div>`
      : (r.winner ? `<div class="dmove"><div class="dm-h"><b>${esc(r.winner)}</b> passa de 50% com ${pct(row[0].votes, active)} e vence.</div></div>` : '');
    return `<div class="dround"><div class="round-h">Rodada ${n + 1}<span>${votesWord(active)} em jogo</span></div><div class="res">${lines}</div>${move}</div>`;
  }).join('')}</div>`;
}

// data curta para as tabelas (dia/mês e hora); a completa fica no título da célula
const shortDT = d => { if (!d) return ''; const x = new Date(d); const p = n => String(n).padStart(2, '0'); return `${p(x.getDate())}/${p(x.getMonth() + 1)} ${p(x.getHours())}:${p(x.getMinutes())}`; };
function tabVotantes() {
  const d = A.data; const email = id => d.voters.find(v => v.id === id)?.email || '';
  const dupIds = new Set((A.dupes || []).flat().map(r => r.id)); const dupOf = r => dupIds.has(r.id);
  const freed = r => r.reset_until && Date.parse(r.reset_until) > Date.now();
  return `<p class="hint">Ninguém vê os PINs, nem o admin. Quem esqueceu o PIN recebe um código no e-mail ou pede a você: aperte o botão da chave (Novo PIN) e, nas próximas 24 horas, quem entrar com aquele e-mail cria um PIN novo. Os votos continuam.</p>
  <div class="panel">${table(['Nome', 'E-mail', 'Fase', 'Cadastro', 'Acessos', 'Situação', 'Ações'],
    d.regs.slice().sort((a, b) => (dupOf(b) ? 1 : 0) - (dupOf(a) ? 1 : 0) || a.full_name.localeCompare(b.full_name)).map(r => `<tr><td>${esc(r.full_name)}${dupOf(r) ? ' <span class="st invalid">Possível duplicado</span>' : ''}</td><td>${esc(email(r.voter_id))}</td><td>${PH[r.phase]}</td>
    <td title="${esc(fmtDateTime(r.created_at))}">${esc(shortDT(r.created_at))}</td><td title="${r.pin_resets ? `${r.pin_resets} PIN(s) novo(s)` : ''}">${r.access_count}</td><td><span class="st ${r.status}">${r.status === 'valid' ? 'Válido' : 'Inválido'}</span></td>
    <td><div class="regacts">${freed(r) ? `<span class="st" title="PIN novo liberado até ${esc(fmtDateTime(r.reset_until))}">Liberado</span>` : `<button class="btn icon tipb" data-a="freepin" data-id="${r.id}" data-tip="Novo PIN" aria-label="Liberar um PIN novo para ${esc(r.full_name)}">${I.key}</button>`}<button class="btn icon tipb" data-a="regtoggle" data-id="${r.id}" data-st="${r.status === 'valid' ? 'invalid' : 'valid'}" data-tip="${r.status === 'valid' ? 'Invalidar' : 'Validar'}" aria-label="${r.status === 'valid' ? 'Invalidar' : 'Validar'} ${esc(r.full_name)}">${r.status === 'valid' ? I.x : I.check}</button></div></td></tr>`))}</div>`;
}

// Votos agrupados pelo que foi digitado: quantas vezes, por quem, e se existe no banco de filmes
function tabVotos() {
  const d = A.data; const name = id => d.regs.find(r => r.voter_id === id && r.phase === A.filterPhase)?.full_name || '';
  const k = A.filterCat;
  const groups = new Map();
  d.votes.filter(v => v.phase === A.filterPhase && v.category === k).forEach(v => {
    const c = canonical(k, v.value); const g = groups.get(akey(c)) || { value: c, ids: [], valid: 0, voters: new Set() };
    g.ids.push(v.id); if (v.status === 'valid') g.valid++; g.voters.add(name(v.voter_id)); groups.set(akey(c), g);
  });
  const known = { has: x => inBank(k, x) };
  const list = [...groups.values()].sort((a, b) => b.valid - a.valid || a.value.localeCompare(b.value, 'pt'));
  const rows = list.map(g => `<tr><td>${esc(g.value)}${known.has(g.value) ? '' : ' <span class="st invalid">Fora do banco</span>'}<div class="voters">${esc([...g.voters].filter(Boolean).join(', '))}</div></td>
    <td>${votesWord(g.valid)}${g.valid < g.ids.length ? ` <span class="hint">(${g.ids.length - g.valid} inválido${g.ids.length - g.valid > 1 ? 's' : ''})</span>` : ''}</td>
    <td><button class="btn tiny" data-a="grouptoggle" data-ids="${g.ids.join(',')}" data-st="${g.valid ? 'invalid' : 'valid'}">${g.valid ? '<span class="bl">Invalidar</span>' + I.x : '<span class="bl">Validar</span>' + I.check}</button></td></tr>`);
  return `<div class="panel">${list.length ? table(['O que foi digitado', 'Votos', ''], rows) : '<p class="hint">Nenhum voto nesta categoria.</p>'}</div>`;
}

const toLocal = v => v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
function tabConfig(part = 'edicao') {
  const s = A.data.settings;
  const f = (k, l) => `<label>${l}<input class="f" type="datetime-local" data-k="${k}" value="${toLocal(s[k])}"></label>`;
  const t = (k, l, ph = '') => `<label>${l}<input class="f" data-k="${k}" value="${esc(s[k] || '')}" placeholder="${esc(ph)}"></label>`;
  const sec = (h, body, note = '') => `<section class="panel"><div class="panel-h"><h3>${h}</h3></div>${note ? `<p class="hint">${note}</p>` : ''}<div class="form">${body}</div></section>`;
  // em seções: a edição, as datas de cada fase (início e fim lado a lado), a festa e os informes
  // Aparência: o tema da edição, com a amostra da apresentação ao lado (muda na hora; vale depois de salvar)
  const th = themeOf(A.thDraft || s.theme);
  // o padrão vem primeiro em cada lista, marcado
  const opt = (k, l, opts) => `<label>${l}<select class="f" data-th="${k}">${Object.entries(opts).map(([v, t]) => `<option value="${esc(v)}" ${String(th[k]) === v ? 'selected' : ''}>${esc(t)}${String(THEME_DEFAULT[k]) === v ? ' (padrão)' : ''}</option>`).join('')}</select></label>`;
  const look = `<section class="panel">
    <p class="hint">Vale para o site, o painel, a apresentação e a divulgação.</p>
    <div class="thwrap"><div class="form">
      ${opt('tema', 'Cores do fundo', Object.fromEntries(Object.keys(THEMES).map(k => [k, k])))}
      ${opt('cor', 'Cor dos textos e da marca', Object.fromEntries(Object.keys(INKS).map(k => [k, k])))}
      ${opt('fonte', 'Fonte', Object.fromEntries(FONTS.map(f => [f, f])))}
      ${opt('fundo', 'Efeito de luz na apresentação', BGS)}
      ${opt('brilho', 'Brilho no fundo', SHINES)}
      ${opt('troca', 'Troca de telas', TRS)}
      ${opt('layout', 'Categoria e nome nas telas', LAYOUTS)}
      ${opt('tam', 'Tamanho dos textos', SIZES)}
      ${opt('marca', 'Marca na abertura da apresentação', MARCAS)}
      ${opt('letras', 'Movimento da marca na apresentação', LETRAS)}
      ${swRow('Faixa de luz na troca', `<select class="f" data-th="luz" aria-label="Faixa de luz na troca"><option value="true" ${th.luz ? 'selected' : ''}>Sim</option><option value="false" ${th.luz ? '' : 'selected'}>Não</option></select>`, 'sparkles')}
    </div>
    <div class="thprevs">
      <figure class="thprev cer"><div class="thframe"><iframe src="cerimonia.html?amostra=1&th=${encodeURIComponent(JSON.stringify(th))}" title="Amostra da apresentação" tabindex="-1"></iframe>
        <button class="thnav l" data-a="thgo" data-v="-1" aria-label="Tela anterior">${I.back}</button><button class="thnav r" data-a="thgo" data-v="1" aria-label="Próxima tela">${I.next}</button></div>
        <figcaption class="hint" id="thlab">Apresentação</figcaption></figure>
      <figure class="thprev app"><div class="phone"><iframe src="index.html?amostra=1&th=${encodeURIComponent(JSON.stringify(th))}" title="Amostra do site" tabindex="-1"></iframe></div><figcaption class="hint">Site</figcaption></figure>
      <figure class="thprev div"><canvas id="thpromo" width="1080" height="1920" aria-label="Amostra de imagem de divulgação"></canvas><figcaption class="hint">Divulgação</figcaption></figure>
    </div></div></section>`;
  A.hdrx = hb('savecfg', 'Salvar', I.check, 'accent'); const save = '';
  if (part === 'look') { setTimeout(() => { drawThPromo(); fitPrevs(); }, 0); return look + save; }
  if (part === 'festa') return sec('Festa', `${t('party_place', 'Local', 'Ex.: Casa do Nauan')}<label>Data e hora<input class="f" type="datetime-local" data-k="party_at" value="${toLocal(s.party_at)}"></label>
      ${t('party_address', 'Endereço', 'Rua, número, bairro')}
      <label>Frase do convite<input class="f" data-k="invite_text" value="${esc(s.invite_text || '')}" placeholder="Te espero no Nauan Awards"></label>`,
      'A data e o horário aparecem na tela inicial do site, para todo mundo saber quando é a cerimônia. O local e o endereço ficam só no convite (aba Divulgação).') + save;
  return sec('Edição', `<label>Ano<input class="f" type="number" data-k="edition" value="${s.edition}"></label>
      ${swRow('Pausar tudo', `<select class="f" data-k="paused"><option value="false" ${!s.paused ? 'selected' : ''}>Não</option><option value="true" ${s.paused ? 'selected' : ''}>Sim</option></select>`, 'pause')}`)
    + sec('Datas das fases', `${f('ind_start', 'Indicações · início')}${f('ind_end', 'Indicações · fim')}${f('win_start', 'Votação · início')}${f('win_end', 'Votação · fim')}${f('bolao_start', 'Bolão · início')}${f('bolao_end', 'Bolão · fim')}`,
      'Cada fase abre e fecha sozinha nessas datas. Entre uma fase e outra, o site avisa que a próxima vem em breve (com contagem regressiva, se a data de início já estiver aqui).')
    + sec('Informes', `<label class="full">Aparece na tela de boas-vindas<textarea class="f grow" data-k="notices">${esc(s.notices)}</textarea></label>`)
    + save;
}

// manda o tema do rascunho para a amostra (iframe da apresentação)
// (a apresentação e o site, nos quadros; a imagem de divulgação é desenhada de novo)
function sendTheme(demo = null) {
  const theme = themeOf(A.thDraft || A.data.settings.theme);
  el.querySelectorAll('.thprev iframe').forEach(f => f.contentWindow?.postMessage({ theme, demo }, location.origin));
  clearTimeout(thPromoT); thPromoT = setTimeout(drawThPromo, 180);
}
let thPromoT = null, thPromoN = 0;
// os três quadros com a mesma altura, só a largura muda (16:9, celular e story) e juntos ocupam a largura toda;
// no celular, a apresentação numa linha e o site e a divulgação, iguais, na de baixo
const PVR = { cer: 16 / 9, app: 390 / 844, promo: 9 / 16 }, PGAP = 18;
const prevRO = new ResizeObserver(es => es.forEach(e => {
  const w = e.contentRect.width, st = e.target.style; if (!w) return;
  let h1, h2; const one = (w - 2 * PGAP) / (PVR.cer + PVR.app + PVR.promo);
  if (one >= 230) h1 = h2 = Math.min(420, one); else { h1 = w / PVR.cer; h2 = Math.min(420, (w - PGAP) / (PVR.app + PVR.promo)); }
  st.setProperty('--h1', h1 + 'px'); st.setProperty('--h2', h2 + 'px'); st.setProperty('--ps', h2 / 844);
}));
function fitPrevs() { const b = el.querySelector('.thprevs'); if (b) prevRO.observe(b); }
async function drawThPromo() {
  const c = el.querySelector('#thpromo'); if (!c) return; const n = ++thPromoN;
  const { promoSample } = await import('./promo.js');
  const cv = await promoSample(A.data.settings, themeOf(A.thDraft || A.data.settings.theme));
  if (n !== thPromoN || !c.isConnected) return; c.getContext('2d').drawImage(cv, 0, 0); c.classList.add('ok');
}
// a apresentação avisa em que tela a amostra está
addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data?.sample) return; const l = el.querySelector('#thlab'); const s = e.data.sample;
  if (l) l.textContent = `Apresentação · ${s.label} · ${s.i + 1} de ${s.n}`;
});
function tabFinalistas() {
  A.hdrx = hb('publish', 'Publicar finalistas', I.send, 'accent');
  const cur = {}; A.data.finalists.forEach(f => { (cur[f.category] ||= []).push(f.value); });
  const open = ORDER.win.filter(k => A.noms[k]?.tie && !tieDone(k));
  // empate esperando escolha: o pop-up de desempate abre sozinho (uma vez por categoria a cada abertura do painel)
  const ask = open.find(k => !A.tieAsked?.has(k));
  if (ask) { (A.tieAsked ||= new Set()).add(ask); setTimeout(() => { if (A.tab === 'finalistas' && !popOpen()) tiePop(ask, 'ind', el.querySelector(`.tiebtn[data-k="${CSS.escape(ask)}"]`)); }, 450); }
  return `<div class="panel"><p class="p">Os finalistas vêm da apuração das indicações e aparecem na votação e no bolão. Quando um empate decide a última vaga, o app não escolhe: você escolhe quem entra, e só então dá para publicar.</p>
    ${open.length ? `<p class="p env-warn">Falta desempatar: ${esc(open.map(k => CATS[k].n).join(', '))}. Use o botão Desempatar de cada categoria.</p>` : ''}</div>
    ${ORDER.win.map(k => { const pub = cur[k] || []; const calc = A.noms[k]?.elected || []; const t = A.noms[k]?.tie; const picks = tiePicks(k);
      // empate: os escolhidos entram na lista junto dos indicados, em destaque; enquanto falta escolher, o aviso fica embaixo
      const done = !t || picks.length === t.seats;
      const tieBtn = !t ? '' : `<button class="btn tiny accent tiebtn" data-a="tiepop" data-k="${esc(k)}" data-ph="ind"><span class="bl">${done ? 'Trocar o desempate' : 'Desempatar'}</span>${done ? I.swap : I.film}</button>`;
      const tieBlock = !t || done ? '' : `<div class="round tie"><div class="round-h">Empate na última vaga<span>${t.seats === 1 ? 'Escolha 1' : `Escolha ${t.seats}`} entre ${t.among.length} com os mesmos votos: ${esc(t.among.join(' · '))}</span></div></div>`;
      const list = [...calc.map(v => [v, false]), ...picks.map(v => [v, true])];
      return `<div class="panel"><div class="panel-h"><h3>${esc(CATS[k].n)}${tieBtn ? ' ' + tieBtn : ''}</h3><span class="hint">${pub.length ? pub.length + ' publicados' : 'nada publicado'}</span></div>
      <div class="res">${list.map(([v, tp], i) => { const on = pub.some(x => norm(x) === norm(v));
        return `<div class="rrow fin ${on || tp ? 'win' : ''} ${tp ? 'tiepk' : ''}"><span class="rk">${i + 1}º</span><span class="rv-name"><span class="nm">${esc(v)}</span>${tp ? ' <span class="st">Escolhido no desempate</span>' : ''}</span><span class="rv-n">${on ? 'Publicado' : '—'}</span></div>`; }).join('') || (t ? '' : '<p class="hint">Sem indicados na apuração.</p>')}</div>${tieBlock}
      ${pub.filter(v => ![...calc, ...(t?.among || [])].some(x => norm(x) === norm(v))).length ? `<p class="hint">Publicados que não estão na apuração atual: ${esc(pub.filter(v => ![...calc, ...(t?.among || [])].some(x => norm(x) === norm(v))).join(' · '))}</p>` : ''}</div>`; }).join('')}`;
}

// ---------- apresentação ao vivo: editar título, subtítulo, fotos e narração de cada indicado ----------
const HELPER = 'http://127.0.0.1:5599';
const PHOTOS = [['photo_full', 'Indicado em tela cheia'], ['photo_card', 'Card com todos os indicados'], ['photo_win', 'Vencedor em tela cheia']];
const ckey = (k, v) => `data-k="${esc(k)}" data-v="${esc(v)}"`;
// botão só com ícone: o texto aparece ao passar o mouse (e é lido pelo leitor de tela)
const ib = (a, icon, tip, attrs = '', cls = '') => `<button class="btn icon tipb ${cls}" data-a="${a}" ${attrs} aria-label="${esc(tip)}" data-tip="${esc(tip)}">${icon}</button>`;
// um bloco de mídia: a foto (ou o vídeo) ocupa o bloco; as opções aparecem ao passar o mouse, no canto
const media = ({ kind = 'img', ref, label, note = '', acts, empty, emptyAct, busy = false, ratio = '16/9', vstyle = '' }) => `<figure class="mtile">
  <div class="mbox" style="aspect-ratio:${ratio}">
    ${ref ? (kind === 'video' ? `<video data-media-video="${esc(ref)}" controls preload="metadata" playsinline style="${vstyle}"></video>` : `<span class="mimg" data-media="${esc(ref)}"></span>`)
      : `<button class="mempty" ${emptyAct}>${busy ? '<span>Enviando…</span>' : `${kind === 'video' ? I.video : I.image}<span>${empty}</span>`}</button>`}
  </div>
  ${ref ? `<div class="mov">${acts}</div>` : ''}
  <figcaption><b>${esc(label)}</b>${note ? `<span>${note}</span>` : ''}</figcaption></figure>`;
// está no banco? compara pelo título em qualquer idioma e sem ligar para "e" ou vírgula entre nomes
// ("Javier Calvo, Javier Ambrossi" = "Javier Calvo e Javier Ambrossi")
const nkey = s => akey(s).replace(/ (e|and|y) /g, ' ');
const bankKeys = new Map();
function inBank(k, v) {
  const pool = POOLS[k] || []; let set = bankKeys.get(k);
  if (!set || set.src !== pool) { set = new Set(pool.map(nkey)); set.src = pool; bankKeys.set(k, set); }
  return set.has(nkey(canonical(k, v))) || set.has(nkey(v));
}
function tabCer() {
  const k = A.cer.cat; const list = nomineesOf(A.data, A.noms, k); const C = A.cer;
  const helper = C.helper === true ? '<span class="st">Gerador de vozes conectado</span>'
    : C.helper === false ? '<span class="st invalid">Gerador de vozes fechado: abra o generate-voices.bat</span>' : '<span class="st muted">Procurando o gerador de vozes…</span>';
  const warn = C.missing ? `<div class="panel note"><div class="panel-h"><h3>Falta preparar o banco</h3></div><p class="p">Rode <b>supabase/02_cerimonia.sql</b> no SQL Editor do Supabase para guardar as edições, as fotos e as vozes.</p></div>` : '';
  const part = C.part || 'textos';
  // vídeos: os dos indicados juntos, numa grade (cada um é um bloco pequeno)
  // os vídeos dos indicados ficam em Fotos e vídeos (no quadro da foto do indicado, que aceita foto ou vídeo);
  // Vídeos da categoria: a abertura e o vencedor
  const winNarr = part === 'textos' && (AWARD.narrarAnuncio || AWARD.narrarTelaVencedor) ? cerWinNarr(k) : '';
  const items = part === 'videos' ? cerItem(k, CAT_KEY, 0, part) : [CAT_KEY, ...list].map((v, i) => cerItem(k, v, i, part)).join('') + winNarr;
  // narração desligada (Configurações → Premiação): nada de vozes aqui, já que elas não tocariam
  const voz = !!(AWARD.narrarCategoria || AWARD.narrar || AWARD.narrarAnuncio || AWARD.narrarTelaVencedor);
  const vt = voz && part === 'textos';
  if (vt && !isMobile()) A.hdrx = hb('cergenall', 'Gerar as vozes que faltam', I.ai);
  return `${warn}${seg('cerpart', part, [['textos', 'Textos'], ['fotos', 'Fotos e vídeos'], ['videos', 'Vídeos da categoria']])}
    ${vt ? `<p class="hint cer-hint">${isMobile() ? 'A voz de IA só é gerada no computador.' : helper}</p>` : ''}
    ${list.length ? items : `<div class="panel"><p class="hint">Sem indicados nesta categoria (publique os finalistas ou apure as indicações).</p></div>`}`;
}
function voicePanel() {
  const cur = A.awDraft || AWARD;
  if (!cur.narrarCategoria && !cur.narrar && !cur.narrarAnuncio && !cur.narrarTelaVencedor) return '';
  // cada voz com o idioma de origem e se é multilíngue (também fala outros idiomas)
  return `<section class="panel"><div class="panel-h"><h3>Voz da IA</h3></div><div class="form"><label>Voz usada ao gerar a narração<select class="f" data-a="cervoice" aria-label="Voz da narração">${VOICES.map(([v, n, , multi]) => `<option value="${v}" data-icon="${multi ? 'globe' : 'mic'}" data-sub="${esc(voiceInfo(v))}" ${v === A.cer.voice ? 'selected' : ''}>${esc(n)}${v === VOICES[0][0] ? ' (recomendada)' : ''}</option>`).join('')}</select></label></div>
    <p class="hint">${esc(VOICE_N[A.cer.voice] || '')}: ${esc(voiceInfo(A.cer.voice).replace(/^./, c => c.toLowerCase()))}. As multilíngues também falam outros idiomas, o que ajuda nos títulos e nomes estrangeiros; as de só português leem tudo como português. As que vêm do inglês dos EUA falam português com sotaque. Vale para as vozes geradas daqui em diante, na aba Conteúdo.</p></section>`;
}
const VOICE_N = Object.fromEntries(VOICES.map(([v, n]) => [v, n]));
const PH_RATIO = { photo_full: 16 / 9, photo_card: 100 / 172, photo_win: 16 / 9, photo_vote: 2 / 3 };
function voiceBox(k, v, it, { label = 'Texto lido', placeholder = '', force = false } = {}) {
  if (!force && !AWARD.narrar) return '';
  const key = ckey(k, v); const id = k + '|' + v; const busy = A.cer.busy.has(id); const playing = A.cer.playing === id; const recording = A.cer.recording === id;
  // a situação e de onde veio a voz, sempre com ícone
  const st = busy ? [I.refresh, 'Preparando…', 'busy'] : it.audio ? [I.volume, 'Voz pronta', 'ok'] : [I.micOff, 'Sem voz', 'none'];
  const src = !it.audio ? null : it.voice === 'arquivo' ? [I.upload, 'Áudio enviado'] : it.voice === 'gravada' ? [I.mic, 'Gravada aqui'] : [I.ai, VOICE_N[it.voice] || 'Voz de IA'];
  // gravando: só o microfone cresce e vira o gravador (pausar, ondas, tempo), com cancelar e concluir ao lado; o resto fica no lugar
  const pz = !!rec?.paused;
  const recUi = `<div class="recpill ${pz ? 'pz' : ''} ${rec?.shown ? 'still' : ''}">${ib('cerrecpause', pz ? I.mic : I.pause, pz ? 'Continuar a gravação' : 'Pausar a gravação', key, 'recbtn')}
      <canvas class="vwave" data-wave="${esc(id)}" aria-hidden="true"></canvas><span class="vtime" data-rtime="${esc(id)}">${fmtRec(recElapsed())}</span></div>${ib('cerreccancel', I.x, 'Cancelar a gravação', key)}${ib('cerrecdone', I.check, 'Concluir e salvar', key)}`;
  const tools = [isMobile() ? '' : ib('cergen', I.ai, it.audio ? 'Gerar a voz de novo com IA' : 'Gerar a voz com IA', key, busy || recording ? 'off' : ''),
    recording ? recUi : ib('cerrec', I.mic, it.audio ? 'Gravar de novo com a sua voz' : 'Gravar a sua voz', key, busy || A.cer.recording ? 'off' : ''),
    ib('cerupaudio', I.upload, 'Enviar um áudio pronto', key, busy || recording ? 'off' : ''),
    it.audio ? ib('cerplay', playing ? I.stop : I.play, playing ? 'Parar' : 'Ouvir', key, playing ? 'on' : recording ? 'off' : '') : '',
    it.audio ? ib('cerdelaudio', I.trash, 'Excluir a voz', key, recording ? 'off' : '') : ''].join('');
  // a situação da voz fica dentro da caixa, ao lado dos botões (o contador fica no canto oposto)
  const chips = `<span class="vst ${st[2]}">${st[0]}${st[1]}</span>${src ? `<span class="vst src">${src[0]}${esc(src[1])}</span>` : ''}`;
  return `<div class="cer-col vcol"><div class="fl full vfl"><span>${esc(label)}</span>
    <div class="vbox"><textarea class="f vtext" data-cf="speech" ${key} maxlength="600" placeholder="${esc(placeholder)}" aria-label="${esc(label)}">${esc(it.speech)}</textarea><div class="vtools"><span class="vchips">${chips}</span>${tools}</div></div></div></div>`;
}
function cerWinNarr(k) {
  const auto = winnerSpeech(k, A.data, A.noms, A.wins);
  const annIt = itemOf(A.cer.rows, k, WIN_KEY);
  const afterIt = itemOf(A.cer.rows, k, WIN_AFTER_KEY);
  const annItem = { ...annIt, speech: annIt.speech || auto.announce };
  const afterItem = { ...afterIt, speech: afterIt.speech || auto.screen };
  let out = '';
  if (AWARD.narrarAnuncio) {
    out += `<section class="panel cer-item"><div class="panel-h"><h3>Anúncio do vencedor</h3><span class="st">Todos os indicados</span></div>
      <div class="cer-fields one">${voiceBox(k, WIN_KEY, annItem, { label: 'Texto lido (anúncio do vencedor)', placeholder: auto.announce || 'Ex.: E o prêmio vai para…', force: true })}</div></section>`;
  }
  if (AWARD.narrarTelaVencedor) {
    out += `<section class="panel cer-item"><div class="panel-h"><h3>Tela do vencedor</h3><span class="st">Após o anúncio</span></div>
      <div class="cer-fields one">${voiceBox(k, WIN_AFTER_KEY, afterItem, { label: 'Texto lido (enquanto o vencedor aparece)', placeholder: auto.screen || 'Ex.: Esta é a primeira vitória após três indicações…', force: true })}</div></section>`;
  }
  return out;
}
// Gravar a voz aqui mesmo (microfone do computador ou do celular): pausar, cancelar ou concluir e salvar
let rec = null;
const fmtRec = ms => { const t = Math.floor(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const recElapsed = () => !rec ? 0 : rec.acc + (rec.paused ? 0 : performance.now() - rec.t0);
async function recordVoice(k, v) {
  const id = k + '|' + v;
  if (rec) return toast('Conclua ou cancele a gravação que está em andamento.');
  if (player) { player.pause(); player = null; A.cer.playing = null; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { return toast('Sem acesso ao microfone. Libere o microfone para este site e tente de novo.'); }
  const mr = new MediaRecorder(stream); const chunks = [];
  // as ondas: o volume da voz a cada quadro, desenhado como barrinhas que correm da direita para a esquerda
  let ctx = null, an = null; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an); } catch {}
  const buf = an ? new Uint8Array(an.fftSize) : null; const lv = new Array(48).fill(0); let last = 0;
  const draw = now => {
    if (!rec || rec.mr !== mr) return;
    rec.raf = requestAnimationFrame(draw);
    if (now - last > 70) { last = now; let l = 0;
      if (an && !rec.paused) { an.getByteTimeDomainData(buf); let sum = 0; for (const x of buf) { const d = (x - 128) / 128; sum += d * d; } l = Math.min(1, Math.sqrt(sum / buf.length) * 4.5); }
      lv.shift(); lv.push(rec.paused ? 0 : l); }
    const t = document.querySelector(`[data-rtime="${CSS.escape(id)}"]`); if (t) t.textContent = fmtRec(recElapsed());
    const c = document.querySelector(`[data-wave="${CSS.escape(id)}"]`); if (!c) return;
    const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (!w) return;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const n = Math.max(8, Math.floor(w / 5)), bw = 3, gap = (w - n * bw) / Math.max(1, n - 1);
    g.fillStyle = rec.paused ? 'rgba(245,239,230,.35)' : 'rgba(245,239,230,.9)';
    for (let i = 0; i < n; i++) { const val = lv[lv.length - n + i] ?? 0; const bh = Math.max(3, val * h); const x = i * (bw + gap);
      g.beginPath(); g.roundRect ? g.roundRect(x, (h - bh) / 2, bw, bh, 1.5) : g.rect(x, (h - bh) / 2, bw, bh); g.fill(); }
  };
  mr.ondataavailable = e => e.data.size && chunks.push(e.data);
  mr.onstop = async () => {
    const r = rec; stream.getTracks().forEach(t => t.stop()); try { ctx?.close(); } catch {} cancelAnimationFrame(r?.raf); rec = null; A.cer.recording = null;
    if (r?.cancel) { render(); return toast('Gravação cancelada.'); }
    const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }); if (blob.size < 2000) { render(); return toast('A gravação ficou vazia.'); }
    A.cer.busy.add(id); render();
    try { const ref = await putMedia(blob, /mp4|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm'); await saveCer(k, v, { audio: ref, voice: 'gravada' }); toast('Gravação salva.'); }
    catch (e) { toast(e.message); }
    A.cer.busy.delete(id); render();
  };
  rec = { id, mr, t0: performance.now(), acc: 0, paused: false, cancel: false, raf: 0 }; A.cer.recording = id; mr.start(250); render(); rec.shown = true;
  rec.raf = requestAnimationFrame(draw);
}
function recControl(a) {
  if (!rec) return;
  if (a === 'cerrecpause') {
    if (rec.paused) { rec.mr.resume?.(); rec.t0 = performance.now(); rec.paused = false; }
    else { rec.mr.pause?.(); rec.acc += performance.now() - rec.t0; rec.paused = true; }
    // troca só o botão e o destaque (sem refazer a tela): pausado vira microfone, gravando vira pausar
    const b = document.querySelector('[data-a="cerrecpause"]'); const pill = b?.closest('.recpill');
    if (!b) return render();
    const tip = rec.paused ? 'Continuar a gravação' : 'Pausar a gravação';
    b.innerHTML = rec.paused ? I.mic : I.pause; b.setAttribute('aria-label', tip); b.dataset.tip = tip; pill.classList.toggle('pz', rec.paused);
    return;
  }
  if (a === 'cerreccancel') rec.cancel = true;
  if (rec.mr.state !== 'inactive') rec.mr.stop();
}
function cerItem(k, v, i, part = 'textos') {
  const it = itemOf(A.cer.rows, k, v); const key = ckey(k, v);
  if (v === CAT_KEY) {
    // vídeos de apresentador (opcional): quem não pode estar lá grava um vídeo 16:9 com som
    const vid = (f, l, help) => { const info = it.video_info?.[f]; const busy = A.cer.busy.has(key + f);
      // fora do 16:9: o admin escolhe entre cortar para 16:9 (o meio do vídeo) ou manter o formato (a tela se adapta)
      const off = info?.w && Math.abs(info.w / info.h - 16 / 9) > .08; const crop = off && info.fit === 'crop';
      const fitNote = off ? (crop ? ' · cortado em 16:9' : ' · no formato original') : '';
      return media({ kind: 'video', ref: it[f], label: l, busy, vstyle: crop || !off ? frameCss(info) : '', note: info ? esc(info.text + fitNote) + (info.end ? ' · ' + trimText(info) : '') + (info.warn ? ` · <em>${esc(info.warn)}</em>` : '') : help,
        empty: 'Enviar vídeo', emptyAct: `data-a="cvideo" data-f="${f}" ${key}`,
        acts: (off ? ib('cvidfit', crop ? I.expand : I.crop, crop ? 'Manter o formato original' : 'Cortar para 16:9', `data-f="${f}" ${key}`) : '')
          + (info?.clip ? (canFrame(v, info) ? ib('cvidtrim', I.crop, 'Enquadrar', `data-f="${f}" ${key}`) : '') : ib('cvidtrim', I.cut, canFrame(v, info) ? 'Escolher o trecho e enquadrar' : 'Escolher o trecho', `data-f="${f}" ${key}`)) + ib('cvideo', I.upload, 'Trocar o vídeo', `data-f="${f}" ${key}`) + ib('cvideodel', I.trash, 'Tirar o vídeo', `data-f="${f}" ${key}`) }); };
    if (part === 'fotos' || (part === 'textos' && !AWARD.narrarCategoria)) return '';
    const presText = (it.presenters || []).map(p => p?.name).filter(Boolean).join(', ');
    const catIt = { ...it, speech: it.row.speech || catSpeech(k, it) };
    return `<section class="panel cer-item"><div class="panel-h"><h3>Abertura da categoria</h3>${part === 'textos' ? '<span class="st">Nome da categoria</span>' : ''}</div>
      ${part === 'videos' ? `<div class="cer-media vids">${vid('video', 'Vídeo da abertura', 'Opcional · com o nome da categoria')}${vid('video_win', 'Vídeo do vencedor', 'Opcional · com todos os indicados')}</div>`
        : `<div class="cer-fields"><div class="cer-col"><label class="fl">Apresentador(es) · opcional<input class="f" data-cf="presenter_names" ${key} maxlength="120" value="${esc(presText)}" placeholder="Ex.: Fernanda Torres (ou deixe em branco)"></label></div>${voiceBox(k, v, catIt, { label: 'Texto lido (nome da categoria, apresentador…)', placeholder: catSpeech(k, it), force: true })}</div>`}</section>`;
  }
  const ph = (f, l, ratio) => media({ ref: it[f], label: l, note: f === 'photo_vote' && !it.src?.[f] ? 'Igual ao oval' : scopeNote(it, f), ratio,
    empty: 'Enviar foto', emptyAct: `data-a="cphoto" data-f="${f}" ${key}`,
    acts: ib('cphoto', I.upload, 'Trocar a foto', `data-f="${f}" ${key}`) + (it.src?.[f] && it[f] !== it.def[f] ? ib('cphotocrop', I.crop, 'Recortar', `data-f="${f}" ${key}`) : '') + (it.src?.[f] ? ib('cphotodel', I.undo, 'Voltar à foto padrão', `data-f="${f}" ${key}`) : '') });
  const head = `<section class="panel cer-item"><div class="panel-h"><h3><span class="num">${i}º</span>${esc(it.title)}</h3></div>`;
  // a primeira tela do indicado: foto ou vídeo (o vídeo toca no lugar da foto; nas canções, o clipe com som)
  const song = isSong(k); const vInfo = it.video_info?.video; const vBusy = A.cer.busy.has(key + 'video');
  const first = it.video || vBusy
    ? media({ kind: 'video', ref: it.video, label: song ? 'Indicado · foto ou clipe' : 'Indicado · foto ou vídeo', busy: vBusy, ratio: '16/9', vstyle: frameCss(vInfo),
      note: esc(scopeNote(it, 'video', 'Vídeo', 'Vídeo')) + (vInfo?.text ? ' · ' + esc(vInfo.text) : '') + (vInfo?.end ? ' · ' + trimText(vInfo) : '') + (vInfo?.warn ? ` · <em>${esc(vInfo.warn)}</em>` : ''), empty: 'Enviar foto ou vídeo', emptyAct: `data-a="cmedia" data-f="photo_full" ${key}`,
      acts: (vInfo?.clip ? ib('cvidtrim', I.crop, 'Enquadrar', `data-f="video" ${key}`) : ib('cvidtrim', I.cut, 'Escolher o trecho e enquadrar', `data-f="video" ${key}`)) + ib('cmedia', I.upload, 'Trocar por outra foto ou vídeo', `data-f="photo_full" ${key}`) + ib('cvideodel', I.trash, 'Tirar o vídeo (volta a foto)', `data-f="video" ${key}`) })
    : media({ ref: it.photo_full, label: song ? 'Indicado · foto ou clipe' : 'Indicado · foto ou vídeo', note: scopeNote(it, 'photo_full', 'Foto enviada', 'Foto padrão') + (song ? ' · ou um clipe de até 3 min, com som' : ` · ou um vídeo de até ${NOM_MAX} s`), ratio: '16/9',
      empty: 'Enviar foto ou vídeo', emptyAct: `data-a="cmedia" data-f="photo_full" ${key}`,
      acts: ib('cmedia', I.upload, 'Trocar a foto ou pôr um vídeo', `data-f="photo_full" ${key}`) + (it.src?.photo_full ? ib('cphotocrop', I.crop, 'Recortar', `data-f="photo_full" ${key}`) + ib('cphotodel', I.undo, 'Voltar à foto padrão', `data-f="photo_full" ${key}`) : '') });
  if (part === 'fotos') return `${head}<div class="cer-media fotos">${first}${ph('photo_card', 'Oval', '100/172')}${ph('photo_win', 'Vencedor · 16:9', '16/9')}${ph('photo_vote', 'Capa na votação', '2/3')}</div></section>`;
  return `${head}
    <div class="cer-fields ${AWARD.narrar ? '' : 'novoz'}"><div class="cer-col">
      <label class="fl">Título<input class="f" data-cf="title" ${key} maxlength="90" value="${esc(it.row.title || it.def.title || '')}" placeholder="${esc(it.def.title)}"></label>
      <label class="fl">Subtítulo · até 2 linhas<textarea class="f sub2 grow" data-cf="subtitle" ${key} rows="2" maxlength="160" placeholder="${esc(it.def.subtitle || '')}">${esc(it.row.subtitle || it.def.subtitle || '')}</textarea></label></div>
      ${voiceBox(k, v, it)}</div></section>`;
}
// Vídeo curto do indicado (opcional): toca na primeira tela do indicado, no lugar da foto; até 15 segundos
// Nas categorias de canção vale um clipe (a apresentação da música), de até 3 minutos
const NOM_MAX = 15, CLIP_MAX = 180;
const nomMax = k => (isSong(k) ? CLIP_MAX : NOM_MAX);
function nomVid(k, v, it, named = false) {
  const key = ckey(k, v); const info = it.video_info?.video; const busy = A.cer.busy.has(key + 'video'); const song = isSong(k);
  return media({ kind: 'video', ref: it.video, label: named ? it.title : song ? 'Clipe da canção · até 3 min' : `Vídeo curto · até ${NOM_MAX} s`, busy, ratio: '16/9',
    note: info ? esc(info.text) + (info.warn ? ` · <em>${esc(info.warn)}</em>` : '') : named ? '' : song ? 'Opcional · com som, no lugar da foto' : 'Opcional · no lugar da foto',
    empty: 'Enviar vídeo', emptyAct: `data-a="cvideo" data-f="video" ${key}`,
    acts: ib('cvideo', I.upload, 'Trocar o vídeo', `data-f="video" ${key}`) + ib('cvideodel', I.trash, 'Tirar o vídeo', `data-f="video" ${key}`) });
}
// Confere o vídeo antes de enviar: precisa ter som (o de apresentador); avisa se for pequeno ou longo demais
function checkVideo(file, { max = 0, sound = true } = {}) {
  return new Promise(res => {
    const v = document.createElement('video'); const url = URL.createObjectURL(file); v.preload = 'auto'; v.muted = true; v.playsInline = true;
    const done = info => { URL.revokeObjectURL(url); v.remove(); res(info); };
    v.onerror = () => done({ fail: 'Este arquivo de vídeo não abre neste navegador. Use MP4 (H.264 com áudio AAC).' });
    v.onloadeddata = async () => {
      const w = v.videoWidth, h = v.videoHeight, d = v.duration;
      let audio = null;
      try { if ('audioTracks' in v) audio = v.audioTracks.length > 0; else if (v.captureStream || v.mozCaptureStream) { await v.play().catch(() => {}); await new Promise(r => setTimeout(r, 400)); const st = (v.captureStream || v.mozCaptureStream).call(v); audio = st.getAudioTracks().length > 0; v.pause(); } } catch {}
      if (audio === null && 'webkitAudioDecodedByteCount' in v) { await v.play().catch(() => {}); await new Promise(r => setTimeout(r, 700)); audio = v.webkitAudioDecodedByteCount > 0; v.pause(); }
      const warn = [];
      if (audio === false && sound) return done({ fail: 'Este vídeo não tem som. Grave de novo com o áudio ligado.' });
      if (h < 720) warn.push(`resolução baixa (${w}×${h}); o ideal é 1920×1080 ou 1280×720`);
      if (file.size > 50 * 1024 * 1024) warn.push('arquivo acima de 50 MB: o Supabase gratuito pode recusar; comprima antes');
      const mm = `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
      done({ w, h, d, fit: 'keep', text: `${w}×${h} · ${mm} · ${(file.size / 1048576).toFixed(1)} MB${audio ? ' · com som' : ''}`, warn: warn.length ? 'Atenção: ' + warn.join('; ') + '.' : '' });
    };
    v.src = url;
  });
}
// o vídeo do indicado ocupa a tela 16:9 inteira; os da categoria, só quando são 16:9 ou cortados para 16:9: aí dá para enquadrar
const canFrame = (v, info) => v !== CAT_KEY || info?.fit === 'crop' || (info?.w && Math.abs(info.w / info.h - 16 / 9) <= .08);
// enviar um vídeo: antes, escolher o trecho (no próprio quadro, como o recorte das fotos), até o limite de tempo
async function uploadVideo(k, v, f, pre = null, host = null) {
  const file = pre || await pickFile('video/mp4,video/webm,video/quicktime,video/*'); if (!file) return;
  const info = await checkVideo(file, v === CAT_KEY ? {} : { sound: false });
  if (info.fail) return toast(info.fail);
  const max = v === CAT_KEY ? 0 : nomMax(k);
  host?.querySelector('video')?.pause();
  const framing = canFrame(v, info);
  let cut = host?.isConnected ? await trimVideo(file, { host, max, framing }) : max && info.d > max ? { start: 0, end: max } : null;
  if (host?.isConnected && !cut) return; // cancelou: nada é enviado
  if (cut) { info.start = cut.start; info.end = cut.end; if (cut.z) Object.assign(info, { x: cut.x, y: cut.y, z: cut.z }); }
  const key = ckey(k, v) + f; A.cer.busy.add(key); render();
  try {
    let up = file, ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
    // por padrão, só o trecho escolhido vai para o banco (Configurações → Premiação → Som da apresentação)
    if (cut && !AWARD.videoInteiro) {
      const c = await clipVideo(file, cut.start, cut.end).catch(() => null);
      if (c) { up = c.blob; ext = 'mp4'; Object.assign(info, { start: c.start, end: c.end, clip: true, text: info.text.replace(/[\d.]+ MB/, (c.size / 1048576).toFixed(1) + ' MB'), warn: info.warn.replace(/;? ?arquivo acima de 50 MB[^;.]*/, '').replace(/^Atenção: \.$/, '') }); }
    }
    if (up.size > 50 * 1024 * 1024) throw new Error(up === file ? 'Vídeo grande demais: o limite do Supabase grátis é 50 MB por arquivo. Escolha um trecho menor ou comprima o vídeo.' : 'Mesmo só o trecho passa de 50 MB, o limite do Supabase grátis. Escolha um trecho menor.');
    const ref = await putMedia(up, ext);
    const it = itemOf(A.cer.rows, k, v);
    if (await saveMedia(host, k, v, { [f]: ref, video_info: { ...(it.video_info || {}), [f]: info } })) toast(info.warn ? 'Vídeo enviado, mas veja o aviso.' : 'Vídeo enviado.');
  } catch (e) { toast(e.message); }
  A.cer.busy.delete(key); render();
}
// ---------- fotos e vídeo do filme: em todas as categorias ou só nesta ----------
// as categorias (da apresentação) em que o mesmo filme concorre
const filmCats = v => CEREMONY_ORDER.filter(c => filmShare(c, v) && nomineesOf(A.data, A.noms, c).includes(v));
// a legenda do quadro: enviada ou padrão, e se vale em todas as categorias ou só nesta
function scopeNote(it, f, sent = 'Enviada', def = 'Padrão') {
  const n = filmShare(it.k, it.v) ? filmCats(it.v).length : 0; const s = it.src?.[f];
  const base = s && (it.row[f] || s === 'all') ? sent : def;
  return n > 1 && s ? `${base} · ${s === 'all' ? `igual nas ${n} categorias` : 'só nesta categoria'}` : base;
}
// pergunta onde vale a mudança (quando o filme concorre em mais de uma categoria): por padrão, em todas
function askScope(anchor, k, v, n) {
  return new Promise(res => {
    let done = false; const end = x => { if (!done) { done = true; res(x); } };
    openPop({ anchor, title: 'Onde usar?', text: `${split(v).main || v} concorre em ${n} categorias. A mudança vale em todas ou só em ${CATS[k]?.n || 'nesta'}?`,
      actions: [{ label: `Em todas as ${n} categorias`, icon: I.check, cls: 'accent', run: () => end('all') }, { label: 'Só nesta categoria', icon: I.check, run: () => end('one') }],
      onClose: () => setTimeout(() => end(null), 0) });
  });
}
// os botões de uma confirmação: com o filme em várias categorias, "em todas" e "só nesta"; senão, um botão só
function scopeActs(k, v, label, icon, go) {
  const n = filmShare(k, v) ? filmCats(v).length : 0;
  return n > 1 ? [{ label: `${label} nas ${n} categorias`, icon, cls: 'accent', run: go('all') }, { label: `${label} só nesta`, icon, run: go('one') }] : [{ label, icon, cls: 'accent', run: go('all') }];
}
// grava fotos e vídeo do indicado: na linha do filme (todas as categorias) ou só nesta categoria
async function saveMedia(anchor, k, v, patch, force = '') {
  const fields = FILM_MEDIA.filter(f => f in patch || (f === 'video' && patch.video_info && 'video' in patch.video_info));
  if (!fields.length || !filmShare(k, v)) { await saveCer(k, v, patch); if (fields.length) publishCovers(); return true; }
  const cats = filmCats(v); const it = itemOf(A.cer.rows, k, v);
  if (!anchor?.isConnected) anchor = el.querySelector(`.mtile [data-k="${CSS.escape(k)}"][data-v="${CSS.escape(v)}"]`) || anchor;
  const scope = force || (cats.length > 1 ? await askScope(anchor, k, v, cats.length) : 'all');
  if (!scope) return false;
  const vInfo = patch.video_info ? patch.video_info.video : it.video_info?.video;
  if (scope === 'one') {
    const p = { ...patch, local: { ...(it.row.local || {}), ...Object.fromEntries(fields.map(f => [f, true])) } };
    if (fields.includes('video') && !('video' in p)) p.video = it.video || null; // só o trecho mudou: o vídeo vem junto para esta categoria
    await saveCer(k, v, p); publishCovers(); return true;
  }
  // em todas: vai para a linha do filme, e todas as categorias passam a usar a dele (até as que eram "só nesta")
  const fr = A.cer.rows.get(FILM_KEY + '|' + v) || {}; const fp = {};
  for (const f of fields) fp[f] = f in patch ? patch[f] : it[f] || null;
  if (fields.includes('video')) fp.video_info = { ...(fr.video_info || {}), video: fp.video ? vInfo || null : null };
  await saveCer(FILM_KEY, v, fp);
  for (const c of new Set([k, ...cats])) {
    const r = A.cer.rows.get(c + '|' + v); if (!r) continue;
    const clear = {}; const loc = { ...(r.local || {}) };
    for (const f of fields) if (r[f] || loc[f]) { clear[f] = null; delete loc[f]; } // em todas: vale também onde antes era "só nesta"
    if (!Object.keys(clear).length) continue;
    if ('video' in clear && r.video_info?.video) clear.video_info = { ...r.video_info, video: null };
    await saveCer(c, v, { ...clear, local: loc });
  }
  publishCovers(); return true;
}
// as capas da votação vão para as configurações públicas (o site dos votantes não lê a apresentação):
// a capa enviada para a votação ou, sem ela, o oval enviado; sem nenhum, o site usa o pôster do banco de filmes
async function publishCovers() {
  if (A.source || !A.data?.settings || !sb) return;
  const capas = {};
  for (const k of CEREMONY_ORDER) for (const v of nomineesOf(A.data, A.noms, k)) { const it = itemOf(A.cer.rows, k, v); const ref = it.src?.photo_vote ? it.photo_vote : it.src?.photo_card ? it.photo_card : ''; if (ref) capas[k + '|' + v] = ref; }
  const cur = A.data.settings.award || {}; if (JSON.stringify(cur.capas || {}) === JSON.stringify(capas)) return;
  const award = { ...cur, capas };
  const { error } = await sb.from('settings').update({ award, updated_at: new Date().toISOString() }).eq('id', 1); if (error) return;
  A.data.settings.award = award; if (A.aw) A.aw.capas = capas;
}
async function saveCer(k, v, patch) {
  if (A.source || !sb) throw new Error('Com a planilha aberta na entrada (sem o banco), nada da apresentação é salvo. Entre no painel e adicione a planilha em Configurações → Planilhas: os textos, fotos e vozes passam a ser salvos.');
  if (A.cer.missing) throw new Error('Rode supabase/02_cerimonia.sql no Supabase primeiro.');
  const cur = A.cer.rows.get(k + '|' + v) || {};
  const row = { ...cur, ...patch, category: k, value: v, updated_at: new Date().toISOString() };
  const { error } = await sb.from('ceremony_items').upsert(row); if (error) throw new Error(error.message);
  A.cer.rows.set(k + '|' + v, row);
}
async function pingHelper() {
  if (!AWARD.narrarCategoria && !AWARD.narrar && !AWARD.narrarAnuncio && !AWARD.narrarTelaVencedor) return; // sem narração, o gerador de vozes não é usado
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 1500);
  try { const r = await fetch(HELPER + '/ping', { signal: ac.signal }); A.cer.helper = r.ok; } catch { A.cer.helper = false; }
  clearTimeout(t); if (A.tab === 'cer_cat') render();
}
async function genVoice(k, v) {
  const id = k + '|' + v; if (A.cer.busy.has(id)) return;
  const it = itemOf(A.cer.rows, k, v);
  const auto = (v === WIN_KEY || v === WIN_AFTER_KEY) ? winnerSpeech(k, A.data, A.noms, A.wins) : null;
  const text = (v === CAT_KEY ? (it.row.speech || catSpeech(k, it)) : it.speech) || (v === WIN_KEY ? auto?.announce : v === WIN_AFTER_KEY ? auto?.screen : '') || '';
  const parts = text.split('\n').map(x => x.trim()).filter(Boolean);
  if (!parts.length) throw new Error('Escreva o texto lido primeiro.');
  A.cer.busy.add(id); render();
  try {
    let r;
    try { r = await fetch(HELPER + '/tts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ parts, voice: A.cer.voice }) }); }
    catch { A.cer.helper = false; throw new Error('O gerador de vozes está fechado. Abra o generate-voices.bat neste computador.'); }
    A.cer.helper = true;
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Não foi possível gerar a voz.');
    const ref = await putMedia(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }), 'mp3');
    await saveCer(k, v, { audio: ref, voice: A.cer.voice });
  } finally { A.cer.busy.delete(id); render(); }
}
let player = null;
async function playVoice(k, v) {
  const id = k + '|' + v;
  if (player) { player.pause(); player = null; const was = A.cer.playing; A.cer.playing = null; render(); if (was === id) return; }
  const url = await mediaUrl(itemOf(A.cer.rows, k, v).audio); if (!url) return toast('Áudio não encontrado.');
  // o play vira parar enquanto toca; ao terminar (ou ao parar) volta a ser play
  const au = new Audio(url); player = au; A.cer.playing = id; render();
  const done = () => { if (player !== au) return; player = null; A.cer.playing = null; render(); };
  au.onended = au.onerror = done;
  au.play().catch(done);
}
// arquivos escolhidos pelo admin (foto ou áudio de um indicado)
const pickFile = accept => new Promise(res => { const pasted = takePasted(accept); if (pasted) return res(pasted); const i = Object.assign(document.createElement('input'), { type: 'file', accept }); i.onchange = () => res(i.files?.[0] || null); i.click(); });

// ---------- divulgação: imagens para os stories ----------
// Geradas na hora com os indicados atuais (finalistas publicados; sem eles, a apuração das indicações)
// e com o que foi editado na Apresentação → Conteúdo (títulos, subtítulos e fotos dos cards).
async function genPromo(force) {
  const P = A.promo; const key = JSON.stringify([A.data.finalists.length, A.data.votes.length, A.cer.rows.size, A.data.settings.edition]);
  if (P.busy || (!force && P.list && P.key === key)) return;
  P.busy = true; render();
  try {
    const { promoImages } = await import('./promo.js');
    const { images, counts } = await promoImages(A.data, A.noms, A.cer.rows);
    (P.list || []).forEach(x => URL.revokeObjectURL(x.url));
    P.list = await Promise.all(images.map(async x => { const blob = await toBlob(x.canvas); return { ...x, blob, url: URL.createObjectURL(blob), canvas: null }; }));
    P.counts = counts; P.key = key;
  } catch (e) { toast('Não foi possível gerar as imagens: ' + e.message); }
  P.busy = false; if (A.tab === 'divulgacao' || A.tab === 'dv_sec') render();
}
const secOf = x => /^(convite|fase-)/.test(x.id) ? 'convite' : /^(vencedor-|vencedores-|mais-vencedores|bolao-)/.test(x.id) ? 'resultado' : 'indicados';
const promoSec = () => A.promo.sec || 'indicados';
const PSECS = [['convite', 'Convite e fases'], ['indicados', 'Indicados'], ['resultado', 'Resultados'], ['fotos', 'Fotos da festa']];
// Fotos da festa: escolher as fotos e um modelo; sai uma imagem por grupo de fotos, em alta qualidade
function fotosView() {
  const F = A.fotos; const t = tplOf(F.tpl);
  const tools = [ib('fotoadd', I.upload, 'Escolher fotos'), F.out.length ? ib('fotoall', I.download, 'Baixar todas') : '', F.list.length ? ib('fotoclear', I.trash, 'Tirar todas as fotos') : ''].join('');
  return `    <div class="ptools"><p class="p">Escolha as fotos da festa e um modelo: sai uma imagem de story a cada ${t.n} ${t.n === 1 ? 'foto' : 'fotos'}, com NAUAN AWARDS em cima. As fotos ficam só neste navegador, e as imagens saem em alta qualidade (o dobro do tamanho do story, direto das fotos originais).</p><div class="row">${tools}</div></div>
    <div class="tpls" role="radiogroup" aria-label="Modelo">${TEMPLATES.map(x => `<button class="tpl ${x.id === F.tpl ? 'on' : ''}" role="radio" aria-checked="${x.id === F.tpl}" data-a="fototpl" data-v="${x.id}">${tplIcon(x)}<span>${esc(x.label)}</span></button>`).join('')}</div>
    ${F.list.length ? `<div class="fthumbs">${F.list.map((f, i) => `<figure class="fthumb"><img src="${esc(f.url)}" alt="Foto ${i + 1}">${ib('fotodel', I.x, 'Tirar esta foto', `data-i="${i}"`)}</figure>`).join('')}</div>` : `<div class="panel"><p class="hint">Nenhuma foto ainda. Toque em Escolher fotos (dá para escolher várias de uma vez).</p></div>`}
    ${F.busy ? '<p class="hint">Montando as imagens…</p>' : ''}
    <div class="promo-grid">${F.out.map((x, i) => `<figure class="promo"><img src="${x.url}" alt="Fotos ${i + 1}" loading="lazy"><figcaption>Fotos · ${i + 1} de ${F.out.length}</figcaption>
      <div class="row">${ib('fotodl', I.download, 'Baixar', `data-i="${i}"`)}${ib('fotoshare', I.share, 'Compartilhar', `data-i="${i}"`)}</div></figure>`).join('')}</div>`;
}
async function genFotos() {
  const F = A.fotos; const t = tplOf(F.tpl); F.busy = true; render();
  F.out.forEach(x => URL.revokeObjectURL(x.url)); const out = [];
  for (let i = 0; i < F.list.length; i += t.n) { const blob = await toJpeg(await renderPhotos(F.list.slice(i, i + t.n), t.id, A.data.settings.theme)); out.push({ blob, url: URL.createObjectURL(blob) }); }
  F.out = out; F.busy = false; render();
}
const fotoName = i => `nauan-awards-${A.data.settings.edition || ''}-fotos-${i + 1}.jpg`;
// Divulgação: um cartão por seção; cada um abre a tela com as imagens daquela seção
const tabDvCards = () => `<div class="hub cards">${PSECS.map(([k, l], i) => card(`data-a="open" data-t="dv_sec" data-sec="${k}"`, I[SEG_IC[k]] || I.share, l, i)).join('')}</div>`;
function tabPromo() {
  const P = A.promo;
  if (promoSec() === 'fotos' && !P.env && !P.pres && P.edit == null) return fotosView();
  if (!P.list) return `<div class="panel"><p class="hint">${P.busy ? 'Gerando as imagens…' : 'Preparando…'}</p></div>`;
  const best = P.counts[0];
  const rec = best && best.n > RECORD.noms ? `<b>${esc(best.film)}</b> passou o recorde: ${best.n} indicações (o anterior era de ${esc(RECORD.film)}, em ${RECORD.year}, com ${RECORD.noms}). A imagem do recorde já está entre as de baixo.`
    : best && best.n === RECORD.noms ? `<b>${esc(best.film)}</b> igualou o recorde de ${esc(RECORD.film)} (${RECORD.year}): ${RECORD.noms} indicações.`
    : `Recorde histórico: ${esc(RECORD.film)} (${RECORD.year}), com ${RECORD.noms} indicações. Se algum filme passar disso, a imagem do recorde aparece aqui sozinha.`;
  const recTxt = isCinema() ? rec + ' ' : ''; // o recorde é do Oscar: só nas premiações de cinema
  if (P.env) return envView();
  if (P.pres) return presEditor();
  if (P.edit != null && P.list[P.edit]) return P.list[P.edit].items[0]?.presenters ? presEditor() : promoEditor(P.list[P.edit]);
  // três seções, uma barra só: o convite e os avisos das fases, os indicados e os resultados
  const sec = promoSec(); const list = P.list.map((x, i) => [x, i]).filter(([x]) => secOf(x) === sec);
  const intro = sec === 'convite' ? 'O convite usa a festa de Configurações. Os avisos das fases usam as datas de cada fase e deixam um espaço vazio embaixo para o adesivo de link do Instagram.'
    : sec === 'indicados' ? `${recTxt}As imagens usam os finalistas publicados (sem eles, a apuração das indicações) e as fotos, títulos e subtítulos da Apresentação → Conteúdo.`
    : list.length ? 'Um cartão por vencedor (edite para pôr a foto de quem apresentou, com o envelope aberto); os vencedores de 4 em 4; os maiores vencedores da noite; e o pódio do bolão em story e em 16:9.' : 'Aparecem aqui quando a votação tiver vencedores.';
  // gerar de novo e baixar todas ficam no cabeçalho, ao lado de Atualizar (só o ícone, com a dica ao passar o mouse)
  // (apresentadores e cartões dos envelopes também: no celular, tudo isso vai para "Mais opções")
  A.hdrx = [sec === 'indicados' ? ib('presedit', I.users, 'Apresentadores') : '', sec === 'resultado' && list.length ? ib('envopen', I.mail || I.download, 'Cartões dos envelopes') : '',
    ib('promoregen', I.sparkles, P.busy ? 'Gerando…' : 'Gerar as imagens de novo', P.busy ? 'disabled' : ''), ib('promoall', I.download, 'Baixar todas desta seção', P.busy || !list.length ? 'disabled' : '')].join('');
  return `    <div class="ptools"><p class="p">${intro}</p></div>
    <div class="promo-grid">${list.map(([x, i]) => `<figure class="promo ${x.wide ? 'wide' : ''}"><div class="pimg"><img src="${x.url}" alt="${esc(x.label)}" loading="lazy">
      <div class="pov">${x.items?.length ? ib('promoedit', I.pencil, 'Editar', `data-i="${i}"`, 'pov-b') : ''}${x.phase ? ib('promoicon', I.swap, 'Trocar o ícone', `data-p="${x.phase}"`, 'pov-b') : ''}${ib('promoshare', I.share, 'Compartilhar', `data-i="${i}"`, 'pov-b')}${ib('promodl', I.download, 'Baixar', `data-i="${i}"`, 'pov-b')}</div>${ib('promomore', I.more, 'Opções desta imagem', `data-i="${i}"`, 'pov-m')}</div><figcaption>${esc(x.label)}</figcaption></figure>`).join('')}</div>
    ${sec === 'indicados' && P.counts.length ? `<div class="panel"><div class="panel-h"><h3>Indicações por ${esc(obra())}</h3></div>${table([esc(Obra()), 'Indicações', 'Categorias'], P.counts.map(e => `<tr><td>${esc(e.film)}</td><td>${e.n}</td><td>${esc(e.cats.join(' · '))}</td></tr>`))}</div>` : ''}`;
}

// ---------- editor da divulgação ----------
// Para cada foto da imagem: arrastar para reposicionar dentro do anel, zoom, trocar a foto (só nas imagens de
// divulgação) e editar o título e o subtítulo (estes valem também para a apresentação ao vivo).
const FRAME = { round: [124, 124], capsule: [100, 172], result: [120, 152] }; // a foto do vencedor: largura toda × altura da faixa (1080 × 1370)
const peKey = it => it.k + '|' + it.v;
function peDraft(it) {
  const D = A.promo.draft; const key = peKey(it);
  if (!D.has(key) && it.field === 'result') { const r = itemOf(A.cer.rows, it.k, it.v).row?.result || {}; D.set(key, { x: r.x ?? .5, y: r.y ?? .3, z: r.z ?? 1, photo: r.photo || '', cut: !!r.cut, url: it.photo || '', dirty: false }); }
  if (!D.has(key) && it.field === 'bolao') { const r = A.cer.rows.get(it.k + '|' + it.v)?.promo || {}; D.set(key, { x: r.x ?? .5, y: r.y ?? ROUND_Y, z: r.z ?? 1, photo: r.photo || '', url: it.photo || '', dirty: false }); }
  if (!D.has(key)) { const c = itemOf(A.cer.rows, it.k, it.v); D.set(key, { x: c.promo?.x ?? .5, y: c.promo?.y ?? (it.shape === 'round' ? ROUND_Y : .5), z: c.promo?.z ?? 1, photo: c.promo?.photo || '', url: it.photo || '', title: c.title, subtitle: c.subtitle, dirty: false }); }
  return D.get(key);
}
function promoEditor(x) {
  // cada item: [foto + zoom] [categoria, título, subtítulo] — todos os cartões com as mesmas colunas
  const items = x.items.map((it, j) => {
    const d = peDraft(it); const [fw, fh] = FRAME[it.shape] || [];
    // a foto do filme, sempre; ao passar o mouse aparecem trocar e centralizar (e voltar à original, se foi trocada aqui)
    const acts = `<div class="pe-acts"><button class="pe-act" data-a="pephoto" data-j="${j}" aria-label="Trocar foto" title="Trocar foto">${I.upload}</button><button class="pe-act" data-a="pereset" data-j="${j}" aria-label="Centralizar" title="Centralizar">${I.focus}</button>${d.photo ? `<button class="pe-act" data-a="pephotodel" data-j="${j}" aria-label="Voltar à foto original" title="Voltar à foto original">${I.undo}</button>` : ''}</div>`;
    const photo = it.shape ? `<div class="pe-photo"><div class="pe-fwrap"><div class="pe-frame ${it.shape}" style="width:${fw}px;height:${fh}px" data-pe="${j}">${d.url ? `<img src="${esc(d.url)}" alt="" draggable="false">` : ''}</div>${acts}</div>
      <div class="pe-zoom"><button class="btn icon" data-a="pezoom" data-j="${j}" data-dz="-0.1" aria-label="Diminuir o zoom">${I.minus}</button><output data-pezv="${j}">${Math.round(d.z * 100)}%</output><button class="btn icon" data-a="pezoom" data-j="${j}" data-dz="0.1" aria-label="Aumentar o zoom">${I.plus}</button></div></div>` : '';
    const sub = it.shape === 'capsule' ? '' : `<label class="pe-l">Subtítulo<textarea class="f sub2" data-pf="subtitle" data-j="${j}" rows="2">${esc(d.subtitle || '')}</textarea></label>`;
    if (it.field === 'bolao') return `<div class="pe-item">${photo}<div class="pe-fields"><span class="pe-cat">${esc(it.cat)}</span>
      <p class="hint">A fotinho de quem ficou no pódio do bolão. Aparece aqui e no pódio da apresentação ao vivo.</p></div></div>`;
    if (it.field === 'result') return `<div class="pe-item">${photo}<div class="pe-fields"><span class="pe-cat">${esc(it.cat)}</span>
      <p class="hint">Foto de quem apresentou a categoria, com o envelope aberto. Ela vai de uma borda à outra da imagem, com uma linha dourada em cima e embaixo. Um PNG sem fundo (recortado) fica solto sobre o fundo colorido.</p></div></div>`;
    return `<div class="pe-item ${it.shape ? '' : 'text'}">${photo}<div class="pe-fields"><span class="pe-cat">${esc(it.cat)}</span>
      <label class="pe-l">Título<input class="f" data-pf="title" data-j="${j}" value="${esc(d.title || '')}"></label>${sub}</div></div>`;
  }).join('');
  // à esquerda (fixa ao rolar): o nome da imagem, os botões, a imagem e como usar; ao lado, os itens
  return `<div class="pe-wrap"><aside class="pe-side">
      <h3 class="pe-h">${esc(x.label)}</h3>
      <figure class="promo pe-prev"><img src="${x.url}" alt="${esc(x.label)}"></figure>
      <p class="hint">Arraste a foto para reposicionar e passe o mouse sobre ela para trocar ou centralizar. Título e subtítulo também mudam na apresentação ao vivo.</p>
    </aside><div class="pe-list">${items}</div></div>`;
}
// ---------- cartões dos envelopes (impressão) ----------
// Prévia das folhas A4 numa moldura e "Imprimir" (ou salvar em PDF pela janela de impressão do navegador).
function envView() {
  const cards = A.promo.envCards || [];
  const bad = cards.filter(c => c.missing || c.tie); // empate não é erro: o cartão leva os nomes de todos os vencedores
  return `<div class="pe-wrap"><aside class="pe-side">
      <h3 class="pe-h">Cartões dos envelopes</h3>
      ${bad.length ? `<p class="p env-warn">${bad.map(c => `<b>${esc(c.cat)}</b>: ${c.missing ? 'sem vencedor' : `empate: o cartão leva ${c.ties.length === 2 ? 'os dois nomes' : `os ${c.ties.length} nomes`} (para escolher um vencedor, use Desempatar em Resultados → Apuração)`}`).join('<br>')}</p>` : ''}
      <p class="hint">Um cartão por categoria, com o vencedor da votação e o título e subtítulo da Apresentação → Conteúdo. Cada cartão tem 14,1 × 9,7 cm (a proporção do envelope de 16 × 11 cm, com folga para entrar e sair fácil); cabem 4 por folha A4.</p>
      <p class="hint">Na impressão: papel A4, orientação paisagem, escala 100% (ou "tamanho real"), sem margens extras. Corte pelas marcas cinza das bordas, ligando as de lados opostos com uma régua. Para salvar em PDF, escolha "Salvar como PDF" como impressora.</p>
    </aside><div class="env-prev"><iframe class="env-frame" title="Prévia dos cartões"></iframe></div></div>`;
}
async function bindEnvView() {
  const fr = el.querySelector('.env-frame'); if (!fr) return;
  const { envelopeHtml, fitEnvelope } = await import('./envelope.js');
  const doc = fr.contentDocument; doc.open(); doc.write(envelopeHtml(A.promo.envCards)); doc.close();
  try { await doc.fonts.ready; } catch {}
  await new Promise(r => setTimeout(r, 150)); fitEnvelope(doc);
  // a prévia encolhe as folhas para caber na largura da moldura
  const sheetPx = 297 * 96 / 25.4 + 48; const z = Math.min(1, (fr.clientWidth - 8) / sheetPx);
  doc.body.style.setProperty('--z', z);
  fr.style.height = Math.ceil((doc.body.scrollHeight) * z + 8) + 'px';
}

// ---------- apresentadores (editor) ----------
// Por categoria, até 2 pessoas: foto redonda (arrastar para enquadrar, − e + para o zoom, trocar ao passar o mouse)
// e o nome. "Escolher" traz alguém já cadastrado em outra categoria, com a mesma foto.
const PR = 104;
function presDraft() {
  const P = A.promo;
  if (!P.pres) {
    P.pres = new Map(CEREMONY_ORDER.map(k => {
      const ps = itemOf(A.cer.rows, k, CAT_KEY).presenters;
      return [k, [0, 1].map(i => ({ name: ps[i]?.name || '', photo: ps[i]?.photo || '', url: '', x: ps[i]?.x ?? .5, y: ps[i]?.y ?? ROUND_Y, z: ps[i]?.z ?? 1, dirty: false }))];
    }));
    P.presDirty = false;
  }
  return P.pres;
}
function knownPeople() {
  const m = new Map();
  for (const slots of presDraft().values()) for (const p of slots) if (p.name.trim() && !m.has(norm(p.name))) m.set(norm(p.name), p);
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}
function presEditor() {
  const D = presDraft(); const prev = A.promo.list?.find(x => x.id.startsWith('apresentadores'));
  const slot = (k, i) => {
    const p = D.get(k)[i]; const id = `${k}|${i}`;
    const acts = `<div class="pe-acts"><button class="pe-act" data-a="prphoto" data-id="${id}" aria-label="${p.photo ? 'Trocar foto' : 'Enviar foto'}" title="${p.photo ? 'Trocar foto' : 'Enviar foto'}">${I.upload}</button>${p.photo ? `<button class="pe-act" data-a="prcenter" data-id="${id}" aria-label="Centralizar" title="Centralizar">${I.focus}</button>` : ''}${p.name || p.photo ? `<button class="pe-act" data-a="prclear" data-id="${id}" aria-label="Tirar esta pessoa" title="Tirar esta pessoa">${I.x}</button>` : ''}</div>`;
    return `<div class="pr-slot"><div class="pe-fwrap"><div class="pe-frame round" style="width:${PR}px;height:${PR}px" data-pr="${id}">${p.photo ? `<img data-media-pr="${esc(p.photo)}" alt="" draggable="false">` : `<i>${I.users}</i>`}</div>${acts}</div>
      <div class="pe-zoom"><button class="btn icon ${p.photo ? '' : 'off'}" data-a="przoom" data-id="${id}" data-dz="-0.1" aria-label="Diminuir o zoom">${I.minus}</button><output data-przv="${id}">${Math.round(p.z * 100)}%</output><button class="btn icon ${p.photo ? '' : 'off'}" data-a="przoom" data-id="${id}" data-dz="0.1" aria-label="Aumentar o zoom">${I.plus}</button></div>
      <input class="f" data-prn="${id}" value="${esc(p.name)}" placeholder="Nome" aria-label="Nome do apresentador ${i + 1} de ${esc(CATS[k].n)}">
      <button class="btn tiny" data-a="prpick" data-id="${id}"><span class="bl">Escolher</span>${I.users}</button></div>`;
  };
  const cards = CEREMONY_ORDER.map(k => `<div class="pe-item pr-item"><span class="pe-cat">${esc(CATS[k].n)}</span><div class="pr-slots">${slot(k, 0)}${slot(k, 1)}</div></div>`).join('');
  return `<div class="pe-wrap"><aside class="pe-side">
      <h3 class="pe-h">Apresentadores</h3>
      ${prev ? `<figure class="promo pe-prev"><img src="${prev.url}" alt="Apresentadores"></figure>` : ''}
      <p class="hint">Até 2 pessoas por categoria. Quem apresenta mais de uma categoria: use "Escolher" e a pessoa vem com a mesma foto. Quem apresenta junto aparece junto na imagem.</p>
    </aside><div class="pe-list">${cards}</div></div>`;
}
function prLayout(fr) {
  const [k, i] = fr.dataset.pr.split('|'); const p = presDraft().get(k)?.[+i]; const img = fr.querySelector('img'); if (!p || !img?.naturalWidth) return;
  const f = fitRect(img.naturalWidth, img.naturalHeight, PR, PR, p, ROUND_Y);
  Object.assign(img.style, { width: f.w + 'px', height: f.h + 'px', left: f.left + 'px', top: f.top + 'px' });
}
function bindPresEditor() {
  el.querySelectorAll('[data-media-pr]').forEach(async img => { const u = await mediaUrl(img.dataset.mediaPr); if (u) { img.addEventListener('load', () => prLayout(img.parentElement), { once: true }); img.src = u; } });
  el.querySelectorAll('[data-pr]').forEach(fr => fr.addEventListener('pointerdown', e => {
    const img = fr.querySelector('img'); if (!img?.naturalWidth || e.target.closest('.pe-act')) return;
    const [k, i] = fr.dataset.pr.split('|'); const p = presDraft().get(k)[+i];
    const sx = e.clientX, sy = e.clientY, x0 = p.x, y0 = p.y; const w = img.offsetWidth, h = img.offsetHeight;
    fr.setPointerCapture(e.pointerId); fr.classList.add('drag'); e.preventDefault();
    const move = ev => { if (w > PR) p.x = Math.max(0, Math.min(1, x0 - (ev.clientX - sx) / (w - PR))); if (h > PR) p.y = Math.max(0, Math.min(1, y0 - (ev.clientY - sy) / (h - PR))); p.dirty = A.promo.presDirty = true; prLayout(fr); };
    const up = () => { fr.classList.remove('drag'); fr.removeEventListener('pointermove', move); fr.removeEventListener('pointerup', up); fr.removeEventListener('pointercancel', up); };
    fr.addEventListener('pointermove', move); fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up);
  }));
  el.querySelectorAll('[data-prn]').forEach(inp => inp.addEventListener('input', () => { const [k, i] = inp.dataset.prn.split('|'); const p = presDraft().get(k)[+i]; p.name = inp.value; p.dirty = A.promo.presDirty = true; }));
}
async function presSave() {
  let n = 0;
  for (const [k, slots] of presDraft()) {
    if (!slots.some(p => p.dirty)) continue;
    const list = slots.filter(p => p.name.trim()).map(p => ({ name: p.name.trim(), photo: p.photo || null, x: +(+p.x).toFixed(3), y: +(+p.y).toFixed(3), z: +(+p.z).toFixed(2) }));
    await saveCer(k, CAT_KEY, { presenters: list }); slots.forEach(p => { p.dirty = false; }); n++;
  }
  A.promo.presDirty = false;
  await genPromo(true); render(); toast(n ? 'Apresentadores salvos.' : 'Nada mudou.');
}

// coloca a foto na moldura com a mesma conta das imagens
function peLayout(fr) {
  const x = A.promo.list[A.promo.edit]; const it = x?.items[+fr.dataset.pe]; const img = fr.querySelector('img'); if (!it || !img || !img.naturalWidth) return;
  const d = peDraft(it); const [bw, bh] = FRAME[it.shape];
  const f = fitRect(img.naturalWidth, img.naturalHeight, bw, bh, d, it.shape === 'round' ? ROUND_Y : .5);
  Object.assign(img.style, { width: f.w + 'px', height: f.h + 'px', left: f.left + 'px', top: f.top + 'px' });
}
function bindPromoEditor() {
  el.querySelectorAll('.pe-frame').forEach(fr => {
    const img = fr.querySelector('img'); if (!img) return;
    if (img.complete) peLayout(fr); else img.addEventListener('load', () => peLayout(fr), { once: true });
    fr.addEventListener('pointerdown', e => {
      const it = A.promo.list[A.promo.edit].items[+fr.dataset.pe]; const d = peDraft(it); const [bw, bh] = FRAME[it.shape];
      const sx = e.clientX, sy = e.clientY, x0 = d.x, y0 = d.y; const w = img.offsetWidth, h = img.offsetHeight;
      fr.setPointerCapture(e.pointerId); fr.classList.add('drag'); e.preventDefault();
      const move = ev => {
        if (w > bw) d.x = Math.max(0, Math.min(1, x0 - (ev.clientX - sx) / (w - bw)));
        if (h > bh) d.y = Math.max(0, Math.min(1, y0 - (ev.clientY - sy) / (h - bh)));
        d.dirty = true; peLayout(fr);
      };
      const up = () => { fr.classList.remove('drag'); fr.removeEventListener('pointermove', move); fr.removeEventListener('pointerup', up); fr.removeEventListener('pointercancel', up); };
      fr.addEventListener('pointermove', move); fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up);
    });
  });
  el.querySelectorAll('[data-pf]').forEach(i => i.addEventListener('input', () => {
    const d = peDraft(A.promo.list[A.promo.edit].items[+i.dataset.j]); d[i.dataset.pf] = i.value; d.dirty = true;
  }));
}
async function promoSave() {
  const x = A.promo.list[A.promo.edit]; let n = 0;
  for (const it of x.items) {
    const d = peDraft(it); if (!d.dirty) continue;
    if (it.field === 'bolao') { await saveCer(it.k, it.v, { promo: d.photo ? { photo: d.photo, x: +d.x.toFixed(3), y: +d.y.toFixed(3), z: +(+d.z).toFixed(2) } : null }); d.dirty = false; n++; continue; }
    if (it.field === 'result') { await saveCer(it.k, it.v, { result: d.photo ? { photo: d.photo, cut: !!d.cut, x: +d.x.toFixed(3), y: +d.y.toFixed(3), z: +(+d.z).toFixed(2) } : null }); d.dirty = false; n++; continue; }
    const c = itemOf(A.cer.rows, it.k, it.v); const patch = { promo: { photo: d.photo || null, x: +d.x.toFixed(3), y: +d.y.toFixed(3), z: +(+d.z).toFixed(2) } };
    if ((d.title || '').trim() !== c.title) patch.title = (d.title || '').trim() || null;
    if (it.shape !== 'capsule' && (d.subtitle || '').trim() !== c.subtitle) patch.subtitle = (d.subtitle || '').trim() || null;
    await saveCer(it.k, it.v, patch); d.dirty = false; n++;
  }
  const id = x.id; A.promo.draft.clear();
  await genPromo(true); A.promo.draft.clear();
  const i = A.promo.list.findIndex(y => y.id === id); A.promo.edit = i >= 0 ? i : null; render();
  toast(n ? 'Imagem atualizada.' : 'Nada mudou.');
}

// ---------- cópias de segurança ----------
async function loadBackups() {
  const { data, error } = await sb.from('backups').select('id,created_at,reason,counts').order('id');
  A.safe.missing = !!error; A.safe.list = error ? [] : (data || []).slice().reverse();
  if (A.tab === 'seguranca') render();
}
const backupFile = (d, name) => { const blob = new Blob([JSON.stringify(d)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
function tabSafe() {
  const S = A.safe;
  if (A.source) return '<div class="panel"><p class="hint">Com uma planilha importada não há cópias: volte ao banco.</p></div>';
  if (S.missing) return `<div class="panel note"><div class="panel-h"><h3>Falta preparar o banco</h3></div><p class="p">Rode <b>supabase/03_seguranca.sql</b> no SQL Editor do Supabase para ligar as cópias de segurança e a proteção contra apagar.</p></div>`;
  A.hdrx = hb('bkfile', 'Restaurar de um arquivo', I.upload) + hb('bknew', 'Fazer uma cópia agora', I.check, `accent ${S.busy ? 'off' : ''}`);
  if (!S.list) return '<div class="panel"><p class="hint">Carregando…</p></div>';
  const rows = S.list.map(b => `<tr><td>${esc(fmtDateTime(b.created_at))}</td><td>${esc(b.reason)}</td><td>${b.counts?.voters ?? '—'}</td><td>${b.counts?.votes ?? '—'}</td><td>${b.counts?.finalists ?? '—'}</td>
    <td><div class="row"><button class="btn tiny" data-a="bkdl" data-id="${b.id}"><span class="bl">Baixar</span>${I.download}</button><button class="btn tiny" data-a="bkrestore" data-id="${b.id}" data-when="${esc(fmtDateTime(b.created_at))}"><span class="bl">Restaurar</span>${I.refresh}</button></div></td></tr>`);
  return `<div class="panel"><p class="p">O painel guarda uma cópia de tudo (votantes, cadastros, votos, finalistas, configurações e apresentação) uma vez por dia, quando é aberto, e antes de cada ação arriscada. Ficam as 60 mais recentes.</p>
    <p class="hint">Votos e cadastros nunca são apagados pelo site: só invalidados, e isso dá para desfazer em Votantes e em Resultados → Votos. Restaurar troca os dados de agora pelos da cópia, mas antes guarda o estado atual, então dá para voltar atrás.</p>
    </div>
    <div class="panel">${S.list.length ? table(['Quando', 'Motivo', 'Votantes', 'Votos', 'Finalistas', ''], rows) : '<p class="hint">Nenhuma cópia ainda.</p>'}</div>`;
}
// Como usar: o tutorial (web/js/tutorial.js), uma seção por painel
// Como usar: como a Ajuda dos outros apps, cartões em seções; cada um abre a tela do tópico
const helpTopic = () => HELP.find(x => x.id === A.helpT) || HELP[0];
function tabHelp() {
  let n = 0;
  return HELP_SECS.map(([t, ids]) => `<section class="hub-sec"><h3 class="hub-h">${esc(t)}</h3><div class="hub cards">${ids.map(id => { const h = HELP.find(x => x.id === id);
    return card(`data-a="open" data-t="ajuda_t" data-help="${id}"`, I[h.ic] || I.book, h.t, n++); }).join('')}</div></section>`).join('')
    + `<p class="hint">Atualizado em ${esc(TUTORIAL_UPDATED)}.</p>`;
}
// a tela de um tópico: a introdução, o passo a passo numerado, os recursos e detalhes (duas colunas no computador)
// e as perguntas frequentes, cada uma num bloco em destaque
function tabHelpTopic() {
  const h = helpTopic();
  return `<div class="help-t"><p class="help-intro">${esc(h.intro)}</p>
    ${h.steps?.length ? `<section><h3 class="help-h">Passo a passo</h3><ol class="help-steps">${h.steps.map(([t, x], i) => `<li><span class="help-n">${i + 1}</span><div><b>${esc(t)}</b><p>${esc(x)}</p></div></li>`).join('')}</ol></section>` : ''}
    ${h.feats?.length ? `<section><h3 class="help-h">Recursos e detalhes</h3><div class="help-feats">${h.feats.map(([ic, t, x]) => `<div class="help-f"><span class="help-ic">${I[ic] || I.info}</span><div><b>${esc(t)}</b><p>${esc(x)}</p></div></div>`).join('')}</div></section>` : ''}
    ${h.faq?.length ? `<section><h3 class="help-h">Perguntas frequentes</h3><div class="help-faq">${h.faq.map(([q, a]) => `<div class="help-q"><b>${esc(q)}</b><p>${esc(a)}</p></div>`).join('')}</div></section>` : ''}</div>`;
}
// restaurar: duas confirmações (não dá para fazer sem querer)
function confirmRestore(b, label, run) {
  openPop({ anchor: b, title: 'Restaurar ' + label + '?', text: 'Os dados de agora (votos, cadastros, finalistas, configurações e apresentação) serão trocados pelos da cópia. O estado atual vira uma cópia antes, para dar para voltar.',
    actions: [{ label: 'Continuar', icon: I.next, cls: 'accent', next: { title: 'Tem certeza?', text: 'Última confirmação: restaurar ' + label + ' agora.',
      actions: [{ label: 'Restaurar agora', icon: I.refresh, cls: 'accent', run: async () => { try { await run(); await refresh(); await loadBackups(); toast('Cópia restaurada.'); } catch (err) { toast(err.message || 'Não foi possível restaurar.'); } } }, { label: 'Cancelar', icon: I.x }] } },
      { label: 'Cancelar', icon: I.x }] });
}

// Planilhas: exportar os dados e as fontes da apuração (o banco e as planilhas de votos importadas). Como no banco de
// sugestões: cada fonte numa linha com a chave; as ligadas entram juntas; dá para pôr quantas planilhas quiser.
function tabPlanilhas() {
  const busy = A.planBusy;
  A.hdrx = hb('xlsx', 'Baixar planilha', I.download) + hb('planadd', busy ? 'Lendo a planilha…' : 'Importar planilha', I.upload, `accent ${busy || A.planPend ? 'off' : ''}`);
  const { usaBanco, list } = planilhasOf(A.data?.settings?.award); const c = A.data?.srcCount || { votes: 0, regs: 0 };
  const dt = em => (em ? esc(em.split('-').reverse().join('/')) : '');
  const n = (x, um, muitos) => `${x || 0} ${(x || 0) === 1 ? um : muitos}`;
  const row = (i, name, info, on, del) => `<div class="bk-row ${on ? '' : 'off'}"><span class="bk-ic">${i < 0 ? I.lock : I.grid}</span>
    <div class="bk-txt"><b>${esc(name)}</b><span>${info}</span></div>
    ${switchHtml(on, `data-a="plantog" data-i="${i}" aria-label="${on ? 'Desligar' : 'Ligar'} ${esc(name)}"`, on ? 'Em uso' : 'Desligado')}
    ${del ? ib('plandel', I.trash, 'Remover esta planilha', `data-i="${i}"`) : ''}</div>`;
  const pend = A.planPend ? `<div class="bk-row pend"><span class="bk-ic">${I.info}</span><div class="bk-txt"><b>${esc(A.planPend.file.name)}</b><span>Falta confirmar · ${esc(A.planPend.parts)}</span></div>
    ${hb('planconf', 'Confirmar', I.check, 'accent')}${ib('plandesc', I.trash, 'Descartar')}</div>` : '';
  const rows = [row(-1, 'Banco de dados', `${n(c.votes, 'voto', 'votos')} · ${n(c.regs, 'cadastro', 'cadastros')} · os votos do site`, usaBanco, false),
    ...list.map((x, i) => row(i, x.fonte || 'Planilha', `${n(x.votos, 'voto', 'votos')} · ${n(x.cadastros, 'cadastro', 'cadastros')}${x.finalistas ? ' · com finalistas' : ''}${x.em ? ' · enviada em ' + dt(x.em) : ''}`, x.on !== false, true))].join('');
  return `<div class="panel"><div class="panel-h"><h3>Fontes da apuração</h3></div>
    <p class="p">Os votos que entram na apuração, na Visão geral, nos finalistas e na apresentação ao vivo. Importe planilhas no formato da exportação (votos de outro lugar, de uma votação no papel…) e ligue as que quiser: as ligadas entram junto com o banco. A mesma pessoa (pelo e-mail) conta uma vez só em cada fase, com os votos da primeira fonte da lista que os tem.</p>
    <div class="bk-list">${pend}${rows}</div></div>
    <div class="panel"><div class="panel-h"><h3>Exportar</h3></div><p class="p">Baixar planilha traz os votantes, todos os votos das 3 fases (com data e hora e situação), os resultados e o placar do bolão, de todas as fontes ligadas.</p></div>`;
}
// lê a planilha de votos e a deixa pendente na lista, com o botão de confirmar (como no banco de sugestões)
function pickPlanilha() {
  const f = Object.assign(document.createElement('input'), { type: 'file', accept: '.xlsx,.xls,.ods,.csv' });
  f.onchange = async () => {
    const file = f.files?.[0]; if (!file) return;
    A.planBusy = true; render();
    try {
      const x = await readSheet(file);
      if (!x.votes.length) { toast('Nenhum voto encontrado nesta planilha.'); return; }
      const d = x.data; const phs = Object.entries(PH).filter(([ph]) => d.votes.some(v => v.phase === ph)).map(([, l]) => l);
      const parts = `${d.votes.length} votos · ${d.regs.length} cadastros · ${phs.join(', ')}${x.skipped ? ` · ${x.skipped} linhas ignoradas` : ''}`;
      A.planPend = { file, data: d, parts, text: `${parts}. Ela entra na apuração junto com as outras fontes ligadas; nada muda no banco.` };
      toast('Planilha lida. Confirme para adicionar.', I.info);
    } catch (e) { toast('Não foi possível ler a planilha: ' + (e.message || 'formato desconhecido.')); }
    finally { A.planBusy = false; render(); }
  };
  f.click();
}
// grava uma parte da premiação (settings.award) sem mexer no resto, e refaz a apuração
// Vídeos enviados inteiros (antes desta versão, ou com "Guardar o vídeo inteiro" ligado) viram só o trecho escolhido:
// o trecho sobe, as telas passam a usá-lo e o vídeo inteiro é apagado do banco. Roda sozinho ao abrir o painel, um
// vídeo por vez, só com internet e com a opção desligada. Vídeo que não dá para cortar (WebM, por exemplo) fica como está.
let shrinking = false;
async function shrinkStoredVideos() {
  if (shrinking || AWARD.videoInteiro || A.source || !sb || (sb.offline?.down?.())) return;
  shrinking = true;
  try {
    // 1. vídeos da apresentação (indicados, abertura e vencedor da categoria)
    const uses = new Map(); // ref -> [{ key, f }]
    for (const [key, r] of A.cer.rows) for (const [f, vi] of Object.entries(r.video_info || {})) {
      if (!r[f] || !vi || vi.clip || vi.noclip || !(vi.end > vi.start)) continue;
      if (!uses.has(r[f])) uses.set(r[f], []); uses.get(r[f]).push({ key, f });
    }
    // 2. vídeos da premiação (performances e outras telas), com o trecho em ".trecho"
    const aw = A.data.settings.award || {}; const awUses = [];
    const walk = (o, path) => { if (!o || typeof o !== 'object') return; for (const [k2, val] of Object.entries(o)) {
      const p2 = path ? path + '.' + k2 : k2;
      if (k2 === 'video' && typeof val === 'string' && val && o.trecho && !o.trecho.clip && !o.trecho.noclip && o.trecho.end > o.trecho.start) awUses.push({ obj: o, top: p2.split('.')[0] });
      else if (val && typeof val === 'object') walk(val, p2); } };
    walk(aw, '');
    if (!uses.size && !awUses.length) return;
    let done = 0, saved = 0;
    const cutOne = async (ref, s0, e0) => {
      const src = await mediaBlob(ref).catch(() => null);
      if (!src) return 'skip'; // sem conexão agora: tenta de novo na próxima vez
      const c = await clipVideo(src, s0, e0).catch(() => null);
      if (!c || c.size >= src.size * 0.9) return null; // não deu para cortar, ou quase não economiza
      saved += src.size - c.size;
      return { ref: await putMedia(c.blob, 'mp4'), shift: s0 - c.start };
    };
    for (const [ref, list] of uses) {
      const vis = list.map(u => A.cer.rows.get(u.key).video_info[u.f]);
      const r = await cutOne(ref, Math.min(...vis.map(x => x.start || 0)), Math.max(...vis.map(x => x.end)));
      if (r === 'skip') continue;
      for (const u of list) {
        const row = A.cer.rows.get(u.key); const vi = row.video_info[u.f];
        const nv = r ? { ...vi, start: Math.max(0, (vi.start || 0) - r.shift), end: vi.end - r.shift, clip: true } : { ...vi, noclip: true };
        await saveCer(row.category, row.value, { ...(r ? { [u.f]: r.ref } : {}), video_info: { ...row.video_info, [u.f]: nv } });
      }
      if (r && ![...A.cer.rows.values()].some(x => FILM_MEDIA.concat(['video_win']).some(f => x[f] === ref))) await delMedia(ref);
      if (r) done++;
    }
    if (awUses.length) {
      const next = JSON.parse(JSON.stringify(aw)); // trabalha numa cópia e salva só as partes que mudaram
      const tops = new Set();
      const list2 = []; const walk2 = o => { if (!o || typeof o !== 'object') return; for (const [k2, val] of Object.entries(o)) { if (k2 === 'video' && typeof val === 'string' && val && o.trecho && !o.trecho.clip && !o.trecho.noclip && o.trecho.end > o.trecho.start) list2.push(o); else if (val && typeof val === 'object') walk2(val); } };
      for (const [k2, val] of Object.entries(next)) { const before = list2.length; walk2(val); if (list2.length > before) tops.add(k2); }
      const old = [];
      for (const o of list2) {
        const r = await cutOne(o.video, o.trecho.start || 0, o.trecho.end);
        if (r === 'skip') continue;
        if (r) { old.push(o.video); o.video = r.ref; o.trecho = { start: Math.max(0, (o.trecho.start || 0) - r.shift), end: o.trecho.end - r.shift, clip: true }; done++; }
        else o.trecho = { ...o.trecho, noclip: true };
      }
      await saveAwardPart(Object.fromEntries([...tops].map(t => [t, next[t]])));
      for (const ref of old) await delMedia(ref);
    }
    if (done) toast(`${done === 1 ? '1 vídeo passou' : done + ' vídeos passaram'} a guardar só o trecho: ${(saved / 1048576).toFixed(0)} MB a menos no banco.`);
    render();
  } finally { shrinking = false; }
}
async function saveAwardPart(patch) {
  const award = { ...(A.data.settings.award || {}), ...patch };
  const { error } = await sb.from('settings').update({ award, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) throw new Error(/award/.test(error.message) ? 'Falta preparar o banco: rode supabase/04_premiacao.sql.' : error.message);
  if (A.aw) Object.assign(A.aw, patch);
  await refresh();
}
// O banco de filmes e pessoas: as sugestões do site (títulos nos três idiomas, atores, direção e a pré-lista)
function bancoPanel() {
  const b = BANCO; const busy = A.bancoBusy; const { padrao, list } = bancosOf(A.data?.settings?.award);
  A.hdrx = hb('bancomodelo', 'Baixar modelo', I.download) + hb('banco', busy ? 'Lendo a planilha…' : 'Adicionar planilha', I.plus, `accent ${busy || A.bancoPend ? 'off' : ''}`);
  const cine = isCinema(); const pes = cine ? 'atuações' : 'nomes';
  const st = `Em uso agora: ${b.filmes} ${esc(obras())}, ${b.pessoas} ${pes}${cine && b.pre ? ` e ${b.pre} na pré-lista de Filme Internacional` : ''}.`;
  const dt = em => (em ? esc(em.split('-').reverse().join('/')) : '');
  // cada banco numa linha: o nome, o que tem, ligar/desligar e (nos enviados) remover; dá para usar qualquer combinação
  const def = CATALOG_DEFAULT || {};
  const row = (i, name, info, on, del) => `<div class="bk-row ${on ? '' : 'off'}"><span class="bk-ic">${i < 0 ? I.film : I.grid}</span>
    <div class="bk-txt"><b>${esc(name)}</b><span>${info}</span></div>
    ${switchHtml(on, `data-a="bancotog" data-i="${i}" aria-label="${on ? 'Desligar' : 'Ligar'} ${esc(name)}" ${A.source ? 'disabled' : ''}`, on ? 'Em uso' : 'Desligado')}
    ${del ? ib('bancodel', I.trash, 'Remover este arquivo', `data-i="${i}"`) : ''}</div>`;
  const rows = [row(-1, 'Banco padrão do app', `${(def.filmes || []).length} ${esc(obras())} · ${(def.pessoas || []).length} ${pes}${(def.cancoes || []).length ? ` · ${def.cancoes.length} canções` : ''}${(def.obras || []).length ? ` · ${def.obras.length} obras de origem` : ''} · vem com o app`, padrao, false),
    ...list.map((x, i) => row(i, x.fonte || 'Planilha', `${x.filmes || 0} ${esc(obras())} · ${x.pessoas || 0} ${pes}${x.cancoes ? ` · ${x.cancoes} canções` : ''}${x.pre ? ` · ${x.pre} na pré-lista` : ''}${x.obras ? ` · ${x.obras} ${x.obras === 1 ? 'obra de origem' : 'obras de origem'}` : ''}${x.em ? ' · enviada em ' + dt(x.em) : ''}`, x.on !== false, true))].join('');
  return `<div class="panel"><div class="panel-h"><h3>${cine ? 'Banco de filmes e pessoas' : 'Banco de sugestões'}</h3></div>
    <p class="p">${cine ? 'As sugestões que aparecem quando alguém digita: filmes nos três títulos (original, em inglês e no Brasil), atores e atrizes, direção e a pré-lista de Filme Internacional.' : `As sugestões que aparecem quando alguém digita: ${esc(obras())} e nomes.`} É opcional: sem banco, ou quando algo não está nele, a pessoa adiciona como opção nova e o item vai para revisão.</p>
    <div class="bk-list">${pendRow()}${rows}</div>
    <p class="hint">${st} Os ligados entram juntos; um filme que está em mais de um fica com os dados do arquivo mais novo.</p>
    <p class="hint">Aceita .xlsx, .xls, .ods ou .csv. O modelo já vem com as abas e as colunas certas; os detalhes estão em Como usar.</p></div>`;
}
// a planilha lida e ainda não confirmada: fica no alto da lista, com o botão de confirmar (que abre o pop-up)
function pendRow() {
  const x = A.bancoPend; if (!x) return '';
  return `<div class="bk-row pend"><span class="bk-ic">${I.info}</span><div class="bk-txt"><b>${esc(x.file.name)}</b><span>Falta confirmar · ${esc(x.parts)}</span></div>
    ${hb('bancoconf', 'Confirmar', I.check, 'accent')}${ib('bancodesc', I.trash, 'Descartar')}</div>`;
}
// grava os bancos: os arquivos ficam no Storage; a lista (e se o padrão está ligado) em settings.award
async function saveBancos(bancos, bancoPadrao) {
  const award = { ...(A.data.settings.award || {}), bancos, bancoPadrao }; delete award.banco;
  const { error } = await sb.from('settings').update({ award, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) throw new Error(/award/.test(error.message) ? 'Falta preparar o banco: rode supabase/04_premiacao.sql.' : error.message);
  A.data.settings.award = award; if (A.aw) { A.aw.bancos = bancos; A.aw.bancoPadrao = bancoPadrao; delete A.aw.banco; } applyAward(award);
  await loadCatalog(award);
}
function pickBanco(b) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.xlsx,.xls,.ods,.csv,.tsv,text/csv';
  f.onchange = async () => {
    const file = f.files?.[0]; if (!file) return;
    A.bancoBusy = true; render();
    let cat; try { cat = await readCatalogFile(file); } catch { A.bancoBusy = false; render(); return toast('Não deu para ler a planilha.'); }
    A.bancoBusy = false; render();
    // só atuações ou só a pré-lista: completa com o banco em uso
    const cur = catalogRaw();
    if (!cat.filmes.length && cur && (cat.pessoas.length || cat.pre.length || cat.obras.length)) {
      cat.filmes = cur.filmes; if (!cat.pessoas.length) cat.pessoas = cur.pessoas || []; if (!cat.pre.length) cat.pre = cur.pre || [];
      cat.avisos = cat.avisos.filter(x => !/Nenhuma aba de filmes/.test(x));
    }
    if (!cat.filmes.length) return toast(cat.avisos[0] || 'A planilha não tem filmes.');
    const parts = [`${cat.filmes.length} filmes`, `${cat.pessoas.length} atuações`, (cat.cancoes || []).length ? `${cat.cancoes.length} canções` : '', cat.pre.length ? `${cat.pre.length} na pré-lista` : '', cat.obras.length ? `${cat.obras.length} ${cat.obras.length === 1 ? 'obra de origem' : 'obras de origem'}` : ''].filter(Boolean);
    const list = `${parts.slice(0, -1).join(', ')}${parts.length > 1 ? ' e ' : ''}${parts.at(-1)}`;
    A.bancoPend = { file, cat, parts: list, text: `${list}. ${cat.avisos.join(' ')} Ela entra junto com os bancos que estão ligados; os votos não mudam.` };
    render(); toast('Planilha lida. Confirme para adicionar.', I.info);
  };
  f.click();
}
// um modelo vazio, com as abas e as colunas certas
async function bancoModelo() {
  const XLSX = await import('../vendor/xlsx.mjs'); const wb = XLSX.utils.book_new();
  const add = (name, head, ex) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...ex]), name);
  add('Filmes', ['Categoria', 'Título Original', 'Título em Inglês (Internacional)', 'Título em Português (Brasil)', 'País(es) de Origem', 'Distribuidora', 'Estúdio', 'Diretor(es)', 'Roteirista(s)', 'Tipo de Roteiro', 'Formato'],
    [['Oscar 2027', 'La bola negra', 'The Black Ball', 'A Bola Preta', 'Espanha', 'Netflix', 'El Deseo', 'Javier Calvo, Javier Ambrossi', 'Javier Calvo, Javier Ambrossi', 'Adaptado', 'Ficção em Live Action'],
     ['Brasileiro 2026', 'O Agente Secreto', 'The Secret Agent', '', 'Brasil', 'Vitrine Filmes', 'CinemaScópio', 'Kleber Mendonça Filho', 'Kleber Mendonça Filho', 'Original', 'Ficção em Live Action']]);
  add('Atuação', ['Ator / Atriz', 'Gênero', 'Filme (Título Original)'], [['Wagner Moura', 'Ator', 'O Agente Secreto']]);
  add('Pré-Lista Internacional', ['Título (Inglês / Pré-Lista)', 'País (Comitê)', 'Título Original', 'Título em Português (Brasil)'], [['The Black Ball', 'Espanha', 'La bola negra', 'A Bola Preta']]);
  add('Obras de Origem', ['Filme (Título Original)', 'Obra de Origem', 'Tipo da Obra', 'Autor(es) da Obra'],
    [['La bola negra', 'La bola negra', 'Peça', 'Federico García Lorca'], ['The Odyssey', 'Odisseia', 'Poema', 'Homero']]);
  XLSX.writeFile(wb, 'modelo-banco-de-filmes.xlsx');
}

// ---------- Este aparelho: opções do app (não da premiação); valem só neste navegador ----------
function devPanel() {
  const lang = LANGS.find(x => x[0] === LANG)?.[1] || '';
  return `<section class="hub-sec">
    <label class="hubrow swrow"><span class="hub-ic">${I.sparkles}</span><span class="hub-tx"><span class="hub-t">Versão leve${liteRecommended() && !isLite() ? ' · recomendada' : ''}</span><span class="hub-d">Menos efeitos e o fundo parado.</span></span>${switchHtml(isLite(), 'data-a="lite" aria-label="Versão leve"')}</label>
    <button class="hubrow" data-a="langpick"><span class="hub-ic">${I.globe}</span><span class="hub-tx"><span class="hub-t">Idioma</span><span class="hub-d">Categorias e indicados não mudam.</span></span><span class="hub-val" translate="no">${esc(lang)}${I.globe}</span></button></section>`;
}
let lastTab = null; let lastDepth = 0; let lastView = ''; let renderN = 0; let navFromDrawer = false;
function render() {
  const hubG = hubGroup(A.tab); const grp = groupOf(A.tab);
  const pg = pageOf(A.tab);
  // sem legenda embaixo do título: o título e os cartões já dizem o que é a tela (a descrição fica só nos cartões)
  const title = titleOf(A.tab);
  // voltar: no computador, a pílula com o nome da tela anterior, à esquerda do cabeçalho (como no site e nos outros
  // apps); no celular, o círculo só com a seta, ao lado do botão do menu
  const ed = edClose(); const parent = ed ? 'dv_sec' : parentOf(A.tab); const parentName = nameOf(parent); const backAct = ed || 'back';
  // no celular, nas partes de um grupo: a pílula de voltar (como nos outros apps) leva à tela de cartões do grupo
  // celular, nas partes de um grupo: um círculo só com a seta, no cabeçalho, ao lado do botão do menu (volta aos cartões do grupo)
  const backM = !parent ? '' : isMobile() ? `<button class="btn icon mback" data-a="${backAct}" aria-label="Voltar para ${esc(parentName)}" data-tip="Voltar para ${esc(parentName)}">${I.back}</button>`
    : `<div class="hleft"><button class="btn back" data-a="${backAct}" aria-label="Voltar para ${esc(parentName)}">${I.back}<span class="bt">${esc(parentName)}</span></button></div>`;
  // caminho acima do título: o grupo (clicável quando ele tem a tela de cartões)
  // as partes de cada grupo ficam como submenu no menu lateral; assim cada tela tem no máximo uma barra de filtro
  const subtabs = BAR_GROUPS.has(grp[0]) && grp[3].includes(A.tab) ? seg('tab', A.tab, grp[3].map(t => [t, ALL_TABS.find(x => x[0] === t)[1]])) : '';
  A.hdrx = ''; // botões extras do cabeçalho (a tela de agora pode pôr os seus, ao lado de Atualizar)
  const AWS = ['aw_ident', 'aw_cats', 'aw_ordem', 'aw_esp', 'aw_perf', 'aw_som', 'aw_auto'];
  const AW = { aw_ident: 'ident', aw_cats: 'cats', aw_adm: 'adm', aw_ordem: 'ordem', aw_esp: 'esp', aw_perf: 'perf', aw_som: 'som', aw_auto: 'auto' };
  let body = AW[A.tab] ? (setTimeout(() => hydrateAward(el), 0), tabPremiacao(AW[A.tab], A.tab === 'aw_som' ? voicePanel() : '').replace(/<div class="row aw-save">[\s\S]*?<\/button>\s*<button[\s\S]*?<\/button><\/div>/, ''))
    : { geral: tabGeral, apuracao: tabApCards, ap_fase: tabApuracao, votantes: tabVotantes, votos: tabVotosCards, votos_cat: tabVotos, cer_cat: tabCer, config: () => tabCards('config'), cerimonia: () => tabCards('cerimonia'), cer_conteudo: tabCerCards, ...Object.fromEntries([...GROUPS, ...FOOT_GROUPS].map(g => [HUB(g[0]), tabHub])),
      cfg_fases: tabFases, cfg_bancadas: tabBancadas, cfg_quem: tabQuem,
      cfg_edicao: () => tabConfig('edicao'), cfg_festa: () => tabConfig('festa'), cfg_look: () => tabConfig('look'), cfg_app: devPanel, dados_banco: bancoPanel, dados_fotos: tabFotos, dados_planilhas: tabPlanilhas,
      finalistas: tabFinalistas, divulgacao: tabDvCards, dv_sec: tabPromo, seguranca: tabSafe, ajuda: tabHelp, ajuda_t: tabHelpTopic }[A.tab]();
  const curDepth = depthOf(A.tab) + (edClose() ? 1 : 0);
  const grpChanged = lastTab !== null && groupOf(lastTab)?.[0] !== groupOf(A.tab)[0];
  const depthChanged = lastTab !== null && curDepth !== lastDepth;
  const changed = lastTab === null || grpChanged || depthChanged;
  const dir = navFromDrawer ? 'i' : depthChanged ? (curDepth < lastDepth ? 'b' : 'f') : grpChanged ? 'f' : '';
  navFromDrawer = false; lastTab = A.tab; lastDepth = curDepth;
  // trocar de sub-aba, de fase ou de categoria na mesma página: o conteúdo surge suave (sem refazer a página toda)
  const vkey = [A.tab, A.gph, A.phase, A.cer.cat, A.cer.part, A.filterCat, A.filterPhase, A.promo.edit, !!A.promo.pres, A.promo.env, photoShow()].join('|');
  const swap = !changed && vkey !== lastView; lastView = vkey;
  const oldSc = el.querySelector('.body');
  const keep = changed ? 0 : (oldSc?.scrollTop || 0);
  const animNav = changed && dir && dir !== 'i' && isMobile() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ghost = null, ghostTop = 0;
  if (animNav && oldSc) { ghost = oldSc.cloneNode(true); ghostTop = oldSc.scrollTop; }
  el.classList.toggle('no-anim', !changed || dir === 'i');
  el.classList.toggle('dir-b', dir === 'b');
  const item = ([k, l, ic, tabs]) => {
    const warn = (A.alerts || []).filter(x => groupOf(x.tab)?.[0] === k || (k === 'geral')).length; const badge = warn ? `<span class="sbadge" data-tip="Para conferir">${warn}</span>` : '';
    const mine = groupOf(A.tab)?.[0] === k && !hubGroup(A.tab);
    if (tabs.length === 1 || BAR_GROUPS.has(k)) return `<button class="sitem ${mine ? 'cur' : ''}" data-a="tab" data-v="${tabs.includes(A.tab) ? A.tab : tabs[0]}">${ic}<span class="sl">${l}</span>${badge}</button>`;
    // celular: o grupo é uma entrada só, que abre a tela de cartões
    if (isMobile()) return `<button class="sitem ${groupOf(A.tab)?.[0] === k ? 'cur' : ''}" data-a="grp" data-g="${k}">${ic}<span class="sl">${l}</span>${badge}<span class="chev side">${I.next}</span></button>`;
    const here = mine; const exp = here || A.grpOpen === k;
    return `<button class="sitem grp ${here ? 'here' : ''}" data-a="grp" data-g="${k}" data-v="${tabs[0]}" aria-expanded="${exp}">${ic}<span class="sl">${l}</span>${badge}<span class="chev">${I.chevD}</span></button>
      <div class="ssub ${exp ? 'open' : ''}"><div>${tabs.map(t => `<button class="sitem sub ${A.tab === t || pg?.[4] === t ? 'cur' : ''}" data-a="tab" data-v="${t}" ${exp ? '' : 'tabindex="-1"'}>${iconOf(t)}<span class="sl">${SUBL[t]}</span></button>`).join('')}</div></div>`;
  };
  const open = sideOpen();
  const issues = A.data?.issues?.length ? `<div class="panel note"><div class="panel-h"><h3>Dados com problema</h3></div><p class="p">Ficaram de fora da apuração: ${esc(A.data.issues.join('; '))}. Eles continuam no banco. Se foi um erro, restaure uma cópia em Configurações → Cópias de segurança.</p></div>` : '';
  const banner = issues + (A.source ? `<div class="panel note"><div class="panel-h"><h3>Dados da planilha</h3><button class="btn tiny" data-a="unimport"><span class="bl">Voltar ao banco</span>${I.refresh}</button></div>
    <p class="p">Apuração feita com <b>${esc(A.source.name)}</b>: ${A.data.votes.length} votos de ${A.data.regs.length} cadastros${A.source.skipped ? ` (${A.source.skipped} linhas ignoradas por categoria ou fase desconhecida)` : ''}. Invalidar e validar aqui muda só esta conferência; nada vai para o banco.</p></div>` : '');
  // na mesma página, as barras de filtro não são refeitas: a barra fica parada e só o destaque anda até a opção nova
  const segKey = s => { const bs = s.querySelectorAll(':scope>button'); return (bs[0]?.dataset.a || '') + '|' + [...bs].map(b => b.dataset.v).join(','); };
  const oldSegs = changed ? new Map() : new Map([...el.querySelectorAll('.seg')].map(s => [segKey(s), s]));
  // editores com arrastar e campos ligados por código: refeitos inteiros; o resto só troca o que mudou
  if (AWS.includes(A.tab)) A.hdrx = hb('awreset', 'Desfazer mudanças', I.x, '', A.awDirty ? '' : 'disabled') + hb('awsave', 'Salvar', I.check, 'accent', A.awDirty ? '' : 'disabled');
  if (edClose()) A.hdrx = edSave();
  // um painel com o mesmo nome da tela não repete o título
  if (pg) body = body.replace(`<div class="panel-h"><h3>${esc(title)}</h3></div>`, '');
  const editor = A.tab.startsWith('aw_') || (A.tab === 'dv_sec' && (A.promo.env || A.promo.pres || A.promo.edit != null));
  const html = `<div class="shell adm ${open ? 'side-open' : ''}">
    ${bg()}
    <nav class="side ${open ? 'open' : ''}" id="side" aria-label="Menu do admin">
      <div class="side-panel" ${open ? '' : 'inert'}><div class="side-inner">
        <div class="side-top"><div class="side-id">${BRAND}<span class="side-sub">${esc(sideSub())}</span></div><button class="side-min" data-a="side" aria-label="Minimizar menu">${I.panelClose}</button></div>
        <div class="side-list" data-scroll-fade>${GROUPS.map(item).join('')}<a class="sitem" href="cerimonia.html">${I.tv}<span class="sl">Apresentação ao vivo</span></a></div>
        <div class="side-foot">${FOOT_GROUPS.map(item).join('')}<button class="sitem" data-a="logout">${I.logout}<span class="sl">Sair</span></button></div>
      </div></div>
    </nav>
    <div class="stage">
      ${bg()}${HBLUR}
      <header class="hdr ${backM ? 'has-back' : ''}">
        <button class="btn icon mmenu" data-a="side" data-side aria-label="Abrir menu" aria-expanded="${open}">${I.panelOpen}</button>${backM}
        <div class="hmid"><div class="hm-a">${BRAND}<div class="prog"><span>${A.source ? 'Planilha importada' : 'Painel do admin'}</span></div></div><div class="hm-b" aria-hidden="true"><h2>${esc(title)}</h2></div></div>
        <div class="hact">${hdrActions()}</div>
      </header>
      <div class="body"><div class="page" data-g="${grp[0]}" data-t="${A.tab}" data-d="${curDepth}" data-e="${edClose()}"><div class="phead"><h1 class="title">${esc(title)}</h1></div>
        <div class="wrap acol ${swap ? 'swap' : ''}" ${editor ? `data-r="${++renderN}"` : ''}>${subtabs}${banner}${body}</div></div></div>
      <button class="scrim" data-a="side" tabindex="-1" aria-label="Fechar menu"></button>
    </div>
  </div>`;
  if (!el.querySelector(':scope>.shell')) setHtml(el, html);
  else patchHtml(el, html, n => n.parentElement?.classList.contains('wrap'));
  el.querySelectorAll('.seg').forEach(s => { const old = oldSegs.get(segKey(s)); if (!old || old === s) return;
    const on = s.querySelector(':scope>button.on')?.dataset.v;
    old.querySelectorAll(':scope>button').forEach(b => { const v = b.dataset.v === on; b.classList.toggle('on', v); b.setAttribute('aria-selected', v); });
    s.replaceWith(old); });
  // tabelas: cada célula leva o nome da coluna (no celular, as linhas viram cartões)
  el.querySelectorAll('.tbl table').forEach(t => { const hs = [...t.querySelectorAll('thead th')].map(h => h.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { td.dataset.l = hs[i] || ''; })); });
  // fotos da apresentação (as enviadas na demonstração ficam no navegador e precisam virar endereço)
  if (A.tab === 'dv_sec' && A.promo.env) bindEnvView();
  else if (A.tab === 'dv_sec' && A.promo.pres) bindPresEditor();
  else if (A.tab === 'dv_sec' && A.promo.edit != null) bindPromoEditor();
  el.querySelectorAll('[data-media-video]').forEach(async e => { const u = await mediaUrl(e.dataset.mediaVideo); if (u) e.src = u; });
  el.querySelectorAll('[data-media]').forEach(async e => { const u = await mediaUrl(e.dataset.media); if (u) { e.style.backgroundImage = `url("${u}")`; e.classList.add('has'); } });
  // caixas de texto crescem com o conteúdo (nada fica escondido); o texto de exemplo também conta
  el.querySelectorAll('textarea.grow:not([data-grown])').forEach(t => { t.dataset.grown = '1'; const fit = () => { t.style.height = 'auto'; const ph = !t.value && t.placeholder; if (ph) t.value = t.placeholder; t.style.height = t.scrollHeight + 2 + 'px'; if (ph) t.value = ''; }; fit(); t.addEventListener('input', fit); });
  const sc = el.querySelector('.body'); if (keep) sc.scrollTop = keep; syncHeader(el, sc);
  if (ghost && sc) {
    ghost.classList.add('navghost', dir === 'b' ? 'pop' : 'push');
    ghost.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    ghost.querySelectorAll('[data-a],[data-cf],[data-aw]').forEach(e => { e.removeAttribute('data-a'); e.removeAttribute('data-cf'); e.removeAttribute('data-aw'); });
    ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true; ghost.style.transform = '';
    ghost.style.setProperty('--from', swipe.from + 'px'); swipe.from = 0;
    sc.parentElement.appendChild(ghost); ghost.scrollTop = ghostTop;
    setTimeout(() => ghost.remove(), 650);
  } else swipe.from = 0;
  if (swap) { const w = el.querySelector('.wrap.acol'); if (w) { w.classList.remove('swap'); void w.offsetWidth; w.classList.add('swap'); } }
  fadeEdges(el.querySelector('.side-list'));
  syncHistory();
}

async function exportXlsx() {
  const XLSX = await import('../vendor/xlsx.mjs'); // a biblioteca fica no próprio site
  const d = A.data; const safe = v => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v); // evita injeção de fórmula
  const email = id => d.voters.find(v => v.id === id)?.email || '';
  const name = (id, ph) => d.regs.find(r => r.voter_id === id && (!ph || r.phase === ph))?.full_name || '';
  const sheet = rows => XLSX.utils.json_to_sheet(rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safe(v)]))));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet(d.regs.map(r => ({ Nome: r.full_name, Email: email(r.voter_id), Fase: PH[r.phase], Cadastro: new Date(r.created_at), 'Último acesso': r.last_access ? new Date(r.last_access) : '', Acessos: r.access_count, 'PINs novos': r.pin_resets || 0, Situação: r.status === 'valid' ? 'válido' : 'inválido' }))), 'Votantes');
  for (const ph of ['ind', 'win', 'bolao'])
    XLSX.utils.book_append_sheet(wb, sheet(d.votes.filter(v => v.phase === ph).map(v => ({ Categoria: CATS[v.category]?.n || v.category, Posição: v.position, Valor: v.value, Votante: name(v.voter_id, ph), Email: email(v.voter_id), 'Criado em': new Date(v.created_at), 'Alterado em': new Date(v.updated_at), Situação: v.status === 'valid' ? 'válido' : 'inválido' }))), PH[ph]);
  XLSX.utils.book_append_sheet(wb, sheet(ORDER.win.map(k => ({ Categoria: CATS[k].n, Indicados: (A.noms[k]?.elected || []).join(' | '), Vencedor: A.wins[k]?.winner || '', Empate: A.wins[k]?.tie ? 'sim' : '' }))), 'Resultados');
  XLSX.utils.book_append_sheet(wb, sheet(bolaoBoard(d, A.wins).map((b, i) => ({ Posição: i + 1, Nome: b.name, Pontos: b.pts, 'Última alteração': new Date(b.last) }))), 'Placar do bolão');
  XLSX.writeFile(wb, `nauan-awards-${d.settings.edition}.xlsx`);
}

// Empate na última vaga das indicações: quem o admin escolheu (fica guardado neste navegador até publicar)
const tieStore = (() => { try { return JSON.parse(localStorage.getItem('na-tiepick') || '{}'); } catch { return {}; } })();
// sem escolha guardada aqui, valem os empatados que já estão entre os finalistas publicados
const tiePicks = k => { const t = A.noms?.[k]?.tie; if (!t) return [];
  const pub = (A.data?.finalists || []).filter(f => f.category === k).map(f => f.value);
  const l = tieStore[k] || t.among.filter(v => pub.some(x => norm(x) === norm(v)));
  return l.filter(v => t.among.includes(v)); };
const tieDone = k => { const t = A.noms?.[k]?.tie; return !t || tiePicks(k).length === t.seats; };
function tieSet(k, l) {
  tieStore[k] = l; try { localStorage.setItem('na-tiepick', JSON.stringify(tieStore)); } catch {}
  A.alerts = alerts(A.data); render();
}
// Pop-up de desempate. Indicações: quem fica com a última vaga (uma escolha por vaga; com mais vagas, o pop-up volta
// até completar). Vitória: todos vencem (o padrão) ou um vencedor escolhido, que vale na cerimônia, nos envelopes,
// na divulgação e no bolão (guardado no banco, só para o admin).
function tiePop(k, ph, anchor) {
  const name = CATS[k]?.n || k;
  if (ph === 'win') {
    const r = A.wins[k]; const among = r?.tie ? r.tied : r?.chosen; if (!among?.length) return;
    const cur = winPick(k);
    return openPop({ anchor, title: `Empate em ${name}`,
      text: `${among.length === 2 ? 'Os dois' : `Os ${among.length}`} terminaram com os mesmos votos. Sem escolha, todos vencem e o envelope leva todos os nomes. Se preferir, escolha quem vence.`,
      options: [{ label: 'Todos vencem', value: '', selected: !cur, icon: I.users }, ...among.map(v => ({ label: v, value: v, selected: norm(cur) === norm(v), icon: I.trophy }))],
      onPick: async v => {
        try { await saveCer(k, TIE_KEY, { title: v || null }); }
        catch (e) { return toast(e.message || 'Não deu para guardar a escolha.', I.info); }
        setWinPicks([...A.cer.rows.values()]); A.wins = winners(A.data, A.noms); render();
        toast(v ? `${v} vence ${name}.` : `Empate mantido: todos vencem ${name}.`);
      } });
  }
  const t = A.noms[k]?.tie; if (!t) return;
  const first = new Map((A.noms[k].first || []).map(x => [norm(x.value), x.votes]));
  const sub = v => { const n = first.get(norm(v)) || 0; return `${n} ${n === 1 ? 'voto' : 'votos'} de 1º lugar`; };
  // um pop-up só, preso ao botão de desempatar: com uma vaga, escolhe 1; com mais, marca quantos couberem e confirma
  anchor ||= el.querySelector(`.tiebtn[data-k="${CSS.escape(k)}"]`);
  const both = t.among.length === 2 ? 'Os dois' : `Os ${t.among.length}`;
  openPop({ anchor, title: `Empate em ${name}`,
    text: t.seats === 1 ? `${both} terminaram com os mesmos votos para a última vaga. Escolha quem entra nos indicados.`
      : `${both} terminaram com os mesmos votos e sobram ${t.seats} vagas. Marque os ${t.seats} que entram nos indicados.`,
    options: t.among.map(v => ({ label: v, value: v, sub: sub(v), icon: I.film, selected: tiePicks(k).includes(v) })),
    ...(t.seats === 1 ? { onPick: v => { tieSet(k, [v]); toast(`${v} entra em ${name}.`); } }
      : { multi: { max: t.seats, label: n => (n === t.seats ? `Incluir os ${t.seats}` : `${n} de ${t.seats} marcados`),
        onDone: l => { tieSet(k, l); toast(`${l.length} entram em ${name}.`); } } }) });
}
// os finalistas de uma categoria: os da apuração e, no empate, os escolhidos pelo admin
const finalOf = k => [...(A.noms[k]?.elected || []), ...tiePicks(k)];
async function publish() {
  const open = ORDER.win.filter(k => !tieDone(k));
  if (open.length) throw new Error(`Escolha quem entra no empate de ${open.map(k => CATS[k].n).join(', ')} antes de publicar.`);
  const rows = []; ORDER.win.forEach(k => finalOf(k).forEach((v, i) => rows.push({ category: k, value: v, position: i + 1 })));
  if (!rows.length) throw new Error('A apuração ainda não tem indicados para publicar.');
  // de uma vez só (com cópia de segurança antes): se algo falhar no meio, os finalistas de antes continuam
  const r = await sb.rpc('publish_finalists', { p_rows: rows });
  if (r.error && /publish_finalists|does not exist|Could not find/i.test(r.error.message)) {
    // banco sem o 03_seguranca.sql: do jeito antigo
    const del = await sb.from('finalists').delete().neq('category', ''); if (del.error) throw del.error;
    const { error } = await sb.from('finalists').insert(rows); if (error) throw error;
  } else if (r.error) throw new Error(r.error.message);
  await refresh(); toast('Finalistas publicados.');
}

// Mudanças da premiação ainda não salvas (a música de fundo enviada, por exemplo) se perderiam ao sair do painel:
// antes de abrir a apresentação ao vivo, o painel pergunta; recarregar ou fechar a aba mostra o aviso do navegador
el.addEventListener('click', e => {
  const l = e.target.closest('a[href="cerimonia.html"]'); if (!l || !A.awDirty) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const open = () => { A.awDirty = false; location.href = 'cerimonia.html'; };
  openPop({ anchor: l, title: 'Salvar antes de abrir?', text: 'Há mudanças da premiação sem salvar. Elas só entram na apresentação depois de salvas.',
    actions: [{ label: 'Salvar e abrir', icon: I.check, cls: 'accent', run: async () => { if (await saveAward()) open(); } }, { label: 'Só abrir', icon: I.tv, run: open }] }); // fora do pop-up ou Esc: fica no painel
}, true);
addEventListener('beforeunload', e => { if (A.awDirty) { e.preventDefault(); e.returnValue = ''; } });
el.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT') return;
  let a = b.dataset.a;
  try {
    if (!sb && ['login', 'signup', 'claim'].includes(a)) return vLogin('Este site ainda não está ligado ao Supabase. Preencha o web/js/config.js e publique de novo.');
    if (a === 'login') {
      const em = document.getElementById('em').value.trim(), pw = document.getElementById('pw').value;
      if (!em || !pw) return vLogin('Digite o e-mail e a senha.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return vLogin('Digite um e-mail válido.');
      const { error } = await sb.auth.signInWithPassword({ email: em, password: pw });
      if (!error) { keepEmail(em); return start(); }
      if (/confirm/i.test(error.message)) { keepEmail(em); A.pending = { em, pw }; return vWait(); }
      if (!/invalid/i.test(error.message)) return vLogin(error.message);
      // senha não confere: ou a conta não existe (primeiro acesso: cria) ou a senha está errada.
      // O Supabase não conta quem já tem conta; ao tentar criar, uma conta que já existe volta sem "identities".
      if (pw.length < 8) return vLogin(lastEmail() === em ? 'Senha incorreta.' : 'Senha incorreta. Se é o seu primeiro acesso, escolha uma senha com pelo menos 8 caracteres.');
      const { data, error: e2 } = await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.href.split('#')[0].split('?')[0] } });
      if (e2) return vLogin(/not allowed|disabled/i.test(e2.message) ? 'Senha incorreta. (Contas novas estão desligadas no Supabase: Authentication → Sign In / Providers → Allow new users to sign up.)' : e2.message);
      if (data?.user && Array.isArray(data.user.identities) && !data.user.identities.length) return vLogin('Senha incorreta.');
      keepEmail(em);
      if (data?.session) { toast('Conta criada.'); return start(); }
      A.pending = { em, pw }; return vWait();
    }
    if (a === 'loginmode') return vLogin('', b.dataset.v);
    if (a === 'resend' && A.pending) {
      const { error } = await sb.auth.resend({ type: 'signup', email: A.pending.em, options: { emailRedirectTo: location.href.split('#')[0].split('?')[0] } });
      return error ? vWait(/rate|seconds|limit/i.test(error.message) ? 'Muitos e-mails em pouco tempo. Espere um minuto e tente de novo.' : error.message) : toast('E-mail enviado de novo.');
    }
    // modo de teste: dados de exemplo só neste navegador; no site publicado, só entra quem é admin (e-mail e senha)
    if (a === 'langpick') return openPop({ anchor: b, title: 'Idioma', options: LANGS.map(([v, l]) => ({ label: l, value: v, selected: v === LANG, icon: I.globe })), onPick: v => setLang(v) });
    if (a === 'lite') { setLite(!isLite()); toast(isLite() ? 'Versão leve ligada neste aparelho.' : 'Versão leve desligada.'); return render(); }
    if (a === 'demoenter') {
      const em = document.getElementById('em')?.value.trim() || '', pw = document.getElementById('pw')?.value || '';
      if (CONFIGURED && (!em || !pw)) return vLogin('Para o modo de teste, digite o e-mail e a senha de admin.', 'entrar');
      try { await enterDemo(em, pw, 'cer'); (await import('./mock.js')).demoLogin(); location.href = 'admin.html'; } catch (err) { return vLogin(err.message, 'entrar'); }
      return;
    }
    if (a.startsWith('aw') || a.startsWith('adm')) { if (await awardClick(a, b)) return; }
    if (a.startsWith('fx')) { if (await phasesClick(a, b)) return; }
    if (a.startsWith('ph')) { if (await photosClick(a, b)) return; }
    if (a === 'signup') {
      const em = document.getElementById('em').value.trim(), pw = document.getElementById('pw').value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return vLogin('Digite um e-mail válido.', 'criar');
      if (pw.length < 8) return vLogin('A senha precisa ter pelo menos 8 caracteres.', 'criar');
      const { data, error } = await sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.href.split('#')[0].split('?')[0] } });
      if (error) return vLogin(/not allowed|disabled/i.test(error.message) ? 'O Supabase está com novos cadastros desligados. Ligue em Authentication → Sign In / Providers (Allow new users to sign up) ou crie a conta em Authentication → Users e entre aqui.' : /registered|exists/i.test(error.message) ? 'Este e-mail já tem conta: toque em "Já tenho conta" e entre.' : error.message, 'criar');
      keepEmail(em);
      if (!data?.session) {
        // conta que já existia (e confirmada): entra direto com a mesma senha; senão, espera a confirmação
        const { error: e2 } = await sb.auth.signInWithPassword({ email: em, password: pw });
        if (!e2) return start();
        A.pending = { em, pw }; return vWait();
      }
      return start();
    }
    if (a === 'claim') return claimAdmin(document.getElementById('code').value);
    if (a === 'side') return setSide(!A.side);
    if (a === 'promoregen') return genPromo(true);
    if (a === 'envopen') { const { envelopeCards } = await import('./envelope.js'); A.promo.envCards = envelopeCards(A.wins, A.cer.rows); A.promo.env = true; A.promo.edit = null; A.promo.pres = null; render(); el.querySelector('.body')?.scrollTo({ top: 0 }); return; }
    if (a === 'envclose') { A.promo.env = false; return render(); }
    if (a === 'envprint') { const fr = el.querySelector('.env-frame'); fr?.contentWindow?.focus(); fr?.contentWindow?.print(); return; }
    if (a === 'presedit') { A.promo.edit = null; presDraft(); render(); el.querySelector('.body')?.scrollTo({ top: 0 }); return; }
    if (a === 'prclose') { const close = () => { A.promo.pres = null; A.promo.edit = null; render(); };
      if (!A.promo.presDirty) return close();
      return openPop({ anchor: b, title: 'Sair sem salvar?', text: 'As mudanças nos apresentadores serão perdidas.', actions: [{ label: 'Sair sem salvar', icon: I.x, cls: 'accent', run: close }, { label: 'Continuar editando', icon: I.check }] }); }
    if (a === 'prsave') { try { await presSave(); } catch (err) { toast(err.message); } return; }
    if (['prphoto', 'prcenter', 'prclear', 'przoom', 'prpick'].includes(a)) {
      const [k, i] = b.dataset.id.split('|'); const p = presDraft().get(k)[+i];
      if (a === 'przoom') { if (!p.photo) return; p.z = Math.round(Math.max(1, Math.min(3, p.z + +b.dataset.dz)) * 10) / 10; p.dirty = A.promo.presDirty = true;
        el.querySelector(`[data-przv="${b.dataset.id}"]`).textContent = Math.round(p.z * 100) + '%'; return prLayout(el.querySelector(`[data-pr="${b.dataset.id}"]`)); }
      if (a === 'prcenter') { p.x = .5; p.y = ROUND_Y; p.z = 1; p.dirty = A.promo.presDirty = true; return render(); }
      if (a === 'prclear') { Object.assign(p, { name: '', photo: '', x: .5, y: ROUND_Y, z: 1, dirty: true }); A.promo.presDirty = true; return render(); }
      if (a === 'prpick') {
        const people = knownPeople().filter(q => q !== p);
        if (!people.length) return toast('Ainda não há ninguém cadastrado: escreva o nome e envie a foto.');
        return openPop({ anchor: b, title: 'Escolher apresentador', options: people.map((q, j) => ({ label: q.name, value: String(j) })),
          onPick: v => { const q = people[+v]; Object.assign(p, { name: q.name, photo: q.photo, x: q.x, y: q.y, z: q.z, dirty: true }); A.promo.presDirty = true; render(); } });
      }
      const f = await pickFile('image/*'); if (!f) return;
      p.photo = await putMedia(await shrinkImage(f), 'jpg'); p.x = .5; p.y = ROUND_Y; p.z = 1; p.dirty = A.promo.presDirty = true;
      render(); return toast('Foto enviada. Ajuste e salve.');
    }
    if (a === 'promomore') { // telas de toque: as ações da imagem num pop-up (no computador, aparecem ao passar o mouse)
      const bs = [...b.closest('.pimg').querySelectorAll('.pov .pov-b')];
      return openPop({ anchor: b, title: A.promo.list[+b.dataset.i]?.label || 'Imagem', options: bs.map((x, j) => ({ value: String(j), label: x.getAttribute('aria-label'), icon: x.innerHTML })), onPick: v => bs[+v]?.click() });
    }
    if (a === 'promoicon') { // o ícone do convite e de cada fase: três opções, guardadas com a premiação
      const { PH_CHOICES, phaseSvg, phIconName } = await import('./promo.js'); const p = b.dataset.p; const cur = AWARD.icones?.[p] || PH_CHOICES[p][0];
      const tri = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8L114 112H6Z" fill="currentColor"/></svg>';
      return openPop({ anchor: b, title: 'Ícone', options: PH_CHOICES[p].map(k => ({ value: k, label: phIconName(k), selected: k === cur, icon: k === 'premio' ? tri : phaseSvg(k, 20, 20, 'currentColor') })),
        onPick: async v => {
          if (v === cur) return;
          const aw = JSON.parse(JSON.stringify({ ...defaultAward(), ...(A.data.settings.award || AWARD) })); aw.icones = { ...(aw.icones || {}), [p]: v };
          const { error } = await sb.from('settings').update({ award: aw, updated_at: new Date().toISOString() }).eq('id', 1);
          if (error) return toast(error.message);
          A.data.settings.award = aw; applyAward(aw); genPromo(true);
        } });
    }
    if (a === 'promoedit') { if (A.promo.list[+b.dataset.i]?.items[0]?.presenters) { A.promo.edit = null; presDraft(); render(); return; }
      A.promo.edit = +b.dataset.i; A.promo.draft.clear(); render(); el.querySelector('.body')?.scrollTo({ top: 0 }); return; }
    if (a === 'peclose') { const dirty = [...A.promo.draft.values()].some(d => d.dirty);
      const close = () => { A.promo.edit = null; A.promo.draft.clear(); render(); };
      if (!dirty) return close();
      return openPop({ anchor: b, title: 'Sair sem salvar?', text: 'As mudanças desta imagem serão perdidas.', actions: [{ label: 'Sair sem salvar', icon: I.x, cls: 'accent', run: close }, { label: 'Continuar editando', icon: I.check }] }); }
    if (a === 'pesave') { try { await promoSave(); } catch (err) { toast(err.message); } return; }
    if (a === 'pezoom') { // botões de zoom (sem barra de puxar): de 100% a 300%, de 10 em 10
      const j = +b.dataset.j; const d = peDraft(A.promo.list[A.promo.edit].items[j]);
      d.z = Math.round(Math.max(1, Math.min(3, d.z + +b.dataset.dz)) * 10) / 10; d.dirty = true;
      el.querySelector(`[data-pezv="${j}"]`).textContent = Math.round(d.z * 100) + '%'; peLayout(el.querySelector(`[data-pe="${j}"]`)); return;
    }
    if (a === 'pephoto' || a === 'pereset' || a === 'pephotodel') {
      const it = A.promo.list[A.promo.edit].items[+b.dataset.j]; const d = peDraft(it);
      if (a === 'pereset') { d.x = .5; d.y = it.shape === 'round' ? ROUND_Y : .5; d.z = 1; d.dirty = true; return render(); }
      if (a === 'pephotodel') { d.photo = ''; d.url = it.orig || ''; d.dirty = true; toast('Ao salvar, volta a foto original do filme.'); return render(); }
      const f = await pickFile('image/*'); if (!f) return;
      // no cartão do vencedor, um PNG continua PNG (para manter o recorte sem fundo)
      const png = it.field === 'result' && /png$/i.test(f.type || f.name);
      const ref = png ? await putMedia(f, 'png') : await putMedia(await shrinkImage(f), 'jpg'); d.photo = ref; d.cut = png; d.url = (await mediaUrl(ref)) || ''; d.x = .5; d.y = it.shape === 'round' ? ROUND_Y : it.field === 'result' ? .3 : .5; d.z = 1; d.dirty = true;
      render(); return toast('Foto enviada. Ajuste e salve.');
    }
    if (a === 'bknew') { A.safe.busy = true; render(); const r = await sb.rpc('make_backup', { p_reason: 'manual' }); A.safe.busy = false; if (r.error) throw new Error(r.error.message); await loadBackups(); return toast('Cópia feita.'); }
    if (a === 'bkdl') { const { data, error } = await sb.from('backups').select('data,created_at').eq('id', b.dataset.id).single(); if (error) throw new Error(error.message); return backupFile(data.data, `nauan-awards-copia-${String(data.created_at).slice(0, 16).replace(/[:T]/g, '-')}.json`); }
    if (a === 'bkrestore') return confirmRestore(b, 'a cópia de ' + b.dataset.when, async () => { const r = await sb.rpc('restore_backup', { p_id: +b.dataset.id }); if (r.error) throw new Error(r.error.message); });
    if (a === 'bkfile') {
      const f = await pickFile('application/json,.json'); if (!f) return;
      let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('Este arquivo não é uma cópia do Nauan Awards.'); }
      if (d?.kind !== 'nauan-awards-backup' || !Array.isArray(d.votes)) throw new Error('Este arquivo não é uma cópia do Nauan Awards.');
      return confirmRestore(b, `o arquivo ${f.name} (${d.votes.length} votos)`, async () => { const r = await sb.rpc('restore_from_json', { p_data: d }); if (r.error) throw new Error(r.error.message); });
    }
    if (a === 'bpcopy') { const r = A.bpLast; const txt = r ? bpSummaryText(r) : ''; try { await navigator.clipboard.writeText(txt); toast('Resumo copiado.'); } catch { toast('Não deu para copiar.'); } return; }
    if (a === 'cvideo') return uploadVideo(b.dataset.k, b.dataset.v, b.dataset.f, null, b.closest('.mtile')?.querySelector('.mbox'));
    // escolher de novo o trecho de um vídeo já enviado
    if (a === 'cvidtrim') { const { k, v, f } = b.dataset; const it = itemOf(A.cer.rows, k, v); const ref = it.row?.[f] || it[f]; const host = b.closest('.mtile')?.querySelector('.mbox'); if (!ref || !host) return;
      host.querySelector('video')?.pause(); const vi = it.video_info?.[f] || {};
      const cut = await trimVideo(await mediaUrl(ref), { host, max: v === CAT_KEY ? 0 : nomMax(k), start: vi.start, end: vi.end, framing: canFrame(v, vi), frame: vi.z ? vi : null }); if (!cut) return;
      try { if (!await saveMedia(host, k, v, { video_info: { ...(it.video_info || {}), [f]: { ...vi, start: cut.start, end: cut.end, ...(cut.z ? { x: cut.x, y: cut.y, z: cut.z, fit: v === CAT_KEY && (cut.z > 1 || cut.x !== 50 || cut.y !== 50) ? 'crop' : vi.fit } : {}) } } })) return render(); toast('Trecho escolhido.'); } catch (err) { toast(err.message); }
      return render(); }
    // o quadro que aceita foto ou vídeo: um vídeo vai para o vídeo do indicado; uma foto, para o recorte da foto
    if (a === 'cmedia') { const file = await pickFile('image/*,video/*'); if (!file) return;
      if (/^video\//.test(file.type)) return uploadVideo(b.dataset.k, b.dataset.v, 'video', file, b.closest('.mtile')?.querySelector('.mbox'));
      b._pre = file; a = 'cphoto'; }
    if (a === 'cvidfit') { const it = itemOf(A.cer.rows, b.dataset.k, b.dataset.v); const f = b.dataset.f; const info = { ...(it.video_info?.[f] || {}) }; info.fit = info.fit === 'crop' ? 'keep' : 'crop';
      try { await saveCer(b.dataset.k, b.dataset.v, { video_info: { ...(it.video_info || {}), [f]: info } }); toast(info.fit === 'crop' ? 'O vídeo aparece cortado em 16:9.' : 'O vídeo aparece no formato original.'); } catch (e) { toast(e.message); } render(); return; }
    if (a === 'cvideodel') { const { k: vk, v: vv, f } = b.dataset;
      const go = scope => async () => { try { const it = itemOf(A.cer.rows, vk, vv); if (await saveMedia(b, vk, vv, { [f]: null, video_info: { ...(it.video_info || {}), [f]: null } }, scope)) toast('Vídeo tirado.'); render(); } catch (err) { toast(err.message); } };
      return openPop({ anchor: b, title: 'Tirar o vídeo?', text: 'A tela volta ao normal, sem vídeo. Dá para enviar de novo quando quiser.', actions: [...scopeActs(vk, vv, 'Tirar vídeo', I.x, go), { label: 'Cancelar', icon: I.x }] }); }
    if (a === 'promodl' || a === 'promoshare') { const x = A.promo.list?.[+b.dataset.i]; if (x) await deliver(x.blob, x.name, a === 'promoshare'); return; }
    if (a === 'promosec') { A.promo.sec = b.dataset.v; return render(); }
    if (a === 'thgo') { el.querySelector('.thprev.cer iframe')?.contentWindow?.postMessage({ go: +b.dataset.v }, location.origin); return; }
    if (a === 'fototpl') { A.fotos.tpl = b.dataset.v; return A.fotos.list.length ? genFotos() : render(); }
    if (a === 'fotodel') { const [f] = A.fotos.list.splice(+b.dataset.i, 1); if (f) URL.revokeObjectURL(f.url); return genFotos(); }
    if (a === 'fotoclear') { A.fotos.list.forEach(f => URL.revokeObjectURL(f.url)); A.fotos.list = []; return genFotos(); }
    if (a === 'fotodl' || a === 'fotoshare') { const i = +b.dataset.i; const x = A.fotos.out[i]; if (x) await deliver(x.blob, fotoName(i), a === 'fotoshare'); return; }
    if (a === 'fotoall') { await deliver(A.fotos.out.map(x => x.blob), A.fotos.out.map((_, i) => fotoName(i)), false); return toast('Imagens baixadas.'); }
    if (a === 'fotoadd') {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
      inp.onchange = async () => { try { const got = await Promise.all([...inp.files].map(loadFile)); A.fotos.list.push(...got); await genFotos(); } catch (err) { toast(err.message || 'Erro.'); } };
      inp.click(); return;
    }
    if (a === 'promoall') { for (const x of (A.promo.list || []).filter(x => secOf(x) === promoSec())) { await deliver(x.blob, x.name, false); await new Promise(r => setTimeout(r, 400)); } return toast('Imagens baixadas.'); }
    if (a === 'import') return fileIn.click();
    if (a === 'planadd') { if (A.source) return toast('Indisponível com a planilha aberta na entrada: volte ao banco.'); return pickPlanilha(); }
    if (a === 'plandesc') { A.planPend = null; render(); return toast('Planilha descartada.'); }
    if (a === 'planconf') { const x = A.planPend; if (!x) return;
      return openPop({ anchor: b, title: 'Adicionar esta planilha?', text: x.text, actions: [{ label: 'Adicionar', icon: I.plus, cls: 'accent', run: async () => {
        try {
          const d = x.data; const em = new Date().toISOString().slice(0, 10);
          const ref = await putMedia(new Blob([JSON.stringify({ votes: d.votes, regs: d.regs, voters: d.voters, finalists: d.finalists })], { type: 'application/json' }), 'json');
          const { list } = planilhasOf(A.data.settings.award);
          await saveAwardPart({ planilhas: [...list, { ref, fonte: x.file.name, em, votos: d.votes.length, cadastros: d.regs.length, finalistas: d.finalists.length, on: true }] });
          A.planPend = null; toast('Planilha adicionada à apuração.');
        } catch (e) { toast(e.message || 'Não deu para salvar.'); }
        render();
      } }, { label: 'Cancelar', icon: I.x }] }); }
    if (a === 'plantog') { const i = +b.dataset.i; const { usaBanco, list } = planilhasOf(A.data.settings.award);
      const on = i < 0 ? usaBanco : list[i]?.on !== false; const name = i < 0 ? 'o banco de dados' : list[i]?.fonte || 'esta planilha';
      const next = list.map((x, j) => (j === i ? { ...x, on: !on } : x)); const ub = i < 0 ? !on : usaBanco;
      if (!ub && !next.some(x => x.on !== false)) return toast('Deixe pelo menos uma fonte ligada.');
      return openPop({ anchor: b, title: on ? `Desligar ${name}?` : `Ligar ${name}?`, text: on ? 'Os votos dela saem da apuração (nada é apagado). Dá para ligar de novo depois.' : 'Os votos dela voltam a entrar na apuração.',
        actions: [{ label: on ? 'Desligar' : 'Ligar', icon: I.check, cls: 'accent', run: async () => { try { await saveAwardPart({ planilhas: next, usaBanco: ub }); toast(on ? 'Fonte desligada. Apuração refeita.' : 'Fonte ligada. Apuração refeita.'); } catch (e) { toast(e.message); } render(); } }, { label: 'Cancelar', icon: I.x }] }); }
    if (a === 'plandel') { const i = +b.dataset.i; const { usaBanco, list } = planilhasOf(A.data.settings.award); const x = list[i]; if (!x) return;
      const next = list.filter((_, j) => j !== i);
      if (!usaBanco && !next.some(y => y.on !== false)) return toast('Ligue outra fonte antes de remover esta.');
      return openPop({ anchor: b, title: `Remover ${x.fonte || 'esta planilha'}?`, text: 'Ela sai da lista e os votos dela saem da apuração. O banco não muda.',
        actions: [{ label: 'Remover', icon: I.trash, cls: 'accent', run: async () => { try { await saveAwardPart({ planilhas: next }); toast('Planilha removida. Apuração refeita.'); } catch (e) { toast(e.message); } render(); } }, { label: 'Cancelar', icon: I.x }] }); }
    if (a === 'banco') { if (A.source) return toast('Indisponível com a planilha importada.'); return pickBanco(b); }
    if (a === 'bancomodelo') return bancoModelo();
    if (a === 'bancodesc') { A.bancoPend = null; render(); return toast('Planilha descartada.'); }
    if (a === 'bancoconf') { const x = A.bancoPend; if (!x) return; const { file, cat } = x;
      return openPop({ anchor: b, title: 'Adicionar esta planilha?', text: x.text, actions: [{ label: 'Adicionar', icon: I.plus, cls: 'accent', run: async () => {
        try {
          const em = new Date().toISOString().slice(0, 10);
          const data = { fonte: file.name, em, filmes: cat.filmes, pessoas: cat.pessoas, pre: cat.pre, cancoes: cat.cancoes || [], obras: cat.obras || [] };
          const ref = await putMedia(new Blob([JSON.stringify(data)], { type: 'application/json' }), 'json');
          const { padrao, list } = bancosOf(A.data.settings.award);
          await saveBancos([...list, { ref, fonte: file.name, em, filmes: cat.filmes.length, pessoas: cat.pessoas.length, cancoes: (cat.cancoes || []).length, pre: cat.pre.length, obras: (cat.obras || []).length, on: true }], padrao);
          A.bancoPend = null; toast('Planilha adicionada. As sugestões do site já usam ela.');
        } catch (e) { toast(e.message || 'Não deu para salvar.'); }
        render();
      } }, { label: 'Cancelar', icon: I.x }] }); }
    // o que muda o banco, as regras ou a premiação pede confirmação num pop-up (que nasce do botão; no celular, na base)
    // cadastros e votos que vieram de uma planilha não existem no banco: mudam na planilha (e ela é importada de novo)
    if (!A.source && ((a === 'regtoggle' && String(b.dataset.id).startsWith('pl:')) || (a === 'grouptoggle' && b.dataset.ids.split(',').every(id => id.startsWith('pl:')))))
      return toast('Isso veio de uma planilha importada: mude na planilha e importe de novo, ou desligue a planilha em Configurações → Planilhas.', I.info);
    if ((a === 'regtoggle' || a === 'grouptoggle' || a === 'savecfg' || a === 'bancotog') && !b.dataset.ok) {
      if (a === 'bancotog') b.checked = !b.checked; // só muda depois de confirmar
      const inv = b.dataset.st === 'invalid';
      const T = { regtoggle: [inv ? 'Invalidar este cadastro?' : 'Validar este cadastro?', inv ? 'Os votos desta pessoa deixam de contar na apuração. Dá para validar de novo depois.' : 'Os votos desta pessoa voltam a contar na apuração.', inv ? 'Invalidar' : 'Validar', inv ? I.x : I.check],
        grouptoggle: [inv ? 'Invalidar estes votos?' : 'Validar estes votos?', inv ? 'Eles deixam de contar na apuração. Dá para validar de novo depois.' : 'Eles voltam a contar na apuração.', inv ? 'Invalidar' : 'Validar', inv ? I.x : I.check],
        savecfg: ['Salvar as configurações?', 'As datas das fases, a pausa, os informes e o tema passam a valer na hora para todos.', 'Salvar', I.check],
        bancotog: [b.checked ? 'Desligar este banco?' : 'Ligar este banco?', 'As sugestões do site mudam na hora. Os votos não mudam.', b.checked ? 'Desligar' : 'Ligar', I.check] }[a];
      return openPop({ anchor: b, title: T[0], text: T[1], actions: [{ label: T[2], icon: T[3], cls: 'accent', run: () => { b.dataset.ok = '1'; b.click(); delete b.dataset.ok; } }, { label: 'Cancelar', icon: I.x }] });
    }
    if (a === 'bancotog') { if (A.source) return; b.checked = !b.checked; const i = +b.dataset.i; const { padrao, list } = bancosOf(A.data.settings.award);
      const next = list.map((x, j) => (j === i ? { ...x, on: x.on === false } : x)); const p2 = i < 0 ? !padrao : padrao;
      if (!p2 && !next.some(x => x.on !== false)) { b.checked = true; return toast('Deixe pelo menos um banco ligado.'); }
      try { await saveBancos(next, p2); } catch (e) { toast(e.message); } return render(); }
    if (a === 'bancodel') { const i = +b.dataset.i; const { padrao, list } = bancosOf(A.data.settings.award); const x = list[i]; if (!x) return;
      return openPop({ anchor: b, title: `Remover ${x.fonte || 'esta planilha'}?`, text: 'Ela sai da lista e deixa de ser usada nas sugestões. Os votos não mudam.',
        actions: [{ label: 'Remover', icon: I.trash, cls: 'accent', run: async () => { try { await saveBancos(list.filter((_, j) => j !== i), padrao); toast('Planilha removida.'); } catch (e) { toast(e.message); } render(); } }, { label: 'Cancelar', icon: I.x }] }); }
    if (a === 'unimport') { A.source = null; A.data = null; lastTab = null; return start(); }
    if (a === 'logout') { if (sb && !A.source) await sb.auth.signOut(); A.source = null; A.data = null; lastTab = null; return vLogin('', 'entrar'); }
    if (a === 'hdrmore') { // celular: os botões extras do cabeçalho num pop-up de opções
      const bs = [...el.querySelectorAll('.hdrx-hidden button')].filter(x => !x.disabled); const pill = b.closest('.hpill');
      pill?.classList.add('ball'); // a pílula vira uma bola só com os três pontinhos; o menu nasce dela
      await new Promise(r => setTimeout(r, 170));
      return openPop({ anchor: pill || b, morph: true, title: 'Mais opções', noTitle: true, options: bs.map((x, i) => ({ value: String(i), label: x.getAttribute('aria-label'), icon: x.innerHTML })),
        onPick: v => bs[+v]?.click(), onClose: () => setTimeout(() => pill?.classList.remove('ball'), 60) });
    }
    if (a === 'reload') { await refresh(); return toast(A.source ? 'Apuração refeita.' : 'Dados atualizados e apuração refeita.'); }
    // abrir a Apuração sempre busca os votos mais novos e refaz as contas (inclusive as rodadas de Melhor Filme)
    // grupo com submenu: no celular abre e fecha as partes; no computador abre e já mostra a primeira
    if (a === 'grp') { const g = b.dataset.g; const here = groupOf(A.tab)[0] === g;
      if (isMobile()) { if (A.side) navFromDrawer = true; A.tab = HUB(g); A.side = false; return render(); }
      if (isMobile() || here) { A.grpOpen = A.grpOpen === g && !here ? null : g; return render(); }
      A.grpOpen = g; a = 'tab'; }
    if (a === 'tab') { if (A.side && isMobile()) navFromDrawer = true; A.tab = b.dataset.v; if (isMobile()) A.side = false; if (A.tab === 'ap_fase') return refresh(); if (A.tab === 'divulgacao') { render(); return genPromo(); } if (A.tab === 'seguranca') { render(); return loadBackups(); } return render(); }
    if (a === 'open') { const d = b.dataset;
      if (d.t === 'cer_cat') A.cer.cat = d.cat; if (d.t === 'votos_cat') { A.filterPhase = d.ph; A.filterCat = d.cat; } if (d.t === 'ap_fase') A.phase = d.ph; if (d.t === 'dv_sec') A.promo.sec = d.sec; if (d.t === 'ajuda_t') A.helpT = d.help;
      A.tab = d.t; if (A.tab === 'ap_fase') return refresh(); if (A.tab === 'cer_cat') pingHelper(); if (A.tab === 'dv_sec' && !A.promo.list && A.promo.sec !== 'fotos') { render(); return genPromo(); } return render(); }
    if (a === 'back') { if (browserDepth > 0) { swipe.pendingBack = true; history.back(); } else goBack(); return; }
    if (a === 'cerpart') { A.cer.part = b.dataset.v; return render(); }
    if (a === 'bpdetail') { A.bpDetail = !A.bpDetail; return render(); }
    const k = b.dataset.k, v = b.dataset.v;
    if (a === 'cergen') return genVoice(k, v).then(() => toast('Voz gerada.'));
    if (a === 'cergenall') {
      const cat = AWARD.narrarCategoria ? [CAT_KEY].filter(x => { const it = itemOf(A.cer.rows, A.cer.cat, x); return it.speech.trim() && !it.audio; }) : [];
      const base = AWARD.narrar ? nomineesOf(A.data, A.noms, A.cer.cat).filter(x => !itemOf(A.cer.rows, A.cer.cat, x).audio) : [];
      const auto = winnerSpeech(A.cer.cat, A.data, A.noms, A.wins);
      const winKeys = [...(AWARD.narrarAnuncio ? [WIN_KEY] : []), ...(AWARD.narrarTelaVencedor ? [WIN_AFTER_KEY] : [])];
      const win = winKeys.filter(x => { const it = itemOf(A.cer.rows, A.cer.cat, x); const txt = it.speech || (x === WIN_KEY ? auto.announce : auto.screen); return txt.trim() && !it.audio; });
      const list = [...cat, ...base, ...win];
      if (!list.length) return toast('Todas as vozes desta categoria já estão prontas.');
      for (const x of list) await genVoice(A.cer.cat, x);
      return toast(`${list.length} ${list.length === 1 ? 'voz gerada' : 'vozes geradas'}.`);
    }
    if (a === 'cerplay') return playVoice(k, v);
    if (a === 'cerrec') return recordVoice(k, v);
    if (a === 'cerrecpause' || a === 'cerreccancel' || a === 'cerrecdone') return recControl(a);
    if (a === 'cerdelaudio') return openPop({ anchor: b, title: 'Excluir esta voz?', text: 'Dá para gerar de novo depois, com o mesmo texto.',
      actions: [{ label: 'Excluir', icon: I.x, cls: 'accent', run: async () => { try { await saveCer(k, v, { audio: null }); render(); toast('Voz excluída.'); } catch (err) { toast(err.message); } } }, { label: 'Cancelar', icon: I.x }] });
    if (a === 'cerupaudio') {
      const f = await pickFile('audio/*'); if (!f) return;
      const old = itemOf(A.cer.rows, k, v).row.audio;
      const ref = await putMedia(f, (f.name.split('.').pop() || 'mp3').toLowerCase().slice(0, 5));
      await saveCer(k, v, { audio: ref, voice: 'arquivo' }); if (old) /* arquivo antigo guardado: as cópias de segurança apontam para ele */ void old; render(); return toast('Áudio enviado.');
    }
    if (a === 'cphoto' || a === 'cphotocrop') { // enviar (ou recortar de novo) uma foto: antes, o recorte com zoom no formato do quadro
      const field = b.dataset.f; const it0 = itemOf(A.cer.rows, k, v); const old = it0.src?.[field] ? it0[field] : '';
      const f = a === 'cphoto' ? (b._pre || await pickFile('image/*')) : await mediaUrl(old); delete b._pre; if (!f) return;
      const { cropImage } = await import('./crop.js');
      const box = b.closest('.mtile')?.querySelector('.mbox'); if (!box) return;
      const cut = await cropImage(f, PH_RATIO[field] || 16 / 9, { host: box, round: field === 'photo_card' }); if (!cut) return;
      // o recorte já sai em alta resolução (até 3840 px, para telões 4K): não passa por outra compressão
      const ref = await putMedia(cut, 'jpg');
      const ok = await saveMedia(b, k, v, { [field]: ref }); render(); return ok && toast('Foto trocada.'); // o arquivo antigo fica guardado: as cópias de segurança apontam para ele
    }
    if (a === 'cphotodel') { const field = b.dataset.f;
      const go = scope => async () => { try { if (await saveMedia(b, k, v, { [field]: null }, scope)) toast(field === 'photo_vote' ? 'A capa volta a ser o oval.' : 'Foto padrão de volta.'); render(); } catch (err) { toast(err.message); } };
      return openPop({ anchor: b, title: field === 'photo_vote' ? 'Usar o oval como capa?' : 'Voltar à foto padrão?', text: field === 'photo_vote' ? 'A capa enviada sai e a votação volta a mostrar a foto do oval.' : 'A foto enviada sai (o arquivo continua guardado).', actions: [...scopeActs(k, v, 'Voltar ao padrão', I.refresh, go), { label: 'Cancelar', icon: I.x }] }); }
    if (A.source && ['freepin', 'publish', 'savecfg'].includes(a)) return toast('Indisponível com a planilha importada.');
    if (a === 'phase') { A.phase = b.dataset.v; return render(); }
    if (a === 'gph') { A.gph = b.dataset.v; return render(); }
    if (a === 'fphase') { A.filterPhase = b.dataset.v; A.filterCat = ORDER[A.filterPhase][0]; return render(); }
    if (a === 'freepin') {
      const r = A.data.regs.find(x => x.id === b.dataset.id); if (!r) return;
      return openPop({ anchor: b, title: 'Liberar PIN novo?', text: `Nas próximas 24 horas, quem entrar com o e-mail de ${r.full_name} cria um PIN novo. Faça isso só a pedido da pessoa. Os votos continuam.`,
        actions: [{ label: 'Liberar', icon: I.key, cls: 'accent', run: async () => { try { const res = await allowNewPin(r.id); r.reset_until = res.until; toast('PIN novo liberado por 24 horas.'); } catch (e) { toast(e.message); } render(); } }, { label: 'Cancelar', icon: I.x }] });
    }
    if (A.source && a === 'regtoggle') { A.data.regs.find(r => r.id === b.dataset.id).status = b.dataset.st; recompute(); return render(); }
    if (A.source && a === 'grouptoggle') { const ids = new Set(b.dataset.ids.split(',')); A.data.votes.forEach(v => { if (ids.has(v.id)) v.status = b.dataset.st; }); recompute(); render(); return toast(b.dataset.st === 'invalid' ? 'Votos invalidados nesta conferência.' : 'Votos validados nesta conferência.'); }
    if (a === 'regtoggle') { const { error } = await sb.from('registrations').update({ status: b.dataset.st }).eq('id', b.dataset.id); if (error) throw error; await sb.from('vote_history').insert({ actor: 'admin', new_value: { registro: b.dataset.id, status: b.dataset.st } }); return refresh(); }
    if (a === 'grouptoggle') {
      for (const id of b.dataset.ids.split(',').filter(id => !id.startsWith('pl:'))) { const { error } = await sb.from('votes').update({ status: b.dataset.st }).eq('id', id); if (error) throw error; }
      await sb.from('vote_history').insert({ actor: 'admin', new_value: { votos: b.dataset.ids.split(','), status: b.dataset.st } });
      await refresh(); return toast(b.dataset.st === 'invalid' ? 'Votos invalidados.' : 'Votos validados.');
    }
    if (a === 'savecfg') {
      const up = {}; el.querySelectorAll('[data-k]').forEach(i => { const k = i.dataset.k; let v = i.value;
        if (i.type === 'datetime-local') v = v ? new Date(v).toISOString() : null; else if (k === 'paused') v = v === 'true'; else if (k === 'edition') v = +v; up[k] = v; });
      up.theme = themeOf(A.thDraft || A.data.settings.theme);
      up.updated_at = new Date().toISOString();
      const { error } = await sb.from('settings').update(up).eq('id', 1);
      if (error) throw new Error(/party_|invite_text|theme/.test(error.message) ? 'Falta preparar o banco: rode supabase/02_cerimonia.sql no SQL Editor do Supabase e salve de novo.' : error.message);
      A.thDraft = null; await refresh(); applyTheme(A.data.settings.theme); return toast('Configurações salvas.');
    }
    if (a === 'tiepop') return tiePop(b.dataset.k, b.dataset.ph, b);
    if (a === 'publish') {
      const open = ORDER.win.filter(k => !tieDone(k));
      if (open.length) return tiePop(open[0], 'ind', b); // falta desempatar: abre a escolha em vez de só avisar
      return openPop({ anchor: b, title: 'Publicar os finalistas?', text: 'Os finalistas publicados hoje serão trocados pelos da apuração atual.',
        actions: [{ label: 'Publicar', icon: I.send, cls: 'accent', run: () => publish().catch(err => toast(err.message || 'Erro.')) }, { label: 'Cancelar', icon: I.x }] });
    }
    if (a === 'xlsx') return exportXlsx();
  } catch (err) { toast(err.message || 'Erro.'); }
});
el.addEventListener('input', e => photosInput(e.target)); // a busca em Configurações → Fotos
el.addEventListener('change', async e => {
  const a = e.target.dataset.a;
  if (e.target.dataset.fxcat) { await phasesChange(e.target); return; }
  if (e.target.dataset.aw || e.target.dataset.awf) { if (awardChange(e.target)) render(); else { const sv = el.querySelector('[data-a=awsave]'), rs = el.querySelector('[data-a=awreset]'); if (sv) sv.disabled = false; if (rs) rs.disabled = false; } return; }
  if (e.target.dataset.th) {
    const k = e.target.dataset.th; const d = { ...themeOf(A.thDraft || A.data.settings.theme) }; d[k] = k === 'luz' ? e.target.value === 'true' : e.target.value;
    // ao trocar as cores do fundo, a cor dos textos acompanha a sugerida para elas (dá para mudar depois)
    if (k === 'tema') { d.cor = THEMES[d.tema].ink; const sel = el.querySelector('[data-th=cor]'); if (sel) sel.value = d.cor; }
    A.thDraft = d; sendTheme(['tema', 'fundo', 'brilho'].includes(k) ? null : k); return; // o fundo muda parado; o resto passa para um indicado e volta, para ver como fica
  }
  if (a === 'cervoice') { A.cer.voice = e.target.value; try { localStorage.setItem('na-voice', A.cer.voice); } catch {} render(); }
  // título, subtítulo e texto lido: salvos ao sair do campo (em branco = volta ao padrão)
  const f = e.target.dataset.cf;
  if (f) {
    const { k, v } = e.target.dataset; const it = itemOf(A.cer.rows, k, v); let val = e.target.value.trim();
    if (f === 'presenter_names') {
      const names = val ? val.split(/\s*(?:,| e )\s*/i).map(x => x.trim()).filter(Boolean).slice(0, 2) : [];
      const prev = it.presenters || [];
      const presenters = names.map((name, i) => ({ ...(prev[i] || {}), name }));
      try { await saveCer(k, v, { presenters }); render(); toast('Salvo.'); }
      catch (err) { toast(err.message); }
      return;
    }
    if (f === 'subtitle') val = val.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 2).join('\n'); // até 2 linhas
    const defVal = v === CAT_KEY && f === 'speech' ? catSpeech(k, it) : (v === WIN_KEY && f === 'speech' ? winnerSpeech(k, A.data, A.noms, A.wins).announce : v === WIN_AFTER_KEY && f === 'speech' ? winnerSpeech(k, A.data, A.noms, A.wins).screen : it.def[f]);
    if (!val || val === defVal) val = null;
    try { await saveCer(k, v, { [f]: val }); if (f !== 'speech') render(); toast(f === 'speech' && it.audio ? 'Texto salvo. Gere a voz de novo para ouvir a mudança.' : 'Salvo.'); }
    catch (err) { toast(err.message); }
  }
});
el.addEventListener('keydown', e => { if (e.key === 'Enter' && ['em', 'pw', 'code'].includes(e.target.id)) el.querySelector('[data-a=login],[data-a=signup],[data-a=claim]')?.click(); });
let wasMobile = isMobile();
addEventListener('resize', () => { const m = isMobile(); if (m !== wasMobile && A.data) { wasMobile = m; A.side = false; render(); } });

// ---------- importar planilha ----------
// Lê a planilha no formato da exportação (abas Votantes, Indicações, Votação, Bolão e Resultados) e apura com ela,
// sem tocar no banco. Serve para conferir os votos ou apurar se o banco estiver fora do ar.
const fileIn = Object.assign(document.createElement('input'), { type: 'file', accept: '.xlsx,.xls,.ods,.csv', hidden: true });
document.body.appendChild(fileIn);
fileIn.addEventListener('change', async () => {
  const f = fileIn.files?.[0]; fileIn.value = ''; if (!f) return;
  try {
    const data = await readSheet(f);
    if (!data.votes.length) return toast('Nenhum voto encontrado nesta planilha.');
    A.data = data.data; A.source = { name: f.name, skipped: data.skipped }; A.tab = A.tab === 'config' ? 'apuracao' : A.tab; lastTab = null;
    recompute(); render(); toast('Planilha importada. Apuração refeita.');
  } catch (err) { toast('Não foi possível ler a planilha: ' + (err.message || 'formato desconhecido.')); }
});
async function readSheet(file) {
  const XLSX = await import('../vendor/xlsx.mjs');
  const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
  const rows = name => { const sh = wb.Sheets[wb.SheetNames.find(n => norm(n) === norm(name))]; return sh ? XLSX.utils.sheet_to_json(sh, { defval: '' }) : []; };
  const col = (r, ...names) => { for (const n of names) { const k = Object.keys(r).find(x => norm(x) === norm(n)); if (k !== undefined && r[k] !== '') return r[k]; } return ''; };
  const iso = v => (v instanceof Date ? v.toISOString() : v ? new Date(v).toISOString?.() || '' : '') || new Date(0).toISOString();
  const safeIso = v => { try { return iso(v); } catch { return new Date(0).toISOString(); } };
  const catKey = Object.fromEntries(Object.entries(CATS).flatMap(([k, c]) => [[norm(c.n), k], [k, k]]));
  const phaseKey = { [norm('Indicações')]: 'ind', ind: 'ind', [norm('Votação')]: 'win', win: 'win', [norm('Bolão')]: 'bolao', bolao: 'bolao' };
  const status = v => (/^inv/i.test(String(v).trim()) ? 'invalid' : 'valid');
  const vid = (email, name) => (String(email).trim().toLowerCase() || 'nome:' + norm(name));
  const voters = new Map(); const regs = []; const regKey = new Set(); const votes = []; let skipped = 0;
  const addVoter = (id, email) => { if (!voters.has(id)) voters.set(id, { id, email: String(email).trim().toLowerCase(), created_at: new Date(0).toISOString() }); };
  rows('Votantes').forEach((r, i) => {
    const ph = phaseKey[norm(col(r, 'Fase'))]; if (!ph) { skipped++; return; }
    const name = String(col(r, 'Nome')); const email = col(r, 'Email', 'E-mail'); const id = vid(email, name); addVoter(id, email);
    regKey.add(ph + '|' + id);
    regs.push({ id: 'r' + i, voter_id: id, phase: ph, full_name: name, created_at: safeIso(col(r, 'Cadastro')), last_access: col(r, 'Último acesso') ? safeIso(col(r, 'Último acesso')) : null, access_count: +col(r, 'Acessos') || 0, pin_resets: +col(r, 'PINs novos') || +col(r, 'PIN revisto') || 0, status: status(col(r, 'Situação')) });
  });
  for (const [sheet, ph] of [['Indicações', 'ind'], ['Votação', 'win'], ['Bolão', 'bolao']]) rows(sheet).forEach((r, i) => {
    const k = catKey[norm(col(r, 'Categoria'))]; const value = String(col(r, 'Valor')).trim();
    if (!k || !value || !ORDER[ph].includes(k)) { skipped++; return; }
    const name = String(col(r, 'Votante')); const email = col(r, 'Email', 'E-mail'); const id = vid(email, name); addVoter(id, email);
    // sem a aba Votantes, cada pessoa que votou vira um cadastro válido
    if (!regKey.has(ph + '|' + id)) { regKey.add(ph + '|' + id); regs.push({ id: 'g' + ph + i, voter_id: id, phase: ph, full_name: name || String(email), created_at: safeIso(col(r, 'Criado em')), last_access: null, access_count: 0, pin_resets: 0, status: 'valid' }); }
    votes.push({ id: ph + i, voter_id: id, phase: ph, category: k, position: +col(r, 'Posição', 'Posicao') || 1, value, status: status(col(r, 'Situação')), created_at: safeIso(col(r, 'Criado em')), updated_at: safeIso(col(r, 'Alterado em') || col(r, 'Criado em')) });
  });
  const finalists = [];
  rows('Resultados').forEach(r => { const k = catKey[norm(col(r, 'Categoria'))]; if (!k) return; String(col(r, 'Indicados')).split('|').map(x => x.trim()).filter(Boolean).forEach((value, i) => finalists.push({ category: k, value, position: i + 1 })); });
  const ed = (file.name.match(/(20\d\d)/) || [])[1];
  const settings = { ...(A.data?.settings || {}), edition: A.data?.settings?.edition || +ed || new Date().getFullYear() };
  return { votes, skipped, data: { votes, regs, settings, finalists, voters: [...voters.values()] } };
}

// teste automático (só na demonstração): abre qualquer tela direto
if (DEMO) window.__naTest = { A, go: t => { A.tab = t; render(); }, shrink: shrinkStoredVideos, recompute };
async function start() {
  if (!sb) return vLogin('O site ainda não está ligado ao banco de dados. Rode o go-live da pasta do app (o passo a passo está no README) ou importe uma planilha.');
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return vLogin();
    const { data: ok } = await sb.rpc('am_i_admin');
    if (!ok) {
      // conta sem acesso (inclusive a primeira): o banco pede o código de administrador; sem o 07_primeiro_admin.sql,
      // a primeira conta ainda vira administradora sozinha
      const { data: first } = await sb.rpc('claim_admin', { p_code: '' }).catch(() => ({ data: null }));
      if (!first?.ok) return vLogin('', 'codigo'); // conta sem acesso: pede o código de administrador
    }
    el.innerHTML = `${bg()}<section class="center"><p class="hint">Carregando…</p></section>`;
    await refresh();
    // primeira vez (premiação nunca salva): configuração inicial; depois de uma atualização: novidades
    let later = false; try { later = !!sessionStorage.getItem('na-setup-later'); } catch {}
    const first = !A.source && !!A.data?.settings && !A.data.settings.award && !later;
    if (first) (await import('./setup.js')).openSetup({ A, saveAward: setupAward,
      saveSettings: async up => { const { error } = await sb.from('settings').update(up).eq('id', 1); if (error) throw error; },
      done: async () => { A.tab = 'config'; await refresh(); } });
    maybeNews({ firstTime: first });
    // cópia de segurança automática (no máximo uma por dia); sem o 03_seguranca.sql, não faz nada
    sb.rpc('auto_backup').then(() => {}, () => {});
    setTimeout(() => shrinkStoredVideos().catch(() => {}), 2500); // vídeos guardados inteiros viram só o trecho
  } catch (err) { vLogin(err.message || 'Não foi possível falar com o servidor.'); }
}
start();
