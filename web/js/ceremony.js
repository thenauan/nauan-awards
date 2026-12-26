// ===== Nauan Awards · cerimônia (somente admin) =====
// Sequência de cada categoria: o nome da categoria → cada indicado em tela cheia → todos juntos →
// "E o Nauan vai para…" (o vencedor se destaca e o card dele cresce até ocupar a tela) → vencedor.
// Títulos, subtítulos, fotos e narração vêm da aba Apresentação do painel (o que ficou em branco usa o padrão).
import { sb } from './api.js';
import './lite.js';
import { ready as i18nReady } from './i18n.js';
await i18nReady; // em inglês, o dicionário chega antes da primeira tela
import { CATS, CEREMONY_ORDER } from './data.js';
import { loadAll, nominations, winners, bolaoBoard, winnersOf, setWinPicks } from './results.js';
import { esc, initials, norm } from './util.js';
import { I, AWARD_A, WORDMARK, FIGURE, MARK, markStrong } from './icons.js';
import { AWARD, applyAward, applyRememberedAward, isFem, winWord, principal, isSong } from './award.js';
import { nomineesOf, itemOf, rowsMap, CAT_KEY, WIN_KEY, WIN_AFTER_KEY, BOLAO_KEY } from './cerdata.js';
import { mediaUrl } from './media.js';
import { medir, nivelar } from './loud.js';
import { frameCss } from './trim.js';
import { applyTheme, applyRememberedTheme } from './theme.js';
import { POOLS } from './data.js';

const stage = document.getElementById('stage');
const slidesEl = document.getElementById('slides');
const ctrl = document.getElementById('ctrl');
let steps = []; let HASVID = false; let idx = 0; let muted = false; let jumpOpen = false;
const MARKS = []; // onde começa cada parte (abertura, cada categoria, bolão, encerramento), para o "Ir para"
let NARRA_CAT = false; // narração opcional da abertura da categoria (nome, apresentador…)
let NARRA = false; // narração dos indicados
let NARRA_ANN = false; // narração opcional do anúncio do vencedor
let NARRA_WIN = false; // narração opcional na tela do vencedor
const AMOSTRA = new URLSearchParams(location.search).has('amostra');
const MUS = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="m2 2 20 20"/></svg>' };
const SPK = { on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>' };

// Escala o palco 1280×720 para caber na tela. Com zoom (e não transform: scale), o navegador desenha tudo no
// tamanho real da tela: fotos e letras ficam nítidas, mesmo com a foto se movendo devagar.
let scale = 1, rotated = false;
// no celular em pé, a apresentação abre na horizontal por padrão (gira o palco 90°); girando o aparelho, volta ao normal
const viewSize = () => [document.documentElement.clientWidth || innerWidth, document.documentElement.clientHeight || innerHeight];
const isTouchPort = () => { const [w, h] = viewSize(); return !AMOSTRA && h > w && Math.min(w, h) < 1024; };
function fit() {
  const [w, h] = viewSize();
  rotated = isTouchPort();
  document.body.classList.toggle('rot', rotated);
  if (rotated) {
    scale = Math.min(h / 1280, w / 720);
    stage.style.zoom = '';
    stage.style.left = '50%'; stage.style.top = '50%';
    stage.style.transform = `translate(-50%,-50%) rotate(90deg) scale(${scale})`;
  } else {
    scale = Math.min(w / 1280, h / 720);
    if ('zoom' in stage.style) { stage.style.zoom = scale; stage.style.transform = 'none'; stage.style.left = ((w / scale - 1280) / 2) + 'px'; stage.style.top = ((h / scale - 720) / 2) + 'px'; }
    else { stage.style.left = '50%'; stage.style.top = '50%'; stage.style.transform = `translate(-50%,-50%) scale(${scale})`; }
  }
  const mob = !AMOSTRA && (matchMedia('(pointer: coarse)').matches || Math.min(w, h) < 768);
  const cscale = mob && scale < 1 ? Math.min(1 / scale, 2.05) : 1;
  ctrl.style.setProperty('--cscale', cscale.toFixed(4));
}
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 100)); fit();

const rnd = seed => { const x = Math.sin(seed * 999) * 10000; return x - Math.floor(x); };
applyRememberedTheme(); applyRememberedAward();
// desfoque progressivo (como o cabeçalho do aplicativo): 6 camadas, do leve ao forte
const BLUR = '<i></i>'.repeat(3);

