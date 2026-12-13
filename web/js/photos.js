// ===== Nauan Awards · fotos da festa (Divulgação → Fotos) =====
// O admin escolhe as fotos do celular ou do computador e um modelo; sai uma imagem de story por grupo de fotos,
// com o fundo do tema e NAUAN AWARDS numa faixa em cima. As fotos não vão para o banco: ficam só neste navegador.
// Alta qualidade: tudo é desenhado no dobro do tamanho do story (2160 × 3840) direto das fotos originais, e salvo
// em JPEG com pouquíssima compressão.
import { background, drawMark, fitRect, capsulePhoto, statueImg, setPromoTheme, RGB, FONTS } from './share.js';

const W = 1080, H = 1920, TOPB = 210; // faixa de cima com a marca
const SCALE = 2;
// a área das fotos: da faixa de cima até o pé da imagem
const AREA = { x: 0, y: TOPB, w: W, h: H - TOPB };
const grid = (cols, rows, gap, m, r) => {
  const x0 = AREA.x + m, y0 = AREA.y + (m ? m / 2 : 0), w = AREA.w - 2 * m, h = AREA.h - (m ? m * 1.5 : 0);
  const cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows; const out = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ rect: [x0 + i * (cw + gap), y0 + j * (ch + gap), cw, ch], r });
  return out;
};
const lines = (cols, rows) => { const out = []; for (let i = 1; i < cols; i++) out.push([AREA.x + AREA.w * i / cols, AREA.y, AREA.x + AREA.w * i / cols, H]); for (let j = 1; j < rows; j++) out.push([0, AREA.y + AREA.h * j / rows, W, AREA.y + AREA.h * j / rows]); return out; };
// faixas inclinadas: colunas com divisórias em diagonal (de borda a borda)
function diagCols(n, s = 150) {
  const xs = Array.from({ length: n + 1 }, (_, i) => W * i / n); const out = []; const div = [];
  for (let i = 0; i < n; i++) {
    const l = i === 0 ? [-10, -10] : [xs[i] - s / 2, xs[i] + s / 2], r = i === n - 1 ? [W + 10, W + 10] : [xs[i + 1] - s / 2, xs[i + 1] + s / 2];
    out.push({ poly: [[l[0], AREA.y], [r[0], AREA.y], [r[1], H], [l[1], H]] });
    if (i) div.push([xs[i] - s / 2, AREA.y, xs[i] + s / 2, H]);
  }
  return { slots: out, div };
}
function diagRows(n, s = 160) {
  const ys = Array.from({ length: n + 1 }, (_, j) => AREA.y + AREA.h * j / n); const out = []; const div = [];
  for (let j = 0; j < n; j++) {
    const t = j === 0 ? [AREA.y, AREA.y] : [ys[j] + s / 2, ys[j] - s / 2], b = j === n - 1 ? [H + 10, H + 10] : [ys[j + 1] + s / 2, ys[j + 1] - s / 2];
    out.push({ poly: [[0, t[0]], [W, t[1]], [W, b[1]], [0, b[0]]] });
    if (j) div.push([0, ys[j] + s / 2, W, ys[j] - s / 2]);
  }
  return { slots: out, div };
}
const capsules = (cols, rows) => {
  const m = 50, gap = 36; const cw = (W - 2 * m - gap * (cols - 1)) / cols; const chMax = (AREA.h - 60 - gap * (rows - 1)) / rows;
  const ch = Math.min(chMax, cw * 1.6), pw = Math.min(cw, ch / 1.6); const y0 = AREA.y + (AREA.h - (ch * rows + gap * (rows - 1))) / 2; const out = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ capsule: [m + i * (cw + gap) + (cw - pw) / 2, y0 + j * (ch + gap), pw, ch] });
  return out;
};
const D3 = diagCols(3), D4 = diagRows(4);
// os modelos: nome, quantas fotos por imagem, onde vai cada foto e as linhas douradas
export const TEMPLATES = [
  { id: 'uma', label: 'Uma foto', n: 1, slots: [{ rect: [0, TOPB, W, H - TOPB] }], lines: [[0, TOPB, W, TOPB]] },
  { id: 'quatro-linhas', label: '4 com linhas', n: 4, slots: grid(2, 2, 0, 0), lines: [[0, TOPB, W, TOPB], ...lines(2, 2)] },
  { id: 'quatro', label: '4 soltas', n: 4, slots: grid(2, 2, 26, 44, 40) },
  { id: 'seis-linhas', label: '6 com linhas', n: 6, slots: grid(2, 3, 0, 0), lines: [[0, TOPB, W, TOPB], ...lines(2, 3)] },
  { id: 'seis', label: '6 soltas', n: 6, slots: grid(2, 3, 24, 44, 36) },
  { id: 'ovais', label: '4 ovais', n: 4, slots: capsules(2, 2) },
  { id: 'ovais-seis', label: '6 ovais', n: 6, slots: capsules(3, 2) },
  { id: 'diagonal', label: '3 na diagonal', n: 3, slots: D3.slots, lines: [[0, TOPB, W, TOPB], ...D3.div] },
  { id: 'diagonal-faixas', label: '4 em faixas inclinadas', n: 4, slots: D4.slots, lines: [[0, TOPB, W, TOPB], ...D4.div] },
];
export const tplOf = id => TEMPLATES.find(t => t.id === id) || TEMPLATES[1];

