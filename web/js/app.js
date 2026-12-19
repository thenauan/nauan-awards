// ===== Nauan Awards · site de indicações, votação e bolão =====
import { CATS, ORDER, POOLS, rulesFor, IMAGES, PHOTOS, META, canonical, sortNominees, searchKeys, peoplePhoto, ELIGIBILITY, describe, listOf, poolOf, titlesOf, loadCatalog } from './data.js';
import { AWARD, applyAward, applyRememberedAward, isPair, isPerson, isRank, maxIn, finCount, principal, applyPhases, applyRememberedPhases, isExtra, phaseName, phaseList, phaseDates } from './award.js';
// as obrigatórias da fase (pelas regras da premiação), para o texto da lista de categorias
const reqText = () => { const r = order().filter(isReq).map(k => CATS[k].n); return r.length ? `Só ${r.length > 1 ? r.slice(0, -1).join(', ') + ' e ' + r.at(-1) + ' são obrigatórias' : r[0] + ' é obrigatória'}. ` : ''; };
import { norm, bySort, suggest, split, tileFor, initials, esc, fmtDateTime, applyLite } from './util.js';
import { I, AWARD_A, BRAND, CAT_LOOK } from './icons.js';
import { ADMIN_EMAIL } from './config.js';
import { isMobile, bg, HBLUR, FBLUR, toast, fadeEdges, syncHeader, installScroll, setSide as setSideUI, openPop, closeTopPop, popOpen, pwField, friendlyError, flow } from './ui.js';
import * as api from './api.js';
import { shareImage } from './share.js';
import { ready as i18nReady, LANG, LOCALE, setLang, t } from './i18n.js';
await i18nReady; // em inglês, o dicionário chega antes da primeira tela
import { isLite, setLite } from './lite.js';
import { mediaUrl } from './media.js';
import { applyTheme, applyRememberedTheme } from './theme.js';
applyRememberedTheme(); applyRememberedPhases(); applyRememberedAward();
// amostra do tema (o quadro de Configurações → Aparência no painel): o site com o tema que o admin está escolhendo
const AMOSTRA = new URLSearchParams(location.search).has('amostra');
if (AMOSTRA) {
  try { const t = new URLSearchParams(location.search).get('th'); if (t) applyTheme(JSON.parse(t), { remember: false }); } catch {}
  addEventListener('message', e => { if (e.origin === location.origin && e.data?.theme) applyTheme(e.data.theme, { remember: false }); });
}

const app = document.getElementById('app');
applyLite();
// Palavras de cada fase: nas indicações se indica; na votação se vota; no bolão se aposta
const TERMS = {
  ind: { verb: 'indicar', Verb: 'Indicar', things: 'indicações', theThings: 'suas indicações', one: 'indicação', withOne: 'com indicação', none: 'Sem indicação', done: 'Indicações registradas!', finish: 'Finalizar indicações', review: 'Revise suas indicações', send: 'Enviar indicações', ask: 'Enviar suas indicações?', go: 'Indicar e prosseguir', my: 'Minhas indicações', start: 'Começar a indicar', enter: 'Entrar para indicar', before: 'Antes de indicar', edit: 'Editar indicações' },
  win: { verb: 'votar', Verb: 'Votar', things: 'votos', theThings: 'seus votos', one: 'voto', withOne: 'com voto', none: 'Sem voto', done: 'Votos registrados!', finish: 'Finalizar votação', review: 'Revise seus votos', send: 'Enviar votos', ask: 'Enviar seus votos?', go: 'Votar e prosseguir', my: 'Meus votos', start: 'Começar a votar', enter: 'Entrar para votar', before: 'Antes de votar', edit: 'Editar votos' },
  // fases novas (pré-listas): escolhe-se da lista publicada, em ordem de preferência
  lista: { verb: 'escolher', Verb: 'Escolher', things: 'escolhas', theThings: 'suas escolhas', one: 'escolha', withOne: 'com escolha', none: 'Sem escolha', done: 'Escolhas registradas!', finish: 'Finalizar escolhas', review: 'Revise suas escolhas', send: 'Enviar escolhas', ask: 'Enviar suas escolhas?', go: 'Escolher e prosseguir', my: 'Minhas escolhas', start: 'Começar a escolher', enter: 'Entrar para escolher', before: 'Antes de escolher', edit: 'Editar escolhas' },
  bolao: { verb: 'apostar', Verb: 'Apostar', things: 'apostas', theThings: 'suas apostas', one: 'aposta', withOne: 'com aposta', none: 'Sem aposta', done: 'Apostas registradas!', finish: 'Finalizar apostas', review: 'Revise suas apostas', send: 'Enviar apostas', ask: 'Enviar suas apostas?', go: 'Apostar e prosseguir', my: 'Minhas apostas', start: 'Começar a apostar', enter: 'Entrar para apostar', before: 'Antes de apostar', edit: 'Editar apostas' },
};
const T = () => TERMS[S.phase] || (isExtra(S.phase) ? TERMS.lista : TERMS.ind);

const S = {
  screen: 'loading', settings: null, clockOffset: 0, phase: null, next: null,
  email: '', user: '', pin: '', pinIn: '', pinErr: '', forgot: false,
  name: '', regErr: '', np1: '', np2: '', code: '', codeErr: '', via: '', invite: '', needInvite: false, cats: null, plist: {},
  rulesOk: false, cat: 0, dir: 'f', ballot: {}, saved: {}, finals: {},
  q: '', sel: -1, side: false, doneAt: null, busy: false, demoErr: '',
};

// ---------- utilidades de estado ----------
// as categorias da fase em que a pessoa pode votar (o banco manda a lista junto com a cédula: "#cats")
const order = () => (ORDER[S.phase] || []).filter(k => !S.cats || S.cats.includes(k));
// obrigatória só nas três fases de sempre (numa pré-lista, cada um escolhe o que quiser)
const isReq = k => !!CATS[k]?.req && !isExtra(S.phase);
// como indicar: nas indicações e nas fases novas, uma lista em ordem de preferência
const indLike = () => S.phase === 'ind' || isExtra(S.phase);
const keyNow = () => order()[S.cat];
const vals = k => S.ballot[k] || [];
const isDone = k => vals(k).length > 0;
// na pré-lista, nunca mais escolhas que nomes na lista publicada
const maxOf = k => (isExtra(S.phase) && S.plist?.[k]?.length ? Math.min(maxIn(k, S.phase), S.plist[k].length) : maxIn(k, S.phase));
const finals = k => sortNominees(k, S.finals[k] && S.finals[k].length ? S.finals[k] : poolOf(k).slice(0, finCount(k))); // ordem alfabética: sobrenome, país ou título (sortNominees)
const rankNow = k => isRank(k) && S.phase === 'win';
const reqMsg = k => (indLike() ? `${CATS[k].n} é obrigatória: indique pelo menos 1.` : `${CATS[k].n} é obrigatória.`);
// a capa de cada indicado: a definida no painel (a capa da votação ou, sem ela, a foto do oval); sem nenhuma, o pôster do banco
const capa = (k, v) => S.capas?.[k + '|' + v];
// a foto de um nome: a capa do painel; senão a da pessoa (nas categorias de pessoa) ou o pôster do filme; '' sem nenhuma
function photoOf(k, v) {
  const p = split(v); const film = isPair(k) ? p.sub : v;
  return capa(k, v) || (isPerson(k) ? peoplePhoto(p.main) || '' : '') || IMAGES[film]?.poster || '';
}
// sem foto: a foto genérica (o ícone de filme ou de pessoa sobre o fundo da categoria)
const genIc = k => (isPerson(k) ? I.user : I.film);
// a genérica fica sempre por baixo: se a foto não carregar (endereço que saiu do ar), ela aparece no lugar
const pimg = u => (u ? `<i class="pimg" style="background-image:url('${esc(u)}')"></i>` : '');
const coverHtml = (k, v, cls = '') => `<span class="poster gen ${cls}" style="background:${tileFor(split(v).main)}">${genIc(k)}${pimg(photoOf(k, v))}</span>`;
// nas indicações: a foto pequena ao lado do texto, como num resultado de busca
// nas indicações, só quando a maioria da categoria tem foto (sem fotos, ou quase, nenhuma aparece, nem a genérica);
// na votação e no bolão, sempre: a genérica no lugar da que falta
const thumbCache = new Map();
function thumbsOn(k) {
  if (S.phase !== 'ind') return true;
  const ver = Object.keys(PHOTOS.filmes).length + '|' + Object.keys(PHOTOS.pessoas).length + '|' + Object.keys(S.capas || {}).length;
  const key = k + '|' + ver; if (thumbCache.has(key)) return thumbCache.get(key);
  const list = (isPick(k) ? pickOpts(k) : poolOf(k)).slice(0, 400);
  const on = list.length > 0 && list.filter(v => photoOf(k, v)).length / list.length >= 0.5;
  thumbCache.set(key, on); return on;
}
const thumb = (k, v) => (thumbsOn(k) ? `<span class="nthumb gen ${isPerson(k) ? 'per' : ''}" aria-hidden="true">${genIc(k)}${pimg(photoOf(k, v))}</span>` : '');
async function loadCovers(map) {
  const out = {}; await Promise.all(Object.entries(map || {}).map(async ([key, ref]) => { const u = await mediaUrl(ref).catch(() => ''); if (u) out[key] = u; })); S.capas = out;
}
const look = k => CAT_LOOK[CATS[k]?.look] || CAT_LOOK[k] || CAT_LOOK.filme;
const nowMs = () => Date.now() + S.clockOffset;
const setSide = open => { if (!isMobile()) open = true; setSideUI(app, S, open); };
const sideOpen = () => S.side || !isMobile();

// ---------- fases ----------
function computePhase() {
  const s = S.settings; const t = nowMs();
  const ph = phaseList().map(p => [p, ...phaseDates(s, p)])
    .filter(p => p[1] && p[2]).map(p => [p[0], Date.parse(p[1]), Date.parse(p[2])]);
  const open = !s.paused && ph.find(p => t >= p[1] && t <= p[2]);
  S.phase = open ? open[0] : null;
  S.phaseEnd = open ? open[2] : null;
  S.next = ph.filter(p => p[1] > t).sort((a, b) => a[1] - b[1])[0] || null;
  // entre fases: a última que já encerrou e a seguinte na ordem (mesmo que ainda não tenha data)
  const SEQ = phaseList();
  const done = SEQ.map(p => [p, phaseDates(s, p)[1]]).filter(p => p[1] && Date.parse(p[1]) < t).map(p => p[0]);
  S.prev = open ? null : done.sort((a, b) => SEQ.indexOf(b) - SEQ.indexOf(a))[0] || null;
  S.upNext = open ? null : S.prev ? SEQ[SEQ.indexOf(S.prev) + 1] || null : (S.next?.[0] || 'ind');
}

