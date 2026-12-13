// ===== Imagem de compartilhamento (story 1080×1920) =====
// Fundo com os orbes da interface se misturando; no topo, o nome da premiação e o que é (indicações, votos, apostas).
// Indicações: só o texto (categoria e indicados). Votação e bolão: cada categoria com a foto redonda do escolhido,
// com o anel dourado da apresentação ao vivo, o nome da categoria e o título.
import { AWARD_A, MARK as BMARK } from './icons.js';
import { AWARD, principal } from './award.js';
import { palette, ensureThemeFont } from './theme.js';

const W = 1080, H = 1920;
// As fontes da apresentação ao vivo: Josefin Sans em tudo; a Montserrat só na marca (NAUAN AWARDS)
let SERIF = '"Josefin Sans", Montserrat, Arial, sans-serif';
let SANS = SERIF;
const MARK = 'Montserrat, Arial, sans-serif';
// Nada de texto branco: o texto claro é um amarelo bem claro (como na apresentação)
let GOLD = '#E8B04A', GOLD2 = '#F3C66E', INK = '#F6DFA4';
// as cores em r,g,b (para as transparências) e as do fundo: mudam com o tema da edição (Configurações → Aparência)
const RGB = { gold: '232,176,74', gold2: '243,198,110', ink: '246,223,164' };
let BGC = { base: '#0A0705', c: ['242,179,61', '255,122,26', '154,74,23', '90,42,14'] };
let themeKey = '';
// aplica o tema às imagens: sem argumento, usa o último tema visto neste navegador
let fontSheet = Promise.resolve();
function setPromoTheme(raw) {
  if (raw === undefined) { try { raw = JSON.parse(localStorage.getItem('na-theme') || 'null'); } catch { raw = null; } }
  fontSheet = ensureThemeFont(raw); // a fonte escolhida no tema (a mesma do app)
  const p = palette(raw); const key = JSON.stringify([p.base, p.c, p.gold, p.gold2, p.ink, p.font]); if (key === themeKey) return; themeKey = key;
  GOLD = p.gold; GOLD2 = p.gold2; INK = p.ink; RGB.gold = p.goldRgb; RGB.gold2 = p.gold2Rgb; RGB.ink = p.inkRgb;
  BGC = { base: p.base, c: p.crgb }; SERIF = `"${p.font}", "Josefin Sans", Montserrat, Arial, sans-serif`; SANS = SERIF; BG_CACHE.clear();
}
const INK_A = a => `rgba(${RGB.ink},${a})`;

function loadImg(src) {
  return new Promise(res => {
    if (!src) return res(null);
    const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
    setTimeout(() => res(null), 6000);
  });
}
// O ícone do app: o A do Oscar (triângulo com a estatueta vazada), em dourado. Proporção 120 × 122.
const A_RATIO = 120 / 122;
async function statueImg(color = GOLD) {
  const svg = AWARD_A.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="244"').replace('fill="currentColor"', `fill="${color}"`);
  return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}