// Sem foto: um degradê próprio de cada título (sempre o mesmo para o mesmo título)
const PALETTES = [['#6FA8DC', '#2B3F8C', '#120F2E'], ['#F0A24A', '#8C3A12', '#1A0A05'], ['#E58BD8', '#4A55C9', '#10123A'], ['#5FC7C2', '#1F6C7A', '#3A0E0E'], ['#9BD47A', '#2F7A5C', '#0B2430'], ['#E8C27A', '#7A4A1E', '#1C0E05']];
let URLS = new Map();
function art(ref, seed, pos) {
  const u = URLS.get(ref);
  if (u) return `background-image:url('${esc(u)}')` + (pos ? `;background-position:${(pos.x ?? .5) * 100}% ${(pos.y ?? .5) * 100}%` : '');
  let h = 0; for (const c of norm(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const p = PALETTES[h % PALETTES.length];
  return `background:radial-gradient(120% 90% at 45% 35%, ${p[0]} 0%, ${p[1]} 45%, ${p[2]} 100%)`;
}
// tamanho do nome para caber em 1 linha
// subtítulo em até duas linhas (os créditos: "o filme / Composta por…", "Escrito por… / Baseado em…");
// linha longa diminui a letra em vez de ser cortada
const subHtml = (s, d) => {
  const ls = String(s || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 2); if (!ls.length) return '';
  const L = Math.max(...ls.map(l => l.length)); const fs = L > 66 ? Math.max(20, Math.floor(28 * 66 / L)) : 28;
  return `<span class="tsub rv" style="--d:${d}s;--fs:${fs}px">${ls.map(l => `<span>${esc(l)}</span>`).join('')}</span>`;
};
const fsFor = (title, base, room) => Math.max(34, Math.min(base, Math.floor(room / (Math.max(4, title.length) * 0.66))));
// A marca (a única coisa em maiúsculas): NAUAN AWARDS numa linha, com os A de NAUAN no estilo do Oscar (a estatueta
// vazada) e nenhum ícone ao lado. Só nas telas em que ela aparece sozinha (abertura e intervalos) vira o splash:
// bem grande, NAUAN em cima e AWARDS embaixo, desencontrados, chegando perto e se afastando devagar.
const brand = (d, cls = '') => `<span class="brand rv ${cls}" style="--d:${d}s">${WORDMARK}</span>`;
const splash = d => `<div class="splash rv" style="--d:${d}s"><div class="sp-in"><span class="s1">${markStrong()}</span>${MARK.fino ? `<span class="s2">${esc(MARK.fino)}</span>` : ''}</div></div>`;
// moldura do vídeo do apresentador (16:9, à direita), com som
// O vídeo do apresentador fica grande à direita. Na abertura da categoria, o nome surge no centro, como sem vídeo,
// e depois encolhe para a esquerda enquanto o vídeo aparece crescendo ao lado. Em 16:9 (ou cortado para 16:9) ocupa 720×405; em outro formato,
// mantém a proporção (até 620 de altura) e o conteúdo da esquerda se ajusta à largura que sobra.
const VM = 28, VG = 28; // margem das bordas e o espaço entre o conteúdo e o vídeo
function vbox(info) {
  const r = info?.w && info?.h ? info.w / info.h : 16 / 9; const crop = info?.fit === 'crop' || Math.abs(r - 16 / 9) <= .08;
  const fw = crop ? 720 : Math.round(Math.min(720, 620 * r)); const fh = crop ? 405 : Math.round(fw / r);
  return { fw, fh, crop, side: 1280 - VM * 2 - VG - fw };
}
// o trecho escolhido no painel (Escolher o trecho): o vídeo começa no início dele e para no fim
const trimAt = vi => (vi?.end ? ` data-s="${+vi.start || 0}" data-e="${+vi.end}"` : '');
const vframe = (ref, d, b, cls = 'rv', vi = null) => `<div class="vframe ${cls}" style="--d:${d}s;width:${b.fw}px;height:${b.fh}px;margin-top:${-b.fh / 2}px"><div class="vclip"><video src="${esc(URLS.get(ref))}"${trimAt(vi)} preload="auto" playsinline style="object-fit:${b.crop ? 'cover' : 'contain'};${b.crop ? frameCss(vi) : ''}"></video></div></div>`;
const sideL = (b, extra = '') => `<div class="side-l" style="width:${b.side}px;${extra}">`;
// o triângulo da marca (a estatueta vazada), com as bordas encostando na caixa: serve de limite ao lado dos textos
const TRI = `<svg viewBox="-39 -45 118 120" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="M20 -45L79 75H-39Z ${FIGURE}"/></svg>`;
// a categoria e o nome (telas do indicado e do vencedor). O mesmo desenho serve às três posições escolhidas no tema
// (Configurações → Aparência): centralizado com a marca no alto; à esquerda com o triângulo grande ao lado (do topo da
// categoria à base da última linha); ou centralizado com um triângulo pequeno ao lado da categoria. Só o CSS muda.
const nameBlock = (cat, title, fs, sub, d) => `<div class="wblock"><div class="lock"><span class="tri rv" style="--d:${(d - .3).toFixed(2)}s">${TRI}</span><div class="ltx">
  <span class="lcat rv" style="--d:${(d - .2).toFixed(2)}s"><span class="tri-s">${TRI}</span><span>${esc(cat)}</span></span>
  <span class="cname rv track" style="--d:${d}s;font-weight:600;--fs:${fs}px;line-height:.95">${esc(title)}</span>${sub}</div></div></div>`;
// o triângulo grande acompanha a altura dos textos (muda com a fonte, o tamanho e as linhas)
const triRO = new ResizeObserver(es => es.forEach(e => e.target.parentElement.style.setProperty('--th', (e.target.offsetHeight + 2) + 'px')));
const watchTris = () => slidesEl.querySelectorAll('.ltx').forEach(x => triRO.observe(x));
const top = (cat, d = .7) => `<div class="top">${brand(d)}<span class="tcat rv" style="--d:${d + .2}s">${esc(cat)}</span></div>`;

// um indicado em tela cheia: a foto, e a categoria e o nome (na posição escolhida no tema)
const nomHtml = (cat, it) => `<div class="still">${URLS.get(it.video) ? `<video class="nvid" src="${esc(URLS.get(it.video))}"${trimAt(it.video_info?.video)} preload="auto" playsinline style="${frameCss(it.video_info?.video)}"></video>` : `<div class="img" style="${art(it.photo_full, it.title)}"></div>${URLS.get(it.photo_full) ? '' : `<span class="ghostini">${esc(initials(it.title))}</span>`}`}</div><div class="scrim">${BLUR}</div><div class="scrim-top">${BLUR}</div>
        ${top(cat)}
        ${nameBlock(cat, it.title, fsFor(it.title, 58, 1060), subHtml(it.subtitle, 1.75), 1.3)}`;
// os cards dos indicados (todos juntos); o vencedor marcado para crescer no anúncio
const capsHtml = (items, wi, capW, capH, step) => items.map((it, i) => `<div class="capw rv ${i === wi ? 'win' : ''}" style="--d:${(1 + i * step).toFixed(2)}s;width:${capW}px;height:${capH}px"><div class="cap">${URLS.get(it.photo_card) ? `<i class="cimg" style="${art(it.photo_card, it.title, it.promo?.cap)};transform-origin:${(it.promo?.cap?.x ?? .5) * 100}% ${(it.promo?.cap?.y ?? .5) * 100}%;transform:scale(${it.promo?.cap?.z || 1})"></i>` : `<i class="cimg" style="${art('', it.title)}"></i>${esc(initials(it.title))}`}</div></div>`).join('');
// todos juntos, centralizados: até 5 numa fileira; mais de 5 (Melhor Filme), duas fileiras com os cards menores
function allHtml(cat, items, wi) {
  const n = items.length; const two = n > 5; const per = two ? Math.ceil(n / 2) : n; const gap = two ? 16 : 28;
  const capW = two ? 116 : 196; const capH = Math.round(capW * 1.72);
  return `<div class="halo" style="top:54%"></div><div class="centered" style="gap:${two ? 22 : 40}px">
      <div class="allhead">${brand(.5, 'big')}<span class="cname rv" style="--d:.75s;font-size:${two ? 44 : cat.length > 22 ? 46 : 54}px;letter-spacing:.05em;font-weight:600">${esc(cat)}</span></div>
      <div class="caps" style="gap:${gap}px;${two ? `flex-wrap:wrap;justify-content:center;max-width:${per * capW + (per - 1) * gap}px` : ''}">${capsHtml(items, wi, capW, capH, two ? .12 : .22)}</div></div>`;
}
// o vencedor em tela cheia (o card cresce até aqui)
const winHtml = (k, cat, win, tieNote = '') => `<div class="still"><div class="img" style="${art(win.photo_win, win.title)}"></div></div>
      <div class="vign"></div><div class="scrim">${BLUR}</div><div class="scrim-top">${BLUR}</div><div class="glow"></div><div class="flash"></div><div class="burst"></div>
      ${top(cat, 1)}
      ${nameBlock(cat, win.title, fsFor(win.title, 68, 1060), `<span class="tsub win rv" style="--d:1.6s">${winWord(k)}${tieNote}</span>`, 1.2)}`;

function build(data, rows) {
  const noms = nominations(data); const wins = winners(data, noms);
  let html = ''; steps = []; let ns = 0;
  const slide = (cls, inner, extra = '') => { const s = ns++; html += `<section class="slide ${cls}" data-s="${s}" ${extra}>${inner}</section>`; return s; };
  // abertura
  MARKS.length = 0; MARKS.push({ label: 'Abertura', i: 0 });
  steps.push({ s: slide('open', `<div class="halo"></div><div class="centered">${splash(.5)}</div>`), kind: 'abertura' });
  let firstCat = true;
  for (const k of CEREMONY_ORDER) {
    const list = nomineesOf(data, noms, k); const w = wins[k]?.winner; if (!list.length || !w) continue;
    // entre uma categoria e outra, uma tela só com a marca
    if (!firstCat) steps.push({ s: slide('open brk', `<div class="halo"></div><div class="centered">${splash(.4)}</div>`), kind: 'transicao' });
    firstCat = false;
    const cat = CATS[k].n; const intro = itemOf(rows, k, CAT_KEY);
    MARKS.push({ label: cat, i: steps.length });
    // nome da categoria: um brilho dourado atravessa o nome (sem os círculos em volta)
    // vídeos de apresentador (opcional): o conteúdo vai para a esquerda e o vídeo 16:9 fica à direita
    const vIn = URLS.get(intro.video) ? intro.video : ''; const vWin = URLS.get(intro.video_win) ? intro.video_win : '';
    if (vIn) { const b = vbox(intro.video_info?.video); steps.push({ vdelay: 4300, s: slide('cat vid', `<div class="halo" style="left:${Math.round((VM + b.side / 2) / 12.8)}%"></div>${sideL(b, `--dx:${Math.round(640 - VM - b.side / 2)}px`)}${brand(.6, 'big')}<h1 class="cname rv sheen" style="--d:1s;font-size:${fsFor(cat, b.side < 440 ? 56 : 66, b.side * 1.9)}px;line-height:1.1">${esc(cat)}</h1></div>${vframe(vIn, 0, b, 'grow', intro.video_info?.video)}`), video: true }); }
    else steps.push({ s: slide('cat', `<div class="halo"></div><div class="centered">${brand(.6, 'big')}<h1 class="cname cbig rv track sheen" style="--d:1s">${esc(cat)}</h1></div>`), audio: NARRA_CAT ? intro.audio : '', at: 1300, kind: 'categoria' });
    // cada indicado em tela cheia: no alto a marca e a categoria; embaixo o título e o subtítulo
    const items = list.map(v => itemOf(rows, k, v));
    items.forEach(it => {
      const vid = !!URLS.get(it.video);
      // com vídeo (ou o clipe da canção), a narração toca por cima: o som do vídeo fica baixinho e sobe quando ela termina
      steps.push({ s: slide('nom', nomHtml(cat, it)), audio: NARRA ? it.audio : '', at: 1500, video: vid, vdelay: 900, kind: 'indicado', clip: vid && isSong(k) });
    });
    // todos juntos, centralizados; no anúncio, o card do vencedor cresce até a tela inteira
    const n = items.length; const wi = items.findIndex(it => norm(it.v) === norm(w)); const win = items[wi] || itemOf(rows, k, w);
    const capsOf = (capW, capH, step) => capsHtml(items, wi, capW, capH, step);
    let sAll;
    if (vWin) {
      // com vídeo: os cards ficam menores, em até duas fileiras de 5, à esquerda
      // com vídeo: os cards ficam menores, à esquerda, em até duas fileiras de 5
      const b = vbox(intro.video_info?.video_win); const per = Math.min(n, 5);
      const capW = Math.min(n <= 5 ? 150 : 110, Math.floor((b.side - (per - 1) * 12) / per)); const capH = Math.round(capW * 1.72);
      sAll = slide('all vid', `<div class="halo" style="left:${Math.round((VM + b.side / 2) / 12.8)}%;top:54%"></div>${sideL(b, `gap:${n > 5 ? 20 : 28}px`)}
        <div class="allhead">${brand(.5, 'big')}<span class="cname rv" style="--d:.75s;font-size:${cat.length > 22 ? 40 : 46}px;letter-spacing:.05em;font-weight:600;white-space:normal">${esc(cat)}</span></div>
        <div class="caps" style="gap:12px;max-width:${per * capW + (per - 1) * 12}px">${capsOf(capW, capH, n > 5 ? .1 : .18)}</div></div>${vframe(vWin, 1, b, 'rv', intro.video_info?.video_win)}`);
    } else {
      sAll = slide('all', allHtml(cat, items, wi));
    }
    // empate: o card do primeiro vencedor cresce e, a cada clique, vem a tela de cada um dos outros
    const ws = winnersOf(wins[k]); const tieN = wins[k]?.tie && ws.length > 1 ? ws.length : 0;
    const note = j => (tieN ? ` · empate (${j + 1} de ${tieN})` : '');
    const sW = slide('win', winHtml(k, cat, win, note(0)));
    const winAnn = itemOf(rows, k, WIN_KEY); const winAfter = itemOf(rows, k, WIN_AFTER_KEY);
    steps.push(
      { s: sAll, video: !!vWin, env: true, audio: !vWin && NARRA_ANN ? winAnn.audio : '', at: 1200, kind: 'envelope' },
      { s: sAll, reveal: true, then: sW, quick: !!vWin, audio: NARRA_WIN ? winAfter.audio : '', at: 1800, kind: 'vencedor' }
    );
    if (tieN) ws.filter(x => norm(x) !== norm(w)).forEach((x, j) => { const it = items.find(i => norm(i.v) === norm(x)) || itemOf(rows, k, x); steps.push({ s: slide('win', winHtml(k, cat, it, note(j + 1))), kind: 'vencedor' }); });
  }
  // pódio do bolão
  // pódio do bolão: mais acertos; no empate, quem fechou as apostas antes (como nas regras)
  if (!firstCat) steps.push({ s: slide('open brk', `<div class="halo"></div><div class="centered">${splash(.4)}</div>`), kind: 'transicao' });
  const tp = bolaoBoard(data, wins).slice(0, 3);
  // o primeiro nome; se dois do pódio tiverem o mesmo, vai também o sobrenome
  const podName = (list, i) => { const f = n => n.trim().split(/\s+/); const me = f(list[i].name); return list.some((x, j) => j !== i && f(x.name)[0] === me[0]) ? `${me[0]} ${me[me.length - 1]}` : me[0]; };
  if (tp.length) {
    // revelado um a um: primeiro só o título; depois surge o 3º (degrau e pessoa), o 2º e o 1º (quem é revelado brilha e os outros
    // escurecem um pouco); no fim, os três iguais. 2º à esquerda, 1º no centro (o mais alto), 3º à direita.
    const h = [200, 150, 110], d = [150, 120, 120]; const ord = [1, 0, 2].filter(i => tp[i]);
    const ph = i => { const r = rows.get(BOLAO_KEY + '|' + tp[i].voter_id)?.promo; const u = r?.photo && URLS.get(r.photo);
      return u ? `<i class="ph" style="background-image:url('${esc(u)}');background-position:${(r.x ?? .5) * 100}% ${(r.y ?? .3) * 100}%;transform:scale(${r.z || 1})"></i>` : `<i class="ph none">${esc(tp[i].name.trim()[0] || '')}</i>`; };
    const pod = slide('pod', `<div class="halo"></div><div class="centered" style="gap:26px">${brand(.5, 'big')}<h1 class="cname rv sheen" style="--d:.8s;font-size:60px;line-height:1.05">Resultado do bolão</h1>
      <div class="podium">${ord.map((i, j) => `<div class="pod" data-r="${i + 1}"><div class="who"><span class="ring" style="width:${d[i]}px;height:${d[i]}px">${ph(i)}</span><span class="nm">${esc(podName(tp, i))}</span><span class="pt">${tp[i].pts} ${tp[i].pts === 1 ? 'acerto' : 'acertos'}</span></div><div class="blk" style="height:${h[i]}px">${i + 1}º</div></div>`).join('')}</div></div>`);
    MARKS.push({ label: 'Resultado do bolão', i: steps.length });
    steps.push({ s: pod, pod: 'p0', kind: 'bolao' });
    [2, 1, 0].filter(i => tp[i]).forEach(i => steps.push({ s: pod, pod: 'p' + (i + 1), kind: 'bolao' }));
    steps.push({ s: pod, pod: 'all', kind: 'bolao' });
  }
  // encerramento: a marca e "E este foi o Nauan Awards 2027"
  MARKS.push({ label: 'Encerramento', i: steps.length });
  steps.push({ s: slide('open end', `<div class="halo"></div><div class="centered" style="gap:34px">${splash(.4)}<p class="endtxt rv" style="--d:1.6s">E este foi o ${esc(AWARD.nome)}${data.settings?.edition ? ' ' + esc(data.settings.edition) : ''}</p></div>`) });
  slidesEl.innerHTML = html; watchTris();
  show();
}

// ---------- troca de telas ----------
// A tela que sai some inteira (sem desfazer as animações dela) e só depois a próxima surge.
const leaving = new Map();
const pauseIn = el => el.querySelectorAll('video').forEach(v => { cancelAnimationFrame(v._fadeRaf); v.pause(); });
function fadeVideoOut(v, ms = 850) {
  if (!v || v.paused) return;
  cancelAnimationFrame(v._fadeRaf);
  const from = v.volume, t0 = performance.now();
  const tick = t => { const k = Math.min(1, (t - t0) / ms); v.volume = Math.max(0, from * (1 - k)); if (k < 1 && !v.paused) v._fadeRaf = requestAnimationFrame(tick); };
  v._fadeRaf = requestAnimationFrame(tick);
}
function hide(el, quick) {
  clearTimeout(leaving.get(el)); el.classList.remove('under', 'direct');
  if (quick) { pauseIn(el); el.classList.remove('on', 'leave', 'reveal', 'zoom'); return; }
  el.querySelectorAll('video').forEach(v => fadeVideoOut(v, 550));
  el.classList.add('leave');
  leaving.set(el, setTimeout(() => { pauseIn(el); el.classList.remove('on', 'leave', 'reveal', 'zoom'); leaving.delete(el); }, 650));
}
function enter(el) { clearTimeout(leaving.get(el)); leaving.delete(el); el.classList.remove('leave', 'zoom', 'under'); el.classList.add('on'); }
const slideOf = s => slidesEl.querySelector(`.slide[data-s="${s}"]`);

let thenT = null, voiceT = null, voice = null;
// Música de fundo (Configurações → Premiação): toca em loop e abaixa sozinha com narração e vídeo. Na tela de todos os
// indicados (a hora de abrir o envelope) fica quase muda, e volta quando o vencedor aparece.
let bgm = null, bgmMuted = false, bgmLevel = 1, bgmFade = 0;
// música ambiente: bem baixinha (o som dos vídeos, esse sim, toca alto)
const BGM_BASE = () => (AWARD.musicaVol === 'medio' ? .2 : .1);
function bgmTo(level, ms = 900) {
  bgmLevel = level; if (!bgm) return;
  const target = bgmMuted ? 0 : BGM_BASE() * level; const from = bgm.volume; const t0 = performance.now();
  cancelAnimationFrame(bgmFade);
  const step = now => { const k = Math.min(1, (now - t0) / ms); bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k)); if (k < 1) bgmFade = requestAnimationFrame(step); };
  bgmFade = requestAnimationFrame(step);
}
async function startMusic() {
  if (!AWARD.musica || AMOSTRA) return;
  let u = await mediaUrl(AWARD.musica).catch(() => null); if (!u) return;
  // baixada inteira e medida, para tocar na mesma altura das narrações e dos vídeos
  if (/^https?:/.test(u)) { try { u = URL.createObjectURL(await (await fetch(u)).blob()); } catch {} }
  await medir(u);
  bgm = new Audio(u); bgm.loop = true; bgm.volume = 0; nivelar(bgm);
  const tryPlay = () => bgm.play().then(() => { bgmTo(bgmLevel, 1600); removeEventListener('pointerdown', tryPlay); removeEventListener('keydown', tryPlay); }).catch(() => {});
  // o navegador só deixa tocar som depois de um clique ou tecla: na primeira interação a música entra
  addEventListener('pointerdown', tryPlay); addEventListener('keydown', tryPlay); tryPlay();
  drawCtrl();
}
// um botão só para o som: silencia a música de fundo e o som dos vídeos (a narração tem o botão dela)
const toggleMusic = () => { bgmMuted = !bgmMuted; bgmTo(bgmLevel, 500); slidesEl.querySelectorAll('video').forEach(v => { v.muted = bgmMuted; }); drawCtrl(); };
function stopVoice() { clearTimeout(voiceT); voiceWait = false; if (voice) { voice.pause(); voice = null; } }
// a narração está falando (ou prestes a começar)
let voiceWait = false;
const voiceBusy = () => voiceWait || !!(voice && !voice.paused && !voice.ended);
// o som do vídeo do indicado enquanto a narração fala: bem baixo (o padrão) ou mudo (Som e narração); depois sobe
let vidEl = null;
const DUCK = () => (AWARD.narraVideo === 'mudo' ? 0 : .12);
function vidVol(to, ms = 1100) {
  const v = vidEl; if (!v) return; cancelAnimationFrame(vidVol.r);
  const from = v.volume, t0 = performance.now();
  const tick = t => { const k = Math.min(1, (t - t0) / ms); v.volume = Math.max(0, Math.min(1, from + (to - from) * (1 - (1 - k) ** 2))); if (k < 1) vidVol.r = requestAnimationFrame(tick); };
  vidVol.r = requestAnimationFrame(tick);
}
function playVoice(ref, at, fit = 0) {
  stopVoice(); const u = URLS.get(ref); if (!u || muted) return;
  voiceWait = true;
  voiceT = setTimeout(() => { voiceWait = false; voice = new Audio(u); nivelar(voice);
    // apresentação automática: a narração mais longa que o tempo da tela fala mais rápido para caber (até 2x)
    if (fit) { const vo = voice; vo.addEventListener('loadedmetadata', () => { const avail = fit - (at || 0) - 700, d = vo.duration * 1000; if (isFinite(d) && avail > 800 && d > avail) { vo.preservesPitch = true; vo.playbackRate = Math.min(2, d / avail); } }, { once: true }); } bgmTo(Math.min(bgmLevel, .45), 500); const me = voice;
    // terminou (ou não deu para tocar): a música volta e o som do vídeo sobe
    const done = () => { if (voice !== me) return; if (!steps[idx]?.env) bgmTo(steps[idx]?.video ? 0 : 1); if (!vidEl?.dataset.fading) vidVol(1); };
    voice.onended = done; voice.onerror = done; voice.play().catch(done); }, at || 0);
}

