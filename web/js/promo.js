// ===== Imagens de divulgação (painel do admin) =====
// Stories 1080×1920 com o mesmo fundo, marca e letras das imagens que os votantes compartilham:
//  · Indicados: a 1ª imagem é Melhor Filme (com as fotos); depois duas categorias por imagem, com nome e subtítulo.
//  · Os mais indicados da edição (com as fotos dos filmes).
//  · Recorde: quando um filme passa do recorde histórico de indicações (ou o iguala), sai uma imagem só dele.
import { CATS, CEREMONY_ORDER, IMAGES, RECORD, promoCredits } from './data.js';
import { nomineesOf, itemOf, CAT_KEY, BOLAO_KEY } from './cerdata.js';
import { mediaUrl } from './media.js';
import { I, FIGURE } from './icons.js';
import { split, norm } from './util.js';
import { winners, bolaoBoard, winnersOf } from './results.js';
import { ensureThemeFont } from './theme.js';
import { setPromoTheme, RGB, drawMark, fitRect, GOLD2, TOP, W, H, SERIF, SANS, GOLD, INK, FONTS, canvas, background, header, wrap, ellipsis, roundPhoto, capsulePhoto, drawList, loadImg, statueImg } from './share.js';

import { AWARD, isPair, isFem, winWord, principal, isCinema, obra, Obra, Obras } from './award.js';
// os nomes das categorias aparecem sempre em maiúsculas nas imagens (como na apresentação e nos envelopes)
const UP = s => String(s || '').toLocaleUpperCase('pt-BR');
const filmOf = (k, v) => (isPair(k) ? split(v).sub : v);
// nada de branco: o texto mais claro é um amarelo claro (do tema)
const MUTED_ = () => `rgba(${RGB.ink},.72)`;
// ordem das categorias nas imagens: Melhor Filme primeiro, depois a ordem da cerimônia de trás para frente (as maiores antes)
// a categoria principal primeiro; depois as outras, na ordem inversa da cerimônia
const promoOrder = () => [principal(), ...CEREMONY_ORDER.filter(k => k !== principal()).reverse()];

// Foto de um indicado: a própria da divulgação (botão Editar); senão a do card na aba Apresentação; senão o banco de filmes
async function photoOf(rows, k, v) {
  const it = itemOf(rows, k, v);
  return (await mediaUrl(it.promo?.photo || it.photo_card)) || '';
}
// enquadramento escolhido no editor da divulgação ({x, y, z})
const posOf = (rows, k, v) => itemOf(rows, k, v).promo || null;
const filmPhoto = f => IMAGES[f]?.poster || IMAGES[f]?.backdrop || '';

// Contagem de indicações por filme (atuação, direção, canção e roteiro contam para o filme)
export function countByFilm(data, noms) {
  const m = new Map();
  for (const k of CEREMONY_ORDER) for (const v of nomineesOf(data, noms, k)) {
    const f = filmOf(k, v); if (!f) continue; const key = norm(f);
    if (!m.has(key)) m.set(key, { film: f, n: 0, cats: [] });
    const e = m.get(key); e.n++; e.cats.push(CATS[k].n);
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.film.localeCompare(b.film, 'pt-BR'));
}