// Fundo: os mesmos orbes da interface (amarelo, laranja, marrom e preto), com o mesmo desfoque, e o véu por cima.
// Cada orbe é um disco desfocado: o degradê segue a curva de um blur de verdade (funciona em qualquer navegador).
const erfc = x => { const t = 1 / (1 + .5 * Math.abs(x)); const r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; };
function blurredDisk(ctx, cx, cy, R, rgb, op, sigma) {
  const outer = R + sigma * 3; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer);
  for (let i = 0; i <= 24; i++) { const d = outer * i / 24; const a = op * .5 * erfc((d - R) / (sigma * Math.SQRT2)); g.addColorStop(i / 24, `rgba(${rgb},${a.toFixed(4)})`); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
// Serve para qualquer tamanho (story em pé ou 16:9 deitado): as posições dos orbes acompanham a proporção
// o fundo é igual em todas as imagens do mesmo tamanho: desenhado uma vez e reaproveitado (bem mais rápido)
const BG_CACHE = new Map();
function background(ctx) {
  const key = ctx.canvas.width + 'x' + ctx.canvas.height;
  if (!BG_CACHE.has(key)) { const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height; paintBackground(c.getContext('2d')); BG_CACHE.set(key, c); }
  ctx.drawImage(BG_CACHE.get(key), 0, 0);
}
function paintBackground(ctx) {
  const w = ctx.canvas.width, h = ctx.canvas.height; const sx = w / 1080, sy = h / 1920, sr = Math.sqrt(sx * sy) * (w > h ? 1.25 : 1);
  ctx.fillStyle = BGC.base; ctx.fillRect(0, 0, w, h);
  // posições e tamanhos dos orbes da interface numa tela em pé (1080×1920), desfoque de 90px
  blurredDisk(ctx, 510 * sx, 96 * sy, 672 * sr, BGC.c[0], .5, 90 * sr);
  blurredDisk(ctx, 679 * sx, 211 * sy, 595 * sr, BGC.c[1], .5, 90 * sr);
  blurredDisk(ctx, 828 * sx, 1958 * sy, 634 * sr, BGC.c[2], .6, 90 * sr);
  blurredDisk(ctx, 871 * sx, 653 * sy, 461 * sr, BGC.c[3], .55, 90 * sr);
  blurredDisk(ctx, 769 * sx, 1959 * sy, 442 * sr, '0,0,0', .8, 90 * sr);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(.6 * w / (.55 * h), 1);
  const v = ctx.createRadialGradient(0, 0, 0, 0, 0, .55 * h); v.addColorStop(0, 'rgba(10,7,5,.45)'); v.addColorStop(1, 'rgba(10,7,5,.08)');
  ctx.fillStyle = v; ctx.fillRect(-w * 4, -h, w * 8, h * 2); ctx.restore();
  // grão bem leve: evita faixas visíveis nos degradês quando a imagem é comprimida
  try {
    const im = ctx.getImageData(0, 0, w, h); const d = im.data; let seed = 7;
    for (let i = 0; i < d.length; i += 4) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; const n = ((seed >> 16) % 5) - 2; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(im, 0, 0);
  } catch {}
}

function spaced(ctx, text, x, y, spacing) { // texto com espaçamento entre letras, centralizado em x
  const chars = [...text]; const widths = chars.map(c => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = x - total / 2; ctx.textAlign = 'left';
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing; });
  return total;
}