// ---------- persistência ----------
function draftSave() { try { localStorage.setItem('na-draft', JSON.stringify({ phase: S.phase, email: S.email, ballot: S.ballot })); } catch {} }
// Sair: apaga o rascunho deste navegador e esquece o login
function forget() {
  try { localStorage.removeItem('na-draft'); } catch {}
  Object.assign(S, { email: '', user: '', pin: '', pinIn: '', pinErr: '', ballot: {}, saved: {}, q: '', name: '', np1: '', np2: '', code: '', codeErr: '', via: '', invite: '', needInvite: false, cats: null, rulesOk: false, cat: 0, side: false });
}
async function persist(k) {
  if (!k || !S.pin) return;
  const cur = JSON.stringify(vals(k));
  if (S.saved[k] === cur) return;
  try { await api.saveCategory(S.phase, S.email, S.pin, k, vals(k)); S.saved[k] = cur; }
  catch (e) { toast(e.message); }
}

// ---------- navegação ----------
// dir: 'f' (avançar: no celular a tela nova entra pela direita e a anterior recua), 'b' (voltar) ou 'i' (sem animação)
function go(screen, extra = {}) {
  // Celular com a gaveta aberta: a tela troca por baixo e a gaveta fecha deslizando (sem a troca animada)
  const drawer = S.side && isMobile();
  S.dir = 'f'; Object.assign(S, extra, { screen });
  if (drawer) { S.dir = 'i'; render(); requestAnimationFrame(() => requestAnimationFrame(() => setSide(false))); }
  else render();
}
async function goCat(i, force) {
  await persist(keyNow());
  const dir = force || (S.screen !== 'vote' || i >= S.cat ? 'f' : 'b');
  S.q = '';
  go('vote', { cat: i, dir });
}
async function next() {
  const k = keyNow();
  if (isReq(k) && !isDone(k)) return toast(reqMsg(k));
  if (S.cat >= order().length - 1) { await persist(k); return go('review'); }
  goCat(S.cat + 1);
}
// Para onde o voltar leva de cada tela (a votação volta uma categoria; a primeira volta às regras)
const BACK_TO = { email: 'welcome', pin: 'email', register: 'email', code: 'pin', newpin: 'email', rules: 'welcome', cats: 'vote', review: 'vote', demoauth: 'email' };
function back(dir = 'b') {
  if (S.screen === 'vote') {
    if (S.cat > 0) { goCat(S.cat - 1, dir); return true; }
    persist(keyNow()).then(() => go('rules', { dir })); return true;
  }
  if (BACK_TO[S.screen]) { go(BACK_TO[S.screen], { dir }); return true; }
  return false;
}

// ---------- voltar do navegador / Android e gesto da borda (como no player) ----------
// Cada tela tem uma profundidade; o histórico do navegador acompanha (avançar empilha, voltar desempilha).
// O voltar do sistema fecha primeiro o pop-up ou a gaveta aberta e só depois volta de tela.
const depth = () => ({ welcome: 0, demo: 0, email: 1, demoauth: 2, pin: 2, register: 2, code: 3, newpin: 3, rules: 1, vote: 2 + S.cat, cats: 3 + S.cat, review: 3 + S.cat }[S.screen] ?? 0);
let browserDepth = 0, ignorePop = 0;
const swipe = { pendingBack: false, backAt: 0, edgeTouchAt: 0, from: 0 };
function syncHistory() {
  if (!history.pushState) return;
  const d = depth();
  while (browserDepth < d) { browserDepth++; history.pushState({ na: browserDepth }, ''); }
  if (d < browserDepth) { const n = browserDepth - d; browserDepth = d; ignorePop++; history.go(-n); }
}
addEventListener('popstate', () => {
  if (ignorePop > 0) { ignorePop--; return; }
  browserDepth = Math.max(0, browserDepth - 1);
  const now = Date.now();
  if (closeTopPop() || (S.side && isMobile() && (setSide(false), true))) return syncHistory();
  let dir = 'b';
  if (swipe.pendingBack) swipe.pendingBack = false;
  else if (now - swipe.backAt < 1200) return syncHistory();
  else if (now - swipe.edgeTouchAt < 1500) dir = 'i'; // o Safari já animou o próprio voltar: troca sem animar de novo
  if (!back(dir)) syncHistory();
});
// Arrastar da borda esquerda (celular): a tela acompanha o dedo e, ao soltar, termina de sair
(function edgeSwipe() {
  let start = null, active = false, target = null;
  const reset = animate => {
    if (target) { const el = target; el.style.transition = animate ? 'transform .28s cubic-bezier(.22,1,.36,1)' : ''; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 300); }
    start = null; active = false; target = null;
  };
  document.addEventListener('touchstart', e => {
    if (!isMobile() || depth() === 0 || S.side || popOpen() || e.touches.length !== 1) return;
    const x = e.touches[0].clientX; if (x > 24) return;
    if (e.target.closest?.('input, textarea')) return;
    swipe.edgeTouchAt = Date.now();
    start = { x, y: e.touches[0].clientY, t: performance.now() };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!start) return;
    const dx = e.touches[0].clientX - start.x, dy = e.touches[0].clientY - start.y;
    if (!active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { start = null; return; }
      if (dx < 10) return;
      active = true; target = app.querySelector('.body, .center');
    }
    if (e.cancelable) e.preventDefault();
    if (target) target.style.transform = `translateX(${Math.max(0, dx) * 0.85}px)`;
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!start || !active) return reset(false);
    const dx = (e.changedTouches[0]?.clientX ?? start.x) - start.x; const dt = Math.max(1, performance.now() - start.t);
    if (dx > innerWidth * 0.32 || (dx > 50 && dx / dt > 0.5)) {
      swipe.from = Math.max(0, dx * 0.85); swipe.pendingBack = true; swipe.backAt = Date.now();
      start = null; active = false; target = null;
      history.back();
    } else reset(true);
  }, { passive: true });
  document.addEventListener('touchcancel', () => reset(true), { passive: true });
})();

// Arrastar na votação (celular): da direita para a esquerda avança para a próxima categoria; da esquerda para a
// direita volta. Os toques que começam nas bordas ficam com o gesto do sistema (o voltar do Android/iPhone ganha).
(function catSwipe() {
  let st = null, on = false, page = null;
  const EDGE = 28;
  const release = animate => {
    if (page) { const el = page; el.style.transition = animate ? 'transform .3s cubic-bezier(.22,1,.36,1), opacity .3s' : ''; el.style.transform = ''; el.style.opacity = ''; setTimeout(() => { el.style.transition = ''; }, 320); }
    st = null; on = false; page = null;
  };
  document.addEventListener('touchstart', e => {
    if (!isMobile() || S.screen !== 'vote' || S.side || popOpen() || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= EDGE || t.clientX >= innerWidth - EDGE) return;
    if (e.target.closest?.('input, textarea, .sugs, .mbar, .hdr')) return;
    st = { x: t.clientX, y: t.clientY, t: performance.now() };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!st) return;
    const dx = e.touches[0].clientX - st.x, dy = e.touches[0].clientY - st.y;
    if (!on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st = null; return; }
      if (Math.abs(dx) < 14) return;
      on = true; page = app.querySelector('.body .page');
    }
    if (e.cancelable) e.preventDefault();
    if (page) { page.style.transform = `translateX(${dx * 0.45}px)`; page.style.opacity = String(1 - Math.min(.35, Math.abs(dx) / innerWidth * .5)); }
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!st || !on) return release(false);
    const dx = (e.changedTouches[0]?.clientX ?? st.x) - st.x; const dt = Math.max(1, performance.now() - st.t);
    const go = Math.abs(dx) > innerWidth * 0.28 || (Math.abs(dx) > 50 && Math.abs(dx) / dt > 0.45);
    if (!go) return release(true);
    const k = keyNow();
    if (dx < 0 && isReq(k) && !isDone(k)) { release(true); return next(); } // obrigatória sem voto: volta ao lugar e avisa
    st = null; on = false; page = null;
    if (dx < 0) next(); else back('b');
  }, { passive: true });
  document.addEventListener('touchcancel', () => release(true), { passive: true });
})();