// troca direta (escolhida no tema): uma foto entra por cima da anterior, que fica embaixo até ser coberta;
// as telas sem foto (nomes, todos juntos) continuam saindo e entrando pelo fundo, para os textos não se misturarem
const opaque = el => el.classList.contains('nom') || el.classList.contains('win');
function under(el) {
  clearTimeout(leaving.get(el)); el.classList.remove('leave'); el.classList.add('under');
  el.querySelectorAll('video').forEach(v => fadeVideoOut(v, 900));
  leaving.set(el, setTimeout(() => { pauseIn(el); el.classList.remove('on', 'under', 'reveal', 'zoom', 'direct'); leaving.delete(el); }, 1200));
}
let lastTarget = null;
// o palco nunca rola: se algo o deslocar (foco, rolagem), volta ao lugar
const stageEl = document.getElementById('stage');
function unshift() { if (stageEl.scrollTop || stageEl.scrollLeft) { stageEl.scrollTop = 0; stageEl.scrollLeft = 0; } }
stageEl.addEventListener('scroll', unshift);
// ---------- apresentação automática ----------
// cada tipo de tela fica o tempo escolhido (Apresentação → Passagem das telas) e passa sozinha; as de tempo 0
// esperam o administrador. Telas com vídeo passam quando o vídeo termina. P (ou o botão) pausa e retoma.
let autoT = null, autoPaused = false;
const autoMs = st => (AWARD.autoOn && !st.video && st.kind ? (+AWARD.autoT?.[st.kind] || 0) * 1000 : 0);
function autoNext(st) {
  clearTimeout(autoT); const ms = autoMs(st); if (!ms || autoPaused || idx >= steps.length - 1) return;
  const t0 = Date.now();
  const tick = () => { if (steps[idx] !== st || autoPaused) return; if (voiceBusy() && Date.now() - t0 < ms + 60000) { autoT = setTimeout(tick, 250); return; } go(1); };
  autoT = setTimeout(tick, ms);
}
const toggleAuto = () => { autoPaused = !autoPaused; if (autoPaused) clearTimeout(autoT); else autoNext(steps[idx]); drawCtrl(); };
function show() {
  clearTimeout(thenT); clearTimeout(autoT); unshift();
  const st = steps[idx]; const target = slideOf(st.s);
  const changed = target !== lastTarget; lastTarget = target;
  const direct = changed && document.documentElement.dataset.troca !== 'fundo' && opaque(target);
  target.classList.toggle('direct', direct);
  slidesEl.querySelectorAll('.slide.on').forEach(el => { if (el !== target) (direct && !el.classList.contains('leave') ? under(el) : hide(el)); });
  if (!target.classList.contains('on') || target.classList.contains('leave')) enter(target);
  stage.classList.toggle('photo', opaque(target));
  // brilho na troca: uma faixa de luz passa quando entra uma tela nova
  if (changed) { const sw = document.getElementById('sweep'); sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go'); }
  target.classList.toggle('reveal', !!st.reveal);
  if (st.pod) target.dataset.pod = st.pod;
  stopVoice(); cancelAnimationFrame(vidVol.r); vidEl = null;
  if (st.then) {
    // o card do vencedor cresce até ocupar a tela, e só isso (sem escurecer os outros, sem texto)
    thenT = setTimeout(() => zoomTo(target, slideOf(st.then), st), 120);
  }
  if (st.audio) playVoice(st.audio, st.at, autoMs(st));
  autoNext(st);
  if (st.video) playVideo(target, st);
  // a música: para enquanto um vídeo toca (o som dele fica no lugar); quase muda no envelope; normal no resto (a narração abaixa quando fala)
  bgmTo(st.video ? 0 : st.env ? .08 : 1, st.env ? 1400 : 900);
  // com vídeo ou foto na tela, o fundo animado para (o navegador fica livre para o vídeo rodar liso)
  stage.classList.toggle('calm', !!st.video || opaque(target));
  drawCtrl();
}
// vídeo do apresentador: começa quando a tela termina de surgir; no fim, avança sozinho
let vidT = null;
function playVideo(el, st) {
  clearTimeout(vidT); const v = el.querySelector('video'); if (!v) return;
  const s0 = +v.dataset.s || 0, e0 = +v.dataset.e || 0;
  // com narração: o vídeo começa baixinho (ou mudo) e o som sobe quando ela termina
  vidEl = v; nivelar(v); v.muted = bgmMuted; v.volume = st.audio && URLS.get(st.audio) && !muted ? DUCK() : 1;
  v.pause(); try { v.currentTime = s0; } catch {}
  if (s0 && v.readyState < 1) v.addEventListener('loadedmetadata', () => { try { v.currentTime = s0; } catch {} }, { once: true });
  // no fim do vídeo (ou do trecho) a apresentação passa sozinha para a próxima tela; se a narração ainda estiver
  // falando, espera ela terminar. Nunca fica parada: vídeo com erro ou travado também avança.
  let ended = false, last = -1, still = 0; delete v.dataset.fading;
  const fin = (smooth = false) => {
    if (ended || steps[idx] !== st) return; ended = true; clearInterval(watch);
    if (!smooth) v.pause();
    const t0 = Date.now(); const next = () => { if (steps[idx] !== st) return; if (voiceBusy() && Date.now() - t0 < 30000) return setTimeout(next, 250); go(1); };
    next();
  };
  // no fim do vídeo (ou do trecho), o som abaixa junto com a transição suave para a próxima tela (sem sobrar vídeo mudo)
  const FADE = 0.9;
  const near = () => {
    const end = e0 || v.duration;
    if (!v.dataset.fading && end && isFinite(end) && v.currentTime >= end - FADE) {
      v.dataset.fading = '1';
      if (!voiceBusy()) { fadeVideoOut(v, FADE * 1000); fin(true); }
      else vidVol(0, FADE * 1000);
    }
  };
  v.onended = () => fin(false); v.onerror = () => setTimeout(() => fin(false), 2500);
  v.ontimeupdate = () => { near(); if (e0 && v.currentTime >= e0) fin(false); };
  // vigia: se o vídeo parar de andar (arquivo com defeito, travou), segue em frente
  const watch = setInterval(() => {
    if (steps[idx] !== st) return clearInterval(watch);
    if (Math.abs(v.currentTime - last) < .01) { if (++still >= 8) fin(); } else { still = 0; last = v.currentTime; }
  }, 1000);
  vidT = setTimeout(() => { if (steps[idx] !== st) return; v.play().catch(() => { v.muted = true; v.play().catch(() => setTimeout(fin, 2500)); }); }, st.vdelay || 1300);
}
function zoomTo(from, to, st) {
  const cap = from.querySelector('.capw.win .cap');
  const sr = stage.getBoundingClientRect(); const r = cap?.getBoundingClientRect();
  if (r) {
    const L = rotated ? (r.top - sr.top) / scale : (r.left - sr.left) / scale;
    const T = rotated ? (sr.right - r.right) / scale : (r.top - sr.top) / scale;
    const W = (rotated ? r.height : r.width) / scale;
    const H = (rotated ? r.width : r.height) / scale;
    to.style.setProperty('--clip0', `inset(${T}px ${1280 - L - W}px ${720 - T - H}px ${L}px round ${W / 2}px)`);
    to.style.setProperty('--bx', `${L + W / 2}px`); to.style.setProperty('--by', `${T + H / 2}px`);
  }
  clearTimeout(leaving.get(to)); to.classList.remove('leave'); to.classList.add('on', 'zoom');
  setTimeout(() => hide(from, true), 700); // a tela de todos fica por baixo até o card cobrir tudo
}

// tela cheia (como o F11): o botão vira "sair da tela cheia" enquanto ela está ligada
const FS = {
  on: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
  off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>',
};
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFull() {
  const d = document, r = d.documentElement;
  if (isFull()) { (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); try { screen.orientation?.unlock?.(); } catch {} }
  else {
    const p = (r.requestFullscreen || r.webkitRequestFullscreen)?.call(r);
    const lock = () => { try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch {} };
    if (p?.then) p.then(lock).catch(() => {}); else lock();
  }
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (steps.length) drawCtrl(); }));
const soundTip = () => `${bgmMuted ? 'Ligar' : 'Silenciar'} ${bgm ? (HASVID ? 'a música e o som dos vídeos' : 'a música') : 'o som dos vídeos'}`;
function drawCtrl() {
  HASVID = steps.some(x => x.video);
  const fs = isFull();
  const cur = [...MARKS].reverse().find(m => m.i <= idx);
  ctrl.innerHTML = `<a class="cbtn" href="admin.html" aria-label="Sair da cerimônia" data-tip="Sair da cerimônia">${I.logout}</a><button class="cbtn" data-a="full" aria-label="${fs ? 'Sair da tela cheia' : 'Tela cheia'}" data-tip="${fs ? 'Sair da tela cheia' : 'Tela cheia'}">${fs ? FS.off : FS.on}</button>${bgm || HASVID ? `<button class="cbtn" data-a="music" aria-label="${soundTip()}" data-tip="${soundTip()}">${bgmMuted ? MUS.off : MUS.on}</button>` : ''}${AWARD.autoOn ? `<button class="cbtn" data-a="auto" aria-label="${autoPaused ? 'Retomar' : 'Pausar'} a passagem automática" data-tip="${autoPaused ? 'Retomar' : 'Pausar'} a passagem automática">${autoPaused ? I.play : I.pause}</button>` : ''}${NARRA_CAT || NARRA || NARRA_ANN || NARRA_WIN ? `<button class="cbtn" data-a="mute" aria-label="${muted ? 'Ligar' : 'Desligar'} a narração" data-tip="${muted ? 'Ligar' : 'Desligar'} a narração">${muted ? SPK.off : SPK.on}</button>` : ''}<button class="cbtn ${jumpOpen ? 'j-src' : ''}" data-a="jump" aria-label="Ir para uma categoria" data-tip="Ir para uma categoria" aria-expanded="${jumpOpen}">${I.list || I.menu || I.grid}</button><button class="cbtn" data-a="prev" aria-label="Anterior" data-tip="Anterior">${I.back}</button><span class="cnt">${idx + 1} / ${steps.length}</span><button class="cbtn" data-a="next" aria-label="Próximo" data-tip="Próximo">${I.next}</button>
    ${jumpOpen ? `<div class="jump" role="dialog" aria-label="Ir para"><div class="j-in"><h4>Ir para</h4><div class="j-list" role="menu">${MARKS.map((m, j) => `<button class="jopt ${m === cur ? 'on' : ''}" role="menuitem" data-a="goto" data-i="${m.i}"><span class="jn">${j === 0 || j === MARKS.length - 1 && m.label === 'Encerramento' ? '' : j}</span>${esc(m.label)}</button>`).join('')}</div></div></div>` : ''}`;
  // centraliza a categoria atual rolando só a lista (scrollIntoView rolava também o palco, que ficava cortado)
  if (jumpOpen) placeJump(!jumpShown); jumpShown = jumpOpen;
  unshift();
}
// "Ir para": o pop-up fica no lugar do botão (canto de baixo à direita alinhado ao dele) e cresce a partir dele
let jumpShown = false, jumpClosing = false;
function placeJump(first) {
  const j = ctrl.querySelector('.jump'), b = ctrl.querySelector('[data-a=jump]'); if (!j || !b) return;
  const w = b.offsetWidth, h = b.offsetHeight, rad = Math.round(Math.min(w, h) / 2);
  j.style.right = (ctrl.offsetWidth - b.offsetLeft - w) + 'px'; j.style.bottom = (ctrl.offsetHeight - b.offsetTop - h) + 'px';
  j.style.setProperty('--clip0', `inset(calc(100% - ${h}px) 0 0 calc(100% - ${w}px) round ${rad}px)`);
  if (!first) j.style.animation = j.querySelector('.j-in').style.animation = 'none';
  // centraliza a categoria atual rolando só a lista (scrollIntoView rolava também o palco, que ficava cortado)
  const l = j.querySelector('.j-list'), o = l?.querySelector('.jopt.on');
  if (l) { let t; l.addEventListener('scroll', () => { l.classList.add('is-scrolling'); clearTimeout(t); t = setTimeout(() => l.classList.remove('is-scrolling'), 900); }, { passive: true }); } if (l && o) l.scrollTop = o.offsetTop - l.offsetTop - (l.clientHeight - o.offsetHeight) / 2;
}
function closeJump(after) {
  if (!jumpOpen || jumpClosing) return after?.();
  const j = ctrl.querySelector('.jump'); jumpClosing = true; j?.classList.add('closing');
  setTimeout(() => { const b = ctrl.querySelector('[data-a=jump]'); b?.classList.remove('j-src'); b?.classList.add('j-ret'); }, 120);
  // ao fim, só tira o pop-up (sem refazer os botões, para a volta do botão terminar com a mola)
  setTimeout(() => { jumpClosing = false; jumpOpen = false; jumpShown = false; j?.remove(); const b = ctrl.querySelector('[data-a=jump]'); b?.setAttribute('aria-expanded', 'false'); setTimeout(() => b?.classList.remove('j-ret'), 600); after?.(); }, 280);
}
const openJump = () => { if (jumpOpen) return closeJump(); jumpOpen = true; drawCtrl(); };
const go = d => { const n = Math.max(0, Math.min(steps.length - 1, idx + d)); if (n === idx) return; idx = n; show(); };
const toggleMute = () => { muted = !muted; if (muted) { stopVoice(); if (!vidEl?.dataset.fading) vidVol(1, 600); } drawCtrl(); };
ctrl.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'auto') return toggleAuto(); if (a === 'mute') return toggleMute(); if (a === 'music') return toggleMusic(); if (a === 'full') return toggleFull();
  if (a === 'jump') return openJump();
  if (a === 'goto') { const i = +b.dataset.i; return closeJump(() => { idx = i; show(); }); }
  go(a === 'next' ? 1 : -1); });