// A marca: NAUAN (negrito, os dois A são o A do Oscar, da altura das maiúsculas) e AWARDS (fino). Sem ícone ao lado.
async function drawMark(ctx, cx, y, mf = 44) {
  const st = await statueImg(); const sp = mf * .2, ah = mf * .72, aw = ah * A_RATIO;
  // a parte em negrito (os A viram o ícone, se escolhido) e a parte fina, da premiação configurada
  const parts = [...[...BMARK.forte].map(c => [c, 700]), ...[...BMARK.fino].map(c => [c, 300])];
  const isIcon = ([c, wt]) => BMARK.iconeNoA && c === 'A' && wt === 700;
  const wOf = p => { const [c, wt] = p; if (isIcon(p)) return aw; ctx.font = `${wt} ${mf}px ${MARK}`; return ctx.measureText(c).width; };
  const total = parts.reduce((a, p) => a + wOf(p) + sp, 0) - sp; let x = cx - total / 2; ctx.fillStyle = GOLD; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (const p of parts) {
    const w = wOf(p);
    if (isIcon(p)) { if (st) ctx.drawImage(st, x, y - ah, aw, ah); }
    else { ctx.font = `${p[1]} ${mf}px ${MARK}`; ctx.fillText(p[0], x, y); }
    x += w + sp;
  }
  ctx.textAlign = 'center';
}
async function header(ctx, edition, subtitle) {
  await drawMark(ctx, W / 2, 178, 44);
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD2; // o título em dourado, como na apresentação
  // o título encolhe até caber na largura; com uma quebra de linha ("Filme mais indicado\nda história")
  // fica em duas linhas, sem chegar perto das bordas
  const tl = String(subtitle).split('\n'); let fs = tl.length > 1 ? 76 : 84; ctx.font = `600 ${fs}px ${SERIF}`;
  while (fs > 56 && Math.max(...tl.map(t => ctx.measureText(t).width)) > W - 200) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; }
  tl.forEach((t, i) => ctx.fillText(t, W / 2, 274 + i * fs * .98));
  // o ano (e a página, quando há várias) fica só como marca d'água discreta no rodapé
  if (edition) { ctx.fillStyle = INK_A(.32); ctx.font = `500 24px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 46); }
}
const TOP = 340; // onde começa o conteúdo, logo abaixo do título

// quebra o texto em linhas que cabem em maxW
function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function ellipsis(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

// Bloco de texto: categoria em dourado e o(s) escolhido(s) embaixo, numerados quando são vários.
// O número fica num amarelo bem claro e apagado (quase cinza), para se separar do nome. Cada palavra sabe se é número;
// as linhas quebram entre palavras, e um nome longo passa para a linha de baixo em vez de ser cortado.
const NUM = () => INK_A(.5);
function blockWords(it) {
  const out = []; const many = it.values.length > 1;
  it.values.forEach((v, i) => {
    const ws = String(v).split(/\s+/).filter(Boolean);
    // o número vai junto com a primeira palavra do nome (os dois sempre na mesma linha)
    ws.forEach((w, j) => out.push({ t: j === 0 && many ? `${i + 1}. ${w}` : w, n: j === 0 && many ? `${i + 1}. ` : '', start: i > 0 && j === 0 }));
  });
  return out;
}
// as linhas: listas de palavras; entre um escolhido e o próximo vai um espaço maior
function blockLines(ctx, it, fs, maxW) {
  ctx.font = `500 ${Math.round(fs * .8)}px ${SANS}`; const sp = ctx.measureText(' ').width; const big = sp * 4;
  const lines = []; let cur = [], w = 0;
  for (const x of blockWords(it)) {
    const xw = ctx.measureText(x.t).width; const gap = cur.length ? (x.start ? big : sp) : 0;
    if (cur.length && w + gap + xw > maxW) { lines.push(cur); cur = [{ ...x, gap: 0 }]; w = xw; }
    else { cur.push({ ...x, gap }); w += gap + xw; }
  }
  if (cur.length) lines.push(cur); return lines;
}
const blockH = (ctx, it, fs, maxW) => { ctx.font = `700 ${Math.round(fs * .8)}px ${SERIF}`; const cl = wrap(ctx, it.cat, maxW).length; return fs * .8 * 1.1 * cl + fs * .8 * .27 + blockLines(ctx, it, fs, maxW).length * fs * 1.2 + fs * .75; };
// a palavra mais larga do bloco cabe na coluna? (senão a letra precisa diminuir)
const blockFits = (ctx, it, fs, maxW) => { ctx.font = `500 ${Math.round(fs * .8)}px ${SANS}`; return blockWords(it).every(x => ctx.measureText(x.t).width <= maxW); };
function drawBlock(ctx, it, fs, x, y, maxW, center) {
  ctx.fillStyle = GOLD; ctx.font = `700 ${Math.round(fs * .8)}px ${SERIF}`; ctx.textAlign = center ? 'center' : 'left';
  for (const l of wrap(ctx, it.cat, maxW)) { y += fs * .8 * 1.1; ctx.fillText(l, center ? x + maxW / 2 : x, y); }
  y += fs * .8 * .27;
  ctx.font = `500 ${Math.round(fs * .8)}px ${SANS}`; ctx.textAlign = 'left';
  for (const l of blockLines(ctx, it, fs, maxW)) {
    const lw = l.reduce((a, w) => a + w.gap + ctx.measureText(w.t).width, 0);
    let cx = center ? x + (maxW - lw) / 2 : x; y += fs * 1.2;
    for (const w of l) { cx += w.gap; let px = cx;
      if (w.n) { ctx.fillStyle = NUM(); ctx.fillText(w.n, px, y - fs * .2); px += ctx.measureText(w.n).width; }
      ctx.fillStyle = INK; ctx.fillText(w.t.slice(w.n.length), px, y - fs * .2); cx += ctx.measureText(w.t).width; }
  }
  return y + fs * .75;
}

// Só texto (indicações, ou votos que não cabem com fotos). lead: o primeiro bloco ocupa a largura toda no alto.
// As outras em duas colunas, em fileiras alinhadas: os dois blocos de cada fileira começam na mesma altura e cada
// fileira tem a altura do maior. A letra é uma só para todos e diminui até tudo caber, inclusive a palavra mais longa;
// cada bloco reserva espaço para pelo menos duas linhas de categoria e duas de nomes.
function drawText(ctx, items, { lead = true } = {}) {
  const top = TOP + 10, bottom = H - 110, left = 90, fullW = W - 180;
  const first = lead ? items[0] : null; const rest = lead ? items.slice(1) : items;
  const two = rest.length > 3; const gap = 60; const colW = two ? (fullW - gap) / 2 : fullW;
  const rows = []; for (let i = 0; i < rest.length; i += two ? 2 : 1) rows.push(rest.slice(i, i + (two ? 2 : 1)));
  // altura de um bloco com pelo menos 2 linhas de categoria e 2 de nomes
  const minH = fs => fs * .8 * 1.1 * 2 + fs * .8 * .27 + fs * 1.2 * 2 + fs * .75;
  const cellH = (it, fs, w) => Math.max(minH(fs), blockH(ctx, it, fs, w));
  const rowH = (r, fs) => Math.max(...r.map(it => cellH(it, fs, colW)));
  const leadH = fs => (first ? blockH(ctx, first, Math.round(fs * 1.12), fullW) + fs * .5 : 0);
  const measure = fs => leadH(fs) + rows.reduce((a, r) => a + rowH(r, fs), 0);
  const fits = fs => measure(fs) <= bottom - top && rest.every(it => blockFits(ctx, it, fs, colW)) && (!first || blockFits(ctx, first, Math.round(fs * 1.12), fullW));
  let fs = 60; while (fs > 16 && !fits(fs)) fs -= 1;
  let y = top + Math.max(0, (bottom - top - measure(fs)) / 2);
  if (first) y = drawBlock(ctx, first, Math.round(fs * 1.12), left, y, fullW, true) + fs * .5;
  for (const r of rows) { r.forEach((it, ci) => drawBlock(ctx, it, fs, left + ci * (colW + gap), y, colW, !two)); y += rowH(r, fs); }
}

// Enquadramento de uma foto numa moldura: preenche a moldura (como "cover"), com zoom z (1 = justo)
// e o ponto x, y (0 a 1) da sobra que fica visível. O editor da Divulgação usa a mesma conta.
function fitRect(iw, ih, bw, bh, pos, defY = .5) {
  const z = Math.max(1, Math.min(4, +pos?.z || 1)); const s = Math.max(bw / iw, bh / ih) * z;
  const w = iw * s, h = ih * s; const x = pos?.x ?? .5, y = pos?.y ?? defY;
  return { w, h, left: -(w - bw) * x, top: -(h - bh) * y };
}
const ROUND_Y = .2; // nas fotos redondas, por padrão, aparece mais a parte de cima (os rostos)

// Foto redonda só com o anel dourado (sem brilho em volta, para o texto ler bem).
// cut: uma borda da cor do fundo, para separar círculos sobrepostos.
function roundPhoto(ctx, img, cx, cy, r, statue, cut, pos) {
  ctx.save();
  if (cut) { ctx.fillStyle = 'rgba(16,10,6,.95)'; ctx.beginPath(); ctx.arc(cx, cy, r + 5 + cut, 0, Math.PI * 2); ctx.fill(); }
  const ring = ctx.createConicGradient ? ctx.createConicGradient(-Math.PI / 3, cx, cy) : null;
  if (ring) { ring.addColorStop(0, `rgba(${RGB.gold2},.35)`); ring.addColorStop(.17, `rgba(${RGB.gold2},1)`); ring.addColorStop(.4, `rgba(${RGB.gold2},.4)`); ring.addColorStop(.62, `rgba(${RGB.gold},.9)`); ring.addColorStop(.85, `rgba(${RGB.gold2},.35)`); ring.addColorStop(1, `rgba(${RGB.gold2},.35)`); }
  ctx.fillStyle = ring || `rgba(${RGB.gold2},.8)`;
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  if (img) {
    const f = fitRect(img.width, img.height, r * 2, r * 2, pos, ROUND_Y);
    ctx.drawImage(img, cx - r + f.left, cy - r + f.top, f.w, f.h);
  } else {
    // sem foto: vidro escuro com a estatueta (nada de círculos coloridos com iniciais)
    ctx.fillStyle = '#1A110A'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (statue) { const h = r * .7, w = h * A_RATIO; ctx.globalAlpha = .85; ctx.drawImage(statue, cx - w / 2, cy - h * .55, w, h); ctx.globalAlpha = 1; }
  }
  ctx.restore();
}

// Foto no formato das cápsulas da apresentação ao vivo (oval, com o anel dourado)
function capsulePhoto(ctx, img, x, y, w, h, statue, pos, rw = 5) {
  const path = pad => { ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + 2 * pad, h + 2 * pad, (w + 2 * pad) / 2); };
  ctx.save();
  const ring = ctx.createConicGradient ? ctx.createConicGradient(-Math.PI / 3, x + w / 2, y + h / 2) : null;
  if (ring) { ring.addColorStop(0, `rgba(${RGB.gold2},.35)`); ring.addColorStop(.17, `rgba(${RGB.gold2},1)`); ring.addColorStop(.4, `rgba(${RGB.gold2},.4)`); ring.addColorStop(.62, `rgba(${RGB.gold},.9)`); ring.addColorStop(.85, `rgba(${RGB.gold2},.35)`); ring.addColorStop(1, `rgba(${RGB.gold2},.35)`); }
  ctx.fillStyle = ring || `rgba(${RGB.gold2},.8)`; path(rw); ctx.fill();
  path(0); ctx.clip();
  if (img) { const f = fitRect(img.width, img.height, w, h, pos); ctx.drawImage(img, x + f.left, y + f.top, f.w, f.h); }
  else { ctx.fillStyle = '#1A110A'; ctx.fillRect(x, y, w, h); if (statue) { const sw = w * .5, sh = sw / A_RATIO; ctx.globalAlpha = .85; ctx.drawImage(statue, x + (w - sw) / 2, y + (h - sh) / 2, sw, sh); ctx.globalAlpha = 1; } }
  ctx.restore();
}

// traço dourado fino embaixo do nome da categoria (como nas imagens dos indicados)
function rule(ctx, cx, y, w) { ctx.fillStyle = `rgba(${RGB.gold},.55)`; ctx.fillRect(cx - w / 2, y, w, 2); }

// Selo com a posição no canto do anel, como as bolinhas de notificação dos ícones de aplicativo
function badge(ctx, x, y, text, R) {
  ctx.save();
  // sombra suave (em vez de um anel escuro) e o número branco sobre um dourado mais fundo
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = R * .9; ctx.shadowOffsetY = R * .18;
  const g = ctx.createLinearGradient(x - R, y - R, x + R, y + R); g.addColorStop(0, GOLD2); g.addColorStop(1, GOLD);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#1A110A'; ctx.font = `700 ${Math.round(R * (text.length > 1 ? .95 : 1.1))}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + R * .06); ctx.restore();
}