// ---------- Convite e avisos das fases ----------
// ícone (traço, como no app) desenhado no canvas a partir do SVG
const iconImg = (svg, color = GOLD, px = 96, sw = 1.6) => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"`).replace('stroke="currentColor"', `stroke="${color}"`).replace(/fill="currentColor"/g, `fill="${color}"`).replace('stroke-width="2"', `stroke-width="${sw}"`)));
// O ícone de cada fase: uma silhueta dourada lisa, solta no fundo (sem o triângulo, que fica no convite como ícone da
// premiação), de linhas retas e pontas como o triângulo. Indicações: o lápis; votação: a urna com a cédula;
// bolão: o naipe de espadas; cerimônia: o palco com as cortinas e a estrela. "shape" é o dourado; "cut" é o que vaza (preto na máscara). Espaço de 120 × 120.
// três opções por fase (quem organiza escolhe na Divulgação, no lápis sobre a imagem); a primeira é o padrão
const PH_ICON = {
  lapis: { n: 'Lápis', shape: '<path d="M12 108L22.6 81.8L76.3 28.1L91.9 43.7L38.2 97.4Z"/><path d="M79.1 25.3L87.6 16.8L103.2 32.4L94.7 40.9Z"/>' },
  lista: { n: 'Lista', shape: '<rect x="8" y="14" width="20" height="20" rx="3"/><rect x="38" y="16" width="74" height="16" rx="3"/><rect x="8" y="50" width="20" height="20" rx="3"/><rect x="38" y="52" width="74" height="16" rx="3"/><rect x="8" y="86" width="20" height="20" rx="3"/><rect x="38" y="88" width="56" height="16" rx="3"/>' },
  pena: { n: 'Pena de caneta', shape: '<path d="M34 6H86L102 46L60 118L18 46Z"/>', cut: '<circle cx="60" cy="56" r="8" fill="#000"/><path d="M60 118V64" stroke="#000" stroke-width="4.5"/>' },
  urna: { n: 'Urna', shape: '<path d="M46 46L52 6L88 10L82 46Z"/><path d="M12 52H108L98 114H22Z"/>', cut: '<path d="M58 26L65 33L77 18" stroke="#000" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' },
  cedula: { n: 'Cédula', shape: '<path d="M20 16L94 6L104 104L30 114Z"/>', cut: '<path d="M40 62L56 78L84 42" stroke="#000" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' },
  check: { n: 'Visto', shape: '<path d="M60 4L108 32V88L60 116L12 88V32Z"/>', cut: '<path d="M36 60L52 76L84 42" stroke="#000" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' },
  espada: { n: 'Naipe de espadas', shape: '<path d="M60 2L110 58L98 84L74 86L64 74L74 116H46L56 74L46 86L22 84L10 58Z"/>' },
  ficha: { n: 'Ficha de aposta', shape: '<circle cx="60" cy="60" r="54"/>', cut: '<circle cx="60" cy="60" r="32" fill="none" stroke="#000" stroke-width="5"/><path d="M60 0V18M60 102V120M0 60H18M102 60H120M17.6 17.6L30.3 30.3M89.7 89.7L102.4 102.4M17.6 102.4L30.3 89.7M89.7 30.3L102.4 17.6" stroke="#000" stroke-width="9"/>' },
  moedas: { n: 'Pilha de fichas', shape: '<rect x="14" y="88" width="92" height="22" rx="11"/><rect x="22" y="62" width="92" height="22" rx="11"/><rect x="8" y="36" width="92" height="22" rx="11"/><rect x="18" y="10" width="92" height="22" rx="11"/>' },
  premio: { n: 'Ícone da premiação', statue: true },
  cortina: { n: 'Palco com cortinas', shape: '<path d="M4 6H116V22L104 30L92 22L80 30L68 22L60 28L52 22L40 30L28 22L16 30L4 22Z"/><path d="M4 34H40L30 62L26 92L34 114H4Z"/><path d="M116 34H80L90 62L94 92L86 114H116Z"/><path d="M60 52L66 72L86 78L66 84L60 104L54 84L34 78L54 72Z"/>' },
  holofote: { n: 'Holofote', shape: '<path d="M42 4H78V28H42Z"/><path d="M50 32H70L108 114H12Z"/>', cut: '<path d="M60 62L64 76L78 80L64 84L60 98L56 84L42 80L56 76Z" fill="#000"/>' },
};
export const PH_CHOICES = { ind: ['lapis', 'lista', 'pena'], win: ['urna', 'cedula', 'check'], bolao: ['espada', 'ficha', 'moedas'], cer: ['premio', 'cortina', 'holofote'] };
export const phIconName = k => PH_ICON[k]?.n || k;
const phVariant = p => { const v = AWARD.icones?.[p]; return PH_CHOICES[p].includes(v) ? v : PH_CHOICES[p][0]; };
// o SVG do ícone de uma fase (também usado na amostra do painel)
// k: a opção (lapis, urna…); também aceita a fase (ind, win, bolao, cer) e usa a escolhida para ela
export const phaseSvg = (k, w, h, color = GOLD) => { const ic = PH_ICON[PH_CHOICES[k] ? phVariant(k) : k]; const id = 'm' + Math.random().toString(36).slice(2, 7);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 120 120"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="120" height="120"><rect width="120" height="120" fill="#fff"/>${ic.cut || ''}</mask></defs><g fill="${color}" mask="url(#${id})">${ic.shape}</g></svg>`; };
async function phaseIcon(ctx, p, cy, size) {
  if (PH_ICON[phVariant(p)].statue) return bigStatue(ctx, cy, size);
  const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, size * 1.1);
  g.addColorStop(0, `rgba(${RGB.gold2},.26)`); g.addColorStop(1, `rgba(${RGB.gold2},0)`); ctx.fillStyle = g; ctx.fillRect(0, cy - size * 1.2, W, size * 2.4);
  const w = size;
  const svg = phaseSvg(p, w * 2, size * 2);
  const img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  if (img) ctx.drawImage(img, W / 2 - w / 2, cy - size / 2, w, size);
}
const TZ = { timeZone: 'America/Sao_Paulo' };
const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
export const dayLong = d => cap1(new Date(d).toLocaleDateString('pt-BR', { ...TZ, weekday: 'long', day: 'numeric', month: 'long' }));
export const hourTxt = d => { const [h, m] = new Date(d).toLocaleTimeString('pt-BR', { ...TZ, hour: '2-digit', minute: '2-digit' }).split(':'); return `${+h}h${m === '00' ? '' : m}`; };
const dayShort = d => new Date(d).toLocaleDateString('pt-BR', { ...TZ, day: '2-digit', month: '2-digit' });
// linhas com ícone à esquerda e texto (título e, se houver, uma linha menor embaixo), o bloco todo centralizado
async function iconRows(ctx, rows, y, { fs = 52, gap = 64 } = {}) {
  const imgs = await Promise.all(rows.map(r => iconImg(r.icon)));
  const isz = Math.round(fs * 1.15), pad = 30;
  const widths = rows.map(r => { ctx.font = `600 ${fs}px ${SANS}`; let w = ctx.measureText(r.text).width; if (r.sub) { ctx.font = `400 ${Math.round(fs * .62)}px ${SANS}`; w = Math.max(w, ctx.measureText(r.sub).width); } return Math.min(w, W - 260); });
  const bw = isz + pad + Math.max(...widths); const x0 = (W - bw) / 2;
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const h = r.sub ? fs * 1.75 : fs; const top = y;
    ctx.drawImage(imgs[i], x0, top + (h - isz) / 2 - fs * .08, isz, isz);
    ctx.fillStyle = INK; ctx.font = `600 ${fs}px ${SANS}`; ctx.fillText(ellipsis(ctx, r.text, W - 260), x0 + isz + pad, top + fs * .82);
    if (r.sub) { ctx.fillStyle = MUTED_(); ctx.font = `400 ${Math.round(fs * .62)}px ${SANS}`; ctx.fillText(ellipsis(ctx, r.sub, W - 260), x0 + isz + pad, top + fs * 1.62); }
    y += h + gap;
  });
  ctx.textAlign = 'center'; return y;
}
// parágrafo centralizado (quebra nas palavras)
function para(ctx, text, y, fs, color = INK, maxW = W - 220) {
  ctx.fillStyle = color; ctx.font = `400 ${fs}px ${SANS}`; ctx.textAlign = 'center';
  wrap(ctx, text, maxW).forEach(l => { ctx.fillText(l, W / 2, y + fs); y += fs * 1.4; }); return y;
}
// a estatueta (o A) grande no meio, com um brilho suave atrás
async function bigStatue(ctx, cy, size) {
  const st = await statueImg(); const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, size * 1.1);
  g.addColorStop(0, `rgba(${RGB.gold2},.28)`); g.addColorStop(1, `rgba(${RGB.gold2},0)`); ctx.fillStyle = g; ctx.fillRect(0, cy - size * 1.2, W, size * 2.4);
  const h = size, w = h * (120 / 122); if (st) ctx.drawImage(st, W / 2 - w / 2, cy - h / 2, w, h);
}
const rowsH = (rows, fs = 52, gap = 64) => rows.reduce((a, r) => a + (r.sub ? fs * 1.75 : fs) + gap, 0) - gap;
// o conteúdo (estatueta, linhas e frase) fica centralizado na altura livre abaixo do título
const AREA = [360, H - 130];
async function invite(ctx, s) {
  const rows = [];
  if (s.party_place || s.party_address) rows.push({ icon: I.mapPin, text: s.party_place || s.party_address, sub: s.party_place ? s.party_address : '' });
  if (s.party_at) { rows.push({ icon: I.calendar, text: dayLong(s.party_at) }); rows.push({ icon: I.clock, text: hourTxt(s.party_at) }); }
  if (!rows.length) rows.push({ icon: I.calendar, text: 'Data e local em breve' });
  ctx.font = `600 64px ${SERIF}`; const lines = wrap(ctx, s.invite_text || `Te espero no ${AWARD.nome}`, W - 200).slice(0, 2);
  const SZ = 320, total = SZ + 110 + rowsH(rows) + 130 + lines.length * 76;
  let y = AREA[0] + Math.max(0, (AREA[1] - AREA[0] - total) / 2);
  await phaseIcon(ctx, 'cer', y + SZ / 2, SZ); y += SZ + 110; // o convite: o ícone da premiação (ou o escolhido)
  y = await iconRows(ctx, rows, y) - 64 + 130;
  ctx.fillStyle = GOLD; ctx.font = `600 64px ${SERIF}`; ctx.textAlign = 'center';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 52 + i * 76));
}
const PHASE_INFO = {
  ind: { t: 'Abertura das indicações', last: 'Último dia das indicações', d: 'Indique os seus favoritos do ano em cada categoria, em ordem de preferência. Os mais lembrados viram os finalistas.' },
  win: { t: 'Abertura da votação', last: 'Último dia de votação', d: 'Escolha o vencedor de cada categoria entre os finalistas. Nas de ranking, ordene do favorito ao que menos gostou.' },
  bolao: { t: 'Abertura do bolão', last: 'Último dia do bolão', d: 'Aposte em quem vai levar cada estatueta. Quem acertar mais ganha o bolão, revelado na cerimônia.' },
};
const dayMid = d => cap1(new Date(d).toLocaleDateString('pt-BR', { ...TZ, weekday: 'long' }).replace('-feira', '')) + ', ' + dayShort(d);
async function phasePost(ctx, s, p) {
  const st = s[p + '_start'], en = s[p + '_end'];
  const rows = st && en ? [{ icon: I.unlock, text: `Abre ${dayMid(st).toLowerCase()} às ${hourTxt(st)}` }, { icon: I.lock, text: `Fecha ${dayMid(en).toLowerCase()} às ${hourTxt(en)}` }]
    : [{ icon: I.calendar, text: 'Datas em breve' }];
  ctx.font = `400 44px ${SANS}`; const pl = wrap(ctx, PHASE_INFO[p].d, W - 220).length;
  // embaixo fica um espaço vazio para o adesivo de link do Instagram
  const STICKER = 300, SZ = 230, total = SZ + 90 + pl * 44 * 1.4 + 100 + rowsH(rows, 50, 56) + STICKER;
  let y = AREA[0] + Math.max(0, (AREA[1] - AREA[0] - total) / 2);
  await phaseIcon(ctx, p, y + SZ / 2, SZ); y += SZ + 90;
  y = para(ctx, PHASE_INFO[p].d, y, 44) + 100;
  await iconRows(ctx, rows, y, { fs: 50, gap: 56 });
}