// ---------- ações de login ----------
async function submitEmail() {
  const em = S.email.trim().toLowerCase();
  if (em === 'adm') { location.href = 'admin.html'; return; }
  if (em === 'demo' && api.DEMO_ENABLED) return go('demoauth', { demoErr: '' });
  if (!/.+@.+\..+/.test(em)) return toast('Digite um e-mail válido.');
  try {
    const r = await api.checkEmail(S.phase, em);
    S.email = em;
    if (r.registered && r.reset) go('newpin', { user: r.name, via: 'admin', np1: '', np2: '', regErr: '' });
    else if (r.registered) go('pin', { user: r.name, pinIn: '', pinErr: '', forgot: false });
    else go('register', { regErr: '', name: '', np1: '', np2: '', invite: '', needInvite: !!r.invite });
  } catch (e) { toast(e.message); }
}
async function submitPin() {
  try {
    const b = await api.getBallot(S.phase, S.email, S.pinIn);
    S.pin = S.pinIn; takeBallot(b); S.saved = Object.fromEntries(Object.entries(S.ballot).map(([k, v]) => [k, JSON.stringify(v)]));
    go('rules', { rulesOk: false });
  } catch (e) {
    S.pinErr = e.message; render();
    document.querySelector('.pinwrap')?.classList.add('shake');
  }
}
// o PIN escolhido: 5 números, sem todos iguais nem sequência (o banco confere de novo)
const SEQ = '0123456789 9876543210';
const pinMsg = () => {
  if (!/^\d{5}$/.test(S.np1)) return 'O PIN tem 5 números.';
  if (/^(\d)\1{4}$/.test(S.np1) || SEQ.includes(S.np1)) return 'Escolha outro PIN: ' + PIN_RULE;
  if (S.np2.length < 5) return 'Repita o PIN no segundo campo.';
  if (S.np1 !== S.np2) return 'Os dois PINs não estão iguais. Digite de novo no segundo campo.';
  return '';
};
// PIN recusado: a mensagem fica embaixo dos campos e o campo certo volta vazio, pronto para digitar de novo
function pinError(m) {
  const repeat = /segundo campo/.test(m);
  if (repeat) S.np2 = ''; else { S.np1 = ''; S.np2 = ''; }
  S.regErr = m; S.pinBad = repeat ? 'np2' : 'np1'; S.focusNext = repeat ? 'np2' : 'np1'; render();
  document.querySelector(`.pinwrap[data-for=${S.pinBad}]`)?.classList.add('shake');
}
// entra com o PIN (depois do cadastro ou do PIN novo)
// a cédula do banco: as escolhas, mais o nome ("#nome", para o rodapé das imagens de compartilhar) e as categorias
// em que a pessoa pode votar ("#cats"; num banco sem o 11_fases_bancadas.sql não vem, e valem todas)
function takeBallot(b) {
  const out = { ...(b || {}) };
  S.fullName = out['#nome'] || '';
  S.cats = Array.isArray(out['#cats']) ? out['#cats'] : null;
  Object.keys(out).filter(k => k.startsWith('#')).forEach(k => delete out[k]);
  S.ballot = out;
}
async function enterWith(pin) {
  S.pinIn = pin; S.pin = pin; S.ballot = {};
  try { takeBallot(await api.getBallot(S.phase, S.email, pin)); } catch {}
  if (!S.fullName && S.name) { const w = S.name.trim().split(/\s+/); S.fullName = w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : w[0]; }
  S.saved = Object.fromEntries(Object.entries(S.ballot).map(([k, v]) => [k, JSON.stringify(v)]));
  S.np1 = S.np2 = '';
  go('rules', { rulesOk: false });
}
async function submitName() {
  const n = S.name.trim().replace(/\s+/g, ' '); const w = n.split(' ');
  if (w.length < 2) { S.regErr = 'Digite nome e sobrenome.'; return render(); }
  const m = pinMsg(); if (m) return pinError(m);
  try {
    if (S.needInvite && !S.invite.trim()) { S.regErr = 'Digite o código de convite que o organizador mandou.'; return render(); }
    await api.register(S.phase, S.email, n, S.np1, S.needInvite ? S.invite : null);
    S.user = w[0] + ' ' + w[w.length - 1][0].toUpperCase() + '.';
    toast('Cadastro criado.'); await enterWith(S.np1);
  } catch (e) { if (e.code === 'pin_fraco') return pinError(e.message); S.regErr = e.message; render(); }
}
async function submitNewPin() {
  const m = pinMsg(); if (m) return pinError(m);
  try {
    await api.setNewPin(S.phase, S.email, S.np1);
    if (S.via === 'email') await api.endEmailCode();
    toast('PIN novo salvo.'); await enterWith(S.np1);
  } catch (e) { if (e.code === 'pin_fraco') return pinError(e.message); S.regErr = e.message; render(); }
}
async function sendCode() {
  try { await api.sendEmailCode(S.email); toast('E-mail enviado.'); if (S.screen !== 'code') go('code', { code: '', codeErr: '' }); }
  catch (e) { toast(e.message); }
}
async function submitCode() {
  if (!/^\d{6,10}$/.test(S.code.trim())) { S.codeErr = 'Toque no link que chegou no e-mail. Só digite um código se o e-mail trouxer um.'; return render(); }
  try { await api.checkEmailCode(S.email, S.code); go('newpin', { via: 'email', np1: '', np2: '', regErr: '' }); }
  catch (e) { S.codeErr = e.message; render(); }
}
// Demonstração: confere a senha do admin (com o site configurado) e abre a escolha do que ver
async function submitDemo() {
  const em = ADMIN_EMAIL || app.querySelector('[data-bind=demoemail]')?.value.trim() || '';
  const pw = app.querySelector('[data-bind=demopw]')?.value || '';
  if (api.CONFIGURED && (!em || !pw)) { S.demoErr = 'Digite ' + (ADMIN_EMAIL ? 'a senha' : 'o e-mail e a senha') + ' do admin.'; return render(); }
  try { await api.enterDemo(em, pw); try { localStorage.removeItem('na-demo-scene'); } catch {} location.href = 'index.html'; }
  catch (e) { S.demoErr = e.message; render(); }
}
async function chooseScene(v) {
  if (v === 'reset') { try { localStorage.removeItem('na-demo-db'); localStorage.removeItem('na-draft'); localStorage.removeItem('na-tip-menu'); } catch {} return toast('Dados de demonstração reiniciados.'); }
  if (v === 'exit') { api.leaveDemo(); location.href = 'index.html'; return; }
  if (v === 'ceremony' || v === 'admin') { (await import('./mock.js')).demoLogin(); location.href = v === 'admin' ? 'admin.html' : 'cerimonia.html'; return; }
  try { localStorage.setItem('na-demo-scene', v); } catch {}
  location.href = 'index.html';
}

// ---------- ações de voto ----------
// terminou de digitar sem escolher sugestão (Enter ou saiu do campo): entra o que foi digitado.
// Se o texto é um dos títulos de um filme do banco (em qualquer idioma), entra o filme do banco; se não, entra
// como opção nova e vai para revisão.
function commitTyped(k, { focus = true, quiet = false } = {}) {
  const q = S.q.trim(); if (!q) return;
  const needsDash = CATS[k].f.includes(' - ');
  if (q.length < 3 || (needsDash && q.indexOf(' - ') <= 0)) { if (!quiet) toast(needsDash ? `Use o formato: ${CATS[k].f}` : 'Digite pelo menos 3 letras.'); return; }
  const exact = poolOf(k).find(x => searchKeys(k, x).some(t => norm(t) === norm(q)));
  addNom(k, exact || q, { focus });
}
function addNom(k, v, { focus = true } = {}) {
  v = canonical(k, v);
  const list = vals(k).slice();
  if (!v || list.some(x => norm(x) === norm(v)) || list.length >= maxOf(k)) return;
  list.push(v); S.ballot[k] = list; S.q = ''; S.sel = -1; draftSave(); render();
  if (focus) setTimeout(() => document.querySelector('.sinput')?.focus(), 30);
}
function removeAt(k, i) { const l = vals(k).slice(); l.splice(i, 1); S.ballot[k] = l; draftSave(); render(); }
function moveUp(k, i) { const l = vals(k).slice(); if (i < 1) return; [l[i - 1], l[i]] = [l[i], l[i - 1]]; S.ballot[k] = l; draftSave(); render(); }
function pick(k, v) { S.ballot[k] = vals(k)[0] === v ? [] : [v]; draftSave(); render(); }
function rankAdd(v) { const k = keyNow(); const l = vals(k); if (!l.includes(v) && l.length < maxOf(k)) { S.ballot[k] = [...l, v]; draftSave(); render(); } }

// Enviar: confirmação que nasce do botão (computador) ou cartão na base (celular)
function confirmSubmit(btn) {
  const miss = order().find(k => isReq(k) && !isDone(k)); if (miss) return toast(`Falta ${CATS[miss].n}, que é obrigatória.`);
  const n = order().filter(isDone).length;
  openPop({
    anchor: btn, title: T().ask,
    text: `${n} de ${order().length} categorias ${T().withOne}. Você ainda pode editar até o fim da fase com seu e-mail e PIN.`,
    actions: [{ label: T().send, icon: I.send, cls: 'accent', run: submitAll }, { label: 'Cancelar', icon: I.x }],
  });
}
async function submitAll() {
  for (const k of order()) await persist(k);
  S.doneAt = new Date(nowMs());
  go('done', { side: false });
}
// Compartilhar: gera a imagem para story (indicações só em texto; votos e apostas com a foto de cada escolhido)
async function share(btn) {
  const done = order().filter(isDone);
  // a imagem e o texto saem no idioma da tela (os nomes dos indicados ficam como são)
  const lines = done.map(k => `${t(CATS[k].n)}: ${vals(k).map(v => split(v).main).join(', ')}`);
  const text = t(`${T().my} no ${AWARD.nome} (${phaseName(S.phase)}):`) + '\n' + lines.join('\n');
  const items = indLike()
    ? done.map(k => ({ cat: t(CATS[k].n), values: vals(k).map(v => split(v).main) }))
    : done.map(k => {
      const one = v => { const p = split(v); return { title: p.main, photo: sharePhoto(k, v), initials: initials(p.main) }; };
      // Melhor Filme na votação: o ranking inteiro (até 10), em ordem, numa imagem só dele
      return { k, cat: t(CATS[k].n), ...one(vals(k)[0]), rank: rankNow(k) ? vals(k).slice(0, 10).map(one) : null };
    });
  if (btn) btn.classList.add('off');
  const r = await shareImage({ mode: indLike() ? 'text' : 'photos', edition: [S.fullName, S.settings?.edition].filter(Boolean).join(' · '), subtitle: t(T().my), items, fallbackText: text, theme: S.settings?.theme });
  if (btn) btn.classList.remove('off');
  if (r === 'downloaded') toast('Imagem salva. É só postar!');
  else if (r === 'text' && !navigator.share) toast('Copiado para compartilhar.');
}
// Foto redonda da imagem: a pessoa nas categorias de atuação/direção; o pôster do filme nas outras
function sharePhoto(k, v) {
  const p = split(v);
  if (isPerson(k)) return peoplePhoto(p.main) || IMAGES[p.sub]?.poster || '';
  const film = isPair(k) ? p.sub : v;
  return IMAGES[film]?.poster || IMAGES[film]?.backdrop || '';
}
// Aviso (uma vez por aparelho) de que as categorias ficam no menu lateral
function menuTip() {
  if (!isMobile()) return;
  try { if (localStorage.getItem('na-tip-menu')) return; localStorage.setItem('na-tip-menu', '1'); } catch {}
  const anchor = app.querySelector('.mmenu'); if (!anchor || S.screen !== 'vote') return;
  openPop({
    anchor, title: 'As categorias ficam no menu',
    text: `Toque no botão do canto superior esquerdo para ir a qualquer categoria, ver todas ou ${T().finish.toLowerCase()}.`,
    actions: [{ label: 'Abrir menu', icon: I.panelOpen, cls: 'accent', run: () => setSide(true) }, { label: 'Entendi', icon: I.check }],
  });
}