// Lista com foto redonda à esquerda e o texto ao lado (Melhor Filme). Duas colunas, bem separadas, quando passa de 5.
// list: [{title, sub?, photo, num?}] — num vira o selo no canto da foto
async function drawList(ctx, list, top, bottom = H - 110) {
  const st = await statueImg(); const imgs = await Promise.all(list.map(it => loadImg(it.photo)));
  const n = list.length; const cols = n > 5 ? 2 : 1; const rows = Math.ceil(n / cols);
  const cellH = Math.min(cols === 1 ? 290 : 280, (bottom - top) / rows);
  const M = 60, colGap = cols === 2 ? 70 : 0; const colW = (W - 2 * M - colGap) / cols;
  const r = Math.min(cellH * .3, cols === 1 ? 100 : 78);
  const fs = cols === 1 ? 56 : 44, sfs = cols === 1 ? 34 : 28;
  const y0 = top + Math.max(0, (bottom - top - cellH * rows) / 2);
  list.forEach((it, i) => {
    const col = cols === 2 ? i % 2 : 0; const row = cols === 2 ? Math.floor(i / 2) : i;
    const x = M + col * (colW + colGap); const cy = y0 + row * cellH + cellH / 2;
    const pcx = x + r + 8;
    roundPhoto(ctx, imgs[i], pcx, cy, r, st, 0, it.pos);
    if (it.num) badge(ctx, pcx + r * .74, cy - r * .74, it.num, Math.max(22, r * .3));
    const tx = x + 2 * r + 36; const tw = colW - (2 * r + 40);
    // o título: numa linha (a letra diminui um pouco se precisar); se não der, em até três linhas, sem cortar
    const ft = fitLines(ctx, it.title, 600, fs * .8, SANS, tw, 3); let f = ft.f / .8, lines = ft.lines;
    // o subtítulo: até duas linhas inteiras (quem dirigiu, quem produziu); a letra diminui até cada uma caber
    const subs = it.sub ? String(it.sub).split('\n').filter(Boolean).slice(0, 2) : [];
    let sf = Math.round(sfs * .82); ctx.font = `400 ${sf}px ${SANS}`;
    while (sf > 15 && subs.some(l => ctx.measureText(l).width > tw)) { sf--; ctx.font = `400 ${sf}px ${SANS}`; }
    const lh = f * .8 * 1.25, slh = sfs * 1.15; const blockH = lines.length * lh + subs.length * slh + (subs.length ? 6 : 0);
    let y = cy - blockH / 2 + f * .8; ctx.textAlign = 'left';
    lines.forEach(l => { ctx.font = `600 ${Math.round(f * .8)}px ${SANS}`; ctx.fillStyle = INK; ctx.fillText(ellipsis(ctx, l, tw), tx, y); y += lh; });
    y += 6 + slh - lh;
    subs.forEach(l => { ctx.font = `400 ${sf}px ${SANS}`; ctx.fillStyle = INK_A(.72); ctx.fillText(ellipsis(ctx, l, tw), tx, y); y += slh; });
  });
}