// fora do menu: fecha
addEventListener('pointerdown', e => { if (jumpOpen && !e.target.closest('.jump, [data-a=jump]')) closeJump(); });
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(1); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); }
  else if (e.key === 'f') toggleFull();
  else if (e.key === 'm' && (NARRA_CAT || NARRA || NARRA_ANN || NARRA_WIN)) toggleMute();
  else if (e.key === 'n') toggleMusic();
  else if (e.key === 'p' && AWARD.autoOn) toggleAuto();
  else if (e.key === 'Escape' && jumpOpen) closeJump();
  else if (e.key === 'c') openJump();
});
let hideT;
const wake = () => { ctrl.classList.remove('hide'); document.body.classList.remove('idle'); clearTimeout(hideT); hideT = setTimeout(() => { if (jumpOpen) return; ctrl.classList.add('hide'); document.body.classList.add('idle'); }, 3000); };
const sleepCtrl = () => { clearTimeout(hideT); ctrl.classList.add('hide'); document.body.classList.add('idle'); };
addEventListener('mousemove', e => { if (e.sourceCapabilities?.firesTouchEvents) return; wake(); });
// no celular: tocar nos cantos (esquerda/direita da apresentação) volta ou avança sem mostrar os botões; tocar no meio mostra/esconde os botões
stage.addEventListener('pointerup', e => {
  if (AMOSTRA || e.pointerType !== 'touch' || e.target.closest('.ctrl, .jump')) return;
  if (jumpOpen) return closeJump();
  const [w, h] = viewSize();
  const pos = rotated ? e.clientY / h : e.clientX / w;
  if (pos < 0.25) return go(-1);
  if (pos > 0.75) return go(1);
  if (ctrl.classList.contains('hide')) wake(); else sleepCtrl();
});
ctrl.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') wake(); });
wake();