// ================= RENDER =================
const SHELL = new Set(['cats', 'vote', 'review']);
const SCREEN_NAME = { welcome: 'Início', email: 'E-mail', rules: 'Regras' };
function backLabel() {
  if (S.screen === 'vote') return S.cat > 0 ? CATS[order()[S.cat - 1]].n : 'Regras';
  if (S.screen === 'cats' || S.screen === 'review') return CATS[keyNow()].n;
  return SCREEN_NAME[BACK_TO[S.screen]] || 'Voltar';
}
const backPill = (cls = '') => { const l = esc(backLabel()); return `<button class="btn back ${cls}" data-act="back" aria-label="Voltar para ${l}">${I.back}<span class="bt">${l}</span></button>`; };
const actBtn = a => `<button class="btn ${a.cls ?? 'accent'} ${a.off ? 'off' : ''}" data-act="${a.act}"><span class="bl">${esc(a.label)}</span>${a.icon || ''}</button>`;
// Card clicável no estilo dos cards de idioma e coleção do player: degradê, ícone grande no canto e nome embaixo.
// Com foto (ex.: na revisão da votação), a foto vira o fundo do card.
const gcard = (lk, title, sub, attrs, cls = '', photo = '') => `<button class="gcard ${cls} ${photo ? 'photo' : ''}" ${attrs}><span class="gface" style="background:${lk.g}">${photo ? `<span class="gphoto" style="background-image:url('${esc(photo)}')"></span>` : `<span class="gicon">${lk.i}</span>`}</span><span class="gtxt"><b class="gtitle">${esc(title)}</b>${sub ? `<span class="gsub">${esc(sub)}</span>` : ''}</span></button>`;

// Telas sem menu lateral. Computador: voltar no topo e a ação principal no conteúdo.
// Celular: voltar à esquerda e a ação principal à direita, no rodapé desfocado. Sem voltar, o que precisa ser
// marcado (ex.: "Já anotei meu PIN") vai para a esquerda do rodapé.
function solo({ title, body, primary = null, back = true, left = '', extra = '', wide = '', home = false }) {
  const p = primary ? actBtn({ ...primary, cls: 'accent big' }) : '';
  if (home) { // a primeira tela (a da contagem): como sempre, sem nada no cabeçalho
    const inline = p || extra ? `<div class="row inline-act">${p}${extra}</div>` : '';
    return `<section class="center"><div class="col in" ${wide}>${body}${inline}</div></section>
    <header class="hdr solo"><div class="hmid"><div class="hm-b" aria-hidden="true"><h2>${esc(title)}</h2></div></div></header>
    ${FBLUR}<div class="mbar solo">${left}${p}</div>`;
  }
  // as outras: o molde fixo (marca no cabeçalho, título, conteúdo no meio, botões embaixo). O título e a primeira
  // frase saem do corpo e vão para o lugar deles
  let b = body.replace(BRAND, ''); let head = esc(title), sub = '';
  const m = b.match(/<h1 class="title">([\s\S]*?)<\/h1>\s*(?:<p class="p"[^>]*>([\s\S]*?)<\/p>)?/);
  if (m) { head = m[1]; sub = m[2] || ''; b = b.replace(m[0], ''); }
  // os botões: voltar (ou o da esquerda), os extras e o principal por último; "left" é só a versão curta dos extras
  const foot = `${back ? backPill() : extra ? '' : left}${extra}${p}`;
  return flow({ title: head, sub, body: b, foot, wide });
}