// Grade de categorias, todas numa imagem só: a foto e, embaixo, a categoria em dourado e o escolhido.
// Tudo simétrico: as fotos do mesmo tamanho e na mesma altura em cada fileira, e os textos com a mesma letra em
// todas as células (a do nome mais difícil de encaixar), sempre começando na mesma linha abaixo da foto.
// Escolhe o número de colunas que deixa a foto maior. Devolve null se não couber com fotos (aí vai só o texto).
function gridPlan(ctx, list, y) {
  const n = list.length; const bottom = H - 110; let best = null;
  for (const cols of [2, 3, 4, 5]) {
    if (cols > Math.max(2, n)) continue;
    const rows = Math.ceil(n / cols); const cellW = (W - 80) / cols; const cellH = (bottom - y) / rows; const tw = cellW - 24;
    // as letras: começam proporcionais à célula e diminuem até o texto mais longo caber em 2 linhas
    const cat0 = Math.max(18, Math.min(36, cellW * .09)), tit0 = Math.max(20, Math.min(40, cellW * .1));
    // a letra comum: a que serve para quase todos (no mínimo 80% da inicial); um nome muito longo encolhe só ele
    const catF = Math.max(cat0 * .8, Math.min(...list.map(it => fitLines(ctx, it.cat, 700, cat0, SERIF, tw, 2).f)));
    const titF = Math.max(tit0 * .8, Math.min(...list.map(it => fitLines(ctx, it.title, 600, tit0, SANS, tw, 2).f)));
    const gapBelow = Math.min(40, cellH * .08);
    const textH = 18 + 2 * catF * 1.12 + 8 + 2 * titF * 1.25;
    const r = Math.min(cellW * .32, (cellH - gapBelow - textH) / 2);
    // a melhor grade equilibra o tamanho da foto e o da letra
    const score = Math.min(r, 110) + titF * 2.2;
    if (r >= 34 && (!best || score > best.score)) best = { cols, rows, cellW, cellH, catF, titF, gapBelow, textH, r, bottom, tw, score };
  }
  return best;
}
// um texto em até `max` linhas: numa linha até 85% do tamanho; senão em mais linhas, encolhendo até 60%;
// se ainda não der, corta a última linha com reticências
function fitLines(ctx, text, weight, fs, family, maxW, max = 2) {
  let f = fs, lines;
  const ok = (sz, L) => { ctx.font = `${weight} ${Math.round(sz)}px ${family}`; lines = wrap(ctx, text, maxW); return lines.length <= L && lines.every(l => ctx.measureText(l).width <= maxW); };
  for (let L = 1; L <= max; L++) for (f = fs; f >= fs * (L === max ? .6 : .85); f--) if (ok(f, L)) return { f, lines };
  f = Math.round(fs * .6); ctx.font = `${weight} ${f}px ${family}`; lines = wrap(ctx, text, maxW);
  return { f, lines: lines.slice(0, max).map((l, i, a) => (i === a.length - 1 && lines.length > max ? ellipsis(ctx, l + '…', maxW) : ellipsis(ctx, l, maxW))) };
}
// as linhas de um texto numa letra fixa (já escolhida para caber), no máximo `max`
const linesAt = (ctx, text, font, maxW, max) => { ctx.font = font; const l = wrap(ctx, text, maxW); return l.slice(0, max).map((x, i, a) => (i === a.length - 1 && l.length > max ? ellipsis(ctx, x + '…', maxW) : ellipsis(ctx, x, maxW))); };
async function drawGrid(ctx, list, y, plan) {
  const st = await statueImg(); const n = list.length; if (!n) return;
  const imgs = await Promise.all(list.map(it => loadImg(it.photo)));
  const { cols, rows, cellW, cellH, catF, titF, gapBelow, textH, r, bottom, tw } = plan;
  // o bloco inteiro (foto + textos) tem a mesma altura em todas as células: centralizado na grade
  const blockH = 2 * r + textH; const used = rows * cellH;
  const oy = y + Math.max(0, (bottom - y - used) / 2);
  list.forEach((it, i) => {
    const row = Math.floor(i / cols); const inRow = Math.min(cols, n - row * cols); const col = i % cols;
    const cx = (W - inRow * cellW) / 2 + cellW * col + cellW / 2;
    let yy = oy + cellH * row + (cellH - gapBelow - blockH) / 2;
    roundPhoto(ctx, imgs[i], cx, yy + r, r, st); yy += 2 * r + 18;
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD;
    // categoria e nome na letra comum; o que não couber em duas linhas encolhe só ele
    const cf = fitLines(ctx, it.cat, 700, catF, SERIF, tw, 2); const cl = cf.lines; ctx.font = `700 ${Math.round(cf.f)}px ${SERIF}`;
    // categoria de uma linha: fica na linha de baixo do espaço dela, logo acima do nome (fotos e nomes seguem alinhados)
    const off = (2 - cl.length) * catF * 1.12;
    cl.forEach((l, j) => ctx.fillText(l, cx, yy + off + catF * (j + 1) * 1.12 - catF * .12));
    // o nome começa sempre na mesma linha (depois do espaço de duas linhas de categoria)
    let ty = yy + 2 * catF * 1.12 + 8; ctx.fillStyle = INK;
    const tf = fitLines(ctx, it.title, 600, titF, SANS, tw, 2); const tl = tf.lines; ctx.font = `600 ${Math.round(tf.f)}px ${SANS}`;
    tl.forEach((l, j) => ctx.fillText(l, cx, ty + titF * (j + 1) * 1.2 - titF * .2));
  });
}

