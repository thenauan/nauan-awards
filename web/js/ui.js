// ===== Peças de interface comuns ao site de votação e ao admin =====
// Fundo vivo, desfoques do cabeçalho e do rodapé, aviso, menu lateral, pop-ups/confirmações e rolagem,
// no padrão do player e do generator.
import { esc, norm } from './util.js';
import { I, CAT_LOOK, BRAND } from './icons.js';
// O ícone de cada opção das listas: o que a opção pede (data-icon), o da categoria ou do item com o mesmo nome curto,
// ou um que combina com o texto. Assim a mesma coisa tem o mesmo ícone no app inteiro.
// os nomes das categorias (as que não têm ícone próprio no site), antes das palavras gerais
const CAT_WORDS = [
  [/cancao|canção|musica original/, 'music'], [/trilha/, 'music'], [/^melhor som/, 'volume'], [/fotografia/, 'camera'], [/montagem|edicao|edição/, 'crop'],
  [/efeito/, 'sparkles'], [/figurino/, 'drama'], [/maquiagem|penteado/, 'drama'], [/design|direcao de arte|direção de arte|producao|produção/, 'image'],
  [/elenco|escalacao|escalação/, 'users'], [/curta.*anima|anima/, 'sparkles'], [/curta.*doc|document/, 'clapper'], [/curta/, 'film'],
  [/roteiro adaptado/, 'book'], [/roteiro/, 'pen'], [/direcao|direção/, 'camera'], [/coadjuvante/, 'users'], [/ator|atriz|atuacao|atuação/, 'drama'],
  [/internacional|estrangeir/, 'globe'], [/brasileir|nacional/, 'flag'], [/^melhor (filme|serie|série|obra|livro|album|álbum|peca|peça|jogo)/, 'film'],
];
const ICON_WORDS = [
  [/^(sim|ligad|true$)/, 'check'], [/^(nao|não|desligad|false$|nenhum)/, 'x'], [/narra|voz|fala/, 'mic'], [/video|vídeo/, 'video'], [/musica|música|som|volume|baixinho|baixo|mudo/, 'music'],
  [/foto|imagem|capa/, 'image'], [/oval|card/, 'image'], [/data|dia|semana|mes|mês/, 'calendar'], [/hora|minuto|tempo/, 'clock'],
  [/ranking|pontos|lista|ordem/, 'ordered'], [/mais votad|simples|unico|único/, 'vote'], [/pessoa|ator|atriz|quem/, 'user'], [/obra|filme|titulo|título/, 'film'],
  [/pais|país|internacional|idioma/, 'globe'], [/grupo|todos|todas|categoria/, 'grid'], [/tema|cor|aparencia|aparência|brilho|luz/, 'sparkles'], [/fonte|letra|texto|tamanho/, 'pen'],
  [/esquerda|direita|centro|centraliz/, 'focus'], [/tela|apresenta/, 'tv'], [/masculin|feminin|neutro|vencedor/, 'trophy'], [/fase|indica/, 'flag'], [/bolao|bolão/, 'chart'],
];
export function optIcon(value, text, hint) {
  if (hint && I[hint]) return I[hint];
  if (value && I[value]) return I[value];
  if (value && CAT_LOOK[value]) return CAT_LOOK[value].i; // uma categoria: o mesmo ícone do site
  const t = norm(String(text || '')); for (const [re, k] of [...CAT_WORDS, ...ICON_WORDS]) if (re.test(t) && I[k]) return I[k];
  // sem ícone próprio: uma categoria ganha o troféu e o resto um ícone neutro (nunca a seta, que parece "avançar")
  return /^(melhor|premio|prêmio)/.test(t) ? I.trophy : I.list;
}

export const isMobile = () => matchMedia('(max-width:1023px)').matches;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const bg = () => '<div class="bg" aria-hidden="true"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i><i class="orb o4"></i><i class="orb o5"></i><div class="veil"></div></div>';
// Desfoque progressivo do cabeçalho (6 camadas e véu) e o do rodapé, espelhado
export const HBLUR = '<div class="hblur" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div>';
export const FBLUR = '<div class="fblur" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><b></b></div>';
// Telas de entrada (login, cadastro, configuração inicial): posições fixas, como nas configurações iniciais dos
// outros apps, mas centralizadas. O nome da premiação no cabeçalho, o título (e o subtítulo) logo abaixo, os botões
// presos embaixo e o conteúdo entre eles; só essa parte do meio rola, e só se não couber.
// title e sub já vêm em HTML (escapados por quem chama). mid: classes extras da parte do meio.
export const flow = ({ title, sub = '', body, foot, wide = '', mid = 'center', anim = '' }) => `<div class="flow">
  <header class="fl-top">${BRAND}</header>
  <div class="fl-head in ${anim}"><h1 class="title">${title}</h1>${sub ? `<p class="p">${sub}</p>` : ''}</div>
  <section class="${mid} fl-mid"><div class="col in ${anim}" ${wide}>${body}</div></section>
  <footer class="fl-foot">${foot}</footer></div>`;