// Data da cerimônia (Configurações → Festa e convite): só a data e a hora; o local fica só com os admins.
// Some um dia depois da festa.
function cerCard(s) {
  const at = Date.parse(s.party_at || ''); if (!at || nowMs() > at + 864e5) return '';
  const d = new Date(at);
  const day = d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const hr = d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  return `<div class="cer-card">${I.trophy}<span class="cer-tx"><span class="cer-l">Cerimônia</span><span class="cer-d" translate="no">${esc(day.charAt(0).toUpperCase() + day.slice(1))}${LANG === 'en' ? ' at ' : ', às '}${esc(hr)}</span></span></div>`;
}
function vWelcome() {
  const s = S.settings; const target = S.phase ? S.phaseEnd : (S.next && (!S.upNext || S.next[0] === S.upNext) ? S.next[1] : null);
  const diff = Math.max(0, (target || 0) - nowMs()); const p = n => String(n).padStart(2, '0');
  const cd = target ? [[p(Math.floor(diff / 864e5)), 'dias'], [p(Math.floor(diff / 36e5) % 24), 'horas'], [p(Math.floor(diff / 6e4) % 60), 'min'], [p(Math.floor(diff / 1e3) % 60), 'seg']] : null;
  // fora de fase: diz o que encerrou e o que vem (a contagem aparece se a próxima já tiver data de início)
  // (as fases novas usam o nome que o admin deu)
  const ENDED = new Proxy({ ind: 'Indicações encerradas', win: 'Votação encerrada', bolao: 'Bolão encerrado' }, { get: (o, p) => o[p] || `${phaseName(p)}: encerrada` });
  const SOON = new Proxy({ ind: 'As indicações abrem em breve', win: 'A votação abre em breve', bolao: 'O bolão abre em breve' }, { get: (o, p) => o[p] || `${phaseName(p)} abre em breve` });
  const OPEN = new Proxy({ ind: 'Indicações abertas', win: 'Votação aberta', bolao: 'Bolão aberto' }, { get: (o, p) => o[p] || `${phaseName(p)}: aberta` });
  const chipTxt = s.paused ? 'Pausado' : S.phase ? OPEN[S.phase] : S.prev ? (S.upNext ? `${ENDED[S.prev]} · ${SOON[S.upNext].replace(/^(As|A|O) /, m => m.toLowerCase())}` : `${ENDED[S.prev]} · agora é esperar a cerimônia`) : SOON[S.upNext || 'ind'];
  const label = S.phase ? 'Esta fase encerra em' : (S.next && S.next[0] === (S.upNext || S.next[0]) ? 'Abre em' : '');
  // A estatueta grande já está acima do nome: a marca vai sem a estatueta pequena
  return solo({ title: `${AWARD.nome} ${s.edition}`, back: false, home: true,
    primary: { act: 'start', label: S.phase ? T().enter : 'Entrar', icon: I.next, off: !S.phase },
    body: `<div class="wtitle">${BRAND.replace('class="brand"', 'class="brand big"')}<h1 class="title">${esc(s.edition)}</h1></div>
    <div class="phase"><span class="dot"></span>${esc(chipTxt)}</div>
    ${cd ? `<p class="hint">${label}</p><div class="cd" id="cd">${cd.map(([v, u]) => `<div class="cdb"><span class="cdn">${v}</span><span class="cdu">${u}</span></div>`).join('')}</div>` : ''}
    ${cerCard(s)}
    <p class="p" style="max-width:460px">${esc(s.notices)}</p>
    <div class="row home-links"><a class="btn adm-link" href="admin.html">${I.lock}<span class="bl">Acesso do administrador</span></a></div>
    <div class="home-lang">${langBtn()}</div>` , wide: 'style="max-width:560px;gap:22px"' });
}
function vEmail() {
  return solo({ title: 'Entrar', primary: { act: 'email', label: 'Continuar', icon: I.next },
    body: `${BRAND}<h1 class="title">Entrar</h1>
    <p class="p">Digite seu e-mail para ${T().verb} ou editar ${T().theThings}.</p>
    <input class="field" data-bind="email" type="email" inputmode="email" autocomplete="email" enterkeyhint="go" placeholder="voce@email.com" value="${esc(S.email)}" aria-label="E-mail">` });
}
function vDemoAuth() {
  const ask = api.CONFIGURED;
  return solo({ title: 'Demonstração', primary: { act: 'demogo', label: 'Abrir demonstração', icon: I.play },
    body: `${BRAND}<h1 class="title">Demonstração</h1>
    <p class="p">${ask ? `Digite ${ADMIN_EMAIL ? 'a senha' : 'o e-mail e a senha'} do admin para abrir a versão de demonstração.` : 'O site ainda não está ligado ao banco de dados, então a demonstração abre direto.'} Nela, os dados ficam só neste navegador e nada vai para o servidor.</p>
    ${ask && !ADMIN_EMAIL ? '<input class="field" data-bind="demoemail" type="email" autocomplete="username" placeholder="E-mail do admin" aria-label="E-mail do admin">' : ''}
    ${ask ? '' + pwField('data-bind="demopw" autocomplete="current-password" enterkeyhint="go" placeholder="Senha do admin" aria-label="Senha do admin"') + '' : ''}
    ${S.demoErr ? `<p class="err">${esc(friendlyError(S.demoErr))}</p>` : ''}` });
}
function vDemo() {
  const scenes = [['ind', 'Indicações', 'Cadastro, indicações em ordem de preferência e revisão.', { i: I.ordered, g: CAT_LOOK.filme.g }],
    ['win', 'Votação', `Votar nos indicados de cada categoria${isRank(principal()) ? ` e no ranking de ${CATS[principal()]?.n || ''}` : ''}.`, { i: I.vote, g: CAT_LOOK.intl.g }],
    ['bolao', 'Bolão', 'Apostar em quem vai ganhar cada categoria.', { i: I.trophy, g: CAT_LOOK.anim.g }],
    ['ceremony', 'Apresentação ao vivo', 'A cerimônia no telão, com os resultados de exemplo.', { i: I.play, g: CAT_LOOK.atriz.g }],
    ['admin', 'Painel do admin', 'Apuração, votantes, votos, finalistas e configurações.', { i: I.settings, g: CAT_LOOK.direcao.g }]];
  return solo({ title: 'Demonstração', back: false, wide: 'style="max-width:980px;gap:20px"',
    extra: `<button class="btn" data-act="scene" data-v="reset">${I.refresh}Reiniciar dados</button><button class="btn" data-act="scene" data-v="exit">${I.logout}Sair da demonstração</button>`,
    left: `<button class="btn" data-act="scene" data-v="exit">${I.logout}<span class="bl">Sair</span></button>`,
    body: `${BRAND}<h1 class="title">Demonstração</h1><p class="p">Escolha o que você quer ver. Os dados de exemplo ficam só neste navegador.</p>
      <div class="mgrid demo">${scenes.map(([v, t, d, lk]) => gcard(lk, t, d, `data-act="scene" data-v="${v}"`, 'wide')).join('')}</div>` });
}
// os 5 quadradinhos do PIN, com o campo invisível por cima (bind: pin, np1 ou np2)
const PINV = { pin: () => S.pinIn, np1: () => S.np1, np2: () => S.np2 };
function pinField(bind, label, bad = false) {
  const v = PINV[bind]();
  const boxes = [0, 1, 2, 3, 4].map(i => `<div class="pbox ${i === v.length ? 'cur' : ''} ${bad ? 'bad' : ''}">${esc(v[i] || '')}</div>`).join('');
  return `<div class="pinwrap" data-for="${bind}">${boxes}<input class="pin-input" data-bind="${bind}" inputmode="numeric" maxlength="5" autocomplete="${bind === 'pin' ? 'current-password' : 'new-password'}" aria-label="${esc(label)}" value="${esc(v)}"></div>`;
}
function vPin() {
  return solo({ title: `Olá, ${S.user}!`, primary: { act: 'pin', label: 'Entrar', icon: I.lock },
    body: `${BRAND}<h1 class="title">Olá, ${esc(S.user)}!</h1>
    <p class="p">Digite seu PIN de 5 dígitos para editar ${T().theThings}.</p>
    ${pinField('pin', 'PIN de 5 dígitos', !!S.pinErr)}
    ${S.pinErr ? `<p class="err">${esc(friendlyError(S.pinErr))}</p>` : ''}
    <div class="row"><button class="btn" data-act="notme">${I.user}Não é você?</button><button class="btn tog ${S.forgot ? 'on' : ''}" data-act="forgot">${I.key}Esqueci meu PIN</button></div>
    ${S.forgot ? `<div class="forgot in">
      <button class="btn" data-act="sendcode">${I.mail}Trocar o PIN pelo e-mail</button>
      <p class="hint">Com o código, você cria um PIN novo. Seus votos continuam salvos.</p>
      <p class="hint">Sem acesso ao e-mail? Peça ao organizador para liberar um PIN novo e depois entre de novo com seu e-mail.</p></div>` : ''}` });
}
const PIN_RULE = '5 números, sem todos iguais nem em sequência (como 12345).';
function vRegister() {
  return solo({ title: 'Criar cadastro', primary: { act: 'name', label: 'Criar cadastro', icon: I.key },
    body: `${BRAND}<h1 class="title">Criar cadastro</h1>
    <p class="p">Primeira vez nesta fase? Digite seu nome e escolha um PIN.</p>
    <input class="field" data-bind="name" type="text" autocomplete="name" enterkeyhint="next" placeholder="Nome e sobrenome" value="${esc(S.name)}" aria-label="Nome e sobrenome">
    ${S.needInvite ? `<p class="lbl">Código de convite</p><input class="field" data-bind="invite" type="text" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="Ex.: ABCD-2345" value="${esc(S.invite)}" aria-label="Código de convite" style="text-align:center;letter-spacing:.15em">
    <p class="hint">Você está numa bancada: o organizador mandou este código para você.</p>` : ''}
    <p class="lbl">Escolha seu PIN</p>${pinField('np1', 'Escolha seu PIN')}
    <p class="lbl">Repita o PIN</p>${pinField('np2', 'Repita o PIN', S.pinBad === 'np2')}
    ${S.regErr ? `<p class="err in" role="alert">${esc(friendlyError(S.regErr))}</p>` : ''}
    <p class="hint">${PIN_RULE} Ninguém mais vê seu PIN, nem o organizador.</p>
    <p class="hint">Seu e-mail: <span style="color:var(--ink)">${esc(S.email)}</span></p>` });
}
// PIN novo: depois do código do e-mail ou quando o organizador liberou
function vNewPin() {
  return solo({ title: 'PIN novo', primary: { act: 'setpin', label: 'Salvar PIN novo', icon: I.check },
    body: `${BRAND}<h1 class="title">PIN novo</h1>
    <p class="p">${S.via === 'email' ? 'E-mail confirmado.' : 'O organizador liberou um PIN novo para você.'} Escolha seu PIN novo. Seus votos continuam salvos.</p>
    <p class="lbl">PIN novo</p>${pinField('np1', 'PIN novo')}
    <p class="lbl">Repita o PIN</p>${pinField('np2', 'Repita o PIN', S.pinBad === 'np2')}
    ${S.regErr ? `<p class="err in" role="alert">${esc(friendlyError(S.regErr))}</p>` : ''}
    <p class="hint">${PIN_RULE}</p>` });
}
function vCode() {
  return solo({ title: 'Confira o seu e-mail', primary: { act: 'code', label: 'Confirmar código', icon: I.check },
    extra: `<button class="btn" data-act="sendcode">${I.refresh}Mandar outro e-mail</button>`,
    body: `${BRAND}<h1 class="title">Confira o seu e-mail</h1>
    <p class="p">Mandamos um e-mail para <span style="color:var(--ink)">${esc(S.email)}</span>. Toque no link dele, neste aparelho, para criar um PIN novo. Se o e-mail trouxer um código, digite aqui.</p>
    <input class="field" data-bind="code" type="text" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="go" placeholder="Código (se veio no e-mail)" value="${esc(S.code)}" aria-label="Código do e-mail" style="text-align:center;letter-spacing:.3em">
    <p class="hint">${api.DEMO ? 'Na demonstração, o código é 000000.' : 'Não chegou? Olhe a caixa de spam ou mande outro e-mail.'}</p>
    ${S.codeErr ? `<p class="err">${esc(friendlyError(S.codeErr))}</p>` : ''}` });
}
function vRules() {
  // ninguém liberou nenhuma categoria desta fase para a pessoa (o organizador mudou quem vota depois do cadastro)
  if (!order().length) return solo({ title: phaseName(S.phase), primary: { act: 'home', label: 'Sair', icon: I.logout },
    body: `${BRAND}<h1 class="title">Nada para ${T().verb} agora</h1><p class="p">Nesta fase, as categorias são de outras bancadas. Se acha que é engano, fale com ${esc(AWARD.dono || 'quem organiza')}.</p>` });
  return solo({ title: T().before, primary: { act: 'rulesgo', label: T().start, icon: I.next, off: !S.rulesOk }, wide: 'style="max-width:1000px;gap:24px"',
    body: `${BRAND}<h1 class="title">${T().before}</h1>
    <div class="rules">${rulesFor(S.phase).map((r, i) => `<div class="rule"><div class="rh"><span class="rn">${i + 1}</span><b>${esc(r.t)}</b></div><p class="p">${esc(r.d)}</p></div>`).join('')}</div>
    <div class="chkrow"><button class="chk ${S.rulesOk ? 'on' : ''}" role="checkbox" aria-checked="${S.rulesOk}" aria-label="Li e entendi" data-act="rulesok">${I.checkBold}</button><span>Li e entendi</span></div>` });
}
function vDone() {
  return solo({ title: T().done, back: false, primary: { act: 'share', label: 'Compartilhar', icon: I.share },
    // os três botões numa linha só (no computador): compartilhar, editar e sair
    extra: `<button class="btn" data-act="edit">${I.pencil}<span class="bl">${T().edit}</span></button><button class="btn" data-act="home">${I.logout}<span class="bl">Sair</span></button>`, left: `<button class="btn" data-act="home">${I.logout}<span class="bl">Sair</span></button>`,
    body: `<span class="statue">${AWARD_A}</span><h1 class="title">${T().done}</h1><p class="p">Registradas em ${esc(fmtDateTime(S.doneAt))}. Dá para editar até o fim da fase.</p>
`, wide: 'style="max-width:620px"' }).replace('Registradas em', S.phase === 'win' ? 'Registrados em' : 'Registradas em');
}
function catStatus(k) {
  const n = vals(k).length;
  if (isExtra(S.phase)) return n ? `${n} de ${maxOf(k)} escolhidos` : T().none;
  if (S.phase === 'ind') return n ? `${n} de ${maxOf(k)} indicados` : (isReq(k) ? 'Obrigatória' : 'Sem indicações');
  if (rankNow(k)) return n ? `Ranking com ${n}` : (isReq(k) ? 'Obrigatória' : T().none);
  return n ? split(vals(k)[0]).main : (isReq(k) ? 'Obrigatória' : T().none);
}

// ----- telas com menu lateral (categorias, votação e revisão) -----
// troca de idioma: o botão diz o outro idioma, escrito nele mesmo (não passa pelo tradutor)
const langBtn = (cls = 'btn adm-link') => `<button class="${cls}" data-act="lang" translate="no">${I.globe}<span class="bl">${LANG === 'en' ? 'Português' : 'English'}</span></button>`;
function sideHtml() {
  const done = order().filter(isDone).length;
  const subs = order().map((x, i) => `<button class="sitem sub ${S.screen === 'vote' && i === S.cat ? 'cur' : ''}" data-act="cat" data-i="${i}">${look(x).i}<span class="sl">${esc(CATS[x].n)}</span>${isDone(x) ? `<span class="sok" aria-label="${T().withOne}">${I.check}</span>` : ''}</button>`).join('');
  const open = sideOpen();
  return `<nav class="side ${open ? 'open' : ''}" id="side" aria-label="Menu">
    <div class="side-panel" ${open ? '' : 'inert'}><div class="side-inner">
      <div class="side-top">${BRAND}<button class="side-min" data-act="side" aria-label="Minimizar menu">${I.panelClose}</button></div>
      <div class="side-nav">
        <button class="sitem" data-act="home">${I.home}<span class="sl">Início</span></button>
        <button class="sitem ${S.screen === 'cats' ? 'cur' : ''}" data-act="cats">${I.grid}<span class="sl">Categorias</span><span class="scount">${done}/${order().length}</span></button>
      </div>
      <div class="side-list" data-scroll-fade>${subs}</div>
      <div class="side-foot"><button class="sitem ${S.screen === 'review' ? 'cur' : ''}" data-act="review">${I.send}<span class="sl">${T().finish}</span></button>
        <button class="sitem" data-act="opts" aria-haspopup="dialog">${I.settings}<span class="sl">Opções</span></button></div>
    </div></div>
  </nav>`;
}
function shell({ title, prog, bar, action, body }) {
  const act = action ? actBtn(action) : '';
  // O fundo fica atrás do menu e da tela; no celular a tela leva uma cópia dele, para deslizar por cima da gaveta
  return `<div class="shell ${sideOpen() ? 'side-open' : ''}">
    ${bg()}
    ${sideHtml()}
    <div class="stage">
      ${bg()}
      ${HBLUR}
      <header class="hdr">
        <button class="btn icon mmenu" data-act="side" data-side aria-label="Abrir menu" aria-expanded="${sideOpen()}">${I.panelOpen}</button>
        <div class="hleft">${backPill()}</div>
        <div class="hmid"><div class="hm-a">${BRAND}<div class="prog"><span>${esc(prog)}</span>${bar != null ? `<span class="bar"><i style="width:${bar}%"></i></span>` : ''}</div></div><div class="hm-b" aria-hidden="true"><h2>${esc(title)}</h2></div></div>
        <div class="hact">${act}</div>
      </header>
      <div class="body"><div class="page enter-${S.dir}">${body}</div></div>
      ${FBLUR}
      <div class="mbar">${backPill()}${act}</div>
      <button class="scrim" data-act="side" tabindex="-1" aria-label="Fechar menu"></button>
    </div>
  </div>`;
}