// Melhor Filme sozinho: o nome da categoria grande e o ranking (ou a escolha) com as fotos
async function drawBestPicture(ctx, it, top) {
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = `700 54px ${SERIF}`; ctx.fillText(it.cat, W / 2, top + 56);
  const list = (it.rank?.length ? it.rank : [it]).map((x, i, a) => ({ title: x.title, photo: x.photo, num: a.length > 1 ? String(i + 1) : '' }));
  await drawList(ctx, list, top + 96);
}

// espera a fonte do tema chegar e carrega os pesos usados, antes de desenhar
export const FONTS = () => fontSheet.then(() => Promise.all([`700 40px ${SERIF}`, `600 40px ${SERIF}`, `500 40px ${SERIF}`, `400 40px ${SERIF}`, `700 40px ${MARK}`, `300 40px ${MARK}`].map(f => document.fonts?.load(f).catch(() => {}))));
export function canvas() { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; return [cv, cv.getContext('2d')]; }
export { setPromoTheme, RGB, drawMark, fitRect, ROUND_Y, rule, TOP, W, H, SERIF, SANS, GOLD, GOLD2, INK, loadImg, statueImg, background, header, wrap, ellipsis, roundPhoto, capsulePhoto, drawList };

// Desenha as imagens (stories 1080×1920) e devolve os canvas.
// Indicações: uma imagem só, em texto. Votos: Melhor Filme numa imagem (com o ranking) e todas as outras numa segunda.
// Apostas (sem ranking): todas as categorias numa grade, em uma ou duas imagens.
// items: indicações → [{cat, values[]}]; votos/apostas → [{k, cat, title, photo, initials, rank?}]
export async function renderStories({ mode, edition, subtitle, items, theme }) {
  setPromoTheme(theme); await FONTS(); items = items.map(it => ({ ...it, cat: String(it.cat || '').toLocaleUpperCase('pt-BR') })); // as categorias em maiúsculas, como na apresentação // as cores e a fonte do tema da edição, as mesmas do app
  const page = async draw => { const [cv, ctx] = canvas(); background(ctx); await header(ctx, edition, subtitle); await draw(ctx); return cv; };
  if (mode === 'text') return [await page(ctx => drawText(ctx, items))];
  // Melhor Filme sempre numa imagem só dele (com o ranking, se houver); as outras categorias todas juntas numa
  // imagem: com as fotos, se couberem; se não, só o texto (a categoria e o escolhido embaixo)
  // Sem ranking (apostas, ou voto de uma escolha só), o Melhor Filme entra na grade com as outras: tudo cabe em no
  // máximo duas imagens. Se a grade não couber numa imagem com fotos, ela se divide em duas metades iguais.
  const bp0 = items.find(it => it.k === principal()); const bp = bp0?.rank?.length > 1 ? bp0 : null;
  const rest = items.filter(it => it !== bp);
  const out = [];
  if (bp) out.push(await page(ctx => drawBestPicture(ctx, bp, TOP)));
  const grid = async list => { const plan = gridPlan(canvas()[1], list, TOP + 20); out.push(await page(ctx => (plan ? drawGrid(ctx, list, TOP + 20, plan) : drawText(ctx, list.map(it => ({ cat: it.cat, values: [it.title] })), { lead: false })))); };
  if (rest.length) {
    if (bp || gridPlan(canvas()[1], rest, TOP + 20)) await grid(rest);
    else { const h = Math.ceil(rest.length / 2); await grid(rest.slice(0, h)); await grid(rest.slice(h)); }
  }
  return out;
}
export const toBlob = cv => new Promise((res, rej) => { try { cv.toBlob(b => (b ? res(b) : rej(new Error('blob'))), 'image/png'); } catch (e) { rej(e); } });