// ---------- aviso rápido: cápsula de vidro logo abaixo da linha do cabeçalho ----------
let toastT;
// Aviso como nos outros apps: no cabeçalho, no centro da área útil (sem o menu lateral), com ícone.
// Avisos de erro ou de "não deu" ganham o ícone de informação; os outros, o de concluído.
const TOAST_WARN = /^(sem |não |nao |erro|falh|confira|conclua|escolha|preencha|a gravação ficou vazia|cancelad)|inválid|precisa|cannot |failed|fetch|network|null|undefined|\berror|permission|banco|conexão|incorret|falta|venceu|já tem conta/i;
// erros técnicos do Supabase viram uma orientação clara; todo aviso começa com letra maiúscula
export const capFirst = m => { m = String(m ?? ''); return m.charAt(0).toUpperCase() + m.slice(1); };
export function friendlyError(m) {
  m = String(m ?? '');
  if (/permission denied for (table|sequence|schema)/i.test(m)) return 'O banco ainda não liberou o painel. No Supabase, rode de novo o supabase/instalar.sql no SQL Editor e atualize esta página.';
  if (/Could not find the function|does not exist|schema cache/i.test(m)) return 'Falta preparar o banco: no Supabase, rode o supabase/instalar.sql no SQL Editor e atualize esta página.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'Falta confirmar o e-mail: toque no link que chegou na sua caixa de entrada (olhe também o spam).';
  if (/User already registered/i.test(m)) return 'Este e-mail já tem conta. Entre com a senha dele.';
  if (/JWT expired|refresh token/i.test(m)) return 'A sessão venceu. Entre de novo.';
  return capFirst(m);
}
export function toast(msg, icon) {
  clearTimeout(toastT);
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  const warn = icon ? false : TOAST_WARN.test(String(msg));
  el.className = 'toast' + (warn ? ' warn' : ''); el.setAttribute('role', 'status');
  el.innerHTML = `${icon || (warn ? I.info : I.check)}<span>${esc(friendlyError(msg))}</span>`;
  document.body.appendChild(el);
  const h = [...document.querySelectorAll('.hdr')].find(x => x.offsetParent !== null || x.getClientRects().length);
  const t = h?.querySelector('.hmid') || h;
  if (t) { const r = h.getBoundingClientRect(), m = t.getBoundingClientRect(); const cy = m.height ? m.top + m.height / 2 : r.top + 36;
    el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = Math.max(8, cy - el.offsetHeight / 2) + 'px';
    el.style.maxWidth = Math.max(220, Math.min(520, r.width - 140)) + 'px'; }
  toastT = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 200); }, 2800);
}