function vCats() {
  const done = order().filter(isDone).length;
  const cards = order().map((k, i) => gcard(look(k), CATS[k].n, catStatus(k), `data-act="cat" data-i="${i}"`, isDone(k) ? 'done' : (isReq(k) ? 'req' : ''))).join('');
  return shell({
    title: 'Categorias', prog: `${phaseName(S.phase)} · ${done} de ${order().length} ${T().withOne}`,
    action: { label: 'Revisar e enviar', icon: I.list, act: 'review' },
    body: `<div class="phead"><h1 class="title">Categorias</h1><p class="sub">${reqText()}Escolha uma categoria para ${T().verb}.</p></div>
      <div class="wrap cgrid">${cards}</div>`,
  });
}

// Indicações: espaços para digitar. Mover e remover ficam no cabeçalho de cada card, à direita
function slotsHtml(k) {
  if (isPick(k)) return pickHtml(k);
  const c = CATS[k]; const max = maxOf(k); const list = vals(k); let h = '';
  list.forEach((v, i) => {
    const p = split(v); const unknown = !poolOf(k).some(x => norm(x) === norm(v));
    h += `<div class="sw ${i % 5 === 4 ? 'right' : ''}"><div class="slot"><div class="shead"><span class="num">${i + 1}º</span>${i === 0 ? '<span class="fav">Favorito</span>' : ''}${unknown ? '<span class="unk">Para revisão</span>' : ''}
      <span class="sacts">${i > 0 ? `<button class="mini" data-act="up" data-i="${i}" aria-label="Mover ${esc(p.main)} para a frente">${isMobile() ? I.up : I.left}</button>` : ''}<button class="mini" data-act="rm" data-i="${i}" aria-label="Remover ${esc(p.main)}">${I.x}</button></span></div>
      <div class="sbody">${thumb(k, v)}<span class="mtxt"><span class="mm">${esc(p.main)}</span><span class="ms">${esc(describe(k, v))}</span></span></div></div></div>`;
  });
  for (let i = list.length; i < max; i++) {
    if (i === list.length) h += `<div class="sw ${i % 5 === 4 ? 'right' : ''}"><div class="slot live"><div class="shead"><span class="num">${i + 1}º</span>${i === 0 ? '<span class="fav">Favorito</span>' : ''}</div>
      <input class="sinput" data-bind="q" aria-label="${i + 1}ª indicação" placeholder="${esc(c.f)}" autocomplete="off" enterkeyhint="next" value="${esc(S.q)}"><p class="warnline" id="warn"></p></div><div class="sugs" id="sugs" role="listbox"></div></div>`;
    else h += `<div class="sw"><button class="slot ghost" data-act="focus"><div class="shead"><span class="num">${i + 1}º</span></div><span class="ph">${esc(c.f)}</span></button></div>`;
  }
  return `<div class="wrap grid5">${h}</div>`;
}
// Pré-lista (Filme Internacional nas indicações), como o ranking de Melhor Filme na votação: as posições no alto
// (cada uma com o seu X para tirar) e a lista embaixo; o filme escolhido vira "2º na sua lista" e sai da escolha.
function pickHtml(k) {
  const max = maxOf(k); const list = vals(k); let slots = '';
  for (let i = 0; i < max; i++) {
    const t = list[i]; const active = i === list.length;
    slots += `<div class="rslot ${t ? 'filled' : (active ? 'active' : 'empty')}"><span class="rnum">${i + 1}º</span>${t
      ? `<span class="rrow">${thumb(k, t)}<span class="rt">${esc(t)}${describe(k, t) ? `<small>${esc(describe(k, t))}</small>` : ''}</span></span>${slotActs(t, i, 'rm')}`
      : `<span class="rph">${active ? (i === 0 ? 'Seu favorito' : 'Escolha') : ''}</span>`}</div>`;
  }
  const opts = pickOpts(k).map(v => { const at = list.findIndex(x => norm(x) === norm(v)); const d = describe(k, v);
    return at >= 0
      ? `<div class="pchip placed">${thumb(k, v)}<span class="pn">${at + 1}º</span><span class="pt"><b>${esc(v)}</b><small>na sua lista</small></span></div>`
      : `<button class="pchip ${list.length >= max ? 'off' : ''}" data-act="pchip" data-v="${esc(v)}" aria-label="Colocar ${esc(v)} em ${list.length + 1}º lugar">${thumb(k, v)}<span class="pt"><b>${esc(v)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></button>`; }).join('');
  return `<div class="wrap" style="display:flex;flex-direction:column;gap:16px"><div class="grid10">${slots}</div>
    <div class="label">${pickOpts(k).length} ${isExtra(S.phase) ? 'na lista' : 'pré-selecionados'}</div><div class="plist">${opts}</div></div>`;
}
// Categoria em que se escolhe numa pré-lista (em vez de digitar)
// (numa fase nova, sempre: as opções são a lista que o admin publicou)
const isPick = k => isExtra(S.phase) || (S.phase === 'ind' && CATS[k].fechada && !!listOf(k)?.length);
const pickOpts = k => (isExtra(S.phase) ? S.plist[k] || [] : listOf(k) || []);
function pickToggle(k, v) {
  const l = vals(k).slice(); const at = l.findIndex(x => norm(x) === norm(v));
  if (at >= 0) return; if (l.length < maxOf(k)) l.push(v); else return toast(`Você já escolheu ${maxOf(k)}. Tire um da lista para trocar.`);
  S.ballot[k] = l; draftSave(); render();
}
// Linha de baixo da sugestão: o título em inglês/original e o ano (para quem digita o título em outro idioma)
function sugSub(k, x) {
  if (isPair(k)) return describe(k, x);
  // filme: a descrição (país ou direção) e o título em outro idioma, para quem digitou em inglês ou no original
  const m = META[x] || {}; const d = describe(k, x);
  return [d, ...(m.ano && !String(d).includes(m.ano) ? [m.ano] : [])].filter(Boolean).join(' · ');
}
// os títulos do filme nos outros idiomas (original, inglês, Brasil), só os que existem e são diferentes
function altTitles(k, x) {
  const film = isPair(k) ? (String(x).includes(' - ') ? String(x).slice(String(x).indexOf(' - ') + 3) : '') : x;
  const t = titlesOf(film); if (!t.length) return '';
  return t.map(([, v]) => esc(v)).join(' · '); // só os títulos, em cinza, logo abaixo do título em português
}
function sugsHtml(k) {
  const q = S.q.trim(); if (!q) return '';
  const sg = suggest(poolOf(k), q, vals(k), x => searchKeys(k, x)); const needsDash = CATS[k].f.includes(' - ');
  let h = sg.approx ? '<div class="ptitle">Você quis dizer</div>' : '';
  h += sg.list.map((o, i) => { const p = split(o.x); const alt = altTitles(k, o.x); const sub = sugSub(k, o.x);
    return `<button class="sug ${i === S.sel ? 'hi' : ''}" role="option" data-act="sug" data-v="${esc(o.x)}">${thumb(k, o.x)}<span class="mtxt"><span class="mm">${esc(p.main)}</span>${alt ? `<span class="ms alt">${alt}</span>` : ''}${sub ? `<span class="ms">${esc(sub)}</span>` : ''}</span></button>`; }).join('');
  return h;
}
function updateSugs() {
  const k = keyNow(); const box = document.getElementById('sugs'); if (!box) return;
  box.classList.remove('out'); clearTimeout(sugT);
  box.innerHTML = sugsHtml(k);
  const w = document.getElementById('warn'); const q = S.q.trim();
  if (w) w.textContent = CATS[k].f.includes(' - ') && q.length > 2 && !q.includes(' - ') && !suggest(poolOf(k), q, vals(k), x => searchKeys(k, x)).list.length ? `Use o formato: ${CATS[k].f}` : '';
}
// Sugestões fecham ao clicar ou tocar fora do campo (como os pop-ups do player) e voltam ao focar nele
let sugT;
function closeSugs() {
  const box = document.getElementById('sugs'); if (!box || !box.innerHTML) return;
  box.classList.add('out'); clearTimeout(sugT);
  sugT = setTimeout(() => { box.innerHTML = ''; box.classList.remove('out'); }, 150);
}
// Indicados (cards como os de audiobook do player: capa arredondada e o nome embaixo, sem placa)
function choicesHtml(k) {
  const sw = S.phase === 'bolao' ? 'Sua aposta' : 'Seu voto';
  return `<div class="wrap grid5 choices">${finals(k).map(v => { const p = split(v); const sel = vals(k)[0] === v; return `<button class="card ${sel ? 'sel' : ''}" aria-pressed="${sel}" data-act="pick" data-v="${esc(v)}"><span class="pwrap">${coverHtml(k, v)}<span class="selmark" aria-label="${sw}">${I.checkBold}</span></span><span class="ct">${esc(p.main)}</span><span class="cs">${esc(describe(k, v))}</span></button>`; }).join('')}</div>`;
}
// Botões de cada posição preenchida, sempre visíveis: subir uma posição (a partir da 2ª) e tirar
function slotActs(t, i, rm) {
  return `<span class="ract">${i > 0 ? `<button class="mini" data-act="up" data-i="${i}" aria-label="Subir ${esc(t)} para o ${i}º lugar">${isMobile() ? I.up : I.left}</button>` : ''}<button class="mini" data-act="${rm}" data-i="${i}" aria-label="Tirar ${esc(t)} desta posição">${I.x}</button></span>`;
}
function rankHtml(k) {
  const r = vals(k); let slots = '';
  for (let i = 0; i < maxOf(k); i++) {
    const t = r[i]; const active = i === r.length;
    slots += `<div class="rslot ${t ? 'filled' : (active ? 'active' : 'empty')}"><span class="rnum">${i + 1}º</span>${t ? `<span class="rt">${esc(t)}</span>${slotActs(t, i, 'rrm')}` : `<span class="rph">${active ? (i === 0 ? 'Seu favorito' : 'Escolha') : ''}</span>`}</div>`;
  }
  const films = finals(k).map(v => { const at = r.indexOf(v); return at < 0
    ? `<button class="card" data-act="radd" data-v="${esc(v)}" aria-label="Colocar ${esc(v)} em ${r.length + 1}º lugar"><span class="pwrap">${coverHtml(k, v, 'small')}</span><span class="ct">${esc(v)}</span><span class="cs">${esc(describe(k, v))}</span></button>`
    : `<div class="placed"><b>${at + 1}º</b>no ranking</div>`; }).join('');
  return `<div class="wrap" style="display:flex;flex-direction:column;gap:16px"><div class="grid10">${slots}</div><div class="grid10 films">${films}</div></div>`;
}
function vVote() {
  const k = keyNow(); const c = CATS[k]; const isInd = indLike(); const max = maxOf(k); const req = isReq(k);
  const has = isDone(k); const last = S.cat === order().length - 1;
  const label = last ? 'Revisar' : (has || req ? (isMobile() ? 'Prosseguir' : T().go) : 'Pular');
  const icon = last ? I.list : (has || req ? I.next : I.skip);
  const cls = has || last ? 'accent' : (req ? 'accent off' : '');
  const tap = isMobile() ? 'Toque' : 'Clique';
  const how = isExtra(S.phase) ? (pickOpts(k).length ? `Escolha até ${max} da lista, em ordem de preferência: o 1º é o seu favorito. Não precisa escolher ${max}.` : 'A lista desta categoria ainda não foi publicada. Volte mais tarde.')
    : isInd ? (isPick(k) ? `Escolha até ${max} dos pré-selecionados, em ordem de preferência: o 1º é o seu favorito. Não precisa escolher ${max}.`
      : `Indique de 1 a ${max}, em ordem de preferência: o 1º é o seu favorito.${req ? ' Pelo menos 1 é obrigatório.' : ' Categoria opcional.'}`)
    : (rankNow(k) ? `${tap} nos indicados na ordem da sua preferência. Só o 1º lugar é obrigatório.`
      : `Escolha seu favorito entre os indicados. ${tap} de novo para desmarcar.`);
  const bolao = S.phase === 'bolao';
  const info = [['O que avaliar', c.av, ''], [isExtra(S.phase) ? 'Como escolher' : isInd ? 'Como indicar' : 'Como votar', how, '']];
  if (isInd && !isPick(k)) info.push(['Como digitar', c.f, 'ex.: ' + c.ex]);
  if (isInd && (!isPick(k) || c.el)) info.push(['Elegíveis', isPick(k) ? c.el : `${c.eleg === 'br' ? ELIGIBILITY.br : c.eleg || AWARD.elegCurto || ELIGIBILITY.short}${c.el ? ' ' + c.el : ''}`, '']);
  let content;
  const infoHtml = bolao ? '' : `<div class="wrap"><div class="info ${info.length === 2 ? 'two' : info.length === 4 ? 'four' : ''}">${info.map(([t, d, ex]) => `<div><div class="label">${t}</div><p class="p">${esc(d)}${ex ? `<span class="ex">${esc(ex)}</span>` : ''}</p></div>`).join('')}</div></div>`;
  if (isInd) content = slotsHtml(k);
  else if (rankNow(k)) content = rankHtml(k);
  else content = choicesHtml(k);
  return shell({
    title: c.n, prog: `${phaseName(S.phase)} · ${S.cat + 1} de ${order().length}`, bar: Math.round((S.cat + 1) / order().length * 100),
    action: { label, icon, cls, act: 'next' },
    body: `<div class="phead"><h1 class="title">${esc(c.n)}</h1><p class="sub">${bolao ? 'Escolha quem você acha que vai ganhar.' : esc(c.d)}</p></div>
      ${infoHtml}
      ${content}`,
  });
}
// Foto do voto (na votação e no bolão): a da pessoa nas categorias de atuação/direção; a do filme nas outras
function votePhoto(k) {
  if (indLike() || !isDone(k)) return '';
  const v = vals(k)[0]; const p = split(v);
  if (isPerson(k)) return peoplePhoto(p.main) || IMAGES[p.sub]?.backdrop || '';
  const film = isPair(k) ? p.sub : v;
  return IMAGES[film]?.backdrop || IMAGES[film]?.poster || '';
}
function vReview() {
  // cada cartão mostra todos os escolhidos, um por linha (10 em duas colunas); a letra se ajusta ao cartão
  const cards = order().map((k, i) => { const d = isDone(k); const vs = vals(k);
    const list = vs.length > 1 ? `<ol class="rvlist ${vs.length > 5 ? 'two' : ''}">${vs.map((v, j) => `<li><span class="rn">${j + 1}</span><span class="rt">${esc(split(v).main)}</span></li>`).join('')}</ol>` : '';
    const html = gcard(look(k), CATS[k].n, d ? (list ? '' : split(vs[0]).main) : (isReq(k) ? `Obrigatória: ainda ${T().none.toLowerCase()}` : T().none), `data-act="cat" data-i="${i}"`, 'wide rvcard ' + (list ? 'many ' : '') + (d ? 'done' : (isReq(k) ? 'req' : 'empty')), list ? '' : votePhoto(k));
    return list ? html.replace('</span></button>', `${list}</span></button>`) : html; }).join('');
  return shell({
    title: T().review, prog: `${phaseName(S.phase)} · ${order().filter(isDone).length} de ${order().length} ${T().withOne}`,
    action: { label: T().send, icon: I.send, cls: 'accent' + (order().every(k => !isReq(k) || isDone(k)) ? '' : ' off'), act: 'submit' },
    body: `<div class="phead"><h1 class="title">${T().review}</h1><p class="sub">Escolha uma categoria para mudar.</p></div>
      <div class="wrap rv">${cards}</div>`,
  });
}