// ---------- Resultados (depois da votação) ----------
// Cartão do vencedor: em cima a marca e a categoria; no meio, a foto de quem apresentou com o envelope aberto
// (enviada no editor desta imagem; um PNG sem fundo fica solto sobre o fundo colorido); embaixo, o vencedor.
// Cartão do vencedor: a foto de quem apresentou (com o envelope aberto) ocupa quase tudo, de uma borda à outra,
// com uma linha dourada reta em cima e embaixo; o fundo aparece só em duas faixas finas: em cima a marca e a
// categoria, embaixo o vencedor. Um PNG sem fundo fica solto sobre o fundo colorido, apoiado na linha de baixo.
export const RESULT_BOX = [230, 1600]; // onde a foto começa e termina (altura); o editor usa a mesma proporção
async function winnerCard(ctx, it, edition) {
  const img = it.photo ? await loadImg(it.photo) : null;
  const [by, bb] = RESULT_BOX; const bh = bb - by;
  await drawMark(ctx, W / 2, 92, 32);
  ctx.textAlign = 'center'; ctx.fillStyle = INK; let ts = 60; ctx.font = `600 ${ts}px ${SERIF}`;
  while (ts > 28 && ctx.measureText(UP(it.cat)).width > W - 160) { ts -= 2; ctx.font = `600 ${ts}px ${SERIF}`; }
  ctx.fillText(UP(it.cat), W / 2, 178);
  if (img && it.cut) {
    const g = ctx.createRadialGradient(W / 2, by + bh * .6, 0, W / 2, by + bh * .6, W * .7); g.addColorStop(0, `rgba(${RGB.gold2},.3)`); g.addColorStop(1, `rgba(${RGB.gold2},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, by, W, bh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, by, W, bh); ctx.clip();
    const sc = Math.min(W / img.width, bh / img.height) * (+it.pos?.z || 1); const w = img.width * sc, h = img.height * sc;
    ctx.drawImage(img, W / 2 - w / 2 + (.5 - (it.pos?.x ?? .5)) * w * .3, bb - h, w, h); ctx.restore();
  } else if (img) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, by, W, bh); ctx.clip();
    const f = fitRect(img.width, img.height, W, bh, it.pos, .3); ctx.drawImage(img, f.left, by + f.top, f.w, f.h); ctx.restore();
  } else {
    ctx.fillStyle = '#1A110A'; ctx.fillRect(0, by, W, bh);
    const st = await statueImg(); const sw = 260, sh = sw / (120 / 122); ctx.globalAlpha = .5; ctx.drawImage(st, W / 2 - sw / 2, by + bh / 2 - sh / 2 - 30, sw, sh); ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(${RGB.ink},.55)`; ctx.font = `500 34px ${SANS}`; ctx.fillText('Foto de quem apresentou', W / 2, by + bh / 2 + sh / 2 + 40);
  }
  // as duas linhas douradas retas, de ponta a ponta
  const line = y => { const g = ctx.createLinearGradient(0, 0, W, 0); [[0, .55], [.3, 1], [.6, .7], [1, .55]].forEach(([o, a]) => g.addColorStop(o, `rgba(${RGB.gold2},${a})`)); ctx.fillStyle = g; ctx.fillRect(0, y - 2, W, 4); };
  line(by); line(bb);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD; ctx.font = `600 32px ${SANS}`; ctx.fillText(winWord(it.k), W / 2, bb + 66);
  let fs = 64; ctx.font = `600 ${fs}px ${SERIF}`; while (fs > 30 && ctx.measureText(it.title).width > W - 160) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; }
  ctx.fillStyle = GOLD2; ctx.fillText(it.title, W / 2, bb + 66 + fs * 1.08);
  // o subtítulo em até duas linhas (cada uma numa linha só; a letra diminui se precisar)
  String(it.subtitle || '').split('\n').filter(Boolean).slice(0, 2).forEach((l, j) => {
    let sf = 30; ctx.font = `400 ${sf}px ${SANS}`; while (sf > 20 && ctx.measureText(l).width > W - 180) { sf--; ctx.font = `400 ${sf}px ${SANS}`; }
    ctx.fillStyle = MUTED_(); ctx.fillText(ellipsis(ctx, l, W - 180), W / 2, bb + 66 + fs * 1.08 + 48 + j * 40); });
  if (edition) { ctx.fillStyle = `rgba(${RGB.ink},.32)`; ctx.font = `500 22px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 28); }
}
// Quatro vencedores numa imagem só (para postar menos stories): em cima só a marca, embaixo o ano.
// Em grade (2 × 2, como a colagem do Instagram: a foto de quem apresentou ocupando cada quadro, com a
// categoria e o vencedor embaixo) ou em lista (a foto redonda ao lado, a categoria, o vencedor e o subtítulo).
const goldLine = (ctx, x, y, w, h) => { const g = w > h ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h); [[0, .55], [.4, 1], [1, .55]].forEach(([o, a]) => g.addColorStop(o, `rgba(${RGB.gold2},${a})`)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); };
// borda a borda: as fotos grudadas (2 × 2, como a colagem do Instagram), separadas por linhas douradas retas;
// embaixo de cada uma, a própria foto desfocada, um véu escuro e sombra no texto, para ler com qualquer foto
async function fourTiles(ctx, list, edition) {
  await drawMark(ctx, W / 2, 112, 36);
  const n = list.length; const top = 170, full = H - 100, chh = (full - top) / 2; const bot = n <= 2 ? top + chh : full; const st = await statueImg();
  const imgs = await Promise.all(list.map(e => e.photo ? loadImg(e.photo) : null));
  list.forEach((e, i) => {
    // com 3, a terceira ocupa a fileira de baixo inteira; com 1, a de cima
    const wide = (n === 3 && i === 2) || n === 1; const cw = wide ? W : W / 2;
    const x = wide ? 0 : (i % 2) * (W / 2), y = top + Math.floor(i / 2) * chh; const img = imgs[i];
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, cw, chh); ctx.clip();
    if (img) { const f = e.cut ? null : fitRect(img.width, img.height, cw, chh, e.pos, .3);
      if (f) ctx.drawImage(img, x + f.left, y + f.top, f.w, f.h);
      else { const sc = Math.min(cw / img.width, chh / img.height) * (+e.pos?.z || 1); const w = img.width * sc, h = img.height * sc; ctx.drawImage(img, x + cw / 2 - w / 2, y + chh - h, w, h); } }
    else { ctx.fillStyle = '#1A110A'; ctx.fillRect(x, y, cw, chh); const sw = 150, sh = sw / (120 / 122); ctx.globalAlpha = .45; ctx.drawImage(st, x + cw / 2 - sw / 2, y + chh * .36 - sh / 2, sw, sh); ctx.globalAlpha = 1; }
    const band = 230, by0 = y + chh - band;
    if (img) { const off = document.createElement('canvas'); off.width = cw; off.height = chh; const o = off.getContext('2d');
      o.filter = 'blur(22px)'; o.drawImage(ctx.canvas, x, y, cw, chh, 0, 0, cw, chh); o.filter = 'none';
      const m = o.createLinearGradient(0, chh - band - 90, 0, chh - band + 30); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
      o.globalCompositeOperation = 'destination-in'; o.fillStyle = m; o.fillRect(0, 0, cw, chh); ctx.drawImage(off, x, y); }
    const g = ctx.createLinearGradient(0, by0 - 120, 0, y + chh); g.addColorStop(0, 'rgba(10,7,5,0)'); g.addColorStop(.45, 'rgba(10,7,5,.62)'); g.addColorStop(1, 'rgba(10,7,5,.9)'); ctx.fillStyle = g; ctx.fillRect(x, by0 - 120, cw, band + 120);
    ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 2;
    // o nome numa linha (a letra diminui até 36); se não couber, em duas; a categoria fica sempre logo acima
    const tw = cw - 50; let fs = 54; ctx.font = `600 ${fs}px ${SERIF}`;
    while (fs > 36 && ctx.measureText(e.title).width > tw) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; }
    let lines = [e.title]; if (ctx.measureText(e.title).width > tw) { fs = 44; ctx.font = `600 ${fs}px ${SERIF}`; lines = wrap(ctx, e.title, tw).slice(0, 2);
      while (fs > 28 && Math.max(...lines.map(l => ctx.measureText(l).width)) > tw) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; lines = wrap(ctx, e.title, tw).slice(0, 2); } }
    ctx.fillStyle = GOLD2; ctx.textAlign = 'center';
    lines.forEach((l, j) => ctx.fillText(l, x + cw / 2, y + chh - 44 - (lines.length - 1 - j) * fs * 1.05));
    let cf = 30; ctx.font = `600 ${cf}px ${SANS}`; while (cf > 20 && ctx.measureText(UP(e.cat)).width > tw) { cf--; ctx.font = `600 ${cf}px ${SANS}`; }
    ctx.fillStyle = GOLD; ctx.fillText(UP(e.cat), x + cw / 2, y + chh - 44 - (lines.length - 1) * fs * 1.05 - fs - 22);
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.restore();
  });
  // as linhas douradas só em volta das fotos que existem
  goldLine(ctx, 0, top - 2, W, 4); goldLine(ctx, 0, bot - 2, W, 4); if (bot > top + chh + 4) goldLine(ctx, 0, top + chh - 2, W, 4);
  if (n >= 2) goldLine(ctx, W / 2 - 2, top, 4, (n === 4 ? bot : top + chh) - top);
  ctx.textAlign = 'center'; ctx.fillStyle = `rgba(${RGB.ink},.45)`; ctx.font = `500 28px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 40);
}
async function fourGrid(ctx, list, edition) {
  await drawMark(ctx, W / 2, 122, 38);
  // 2 × 2: cada foto numa cápsula oval grande com o anel dourado (o mesmo formato dos mais indicados, maior),
  // afastada das bordas e das outras; a categoria e o vencedor ficam embaixo da foto, fora dela
  const M = 64, gap = 44, top = 200, bot = H - 110, cw = (W - 2 * M - gap) / 2, cellH = (bot - top) / 2, txtH = 150, ph = cellH - txtH - 24, pw = Math.round(ph / 1.6);
  const st = await statueImg(); const imgs = await Promise.all(list.map(e => e.photo ? loadImg(e.photo) : null));
  // com 2, só a fileira de cima, centralizada na altura; com 3 (ou 1), a última fica no meio
  const y0 = list.length <= 2 ? top + cellH / 2 : top;
  list.forEach((e, i) => {
    const alone = list.length % 2 === 1 && i === list.length - 1;
    const x = alone ? (W - cw) / 2 : M + (i % 2) * (cw + gap), y = y0 + Math.floor(i / 2) * cellH;
    capsulePhoto(ctx, imgs[i], x + cw / 2 - pw / 2, y, pw, ph, st, e.pos);
    let cf = 30; ctx.font = `600 ${cf}px ${SANS}`; while (cf > 20 && ctx.measureText(UP(e.cat)).width > cw) { cf--; ctx.font = `600 ${cf}px ${SANS}`; }
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.fillText(UP(e.cat), x + cw / 2, y + ph + 62);
    // o nome não é cortado: a letra diminui até caber (no máximo duas linhas)
    let fs = 52; ctx.font = `600 ${fs}px ${SERIF}`; while (fs > 34 && ctx.measureText(e.title).width > cw) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; }
    let tl = [e.title]; if (ctx.measureText(e.title).width > cw) { fs = 44; ctx.font = `600 ${fs}px ${SERIF}`; tl = wrap(ctx, e.title, cw).slice(0, 2); while (fs > 24 && Math.max(...tl.map(l => ctx.measureText(l).width)) > cw) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; tl = wrap(ctx, e.title, cw).slice(0, 2); } }
    ctx.fillStyle = GOLD2; tl.forEach((l, j) => ctx.fillText(l, x + cw / 2, y + ph + 62 + fs * 1.15 + j * fs * 1.05));
  });
  ctx.textAlign = 'center'; ctx.fillStyle = `rgba(${RGB.ink},.45)`; ctx.font = `500 28px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 46);
}
async function fourList(ctx, list, edition) {
  await drawMark(ctx, W / 2, 150, 44);
  const st = await statueImg(); const imgs = await Promise.all(list.map(e => e.photo ? loadImg(e.photo) : null));
  const top = 220, bot = H - 110, rowH = (bot - top) / 4, ch = rowH - 34, cw = Math.round(ch / 1.6), M = 90, gap = 52;
  const y0 = top + (4 - list.length) * rowH / 2;
  list.forEach((e, i) => {
    const left = i % 2 === 0; const y = y0 + rowH * i + 17;
    const px = left ? M : W - M - cw; capsulePhoto(ctx, imgs[i], px, y, cw, ch, st, e.pos);
    const tw = W - 2 * M - cw - gap; const tx = left ? px + cw + gap : px - gap; const al = left ? 'left' : 'right';
    ctx.textAlign = al; ctx.font = `600 62px ${SERIF}`; const tl = wrap(ctx, e.title, tw).slice(0, 2);
    const sub = String(e.subtitle || '').split('\n').filter(Boolean)[0] || '';
    const bh = 38 + 18 + tl.length * 68 + (sub ? 52 : 0); let yy = y + ch / 2 - bh / 2;
    ctx.fillStyle = GOLD; ctx.font = `600 34px ${SANS}`; ctx.fillText(ellipsis(ctx, UP(e.cat), tw), tx, yy + 32); yy += 38 + 18;
    ctx.fillStyle = GOLD2; ctx.font = `600 62px ${SERIF}`; tl.forEach(l => { ctx.fillText(ellipsis(ctx, l, tw), tx, yy + 54); yy += 68; });
    if (sub) { ctx.fillStyle = MUTED_(); ctx.font = `400 34px ${SANS}`; ctx.fillText(ellipsis(ctx, sub, tw), tx, yy + 38); }
  });
  ctx.textAlign = 'center'; ctx.fillStyle = `rgba(${RGB.ink},.45)`; ctx.font = `500 28px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 46);
}
// Melhor Filme em destaque: uma cápsula oval gigante no meio, com o anel mais grosso e um brilho atrás;
// embaixo, "Melhor Filme" e o nome, grandes
async function bestOval(ctx, e, edition) {
  await drawMark(ctx, W / 2, 150, 44);
  const ch = 1090, cw = Math.round(ch / 1.6), x = (W - cw) / 2, y = 250;
  const g = ctx.createRadialGradient(W / 2, y + ch / 2, 0, W / 2, y + ch / 2, ch * .62); g.addColorStop(0, `rgba(${RGB.gold2},.28)`); g.addColorStop(1, `rgba(${RGB.gold2},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, y - 120, W, ch + 240);
  capsulePhoto(ctx, e.photo ? await loadImg(e.photo) : null, x, y, cw, ch, await statueImg(), e.pos, 10);
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = `600 54px ${SANS}`; ctx.fillText(UP(CATS[principal()].n), W / 2, y + ch + 112);
  let fs = 96; ctx.font = `600 ${fs}px ${SERIF}`; while (fs > 56 && ctx.measureText(e.title).width > W - 140) { fs -= 2; ctx.font = `600 ${fs}px ${SERIF}`; }
  ctx.fillStyle = GOLD2; ctx.fillText(e.title, W / 2, y + ch + 112 + fs * 1.12);
  ctx.fillStyle = `rgba(${RGB.ink},.45)`; ctx.font = `500 28px ${SANS}`; ctx.fillText(String(edition), W / 2, H - 46);
}
// Maiores vencedores da noite: até 5 filmes, com o número de vitórias e as categorias (Melhor Filme primeiro, em negrito)
export function winsByFilm(wins) {
  const m = new Map();
  // num empate, cada um dos vencedores conta a vitória
  for (const k of CEREMONY_ORDER) for (const w of winnersOf(wins[k])) { const f = filmOf(k, w) || w;
    if (!m.has(f)) m.set(f, { film: f, cats: [] }); if (!m.get(f).cats.includes(k)) m.get(f).cats.push(k); }
  return [...m.values()].map(e => ({ ...e, n: e.cats.length, bp: e.cats.includes(principal()), cats: [...e.cats.filter(k => k === principal()), ...e.cats.filter(k => k !== principal())] }))
    .sort((a, b) => b.n - a.n || (b.bp - a.bp) || a.film.localeCompare(b.film, 'pt-BR'));
}
async function mostWins(ctx, list, top) {
  const st = await statueImg(); const imgs = await Promise.all(list.map(e => loadImg(e.photo)));
  const bottom = H - 110; const rowH = Math.min(300, (bottom - top) / list.length);
  const ch = rowH - 44, cw = Math.round(ch / 1.72); const M = 90, gap = 46;
  const y0 = top + Math.max(0, (bottom - top - rowH * list.length) / 2);
  list.forEach((e, i) => {
    const left = i % 2 === 0; const y = y0 + rowH * i + 22;
    const px = left ? M : W - M - cw; capsulePhoto(ctx, imgs[i], px, y, cw, ch, st, e.pos);
    const tw = W - 2 * M - cw - gap; const tx = left ? px + cw + gap : px - gap; const al = left ? 'left' : 'right';
    // o número de vitórias (grande), o nome do filme e, menores, as categorias
    // as categorias sem o "Melhor" repetido (só Melhor Filme fica inteiro); até 3 linhas, diminuindo a letra se precisar
    const catTxt = UP(e.cats.map(k => k === principal() ? CATS[k].n : CATS[k].n.replace(/^Melhor /, '')).join(' · '));
    let cf = 28, cl; do { ctx.font = `400 ${cf}px ${SANS}`; cl = wrap(ctx, catTxt, tw); } while (cl.length > 3 && (cf -= 2) >= 22); cl = cl.slice(0, 3);
    ctx.font = `600 48px ${SANS}`; const nl = wrap(ctx, e.title || e.film, tw).slice(0, 2);
    // ordem: o número de vitórias, embaixo as categorias que venceu e, por último, o nome do filme
    const blockH = 64 + 12 + cl.length * (cf + 8) + 18 + nl.length * 52; let yy = y + ch / 2 - blockH / 2;
    ctx.textAlign = al;
    ctx.fillStyle = GOLD; drawRich(ctx, [{ t: String(e.n), f: `700 64px ${SANS}` }, { t: e.n === 1 ? ' vitória' : ' vitórias', f: `500 30px ${SANS}` }], tx, yy + 52, al);
    yy += 64 + 12;
    // categorias: Melhor Filme (se venceu) em negrito, as outras normais
    cl.forEach((l, j) => { yy += cf + 4;
      if (j === 0 && e.bp && l.startsWith(UP(CATS[principal()].n))) { ctx.fillStyle = GOLD2; drawRich(ctx, [{ t: UP(CATS[principal()].n), f: `700 ${cf}px ${SANS}` }, { t: l.slice(UP(CATS[principal()].n).length), f: `400 ${cf}px ${SANS}` }], tx, yy, al); ctx.fillStyle = MUTED_(); }
      else { ctx.fillStyle = MUTED_(); ctx.font = `400 ${cf}px ${SANS}`; ctx.textAlign = al; ctx.fillText(l, tx, yy); } yy += 4; });
    yy += 18; ctx.fillStyle = INK; ctx.font = `600 48px ${SANS}`; ctx.textAlign = al;
    nl.forEach(l => { yy += 48; ctx.fillText(ellipsis(ctx, l, tw), tx, yy); yy += 4; });
    ctx.textAlign = 'center';
  });
}
// Resultado do bolão em 16:9 (para a tela da festa): só o pódio dos 3 primeiros, com as fotos
async function bolaoWide(board, edition, photos = []) {
  const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; const ctx = cv.getContext('2d');
  background(ctx); await drawMark(ctx, 960, 120, 40);
  ctx.fillStyle = INK; ctx.font = `600 84px ${SERIF}`; ctx.textAlign = 'center'; ctx.fillText('Resultado do bolão', 960, 220);
  const fn = n => n.trim().split(/\s+/); const nm = (list, i) => { const me = fn(list[i].name); return list.some((x, j) => j !== i && fn(x.name)[0] === me[0]) ? `${me[0]} ${me[me.length - 1]}` : me[0]; };
  // só os 3 primeiros, no meio: 2º à esquerda, 1º no centro (o mais alto) e 3º à direita;
  // em cima de cada degrau, a foto num círculo com o anel dourado, o nome e os acertos
  const top3 = board.slice(0, 3); const ord = [1, 0, 2].filter(i => top3[i]);
  const hs = [300, 220, 160], rs = [118, 98, 98]; const bw = 320, gap = 40, base = 1000;
  const st = await statueImg(); const imgs = await Promise.all(top3.map((_, i) => photos[i]?.url ? loadImg(photos[i].url) : null));
  const x0 = 960 - (ord.length * bw + (ord.length - 1) * gap) / 2;
  ord.forEach((i, j) => { const x = x0 + j * (bw + gap), h = hs[i], y = base - h, cx = x + bw / 2;
    const g = ctx.createLinearGradient(0, y, 0, base); g.addColorStop(0, i === 0 ? `rgba(${RGB.gold2},.55)` : `rgba(${RGB.gold2},.3)`); g.addColorStop(1, `rgba(${RGB.gold2},.06)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, bw, h, [26, 26, 0, 0]); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD2; ctx.font = `700 64px ${SANS}`; ctx.fillText(`${i + 1}º`, cx, y + 86);
    ctx.fillStyle = MUTED_(); ctx.font = `400 28px ${SANS}`; ctx.fillText(`${top3[i].pts} ${top3[i].pts === 1 ? 'acerto' : 'acertos'}`, cx, y - 24);
    ctx.fillStyle = INK; ctx.font = `600 44px ${SANS}`; ctx.fillText(ellipsis(ctx, nm(top3, i), bw + 20), cx, y - 66);
    roundPhoto(ctx, imgs[i], cx, y - 130 - rs[i], rs[i], st, 0, photos[i]?.pos); ctx.textAlign = 'center'; });
  ctx.fillStyle = `rgba(${RGB.ink},.32)`; ctx.font = `500 22px ${SANS}`; ctx.fillText('No empate, fica na frente quem fechou as apostas antes', 960, 1048);
  return cv;
}