// ---------- rolagem: barras discretas, bordas que se dissolvem e cabeçalho ----------
const scrollTimers = new WeakMap();
function markScrolling(el) {
  el.classList.add('is-scrolling'); clearTimeout(scrollTimers.get(el));
  scrollTimers.set(el, setTimeout(() => el.classList.remove('is-scrolling'), 900));
}
export function fadeEdges(el) {
  if (!el) return;
  const can = el.scrollHeight > el.clientHeight + 1;
  el.toggleAttribute('data-fade-top', can && el.scrollTop > 1);
  el.toggleAttribute('data-fade-bottom', can && el.scrollTop + el.clientHeight < el.scrollHeight - 1);
}
// Desfoque do cabeçalho: surge no primeiro pixel de rolagem e chega ao máximo aos 28px; o título volta pequeno no centro
let hcLast = {};
// O cabeçalho tem três pedaços soltos (voltar à esquerda, título ou andamento no meio, botões à direita): eles nunca
// se encostam. Faltando espaço, o rótulo do voltar encolhe com reticências (até ficar só a setinha) e depois o meio estreita.
export function fitHeader(root) {
  root.querySelectorAll('.hdr').forEach(h => {
    const L = h.querySelector(':scope>.hleft'), M = h.querySelector(':scope>.hmid'), R = h.querySelector(':scope>.hact');
    if (!M) return;
    const on = e => !!e && e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden';
    const bt = L?.querySelector('.back .bt'); const gap = 12;
    if (bt) { bt.style.maxWidth = ''; L.classList.remove('ico'); }
    M.style.maxWidth = '';
    let mr = M.getBoundingClientRect(); if (!mr.width) return;
    if (on(L) && bt) {
      const over = L.getBoundingClientRect().right + gap - mr.left;
      if (over > 0) { const w = bt.offsetWidth - over; if (w >= 56) bt.style.maxWidth = w + 'px'; else L.classList.add('ico'); }
    }
    const lx = on(L) ? L.getBoundingClientRect().right : -1e9, rx = on(R) ? R.getBoundingClientRect().left : 1e9;
    const c = mr.left + mr.width / 2; const half = Math.min(c - lx, rx - c) - gap;
    if (half * 2 < mr.width) M.style.maxWidth = Math.max(0, Math.floor(half * 2)) + 'px';
  });
}
let fitT = 0;
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => fitHeader(document), 80); });
export function syncHeader(root, sc) {
  fitHeader(root); clearTimeout(fitT); fitT = setTimeout(() => fitHeader(root), 420); // de novo quando o menu lateral termina de abrir ou fechar
  const hb = root.querySelector('.hblur'); if (hb) hb.style.setProperty('--hb', Math.max(0, Math.min(1, sc.scrollTop / 28)));
  // telas com menu: o título vai para o cabeçalho da área; telas sem menu: para o cabeçalho da página
  const st = sc.closest('.stage') || root;
  const h = sc.querySelector('h1.title, .title');
  const top = sc.getBoundingClientRect().top;
  st.classList.toggle('scrolled', !!h && h.getBoundingClientRect().bottom <= top + 68);
  // a barra de filtro rola com a página; quando sai da tela, uma versão só com ícones aparece ao lado dos botões da direita
  // do cabeçalho (no celular, flutuando na base da tela), para trocar de aba sem voltar ao topo
  const seg = sc.querySelector('.seg'); const mid = st.querySelector('.hact');
  const bs = seg ? [...seg.querySelectorAll(':scope>button')] : [];
  const ok = mid && bs.length > 1 && bs.every(b => b.querySelector('svg'));
  if (!ok) mid?.querySelector('.hm-c')?.remove(); // tela sem barra de filtro: a do cabeçalho sai junto
  if (ok) {
    let hc = mid.querySelector('.hm-c');
    if (!hc) { hc = document.createElement('div'); hc.className = 'hm-c'; hc.setAttribute('role', 'tablist'); mid.prepend(hc); }
    const sig = bs.map(b => b.dataset.a + b.dataset.v + b.classList.contains('on')).join();
    if (hc.dataset.sig !== sig) {
      hc.dataset.sig = sig;
      hc.innerHTML = '<i class="hc-ind" aria-hidden="true"></i>' + bs.map(b => { const l = b.textContent.trim(); return `<button type="button" class="btn icon ${b.classList.contains('on') ? 'on' : ''}" data-a="${b.dataset.a}" data-v="${b.dataset.v}" role="tab" aria-selected="${b.classList.contains('on')}" aria-label="${l}" data-tip="${l}">${b.querySelector('svg').outerHTML}<span class="hc-l">${l}</span></button>`; }).join('');
      // o destaque desliza do item anterior para o novo (mesmo depois de a tela ser redesenhada)
      const keys = bs.map(b => b.dataset.a + b.dataset.v).join(); const idx = bs.findIndex(b => b.classList.contains('on'));
      const ind = hc.firstChild; const place = (i, anim) => { const t = hc.querySelectorAll('button')[i]; if (!t) { ind.style.opacity = 0; return; }
        ind.style.transition = anim ? '' : 'none'; ind.style.opacity = 1; ind.style.width = t.offsetWidth + 'px'; ind.style.transform = `translateX(${t.offsetLeft}px)`; if (anim) hop(ind); };
      const from = hcLast.keys === keys && hcLast.idx >= 0 && hcLast.idx !== idx ? hcLast.idx : idx;
      // sem troca de item, o destaque acompanha o botão enquanto o texto ainda abre
      const t1 = performance.now(); const stay = () => { place(idx, false); if (performance.now() - t1 < 1000) requestAnimationFrame(stay); else ind.style.transition = ''; };
      requestAnimationFrame(() => { if (from === idx) return stay(); place(from, false); if (from !== idx) requestAnimationFrame(() => requestAnimationFrame(() => place(idx, true))); });
      hcLast = { keys, idx };
    }
  }
  // o texto dos botões da barra aparece ou some quando o título entra no cabeçalho: o destaque acompanha o tamanho novo
  const hcx = mid?.querySelector('.hm-c'); const scd = String(st.classList.contains('scrolled'));
  if (ok && hcx && hcx.dataset.sc !== scd) { const first = hcx.dataset.sc == null; hcx.dataset.sc = scd;
    // os botões encolhem ou crescem com animação (CSS); o destaque segue o botão escolhido quadro a quadro até o fim
    const ind = hcx.querySelector('.hc-ind'); const t0 = performance.now(); cancelAnimationFrame(hcx._raf);
    const follow = now => { const t = hcx.querySelector('button.on'); if (!t || !ind) return;
      ind.style.transition = 'none'; ind.style.width = t.offsetWidth + 'px'; ind.style.transform = `translateX(${t.offsetLeft}px)`;
      if (now - t0 < 1000) hcx._raf = requestAnimationFrame(follow); else requestAnimationFrame(() => { ind.style.transition = ''; }); };
    hcx._raf = requestAnimationFrame(follow); }
  st.classList.toggle('segout', !!ok && seg.getBoundingClientRect().bottom <= top + 68);
  st.classList.toggle('has-hc', !!ok); seg?.classList.toggle('mirrored', !!ok); // no celular, a barra fica sempre no rodapé
  // o título pequeno usa só o espaço entre os botões dos dois lados; se não couber, a letra diminui (nunca é cortado)
  const hb2 = st.querySelector('.hm-b h2'), hact = st.querySelector('.hact'), hm = st.querySelector('.hmid');
  if (hb2 && hm && st.classList.contains('scrolled')) {
    const W = st.getBoundingClientRect().width; const r = hact?.offsetWidth ? W - hact.getBoundingClientRect().left : 0;
    const l = [...st.querySelectorAll('.hdr>.mmenu,.hdr>.mback,.hleft')].reduce((m, e) => e.offsetWidth ? Math.max(m, e.getBoundingClientRect().right - st.getBoundingClientRect().left) : m, 0);
    const room = W - 2 * Math.max(r, l) - 16;
    if (hb2.dataset.room != room) {
      hb2.dataset.room = room; hb2.style.fontSize = ''; hb2.parentElement.style.maxWidth = room + 'px';
      let fs = parseFloat(getComputedStyle(hb2).fontSize); while (hb2.scrollWidth > room && fs > 11) { fs -= 1; hb2.style.fontSize = fs + 'px'; }
    }
  }
}
export function installScroll(root) {
  root.addEventListener('scroll', e => {
    const t = e.target; if (!(t instanceof Element) || t.classList.contains('navghost')) return;
    markScrolling(t);
    if (t.matches('.body,.center')) syncHeader(root, t);
    if (t.matches('[data-scroll-fade]')) fadeEdges(t);
  }, true);
}