installScroll(app);

let last = { screen: null, cat: null };
function render() {
  const views = { welcome: vWelcome, email: vEmail, demoauth: vDemoAuth, demo: vDemo, pin: vPin, register: vRegister, newpin: vNewPin, code: vCode, rules: vRules, cats: vCats, vote: vVote, review: vReview, done: vDone };
  if (S.screen === 'loading') { app.innerHTML = bg() + '<section class="center"><p class="hint">Carregando…</p></section>'; return; }
  const focusBind = document.activeElement?.dataset?.bind;
  // Redesenho da mesma tela: mantém a rolagem (da tela e do menu) e não repete as animações de entrada
  const screenChanged = S.screen !== last.screen; const changed = screenChanged || S.cat !== last.cat;
  const oldSc = app.querySelector('.body, .center');
  const keep = changed ? 0 : (oldSc?.scrollTop || 0);
  const keepSide = app.querySelector('.side-list')?.scrollTop || 0;
  // Celular: a tela que sai continua visível durante a troca (recua ao avançar; sai pela direita ao voltar)
  const animNav = changed && last.screen && S.dir !== 'i' && isMobile() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ghost = null, ghostTop = 0;
  if (animNav && oldSc) { ghost = oldSc.cloneNode(true); ghostTop = oldSc.scrollTop; }
  app.classList.toggle('same-screen', !screenChanged); app.classList.toggle('no-anim', !changed || S.dir === 'i');
  app.classList.toggle('dir-b', S.dir === 'b');
  app.classList.remove('scrolled');
  const isShell = SHELL.has(S.screen);
  // Computador: o menu lateral surge ao entrar nas telas com menu (e fica sempre à vista nelas)
  app.classList.toggle('shell-in', isShell && !!last.screen && !SHELL.has(last.screen) && S.dir !== 'i');
  app.innerHTML = (isShell ? '' : bg()) + views[S.screen]() + (isShell ? '' : HBLUR);
  last = { screen: S.screen, cat: S.cat };
  const sc = app.querySelector('.body, .center');
  if (sc) { if (keep) sc.scrollTop = keep; syncHeader(app, sc); }
  if (ghost && sc) {
    ghost.classList.add('navghost', S.dir === 'b' ? 'pop' : 'push');
    ghost.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    ghost.querySelectorAll('[data-bind],[data-act]').forEach(e => { e.removeAttribute('data-bind'); e.removeAttribute('data-act'); });
    ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true; ghost.style.transform = '';
    ghost.style.setProperty('--from', swipe.from + 'px'); swipe.from = 0;
    sc.parentElement.appendChild(ghost); ghost.scrollTop = ghostTop;
    setTimeout(() => ghost.remove(), 650);
  }
  const sl = app.querySelector('.side-list');
  if (sl) {
    sl.scrollTop = keepSide;
    // a categoria atual fica visível na lista do menu
    const cur = sl.querySelector('.cur'); if (cur && changed && (cur.offsetTop < sl.scrollTop || cur.offsetTop + cur.offsetHeight > sl.scrollTop + sl.clientHeight)) sl.scrollTop = cur.offsetTop - sl.clientHeight / 2;
    fadeEdges(sl);
  }
  if (S.screen === 'vote' && S.phase === 'ind') updateSugs();
  const auto = { email: '[data-bind=email]', pin: '[data-bind=pin]', register: '[data-bind=name]', newpin: '[data-bind=np1]', code: '[data-bind=code]', demoauth: '[data-bind=demoemail],[data-bind=demopw]' }[S.screen];
  const want = S.focusNext; S.focusNext = null;
  const el = want ? document.querySelector(`[data-bind=${want}]`) : focusBind ? document.querySelector(`[data-bind=${focusBind}]`) : (auto && !isMobile() ? document.querySelector(auto) : null);
  if (el) { el.focus({ preventScroll: true }); if (el.setSelectionRange && el.type !== 'email' && el.type !== 'password') el.setSelectionRange(el.value.length, el.value.length); }
  syncHistory();
}