// Resultado do bolão em 9:16 (story): só o pódio dos 3 primeiros, com as fotos (como na apresentação)
const shortName = (list, i) => { const fn = n => n.trim().split(/\s+/); const me = fn(list[i].name); return list.some((x, j) => j !== i && fn(x.name)[0] === me[0]) ? `${me[0]} ${me[me.length - 1]}` : me[0]; };
async function bolaoStory(ctx, board, photos, top) {
  const top3 = board.slice(0, 3); const ord = [1, 0, 2].filter(i => top3[i]);
  const hs = [420, 310, 230], rs = [120, 100, 100]; const bw = 300, gap = 30; const base = H - 260;
  const st = await statueImg(); const imgs = await Promise.all(top3.map((_, i) => photos[i]?.url ? loadImg(photos[i].url) : null));
  const x0 = W / 2 - (ord.length * bw + (ord.length - 1) * gap) / 2;
  ord.forEach((i, j) => { const x = x0 + j * (bw + gap), h = hs[i], y = base - h, cx = x + bw / 2;
    const g = ctx.createLinearGradient(0, y, 0, base); g.addColorStop(0, i === 0 ? `rgba(${RGB.gold2},.55)` : `rgba(${RGB.gold2},.3)`); g.addColorStop(1, `rgba(${RGB.gold2},.06)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, bw, h, [24, 24, 0, 0]); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD2; ctx.font = `700 58px ${SANS}`; ctx.fillText(`${i + 1}º`, cx, y + 76);
    ctx.fillStyle = MUTED_(); ctx.font = `400 28px ${SANS}`; ctx.fillText(`${top3[i].pts} ${top3[i].pts === 1 ? 'acerto' : 'acertos'}`, cx, y - 22);
    let nf = 42; ctx.font = `600 ${nf}px ${SANS}`; const nm = shortName(top3, i); while (nf > 26 && ctx.measureText(nm).width > bw + 10) { nf--; ctx.font = `600 ${nf}px ${SANS}`; }
    ctx.fillStyle = INK; ctx.fillText(nm, cx, y - 62);
    roundPhoto(ctx, imgs[i], cx, y - 118 - rs[i], rs[i], st, 0, photos[i]?.pos); ctx.textAlign = 'center'; });
  ctx.textAlign = 'center'; ctx.fillStyle = `rgba(${RGB.ink},.32)`; ctx.font = `500 22px ${SANS}`; ctx.fillText('No empate, fica na frente quem fechou as apostas antes', W / 2, H - 84);
}

// ---------- Indicados ----------
// Melhor Filme: o nome da categoria grande e os indicados com a foto, o título e o subtítulo
async function bestPicture(ctx, list, top) {
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = `700 54px ${SERIF}`; ctx.fillText(UP(CATS[principal()].n), W / 2, top + 56);
  await drawList(ctx, list.map(it => ({ title: it.title, sub: it.subtitle, photo: it.photo, pos: it.pos })), top + 96);
}
// Duas categorias por imagem, só com os nomes e os subtítulos, centralizados
function textSections(ctx, sections, top) {
  const bottom = H - 110;
  const subs = it => String(it.subtitle || '').split('\n').filter(Boolean).slice(0, 2);
  const measure = fs => sections.reduce((a, s) => a + fs * 1.35 - fs * .2 + s.list.reduce((b, it) => b + fs * 1.12 + subs(it).length * fs * .7 + (subs(it).length ? fs * .08 : 0) + fs * .42, 0) + fs * .9, 0);
  let fs = sections.length === 1 ? 68 : 50; while (fs > 26 && measure(fs) > bottom - top) fs--;
  let y = top + Math.max(0, (bottom - top - measure(fs)) / 2);
  ctx.textAlign = 'center';
  for (const s of sections) {
    let cf = Math.round(fs * 1.05); ctx.fillStyle = GOLD; ctx.font = `700 ${cf}px ${SERIF}`;
    while (cf > 20 && ctx.measureText(UP(s.cat)).width > W - 160) { cf--; ctx.font = `700 ${cf}px ${SERIF}`; }
    y += fs * 1.05; ctx.fillText(UP(s.cat), W / 2, y); y += fs * .3;
    for (const it of s.list) {
      // o nome não é cortado: se não couber, só ele fica com a letra menor
      ctx.fillStyle = INK; let tf = Math.round(fs * .8); ctx.font = `500 ${tf}px ${SANS}`;
      while (tf > 18 && ctx.measureText(it.title).width > W - 160) { tf--; ctx.font = `500 ${tf}px ${SANS}`; }
      y += fs * 1.12; ctx.fillText(it.title, W / 2, y);
      const sl = subs(it); if (sl.length) y += fs * .08;
      for (const l of sl) { ctx.fillStyle = MUTED_(); let sf = Math.round(fs * .56); ctx.font = `400 ${sf}px ${SANS}`;
        while (sf > 14 && ctx.measureText(l).width > W - 200) { sf--; ctx.font = `400 ${sf}px ${SANS}`; }
        y += fs * .7; ctx.fillText(l, W / 2, y); }
      y += fs * .42;
    }
    y += fs * .9;
  }
}

// ---------- Número de indicações em destaque ----------
// "8 indicações, incluindo Melhor Filme": o número grande e em negrito, "Melhor Filme" em negrito.
// Se não couber numa linha, quebra antes de "incluindo". Devolve as linhas, cada uma com os pedaços e a altura.
function nomsLines(ctx, n, bp, big, small, maxW) {
  const seg = (t, w, fs) => ({ t, f: `${w} ${fs}px ${SANS}`, fs });
  const word = n === 1 ? 'indicação' : 'indicações';
  const head = [seg(String(n), 700, big), seg(` ${word}${bp ? ',' : ''}`, 500, small)];
  const tail = bp ? [seg('incluindo ', 400, small), seg(CATS[principal()]?.n || '', 700, small)] : [];
  const width = segs => segs.reduce((a, x) => { ctx.font = x.f; return a + ctx.measureText(x.t).width; }, 0);
  const one = [...head, ...(bp ? [seg(' ', 400, small), ...tail] : [])];
  if (!bp || width(one) <= maxW) return [{ segs: one, h: big }];
  return [{ segs: head, h: big }, { segs: tail, h: small * 1.35 }];
}
function drawRich(ctx, segs, x, y, align) {
  const ws = segs.map(x => { ctx.font = x.f; return ctx.measureText(x.t).width; }); const tot = ws.reduce((a, b) => a + b, 0);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  const prev = ctx.textAlign; ctx.textAlign = 'left';
  segs.forEach((s, i) => { ctx.font = s.f; ctx.fillText(s.t, cx, y); cx += ws[i]; });
  ctx.textAlign = prev;
}

// ---------- Os mais indicados ----------
// No máximo 5, alternando os lados: numa linha a foto fica à esquerda e o texto à direita; na seguinte, o contrário.
// Em cima do nome, em dourado: o número de indicações e, se for o caso, "incluindo Melhor Filme".
async function mostNominated(ctx, list, top) {
  const st = await statueImg(); const imgs = await Promise.all(list.map(e => loadImg(e.photo)));
  const bottom = H - 110; const rowH = Math.min(300, (bottom - top) / list.length);
  const ch = rowH - 44, cw = Math.round(ch / 1.72); const M = 90, gap = 46;
  const y0 = top + Math.max(0, (bottom - top - rowH * list.length) / 2);
  list.forEach((e, i) => {
    const left = i % 2 === 0; const y = y0 + rowH * i + 22;
    const px = left ? M : W - M - cw; capsulePhoto(ctx, imgs[i], px, y, cw, ch, st, e.pos);
    const tw = W - 2 * M - cw - gap; const tx = left ? px + cw + gap : px - gap;
    ctx.textAlign = left ? 'left' : 'right';
    const hasBp = e.cats.includes(CATS[principal()]?.n);
    ctx.font = `600 ${Math.round(60 * .8)}px ${SANS}`; let lines = wrap(ctx, e.title || e.film, tw); let fs = 60;
    while (lines.length > 2 && fs > 44) { fs--; ctx.font = `600 ${Math.round(fs * .8)}px ${SANS}`; lines = wrap(ctx, e.title || e.film, tw); }
    lines = lines.slice(0, 2);
    // em cima do nome: o número grande, ", incluindo Melhor Filme" menor, tudo em dourado
    const nl = nomsLines(ctx, e.n, hasBp, 64, 30, 0); // "incluindo Melhor Filme" sempre na linha de baixo
    const tagH = nl.reduce((a, l) => a + l.h, 0) - 10;
    const blockH = tagH + 16 + lines.length * fs * 1.06; let yy = y + ch / 2 - blockH / 2;
    ctx.fillStyle = GOLD; nl.forEach((l, j) => { yy += j === 0 ? l.h * .78 : l.h; drawRich(ctx, l.segs, tx, yy, left ? 'left' : 'right'); });
    yy += 16;
    ctx.fillStyle = INK; ctx.textAlign = left ? 'left' : 'right';
    lines.forEach(l => { ctx.font = `600 ${Math.round(fs * .8)}px ${SANS}`; yy += fs * 1.06; ctx.fillText(ellipsis(ctx, l, tw), tx, yy - fs * .12); });
  });
}

// ---------- Recorde ----------
// O título da imagem já diz "Filme mais indicado da história"; aqui vêm a foto oval (como nas cápsulas
// da apresentação), o nome, o número de indicações (e se inclui Melhor Filme) e, bem mais abaixo, o recorde anterior.
async function record(ctx, list, tie) {
  // list: o filme do recorde ou, se mais de um bater o recorde juntos, até 3 lado a lado (cada um com o nome embaixo);
  // o número de indicações, igual para todos, aparece uma vez só, no meio, embaixo deles
  const st = await statueImg(); const imgs = await Promise.all(list.map(e => loadImg(e.photo)));
  const n = list.length; const e = list[0];
  ctx.textAlign = 'center';
  const ch = n === 1 ? 660 : n === 2 ? 560 : 440, cw = Math.round(ch / 1.72), gap = n === 1 ? 0 : 90;
  const x0 = (W - (cw * n + gap * (n - 1))) / 2;
  list.forEach((f, i) => capsulePhoto(ctx, imgs[i], x0 + i * (cw + gap), TOP + 100, cw, ch, st, f.pos));
  let y = TOP + 100 + ch + 110; ctx.fillStyle = INK;
  const nfs = n === 1 ? 60 : 44; ctx.font = `600 ${nfs}px ${SANS}`;
  const colW = n === 1 ? W - 160 : cw + gap - 20; const nameLines = list.map(f => wrap(ctx, f.title || f.film, colW).slice(0, 2));
  const rows = Math.max(...nameLines.map(l => l.length));
  nameLines.forEach((ls, i) => ls.forEach((l, j) => ctx.fillText(l, n === 1 ? W / 2 : x0 + i * (cw + gap) + cw / 2, y + j * nfs * 1.36)));
  y += (rows - 1) * nfs * 1.36 + (n === 1 ? 162 : 150); // da última linha dos nomes até o número
  // o número grande, ", incluindo Melhor Filme" com "Melhor Filme" em negrito
  ctx.fillStyle = GOLD;
  for (const [j, l] of nomsLines(ctx, e.n, list.every(f => f.cats.includes(CATS[principal()]?.n)), 104, 44, W - 320).entries()) {
    y += j === 0 ? 0 : l.h + 4; drawRich(ctx, l.segs, W / 2, y, 'center');
  }
  const bp = RECORD.bestPicture ? ', incluindo Melhor Filme' : ''; // o recorde é do Oscar (só aparece no cinema)
  // um parágrafo só: o que o recorde mede e, em seguida, o recorde anterior (com o nome do filme em negrito)
  const reg = `400 30px ${SANS}`, bold = `700 30px ${SANS}`;
  const parts = [[tie ? 'O recorde conta as indicações de um filme em uma mesma cerimônia. Este filme iguala o de' : 'O recorde conta as indicações de um filme em uma mesma cerimônia. O recorde anterior era de', reg],
    [RECORD.film, bold], [`(${RECORD.year}), com ${RECORD.noms} indicações${bp}.`, reg]];
  // quebra em linhas palavra por palavra, mantendo a fonte de cada pedaço
  const words = parts.flatMap(([t, f]) => t.split(' ').map(w => ({ t: w, f })));
  const lines = [[]]; let lw = 0; const maxW = W - 300;
  for (const w of words) {
    ctx.font = w.f; const ww = ctx.measureText((lines.at(-1).length ? ' ' : '') + w.t).width;
    if (lw + ww > maxW && lines.at(-1).length) { lines.push([]); lw = 0; }
    lines.at(-1).push({ t: (lines.at(-1).length ? ' ' : '') + w.t, f: w.f }); ctx.font = w.f; lw += ctx.measureText(lines.at(-1).at(-1).t).width;
  }
  ctx.fillStyle = `rgba(${RGB.ink},.62)`; let ny = Math.max(y + 90, H - 130 - (lines.length - 1) * 44);
  for (const l of lines) { drawRich(ctx, l, W / 2, ny, 'center'); ny += 44; }
}

// ---------- Apresentadores ----------
// Quem apresenta junto vira um grupo, com as categorias que apresenta (na ordem da cerimônia).
// Cada linha: as fotos redondas (uma ou duas, a segunda encostada na primeira) e, ao lado, os nomes e as categorias.
export function presenterGroups(rows) {
  const groups = new Map();
  for (const k of CEREMONY_ORDER) {
    const ps = itemOf(rows, k, CAT_KEY).presenters.filter(p => p?.name?.trim()).slice(0, 2);
    if (!ps.length) continue;
    const key = ps.map(p => norm(p.name)).sort().join('|');
    if (!groups.has(key)) groups.set(key, { people: ps, cats: [] });
    groups.get(key).cats.push(CATS[k].n);
  }
  return [...groups.values()];
}
async function presentersPage(ctx, list, top) {
  const st = await statueImg();
  const imgs = await Promise.all(list.map(g => Promise.all(g.people.map(async p => loadImg((await mediaUrl(p.photo)) || '')))));
  const bottom = H - 110, M = 90, r = 76, gap = 44, NL = 58, CL = 44, PW = r * 2 + r * 1.35;
  // um nome por linha e uma categoria por linha: nada de nome ou categoria partidos ao meio
  const lay = list.map(g => {
    // a coluna das fotos tem sempre a mesma largura (a de duas), para os textos começarem todos no mesmo lugar
    const pw = PW; const tw = W - 2 * M - pw - gap;
    ctx.font = `600 ${Math.round(56 * .8)}px ${SANS}`; const names = g.people.map(p => ellipsis(ctx, p.name.trim(), tw));
    ctx.font = `500 30px ${SANS}`; const cats = g.cats.map(c => ellipsis(ctx, UP(c), tw));
    const th = names.length * NL + 16 + cats.length * CL;
    return { pw, names, cats, th, h: Math.max(r * 2 + 10, th) };
  });
  const sum = lay.reduce((a, l) => a + l.h, 0); const space = Math.min(90, Math.max(40, (bottom - top - sum) / Math.max(1, list.length - 1)));
  let y = top + Math.max(0, (bottom - top - sum - space * (list.length - 1)) / 2);
  list.forEach((g, i) => {
    const l = lay[i]; const cy = y + l.h / 2;
    // a segunda foto primeiro, para a primeira ficar por cima (com a borda escura separando as duas)
    if (g.people[1]) { roundPhoto(ctx, imgs[i][1], M + r + r * 1.35, cy, r, st, 0, g.people[1]); roundPhoto(ctx, imgs[i][0], M + r, cy, r, st, 6, g.people[0]); }
    else roundPhoto(ctx, imgs[i][0], M + PW / 2, cy, r, st, 0, g.people[0]);
    const tx = M + l.pw + gap; let ty = cy - l.th / 2;
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = `600 ${Math.round(56 * .8)}px ${SANS}`;
    for (const n of l.names) { ty += NL; ctx.fillText(n, tx, ty - 12); }
    ty += 16; ctx.fillStyle = GOLD; ctx.font = `500 30px ${SANS}`;
    for (const c of l.cats) { ty += CL; ctx.fillText(c, tx, ty - 10); }
    y += l.h + space;
  });
}

// Todas as imagens da edição: [{id, name, label, canvas}]
// amostra para Configurações → Aparência: o aviso de abertura da votação, desenhado com o tema escolhido
export async function promoSample(settings, theme) {
  ensureThemeFont(theme); setPromoTheme(theme); await FONTS();
  const [cv, ctx] = canvas(); background(ctx); await header(ctx, String(settings?.edition || ''), PHASE_INFO.win.t); await phasePost(ctx, settings || {}, 'win');
  return cv;
}
export async function promoImages(data, noms, rows) {
  ensureThemeFont(data.settings?.theme); setPromoTheme(data.settings?.theme); // as cores e a fonte do tema da edição
  await FONTS();
  const edition = data.settings?.edition || '';
  const out = [];
  // items: o que dá para editar nesta imagem (foto, enquadramento, título e subtítulo), com o formato da moldura
  const make = async (id, label, subtitle, ed, draw, items = [], bare = false) => {
    const [cv, ctx] = canvas(); background(ctx); if (!bare) await header(ctx, ed, subtitle); await draw(ctx);
    out.push({ id, label, name: `nauan-awards-${edition}-${id}.png`, canvas: cv, items });
  };
  // convite da festa e os avisos de abertura de cada fase
  const s = data.settings || {};
  await make('convite', 'Convite da festa', 'Convite oficial', String(edition), ctx => invite(ctx, s)); out.at(-1).phase = 'cer';
  for (const p of ['ind', 'win', 'bolao']) { await make(`fase-${p}`, PHASE_INFO[p].t, PHASE_INFO[p].t, String(edition), ctx => phasePost(ctx, s, p)); out.at(-1).phase = p; }
  // último dia de cada fase: o mesmo conteúdo (ícone, texto, datas e o espaço para o link), só o título muda
  for (const p of ['ind', 'win', 'bolao']) { await make(`fase-${p}-fim`, PHASE_INFO[p].last, PHASE_INFO[p].last, String(edition), ctx => phasePost(ctx, s, p)); out.at(-1).phase = p; }
  // indicados: Melhor Filme sozinho, depois duas categorias por imagem
  const P = principal(); const cats = promoOrder().filter(k => nomineesOf(data, noms, k).length);
  const sec = async k => ({ k, cat: CATS[k].n, list: await Promise.all(nomineesOf(data, noms, k).map(async v => { const it = itemOf(rows, k, v); return { k, v, title: it.title, subtitle: promoCredits(k, v), photo: await photoOf(rows, k, v), orig: (await mediaUrl(it.photo_card)) || '', pos: posOf(rows, k, v) }; })) });
  // Melhor Filme sozinho; as outras sempre de duas em duas (a letra diminui para caber), com a Canção por último
  // (cada indicada tem duas linhas: quem compôs e o filme). Só sobra uma sozinha quando o total é ímpar.
  const LAST = k => /^cancao/.test(k);
  const pages = []; const rest = [...cats.filter(k => k !== P && !LAST(k)), ...cats.filter(k => k !== P && LAST(k))];
  if (cats.includes(P)) pages.push([P]);
  for (let i = 0; i < rest.length; i += 2) pages.push(rest.slice(i, i + 2));
  for (const [i, pg] of pages.entries()) {
    const ss = await Promise.all(pg.map(sec));
    const ed = `${edition} · ${i + 1} de ${pages.length}`;
    await make(`indicados-${i + 1}`, `Indicados ${i + 1} de ${pages.length}: ${ss.map(s => s.cat).join(' e ')}`, 'Os indicados', ed,
      ctx => (pg[0] === P ? bestPicture(ctx, ss[0].list, TOP) : textSections(ctx, ss, TOP + 10)),
      ss.flatMap(s => s.list.map(it => ({ k: s.k, v: it.v, cat: s.cat, shape: s.k === P ? 'round' : null, photo: it.photo, orig: it.orig }))));
  }
  // recorde: quando o filme mais indicado passa (ou iguala) o recorde histórico, ele ganha uma imagem só dele,
  // logo antes dos mais indicados, e sai dessa lista: ela vira "Os outros mais indicados", com os 5 seguintes
  const counts = countByFilm(data, noms);
  const best = counts[0]; const hasRecord = isCinema() && !!best && best.n >= RECORD.noms;
  // se mais de um filme bater o recorde com o mesmo número, todos entram na imagem do recorde (até 3)
  const recs = hasRecord ? counts.filter(e => e.n === best.n).slice(0, 3) : [];
  const top = counts.slice(recs.length).filter(e => e.n >= 2).slice(0, 5);
  // nas imagens por filme vale a foto e o título da linha "Melhor Filme" desse filme
  for (const e of [...recs, ...top]) {
    const it = itemOf(rows, P, e.film); e.title = it.title; e.pos = it.promo || null;
    e.orig = filmPhoto(e.film) || (await mediaUrl(it.photo_card)) || '';
    e.photo = (it.promo?.photo && (await mediaUrl(it.promo.photo))) || e.orig;
  }
  const filmItems = list => list.map(e => ({ k: P, v: e.film, cat: CATS[P]?.n || Obra(), shape: 'capsule', photo: e.photo, orig: e.orig }));
  if (hasRecord) {
    const tie = best.n === RECORD.noms; const many = recs.length > 1;
    const names = recs.map(f => f.film).join(' e ');
    const title = tie ? (many ? 'Igualam o recorde' : 'Iguala o recorde') + '\nda história' : (many ? `${Obras()} mais indicad${/a$/.test(obra()) ? 'a' : 'o'}s` : `${Obra()} mais indicad${/a$/.test(obra()) ? 'a' : 'o'}`) + '\nda história';
    await make('recorde', (tie ? 'Recorde igualado: ' : 'Recorde histórico: ') + names, title, String(edition), ctx => record(ctx, recs, tie), filmItems(recs));
  }
  const mt = 'Mais indicados da edição';
  if (top.length) await make('mais-indicados', mt, mt, String(edition), ctx => mostNominated(ctx, top, TOP), filmItems(top));
  // apresentadores: até 5 grupos por imagem
  const groups = presenterGroups(rows);
  for (let i = 0; i < groups.length; i += 5) {
    const n = Math.ceil(groups.length / 5), pg = i / 5 + 1;
    await make(n > 1 ? `apresentadores-${pg}` : 'apresentadores', n > 1 ? `Apresentadores ${pg} de ${n}` : 'Apresentadores', 'Apresentadores da noite',
      n > 1 ? `${edition} · ${pg} de ${n}` : String(edition), ctx => presentersPage(ctx, groups.slice(i, i + 5), TOP + 10), [{ presenters: true }]);
  }
  // resultados: só aparecem depois que a votação tem vencedores
  // num empate, uma imagem para cada vencedor
  const wins = winners(data, noms); const done = CEREMONY_ORDER.filter(k => winnersOf(wins[k]).length);
  const quad = [];
  for (const k of done) for (const [j, w] of winnersOf(wins[k]).entries()) {
    const wi = itemOf(rows, k, w); const ci = itemOf(rows, k, CAT_KEY); const res = ci.row?.result || null; const tie = wins[k].tie;
    const photo = (res?.photo && (await mediaUrl(res.photo))) || '';
    await make(`vencedor-${k}${j ? '-' + (j + 1) : ''}`, `${winWord(k)}: ${CATS[k].n}${tie ? ` (empate, ${j + 1} de ${winnersOf(wins[k]).length})` : ''}`, CATS[k].n, String(edition),
      ctx => winnerCard(ctx, { k, cat: CATS[k].n, title: wi.title, subtitle: wi.subtitle, photo, cut: !!res?.cut, pos: res }, edition),
      [{ k, v: CAT_KEY, cat: CATS[k].n, shape: 'result', field: 'result', photo, orig: '' }], true);
    if (k === P) await make(`vencedor-filme-oval${j ? '-' + (j + 1) : ''}`, `${winWord(k)}: ${CATS[k].n} (oval)`, '', String(edition), ctx => bestOval(ctx, { title: wi.title, photo, pos: res }, edition),
      [{ k, v: CAT_KEY, cat: CATS[k].n, shape: 'result', field: 'result', photo, orig: '' }], true);
    if (k !== P) quad.push({ k, cat: CATS[k].n, title: wi.title, subtitle: wi.subtitle, photo, cut: !!res?.cut, pos: res });
  }
  // as outras categorias de 4 em 4 (Melhor Filme fica sozinho), em três estilos
  // agrupadas por tipo: as atuações; os filmes (brasileiro, internacional, animação e documentário); e direção, roteiros e canção
  // agrupadas pelo "grupo" de cada categoria (Configurações → Premiação), de 4 em 4; as sem grupo vão juntas no fim
  // os grupos em sequência (os do mesmo grupo juntos) e cortados de 4 em 4: nenhuma imagem fica com buraco;
  // só a última pode ter menos (com 2, elas ficam lado a lado em cima; com 3, a terceira ocupa a fileira de baixo)
  const gnames = [...new Set(quad.map(e => CATS[e.k]?.grupo || ''))].sort((a, b) => (a === '') - (b === ''));
  // cada grupo enche as suas imagens de 4; o que sobra de todos os grupos vai junto para as últimas
  const qs = [], left = [];
  for (const g of gnames) { const l = quad.filter(e => (CATS[e.k]?.grupo || '') === g); const full = l.length - l.length % 4;
    for (let i = 0; i < full; i += 4) qs.push(l.slice(i, i + 4)); left.push(...l.slice(full)); }
  for (let i = 0; i < left.length; i += 4) qs.push(left.slice(i, i + 4));
  // uma última sozinha vai para a imagem anterior, que vira de 3 + 2
  if (qs.length > 1 && qs.at(-1).length === 1) { const prev = qs[qs.length - 2]; qs[qs.length - 1].unshift(prev.pop()); }
  const qItems = q => q.map(e => ({ k: e.k, v: CAT_KEY, cat: e.cat, shape: 'result', field: 'result', photo: e.photo, orig: '' }));
  for (const [kind, fn, nome] of [['borda', fourTiles, 'de borda a borda'], ['grade', fourGrid, 'em grade, com as fotos ovais'], ['lista', fourList, 'em lista']])
    for (const [i, q] of qs.entries()) await make(`vencedores-${kind}-${i + 1}`, `Vencedores ${nome} · ${i + 1} de ${qs.length}`, '', String(edition), ctx => fn(ctx, q, edition), qItems(q), true);
  const wf = winsByFilm(wins).slice(0, 5);
  for (const e of wf) { const it = itemOf(rows, P, e.film); e.title = it.title || e.film; e.pos = it.promo || null; e.photo = (it.promo?.photo && (await mediaUrl(it.promo.photo))) || filmPhoto(e.film) || (await mediaUrl(it.photo_card)) || ''; }
  if (wf.length) await make('mais-vencedores', 'Maiores vencedores da noite', 'Maiores vencedores da noite', String(edition), ctx => mostWins(ctx, wf, TOP), []);
  const board = bolaoBoard(data, wins).filter(b => b.pts > 0 || done.length);
  if (done.length && board.length) {
    // a fotinho de cada um dos 3 primeiros (enviada no editor desta imagem; fica também no pódio da apresentação)
    const top3 = board.slice(0, 3); const photos = await Promise.all(top3.map(async b => { const r = rows?.get(BOLAO_KEY + '|' + b.voter_id)?.promo; return { url: (r?.photo && (await mediaUrl(r.photo))) || '', pos: r }; }));
    const bItems = top3.map((b, i) => ({ k: BOLAO_KEY, v: b.voter_id, cat: `${i + 1}º lugar · ${b.name}`, shape: 'round', field: 'bolao', photo: photos[i].url, orig: '' }));
    await make('bolao-story', 'Resultado do bolão (story)', 'Resultado do bolão', String(edition), ctx => bolaoStory(ctx, board, photos, TOP + 40), bItems);
    out.push({ id: 'bolao-resultado', label: 'Resultado do bolão (16:9)', name: `nauan-awards-${edition}-bolao-resultado.png`, canvas: await bolaoWide(board, edition, photos), wide: true,
      items: top3.map((b, i) => ({ k: BOLAO_KEY, v: b.voter_id, cat: `${i + 1}º lugar · ${b.name}`, shape: 'round', field: 'bolao', photo: photos[i].url, orig: '' })) }); }
  return { images: out, counts };
}