// ---------- menu lateral ----------
// Abre e fecha sem redesenhar a tela: as classes mudam no lugar e as transições acontecem de verdade
// (computador: nasce do botão com a mola do pop-up; celular: gaveta como a do Twitter). Não fecha sozinho.
export function setSide(root, state, open) {
  state.side = open;
  const shell = root.querySelector('.shell'); if (!shell) return;
  shell.classList.toggle('side-open', open);
  shell.querySelector('.side')?.classList.toggle('open', open);
  shell.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-expanded', open));
  shell.querySelector('.side-panel')?.toggleAttribute('inert', !open);
  if (open) requestAnimationFrame(() => fadeEdges(shell.querySelector('.side-list')));
}

// ---------- pop-ups e confirmações ----------
// Computador: nasce do botão que o abriu (a forma parte do tamanho exato do botão e cresce com a mola; o botão
// some e, ao fechar, o pop-up volta para dentro dele, que reaparece maior e volta ao tamanho).
// Celular: cartão na base, alinhado às bordas dos botões da base, com o fundo escurecido.
const pops = [];
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
export const popOpen = () => pops.length > 0;
export function closeTopPop() { const p = pops[pops.length - 1]; if (!p) return false; p.close(); return true; }
export function openPop({ anchor, title, text = '', actions = [], options = null, onPick = null, input = null, morph = false, onClose = null, noTitle = false, multi = null }) {
  closeTopPop();
  // morph: nasce do botão também no celular (o menu dos três pontinhos do cabeçalho, como no Audiobook Player)
  const mobile = (isMobile() && !morph) || !anchor || !anchor.isConnected;
  const back = document.createElement('div');
  back.className = 'pop-back' + (mobile ? ' dim' : '');
  const el = document.createElement('div');
  el.className = 'pop ' + (mobile ? 'sheet' : 'morph');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1; el.setAttribute('aria-label', title);
  // Um pop-up pode virar outro (uma ação com "next"): o conteúdo troca no mesmo lugar e o segundo ganha a seta de
  // voltar, como nos outros apps. A pilha guarda cada etapa.
  // multi: escolher vários da lista no mesmo pop-up ({ max, label: n => texto do botão, onDone: valores => {} });
  // o botão de confirmar só liga com a quantidade certa
  const stack = [{ title, text, actions, options, onPick, input, noTitle, multi }];
  if (multi) multi.picked = options.filter(o => o.selected).map(o => o.value);
  const cur = () => stack[stack.length - 1];
  const bare = c => c.options && (!c.title || c.noTitle) && stack.length < 2 && !c.text;
  const sel = (c, o) => (c.multi ? c.multi.picked.includes(o.value) : o.selected);
  const inner = c => `${bare(c) ? '' : `<div class="pop-head${stack.length > 1 ? ' has-back' : ''}">`}${stack.length > 1 ? `<button type="button" class="btn pop-backbtn" data-popback aria-label="Voltar para ${esc(stack[stack.length - 2].title)}">${I.back}<span>${esc(stack[stack.length - 2].title || 'Voltar')}</span></button>` : ''}${c.title && !c.noTitle ? `<h4>${esc(c.title)}</h4>` : ''}${stack.length > 1 ? '<span aria-hidden="true"></span>' : ''}${bare(c) ? '' : '</div>'}${c.text ? `<p>${esc(c.text)}</p>` : ''}
    ${c.options ? `<div class="pop-list" role="listbox" aria-label="${esc(c.title)}">${c.options.map((o, i) => `<button type="button" role="option" aria-selected="${sel(c, o) ? 'true' : 'false'}" class="pop-opt${sel(c, o) ? ' on' : ''}" data-opt="${i}"><i class="po-ic">${o.icon || optIcon(o.value, o.label)}</i><span>${esc(o.label)}${o.sub ? `<small class="po-sub">${esc(o.sub)}</small>` : ''}</span>${o.next ? `${o.value_label ? `<span class="po-val">${esc(o.value_label)}</span>` : ''}<i class="po-go">${I.next}</i>` : sel(c, o) ? CHECK : ''}</button>`).join('')}</div>` : ''}
    ${c.input ? `<input class="f pop-input" value="${esc(c.input.value || '')}" placeholder="${esc(c.input.placeholder || '')}" aria-label="${esc(c.title)}">` : ''}
    <div class="pop-acts">${c.multi ? `<button class="btn accent ${c.multi.picked.length === c.multi.max ? '' : 'off'}" data-popmulti aria-disabled="${c.multi.picked.length !== c.multi.max}"><span class="bl">${esc(c.multi.label(c.multi.picked.length))}</span>${CHECK}</button>` : ''}${(c.actions || []).map((a, i) => `<button class="btn ${a.cls || ''}" data-pop="${i}"><span class="bl">${esc(a.label)}</span>${a.next ? I.next : a.icon || ''}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="pop-in">${inner(cur())}</div>`; el.classList.toggle('bare', bare(cur()));
  // trocar de etapa: o pop-up continua preso ao botão de origem e muda de tamanho com mola (cresce ou encolhe um pouco),
  // enquanto o conteúdo novo entra deslizando
  const paint = dir => { const box = el.querySelector('.pop-in'); const r0 = el.getBoundingClientRect();
    el.style.transition = 'none'; el.style.width = el.style.height = ''; box.innerHTML = inner(cur()); el.classList.toggle('bare', bare(cur()));
    const r1 = el.getBoundingClientRect();
    if (!reduced() && (Math.abs(r0.width - r1.width) > 1 || Math.abs(r0.height - r1.height) > 1)) {
      el.style.width = r0.width + 'px'; el.style.height = r0.height + 'px'; void el.offsetWidth;
      el.style.transition = 'width var(--sp-morph-d) var(--sp-morph),height var(--sp-morph-d) var(--sp-morph)';
      el.style.width = r1.width + 'px'; el.style.height = r1.height + 'px';
      clearTimeout(el._mt); el._mt = setTimeout(() => { el.style.transition = 'none'; el.style.width = el.style.height = ''; }, 720);
    } box.classList.remove('to-next', 'to-back'); void box.offsetWidth; box.classList.add(dir); el.setAttribute('aria-label', cur().title);
    requestAnimationFrame(() => (el.querySelector('.pop-input') || el.querySelector('.pop-opt.on') || el).focus({ preventScroll: true })); };
  if (!mobile) {
    // sempre alinhado à borda esquerda do botão (com pelo menos a largura dele); só vai para a direita se não couber
    const r = anchor.getBoundingClientRect(); const right = r.left + Math.max(r.width, options ? 280 : 320) > innerWidth - 16;
    if (options) el.style.minWidth = Math.round(r.width) + 'px';
    const w = Math.round(r.width), h = Math.round(r.height), rad = Math.round(Math.min(w, h) / 2);
    // uma lista longa perto do fim da tela sobe o suficiente para caber
    el.style.top = (options ? Math.max(16, Math.min(r.top, innerHeight - 16 - Math.min(options.length * 44 + 70, innerHeight * .56 + 70))) : r.top) + 'px';
    if (right) el.style.right = (innerWidth - r.right) + 'px'; else el.style.left = r.left + 'px';
    el.style.transformOrigin = right ? 'top right' : 'top left';
    el.style.setProperty('--clip0', right ? `inset(0 0 calc(100% - ${h}px) calc(100% - ${w}px) round ${rad}px)` : `inset(0 calc(100% - ${w}px) calc(100% - ${h}px) 0 round ${rad}px)`);
    anchor.classList.remove('morph-ret'); anchor.classList.add('morph-src');
  }
  document.body.append(back, el);
  // perto do fim da tela: sobe o suficiente para caber inteiro (e nasce de baixo, alinhado ao botão)
  if (!mobile) { const rr = el.getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    if (rr.bottom > innerHeight - 16) { const top = Math.max(16, Math.min(ar.bottom, innerHeight - 16) - rr.height);
      el.style.top = top + 'px'; el.style.transformOrigin = el.style.transformOrigin.replace('top', 'bottom');
      const w = Math.round(ar.width), h = Math.round(ar.height), rad = Math.round(Math.min(w, h) / 2), right = !!el.style.right;
      el.style.setProperty('--clip0', right ? `inset(calc(100% - ${h}px) 0 0 calc(100% - ${w}px) round ${rad}px)` : `inset(calc(100% - ${h}px) calc(100% - ${w}px) 0 0 round ${rad}px)`); } }
  let closed = false;
  const close = (after) => {
    if (closed) return; closed = true;
    pops.splice(pops.indexOf(rec), 1);
    el.classList.add('closing'); back.classList.add('closing');
    const quick = reduced();
    if (!mobile) setTimeout(() => { anchor.classList.remove('morph-src'); anchor.classList.add('morph-ret'); setTimeout(() => anchor.classList.remove('morph-ret'), 600); }, quick ? 0 : 120);
    setTimeout(() => { el.remove(); back.remove(); after?.(); onClose?.(); }, quick ? 0 : (mobile ? 320 : 280));
  };
  const rec = { close };
  pops.push(rec);
  back.addEventListener('click', () => close());
  el.addEventListener('click', e => {
    if (e.target.closest('[data-popback]')) { stack.pop(); paint('to-back'); return; }
    const c = cur();
    if (c.multi && e.target.closest('[data-popmulti]')) { if (c.multi.picked.length === c.multi.max) { const v = [...c.multi.picked]; close(() => c.multi.onDone(v)); } return; }
    if (c.multi && e.target.closest('[data-opt]')) { // marca e desmarca sem fechar; com uma vaga só, trocar a escolha
      const i = +e.target.closest('[data-opt]').dataset.opt; const v = c.options[i].value; const m = c.multi;
      if (m.picked.includes(v)) m.picked = m.picked.filter(x => x !== v); else if (m.max === 1) m.picked = [v]; else if (m.picked.length < m.max) m.picked = [...m.picked, v]; else return;
      el.querySelector('.pop-in').innerHTML = inner(c); el.querySelector(`[data-opt="${i}"]`)?.focus({ preventScroll: true }); return; }
    const o = e.target.closest('[data-opt]'); if (o) { const op = c.options[+o.dataset.opt];
      if (op.next) { stack.push(typeof op.next === 'function' ? op.next() : op.next); paint('to-next'); return; }
      close(() => c.onPick?.(op.value)); return; }
    const b = e.target.closest('[data-pop]'); if (!b) return; const a = c.actions[+b.dataset.pop];
    if (a.next) { stack.push(typeof a.next === 'function' ? a.next() : a.next); paint('to-next'); return; }
    const val = el.querySelector('.pop-input')?.value; close(a.run && (() => a.run(val)));
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault();
    const all = [...el.querySelectorAll('[data-opt]')]; if (!all.length) return; const i = all.indexOf(document.activeElement);
    all[Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  });
  // com campo de texto: Enter confirma (a primeira ação)
  el.querySelector('.pop-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.querySelector('[data-pop="0"]')?.click(); } });
  requestAnimationFrame(() => {
    const inp = el.querySelector('.pop-input'); if (inp) { inp.focus({ preventScroll: true }); inp.select(); return; }
    const f = el.querySelector('.pop-opt.on') || el.querySelector('[data-opt]') || el.querySelector('[data-pop]');
    f?.focus({ preventScroll: true }); if (f?.classList.contains('pop-opt')) f.scrollIntoView({ block: 'center' });
  });
  return rec;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && popOpen()) { e.preventDefault(); closeTopPop(); } });

// ===== Listas de seleção =====
// Em vez da lista do sistema (Windows, Android…), cada <select class="f"> vira um botão que abre o
// pop-up do app com as opções. O <select> continua na página, escondido: guarda o valor e avisa a mudança.
// Escolha de Sim/Não vira uma chave de liga e desliga (como nos outros apps): o trilho com a bolinha que desliza,
// e ao lado "Ativado" ou "Desativado". A lista escondida continua guardando o valor (os mesmos eventos de antes).
const isYesNo = s => s.options.length === 2 && [...s.options].every(o => o.value === 'true' || o.value === 'false');
// Chave de liga e desliga dentro de um ajuste em destaque (como nos ajustes dos outros apps): o ícone, o título e a
// chave à direita; a linha toda liga e desliga. selectHtml é a lista Sim/Não escondida, que guarda o valor.
export function swRow(label, selectHtml, icon = '') {
  return `<label class="hubrow swrow"><span class="hub-ic">${I[icon] || optIcon('', label)}</span><span class="hub-tx"><span class="hub-t">${label}</span></span>${selectHtml}</label>`;
}
document.addEventListener('click', e => { const r = e.target.closest('label.swrow'); if (!r || e.target.closest('.swt')) return; e.preventDefault(); r.querySelector('.swt:not(:disabled)')?.click(); });
export function switchHtml(on, attrs = '', label = '') {
  return `<button type="button" class="swt ${on ? 'on' : ''}" role="switch" aria-checked="${on}" ${attrs}><span class="swt-tr"><i></i></span><span class="swt-l">${label || (on ? 'Ativado' : 'Desativado')}</span></button>`;
}
function enhanceSwitch(s) {
  s.dataset.pick = '1';
  const lab = s.getAttribute('aria-label') || [...(s.closest('label')?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ') || 'Ativar'; const lab2 = s.closest('.swrow')?.querySelector('.hub-t')?.textContent;
  const w = document.createElement('div'); w.innerHTML = switchHtml(s.value === 'true'); const b = w.firstChild;
  b.setAttribute('aria-label', s.getAttribute('aria-label') || lab2 || lab); if (s.disabled) b.disabled = true;
  const sync = () => { const on = s.value === 'true'; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.querySelector('.swt-l').textContent = on ? 'Ativado' : 'Desativado'; };
  s.classList.add('selhid'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.after(b);
  s.addEventListener('change', sync);
  b.addEventListener('click', e => { e.preventDefault(); s.value = s.value === 'true' ? 'false' : 'true'; sync(); s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); });
}
function enhanceSelect(s) {
  if (s.dataset.pick) return;
  if (isYesNo(s)) return enhanceSwitch(s);
  s.dataset.pick = '1';
  const b = document.createElement('button'); b.type = 'button'; b.className = 'f selbtn';
  const lab = s.getAttribute('aria-label') || [...(s.closest('label')?.childNodes || [])].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ') || 'Escolha';
  b.setAttribute('aria-label', lab); b.setAttribute('aria-haspopup', 'listbox');
  const sync = () => { const o = s.selectedOptions[0]; b.innerHTML = `<i class="sb-ic">${optIcon(o?.value, o?.text, o?.dataset.icon)}</i><span>${esc(o?.text || '')}</span>`; };
  sync(); s.classList.add('selhid'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true'); s.after(b);
  s.addEventListener('change', sync);
  b.addEventListener('click', e => {
    e.preventDefault();
    openPop({ anchor: b, title: lab, options: [...s.options].map(o => ({ label: o.text, sub: o.dataset.sub || '', value: o.value, selected: o.selected, icon: optIcon(o.value, o.text, o.dataset.icon) })),
      onPick: v => { if (s.value === v) return; s.value = v; sync(); s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); } });
  });
}
// ===== Barras de opções (.seg) =====
// O destaque da opção escolhida desliza da anterior até a nova (como nas barras flutuantes de filtro),
// mesmo quando a tela é redesenhada: a posição anterior de cada barra fica guardada.
const segPos = new Map();
// ===== Atualizar a tela sem refazer o que não mudou =====
// Compara o HTML novo com o da vez anterior, pedaço por pedaço: o que é igual fica como está (sem piscar, sem
// repetir a animação de entrada, mantendo o foco e o que foi digitado); só o que mudou é trocado.
// Os pedaços criados pelos realces (destaque das barras, listas, chaves, contadores...) são ignorados na comparação.
const GEN = '.hm-c,.seg-ind,.hc-ind,.selbtn,.swt,.fcount';
const SRC = new WeakMap(); // elemento → [{ html, open }] dos filhos, como vieram do HTML
const parse = html => { const t = document.createElement('template'); t.innerHTML = html; return [...t.content.childNodes].filter(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())); };
const openTag = n => (n.nodeType === 1 ? n.cloneNode(false).outerHTML : '#text');
const srcOf = n => (n.nodeType === 1 ? n.outerHTML : n.textContent);
const liveKids = el => [...el.childNodes].filter(n => (n.nodeType === 1 && !n.matches(GEN)) || (n.nodeType === 3 && n.textContent.trim()));
function seed(el) { if (el.nodeType !== 1) return; const kids = [...el.childNodes].filter(n => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim())); SRC.set(el, kids.map(k => ({ html: srcOf(k), open: openTag(k) }))); kids.forEach(seed); }
// junto com uma lista escondida (ou um campo), sai também o botão que a representa
const drop = n => { if (n.nodeType === 1 && n.tagName === 'SELECT' && n.nextElementSibling?.matches('.selbtn,.swt')) n.nextElementSibling.remove(); n.remove(); };
// leaf(el): não entra nos filhos deste elemento (troca o elemento inteiro quando muda)
export function patchHtml(el, html, leaf = () => false) {
  const next = parse(html); const prev = SRC.get(el) || []; const cur = liveKids(el);
  next.forEach((n, i) => {
    const c = cur[i], p = prev[i], h = srcOf(n);
    if (c && p && p.html === h) return; // igual: fica
    if (c && p && n.nodeType === 1 && c.nodeType === 1 && c.tagName === n.tagName && p.open === openTag(n) && !leaf(c)) { patchHtml(c, n.innerHTML, leaf); return; }
    seed(n);
    if (c) { if (c.nodeType === 1 && c.tagName === 'SELECT' && c.nextElementSibling?.matches('.selbtn,.swt')) c.nextElementSibling.remove(); c.replaceWith(n); }
    else el.append(n);
  });
  cur.slice(next.length).forEach(drop);
  SRC.set(el, next.map(n => ({ html: srcOf(n), open: openTag(n) })));
}
export function setHtml(el, html) { el.innerHTML = html; seed(el); }
// o "pulinho" do destaque ao trocar de opção (como no Book Studio): enquanto desliza, cresce um pouco e volta
export function hop(el) { if (reduced()) return; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
function animSegs() {
  document.querySelectorAll('.seg').forEach(seg => {
    const on = seg.querySelector(':scope>button.on'); if (!on) return;
    const first = seg.querySelector(':scope>button'); const key = (first.dataset.a || first.dataset.act || '') + '|' + seg.children.length;
    let ind = seg.querySelector(':scope>.seg-ind'); const fresh = !ind;
    if (fresh) { ind = document.createElement('i'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); seg.prepend(ind); }
    const x = on.offsetLeft, w = on.offsetWidth; if (!w) return;
    const prev = segPos.get(key);
    const moved = prev && (prev.x !== x || prev.w !== w);
    if (fresh && moved) { ind.style.transition = 'none'; ind.style.transform = `translateX(${prev.x}px)`; ind.style.width = prev.w + 'px'; void ind.offsetWidth; ind.style.transition = ''; }
    else if (fresh) ind.style.transition = 'none';
    requestAnimationFrame(() => { ind.style.transform = `translateX(${x}px)`; ind.style.width = w + 'px'; if (fresh && !prev) requestAnimationFrame(() => { ind.style.transition = ''; }); });
    if (moved) hop(ind);
    seg.classList.add('has-ind'); segPos.set(key, { x, w });
  });
}
// Todo botão sem texto (só o ícone) mostra, ao passar o mouse, a legenda do que faz: vem do aria-label ou do title
function tipAll() {
  // quem já tem legenda precisa ser a referência da posição dela
  document.querySelectorAll('[data-tip]:not(.tipb):not([data-tipok])').forEach(b => { b.dataset.tipok = '1'; if (getComputedStyle(b).position === 'static') b.classList.add('tipb'); });
  document.querySelectorAll('button:not([data-tip]),a.btn:not([data-tip])').forEach(b => {
    if (b.textContent.trim() || b.closest('.pop')) return;
    const t = b.getAttribute('aria-label') || b.getAttribute('title'); if (!t) return;
    b.dataset.tip = t; b.removeAttribute('title');
    if (getComputedStyle(b).position === 'static') b.classList.add('tipb');
  });
}
// Contador "digitados/limite" em todo campo de texto do painel que aparece em algum lugar (telas, regras, imagens…).
// Sem limite definido: 80 numa linha, 600 em caixa de texto. Fica no canto de baixo, à esquerda (numa linha, à direita).
function countAll() {
  document.querySelectorAll('textarea.f:not([data-cnt]),input.f:not([data-cnt])').forEach(f => {
    f.dataset.cnt = '1';
    if (f.tagName === 'INPUT' && (!['text', ''].includes(f.getAttribute('type') || '') || f.inputMode === 'numeric' || f.closest('.pop-acts'))) return;
    if (['em', 'pw', 'code', 'awcat'].includes(f.id) || f.dataset.nocount !== undefined) return;
    if (!f.maxLength || f.maxLength < 0) f.maxLength = f.tagName === 'TEXTAREA' ? 600 : 80;
    const c = document.createElement('span'); c.className = 'fcount' + (f.tagName === 'INPUT' ? ' one' : ''); c.setAttribute('aria-hidden', 'true');
    const upd = () => { c.textContent = `${f.value.length}/${f.maxLength}`; c.classList.toggle('full', f.value.length >= f.maxLength); };
    upd(); f.addEventListener('input', upd); f.classList.add('has-count');
    // o contador fica dentro do campo, no rodapé (texto simples, sem destaque): a caixa do texto lido já é o envoltório;
    // nos outros, um envoltório que ocupa o mesmo lugar do campo no layout
    let box = f.closest('.vbox');
    if (!box) {
      const cs = getComputedStyle(f); box = document.createElement('span'); box.className = 'fwrap';
      box.style.flex = cs.flexGrow !== '0' ? cs.flex : ''; if (cs.gridColumn !== 'auto' && cs.gridColumn !== 'auto / auto') box.style.gridColumn = cs.gridColumn;
      if (f.style.width) { box.style.width = f.style.width; f.style.width = ''; }
      f.before(box); box.append(f);
    }
    box.append(c);
  });
}
const enhanceAll = () => { document.querySelectorAll('select.f:not([data-pick])').forEach(enhanceSelect); animSegs(); tipAll(); countAll(); };
if (typeof MutationObserver !== 'undefined' && document.body) { new MutationObserver(enhanceAll).observe(document.body, { childList: true, subtree: true }); enhanceAll(); }
// clique numa opção da barra: o destaque já começa a andar antes da tela ser redesenhada
document.addEventListener('pointerdown', e => {
  const b = e.target.closest?.('.seg>button'); if (!b || b.classList.contains('on')) return;
  const seg = b.parentElement; const ind = seg.querySelector(':scope>.seg-ind'); if (!ind) return;
  const first = seg.querySelector(':scope>button'); const key = (first.dataset.a || first.dataset.act || '') + '|' + seg.children.length;
  ind.style.transform = `translateX(${b.offsetLeft}px)`; ind.style.width = b.offsetWidth + 'px';
  seg.querySelector(':scope>button.on')?.classList.remove('on'); b.classList.add('on'); segPos.set(key, { x: b.offsetLeft, w: b.offsetWidth });
}, true);

// ===== Sem o "arrastar" nativo do navegador =====
// No computador, segurar o clique numa imagem, num cartão ou num link e arrastar criava uma cópia fantasma que
// voltava deslizando para o lugar. Nada no app é arrastável desse jeito: o gesto nativo fica desligado.
document.addEventListener('dragstart', e => { if (!e.target.closest?.('[draggable="true"]')) e.preventDefault(); });

// ---------- campo de senha com o olho para ver o que foi digitado ----------
export const pwField = attrs => `<span class="pwf"><input class="field" type="password" ${attrs}><button type="button" class="pw-eye tipb" data-pweye data-tip="Mostrar senha" aria-label="Mostrar senha">${I.eye}</button></span>`;
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-pweye]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const inp = b.parentElement.querySelector('input'); const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  const t = show ? 'Esconder senha' : 'Mostrar senha';
  b.innerHTML = show ? I.eyeOff : I.eye; b.dataset.tip = t; b.setAttribute('aria-label', t);
  inp.focus({ preventScroll: true });
}, true);