// Amostra do tema (o quadro de Configurações → Aparência no painel): uma categoria de exemplo, parada, sem botões.
// O painel manda o tema a cada mudança e as setas de lá passam as telas (categoria, indicados, todos juntos, vencedor).
const SAMPLE_LABELS = { open: 'Abertura', cat: 'Nome da categoria', nom: 'Indicado', all: 'Todos os indicados', win: 'Vencedor' };
const CATI = 1;
async function amostra() {
  document.body.classList.add('amostra'); ctrl.style.display = 'none';
  try { const t = new URLSearchParams(location.search).get('th'); if (t) applyTheme(JSON.parse(t), { remember: false }); } catch {}
  const tell = () => { const st = steps[idx]; const el = slideOf(st.s); const kind = st.reveal ? 'win' : el.classList[1];
    parent.postMessage({ sample: { i: idx, n: steps.length, label: SAMPLE_LABELS[kind] || '' } }, location.origin); };
  const goTo = i => { idx = (i + steps.length) % steps.length; show(); tell(); };
  // as mudanças de cor, fonte e posição aparecem na hora; na tela do nome da categoria, passa para um indicado e volta
  // (para ver numa foto); ao mudar o jeito de trocar as telas, mostra a troca indo para a próxima e voltando
  let demoT = null;
  addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    if (e.data?.go) { clearTimeout(demoT); return goTo(idx + e.data.go); }
    if (!e.data?.theme) return; applyTheme(e.data.theme, { remember: false });
    const k = e.data.demo; if (!k) return;
    // a marca e o movimento dela: vai para a abertura (a marca sozinha) e fica lá
    if (k === 'marca' || k === 'letras') { clearTimeout(demoT); if (idx !== 0) goTo(0); return; }
    const back = idx; if (idx !== CATI && k !== 'troca' && k !== 'luz') return;
    clearTimeout(demoT); idx = idx === CATI ? CATI + 1 : (idx + 1) % steps.length; show(); tell(); demoT = setTimeout(() => { idx = back; show(); tell(); }, 5200);
  });
  const rows = new Map(); const k = principal(); const list = (POOLS[k] || POOLS.filme || []).slice(0, 5);
  const items = list.map(v => itemOf(rows, k, v)); const wi = 0; const win = items[wi];
  const refs = new Set([...items.slice(0, 2).map(it => it.photo_full), ...items.map(it => it.photo_card), win.photo_win].filter(Boolean));
  URLS = new Map(await Promise.all([...refs].map(async r => [r, await mediaUrl(r)])));
  let html = ''; let ns = 0; steps = [];
  const slide = (cls, inner) => { const s = ns++; html += `<section class="slide ${cls}" data-s="${s}">${inner}</section>`; return s; };
  const cat = CATS[k].n;
  // a abertura (a marca sozinha) vem antes, mas a amostra começa no nome da categoria (CATI)
  steps.push({ s: slide('open', `<div class="halo"></div><div class="centered">${splash(.3)}</div>`) });
  steps.push({ s: slide('cat', `<div class="halo"></div><div class="centered">${brand(.6, 'big')}<h1 class="cname cbig rv track sheen" style="--d:1s">${esc(cat)}</h1></div>`) });
  items.slice(0, 2).forEach(it => steps.push({ s: slide('nom', nomHtml(cat, it)) }));
  const sAll = slide('all', allHtml(cat, items, wi)); const sW = slide('win', winHtml(k, cat, win));
  steps.push({ s: sAll }, { s: sAll, reveal: true, then: sW });
  slidesEl.innerHTML = html; watchTris(); idx = CATI; show(); tell();
}