// desenho miniatura do modelo (para escolher), em SVG
export function tplIcon(t) {
  const sx = 60 / W, sy = 106 / H; const f = 'rgba(var(--gold-rgb),.55)';
  const shapes = t.slots.map(s => s.rect ? `<rect x="${s.rect[0] * sx + .8}" y="${s.rect[1] * sy + .8}" width="${s.rect[2] * sx - 1.6}" height="${s.rect[3] * sy - 1.6}" rx="${(s.r || 0) * sx}" fill="${f}"/>`
    : s.capsule ? `<rect x="${s.capsule[0] * sx}" y="${s.capsule[1] * sy}" width="${s.capsule[2] * sx}" height="${s.capsule[3] * sy}" rx="${s.capsule[2] * sx / 2}" fill="${f}"/>`
    : `<polygon points="${s.poly.map(([x, y]) => `${Math.max(0, Math.min(60, x * sx))},${Math.min(106, y * sy)}`).join(' ')}" fill="${f}" stroke="var(--gold)" stroke-width="1.2"/>`).join('');
  return `<svg viewBox="0 0 60 106" aria-hidden="true"><rect width="60" height="106" rx="6" fill="rgba(0,0,0,.35)"/><rect x="18" y="5" width="24" height="3" rx="1.5" fill="var(--gold)"/>${shapes}</svg>`;
}

const slotPath = (ctx, s) => {
  ctx.beginPath();
  if (s.rect) ctx.roundRect(...s.rect, s.r || 0);
  else if (s.capsule) ctx.roundRect(...s.capsule, s.capsule[2] / 2);
  else { s.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
};
const box = s => s.rect || s.capsule || (() => { const xs = s.poly.map(p => p[0]), ys = s.poly.map(p => p[1]); const x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; })();

// uma imagem: as fotos (até t.n) no modelo t. As vagas sem foto ficam escuras, com a estatueta.
export async function renderPhotos(imgs, tplId, theme) {
  setPromoTheme(theme); await FONTS();
  const t = tplOf(tplId); const cv = document.createElement('canvas'); cv.width = W * SCALE; cv.height = H * SCALE; const ctx = cv.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  const bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; background(bgc.getContext('2d'));
  ctx.scale(SCALE, SCALE); ctx.drawImage(bgc, 0, 0, W, H);
  await drawMark(ctx, W / 2, 132, 46);
  const st = await statueImg();
  t.slots.forEach((s, i) => {
    const img = imgs[i]?.img; const pos = { x: imgs[i]?.x ?? .5, y: imgs[i]?.y ?? .4, z: 1 };
    if (s.capsule) { capsulePhoto(ctx, img, ...s.capsule, st, pos, 6); return; }
    const [x, y, w, h] = box(s);
    ctx.save(); slotPath(ctx, s); ctx.clip();
    if (img) { const f = fitRect(img.naturalWidth || img.width, img.naturalHeight || img.height, w, h, pos, .4); ctx.drawImage(img, x + f.left, y + f.top, f.w, f.h); }
    else { ctx.fillStyle = 'rgba(16,10,6,.7)'; ctx.fillRect(x, y, w, h); const sw = Math.min(w, h) * .28, sh = sw / (120 / 122); ctx.globalAlpha = .4; ctx.drawImage(st, x + w / 2 - sw / 2, y + h / 2 - sh / 2, sw, sh); ctx.globalAlpha = 1; }
    ctx.restore();
    // fotos soltas: um anel fino em volta
    if (s.rect && s.r) { ctx.strokeStyle = `rgba(${RGB.gold2},.75)`; ctx.lineWidth = 3; slotPath(ctx, s); ctx.stroke(); }
  });
  // linhas douradas retas entre as fotos
  for (const [x1, y1, x2, y2] of t.lines || []) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2); [[0, .6], [.45, 1], [1, .6]].forEach(([o, a]) => g.addColorStop(o, `rgba(${RGB.gold2},${a})`));
    ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  return cv;
}
// carrega uma foto escolhida (o arquivo original, sem reduzir)
export function loadFile(file) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(file); const im = new Image(); im.decoding = 'async'; im.onload = () => res({ file, url, img: im }); im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Não deu para abrir ' + file.name)); }; im.src = url; });
}
export const toJpeg = cv => new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('jpeg'))), 'image/jpeg', .96));