// Compartilha (celular) ou baixa (computador) uma ou mais imagens
export async function deliver(blobs, names = 'nauan-awards.png', share = true) {
  if (!Array.isArray(blobs)) blobs = [blobs];
  if (!Array.isArray(names)) names = blobs.length > 1 ? blobs.map((_, i) => names.replace('.png', `-${i + 1}.png`)) : [names];
  const files = blobs.map((b, i) => new File([b], names[i], { type: b.type || 'image/png' }));
  if (share && navigator.canShare?.({ files })) {
    try { await navigator.share({ files, title: AWARD.nome }); } catch (e) { if (e?.name !== 'AbortError') throw e; }
    return 'shared';
  }
  for (const [i, b] of blobs.entries()) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = names[i];
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    if (i < blobs.length - 1) await new Promise(r => setTimeout(r, 400));
  }
  return 'downloaded';
}

export async function shareImage({ mode, edition, subtitle, items, fallbackText, theme }) {
  try {
    const cvs = await renderStories({ mode, edition, subtitle, items, theme });
    return await deliver(await Promise.all(cvs.map(toBlob)));
  } catch {
    // sem canvas/arquivo: compartilha o texto
    try { if (navigator.share) await navigator.share({ title: AWARD.nome, text: fallbackText }); else await navigator.clipboard.writeText(fallbackText); } catch {}
    return 'text';
  }
}