(async () => {
  if (AMOSTRA) return amostra().catch(e => { slidesEl.innerHTML = `<div class="msg">${esc(e.message)}</div>`; });
  try {
    const { data: { session } } = await sb.auth.getSession();
    const { data: ok } = session ? await sb.rpc('am_i_admin') : { data: false };
    if (!ok) { slidesEl.innerHTML = '<div class="msg">Entre como admin no painel para abrir a cerimônia.</div>'; return; }
    const data = await loadAll();
    applyTheme(data.settings?.theme); // o tema da edição (Configurações → Aparência)
    applyAward(data.settings?.award); document.title = AWARD.nome + ' · Cerimônia'; // a premiação: marca, categorias e ordem
    NARRA_CAT = !!AWARD.narrarCategoria;
    NARRA = !!AWARD.narrar;
    NARRA_ANN = !!AWARD.narrarAnuncio;
    NARRA_WIN = !!AWARD.narrarTelaVencedor;
    const { data: list } = await sb.from('ceremony_items').select('*').then(r => r, () => ({ data: [] }));
    const rows = rowsMap(list || []); setWinPicks(list); // num empate na vitória, o vencedor que o admin escolheu
    // endereços das fotos e vozes (as da demonstração ficam no navegador)
    const noms = nominations(data); const refs = new Set(); const pics = new Set();
    for (const k of CEREMONY_ORDER) for (const v of [CAT_KEY, WIN_KEY, WIN_AFTER_KEY, ...nomineesOf(data, noms, k)]) {
      const it = itemOf(rows, k, v);
      [it.photo_full, it.photo_card, it.photo_win].forEach(r => r && (refs.add(r), pics.add(r)));
      [it.audio, it.video, it.video_win].forEach(r => r && refs.add(r));
    }
    for (const r of list || []) if (r.category === BOLAO_KEY && r.promo?.photo) { refs.add(r.promo.photo); pics.add(r.promo.photo); }
    URLS = new Map(await Promise.all([...refs].map(async r => [r, await mediaUrl(r)])));
    // vídeos e narrações: baixados inteiros antes de começar e tocados do próprio computador (sem travar no meio)
    slidesEl.innerHTML = '<div class="msg">Preparando os vídeos e as fotos…</div>';
    const sons = [...refs].filter(r => !pics.has(r));
    await Promise.all(sons.filter(r => /^https?:/.test(URLS.get(r) || '')).map(async r => {
      try { const b = await (await fetch(URLS.get(r))).blob(); URLS.set(r, URL.createObjectURL(b)); } catch {}
    }));
    // cada narração e vídeo é medido para todos tocarem na mesma altura (a narração não fica sumida perto das músicas)
    for (let i = 0; i < sons.length; i += 4) await Promise.all(sons.slice(i, i + 4).map(r => medir(URLS.get(r))));
    // fotos já baixadas antes de começar, para nada aparecer pela metade no telão (os vídeos carregam nas telas deles)
    await Promise.all([...pics].map(r => URLS.get(r)).filter(Boolean).map(u => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = u; setTimeout(res, 4000); })));
    build(data, rows); stage.focus(); startMusic();
  } catch (e) { slidesEl.innerHTML = `<div class="msg">${esc(e.message)}</div>`; }
})();