// ================= EVENTOS =================
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.classList.contains('off') && !['rulesgo', 'next', 'submit', 'start', 'pchip'].includes(b.dataset.act)) return;
  const a = b.dataset.act; const i = +b.dataset.i; const v = b.dataset.v; const k = S.screen === 'vote' ? keyNow() : null;
  switch (a) {
    case 'start': if (S.phase) go('email'); else toast('Nenhuma fase aberta agora.'); break;
    case 'back': back(); break; // o histórico do navegador acompanha em render()
    case 'email': submitEmail(); break;
    case 'demogo': submitDemo(); break;
    case 'scene': chooseScene(v); break;
    case 'pin': submitPin(); break;
    case 'notme': go('email', { dir: 'b' }); break;
    case 'forgot': S.forgot = !S.forgot; render(); break;
    case 'sendcode': sendCode(); break;
    case 'code': submitCode(); break;
    case 'setpin': submitNewPin(); break;
    case 'name': submitName(); break;
    case 'rulesok': S.rulesOk = !S.rulesOk; render(); break;
    case 'rulesgo': if (!S.rulesOk) { toast('Marque “Li e entendi” para começar.'); break; } go('vote', { cat: 0 }); setTimeout(menuTip, 650); break;
    case 'cat': goCat(i); break;
    case 'cats': await persist(k); go('cats'); break;
    case 'review': await persist(k); go('review'); break;
    case 'home': await persist(k); forget(); go('welcome', { dir: 'b' }); break;
    case 'next': next(); break;
    case 'side': setSide(!S.side); break;
    case 'lang': setLang(LANG === 'en' ? 'pt' : 'en'); break;
    // o idioma e a versão leve ficam juntos em Opções (o menu lateral fica só com a votação)
    case 'opts': {
      // cada ajuste abre a sua lista (a setinha e o valor de agora em cinza, como nos outros apps)
      const lite = on => { if (on !== isLite()) { setLite(on); toast(on ? 'Versão leve ligada neste aparelho: sem desfoque, brilhos e luzes animadas.' : 'Versão leve desligada.'); render(); } };
      const pick = v => (v === 'pt' || v === 'en' ? (v !== LANG && setLang(v)) : lite(v === 'on'));
      openPop({ anchor: b, title: 'Opções', onPick: pick, options: [
        { label: 'Versão leve', value: 'lite', icon: I.sparkles, value_label: isLite() ? 'Ligada' : 'Desligada', next: { title: 'Versão leve', onPick: pick, options: [
          { label: 'Ligada', value: 'on', icon: I.sparkles, selected: isLite(), sub: 'Sem desfoque, brilhos e luzes animadas' }, { label: 'Desligada', value: 'off', icon: I.sparkles, selected: !isLite() }] } },
        { label: 'Idioma', value: 'lang', icon: I.globe, value_label: LANG === 'en' ? 'English' : 'Português', next: { title: 'Idioma', onPick: pick, options: [
          { label: 'Português', value: 'pt', icon: I.globe, selected: LANG !== 'en' }, { label: 'English', value: 'en', icon: I.globe, selected: LANG === 'en' }] } }] });
      break; }
    case 'lite': setLite(!isLite()); toast(isLite() ? 'Versão leve ligada neste aparelho: sem desfoque, brilhos e luzes animadas.' : 'Versão leve desligada.'); render(); break;
    case 'focus': document.querySelector('.sinput')?.focus(); break;
    case 'sug': addNom(k, v); break;
    case 'up': moveUp(k, i); break;
    case 'rm': removeAt(k, i); break;
    case 'pick': pick(k, v); break;
    case 'pchip': pickToggle(k, v); break;
    case 'radd': rankAdd(v); break;
    case 'rrm': removeAt(keyNow(), i); break;
    case 'submit': confirmSubmit(b); break;
    case 'share': share(b); break;
    case 'edit': go('cats', { dir: 'b' }); break;
  }
});
app.addEventListener('mousedown', e => { if (e.target.closest('.sug')) e.preventDefault(); }); // não perde o foco do campo
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.slot.live, #sugs')) closeSugs(); }, true);
// saiu do campo sem escolher nada: o que foi digitado entra (tocar numa sugestão não tira o foco do campo)
app.addEventListener('focusout', e => { if (e.target.dataset?.bind === 'q' && S.q.trim() && S.screen === 'vote') setTimeout(() => { if (S.q.trim() && document.activeElement !== e.target) commitTyped(keyNow(), { focus: false, quiet: true }); }, 120); });
// os quadradinhos do PIN: tocar em qualquer um põe o cursor no fim (dá para apagar e digitar de novo)
const pinEnd = t => { if (t?.classList?.contains('pin-input')) requestAnimationFrame(() => { try { t.setSelectionRange(t.value.length, t.value.length); } catch {} }); };
app.addEventListener('click', e => pinEnd(e.target));
app.addEventListener('focusin', e => { pinEnd(e.target); });
app.addEventListener('focusin', e => { if (e.target.dataset?.bind === 'q' && S.q) updateSugs(); });
app.addEventListener('input', e => {
  const t = e.target; const b = t.dataset.bind; if (!b) return;
  if (b === 'email') S.email = t.value;
  if (b === 'name') S.name = t.value;
  if (b === 'invite') S.invite = t.value;
  if (b in PINV) {
    t.value = t.value.replace(/\D/g, '').slice(0, 5); const v = t.value;
    if (b === 'pin') { S.pinIn = v; S.pinErr = ''; } else { S[b] = v; if (S.regErr) { S.regErr = ''; S.pinBad = ''; app.querySelector('.err[role=alert]')?.remove(); } }
    t.closest('.pinwrap').querySelectorAll('.pbox').forEach((x, i) => { x.textContent = v[i] || ''; x.classList.toggle('cur', i === v.length); x.classList.remove('bad'); });
    // o primeiro PIN completo passa para o campo de repetir
    if (b === 'np1' && v.length === 5) app.querySelector('[data-bind=np2]')?.focus();
  }
  if (b === 'code') { S.code = t.value.replace(/\D/g, '').slice(0, 10); S.codeErr = ''; }
  if (b === 'q') { S.q = t.value; S.sel = -1; updateSugs(); } // nenhuma sugestão marcada até usar as setas
});
app.addEventListener('keydown', e => {
  const b = e.target.dataset?.bind; if (!b) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    if (b === 'email') submitEmail(); else if (b === 'pin') submitPin(); else if (b === 'code') submitCode(); else if (b === 'np1' || b === 'np2' || b === 'name' || b === 'invite') (S.screen === 'newpin' ? submitNewPin() : submitName()); else if (b === 'demopw' || b === 'demoemail') submitDemo();
    else if (b === 'q') { const k = keyNow(); const sg = suggest(poolOf(k), S.q, vals(k), x => searchKeys(k, x)); if (S.sel >= 0 && sg.list.length) addNom(k, sg.list[Math.min(S.sel, sg.list.length - 1)].x); else commitTyped(k); }
  } else if (b === 'q' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault(); S.sel = Math.max(0, S.sel + (e.key === 'ArrowDown' ? 1 : -1)); updateSugs();
  } else if (b === 'q' && e.key === 'Escape') { S.q = ''; e.target.value = ''; updateSugs(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.side && isMobile() && !popOpen() && !e.target.dataset?.bind) setSide(false); });
// atalho para o painel do admin: Ctrl + Alt + A
document.addEventListener('keydown', e => { if (e.ctrlKey && e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); location.href = 'admin.html'; } });
let wasMobile = isMobile();
addEventListener('resize', () => { const m = isMobile(); if (m !== wasMobile) { wasMobile = m; if (S.screen !== 'loading') render(); } else fadeEdges(app.querySelector('.side-list')); });

// relógio da contagem regressiva
setInterval(() => {
  if (S.screen !== 'welcome' || !S.settings) return;
  const before = S.phase; computePhase();
  if (before !== S.phase) return render();
  const cd = document.getElementById('cd'); if (!cd) return;
  const target = S.phase ? S.phaseEnd : (S.next && (!S.upNext || S.next[0] === S.upNext) ? S.next[1] : null); const diff = Math.max(0, target - nowMs()); const p = n => String(n).padStart(2, '0');
  const v = [p(Math.floor(diff / 864e5)), p(Math.floor(diff / 36e5) % 24), p(Math.floor(diff / 6e4) % 60), p(Math.floor(diff / 1e3) % 60)];
  cd.querySelectorAll('.cdn').forEach((el, i) => { el.textContent = v[i]; });
}, 1000);

// App instalável e painel sem internet: o service worker é registrado em api.js (vale para as três páginas)

// ---------- início ----------
(async function init() {
  render();
  // Demonstração ligada e sem cena escolhida: abre a escolha do que ver
  let scene = null; try { scene = localStorage.getItem('na-demo-scene'); } catch {}
  if (api.DEMO && !scene && !AMOSTRA) { S.settings = { edition: '' }; return go('demo', { dir: 'i' }); }
  try {
    S.settings = await api.getSettings();
    if (!AMOSTRA) applyTheme(S.settings?.theme); // o tema da edição (cores, cor dos textos e fonte)
    applyPhases(S.settings?.phases); // as fases novas (pré-listas), antes da premiação: as categorias dizem em quais estão
    applyAward(S.settings?.award); document.title = AWARD.nome; // a premiação: nome, marca, categorias e regras
    loadCatalog(S.settings?.award).then(() => { if (Object.keys(PHOTOS.filmes).length || Object.keys(PHOTOS.pessoas).length) render(); }); // o banco de filmes e pessoas enviado pelo admin (sem ele, o padrão), com as fotos
    await loadCovers(S.settings?.award?.capas); // as capas dos indicados escolhidas no painel
    S.clockOffset = Date.parse(S.settings.now) - Date.now(); // relógio do servidor
    computePhase();
    S.finals = await api.getFinalists();
    if (isExtra(S.phase)) S.plist = await api.getPhaseList(S.phase); // as opções da pré-lista aberta
    // voltou pelo link do "Esqueci meu PIN": o e-mail já está confirmado, direto para o PIN novo
    const viaLink = await api.linkEmail();
    if (viaLink === 'erro') toast('O link do e-mail venceu. Peça outro em Esqueci meu PIN.');
    else if (viaLink && S.phase) return go('newpin', { dir: 'i', email: viaLink, via: 'email', np1: '', np2: '', regErr: '' });
    go('welcome', { dir: 'i' });
  } catch (e) {
    // Site ainda sem banco: avisa e oferece a demonstração (útil para testar no computador)
    app.innerHTML = bg() + `<section class="center"><div class="col in"><h1 class="title">${api.CONFIGURED ? 'Ops' : 'Quase lá'}</h1><p class="p">${esc(friendlyError(e.message))}</p>
      ${api.CONFIGURED ? '<p class="hint">Tente de novo em instantes.</p>' : api.DEMO_ENABLED ? `<button class="btn accent big" data-act="demoopen">${I.play}Abrir demonstração</button>` : '<p class="hint">O passo a passo está no README do projeto.</p>'}</div></section>`;
    app.querySelector('[data-act=demoopen]')?.addEventListener('click', e => { e.stopPropagation(); S.settings = { edition: '' }; go('demoauth', { demoErr: '' }); });
  }
})();
