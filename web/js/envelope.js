// ===== Cartões dos envelopes (impressão) =====
// Um cartão por categoria, para ir dentro dos envelopes de 16 × 11 cm. O cartão tem 14,1 × 9,7 cm: a mesma
// proporção do envelope, com folga para entrar e sair fácil. Cabem 4 numa folha A4 deitada (2 × 2), com margens
// de 7 a 8 mm, onde ficam as marcas de corte (as impressoras não imprimem bem rente à borda).
// Visual da apresentação ao vivo, em fundo branco: a marca, a categoria em dourado, "E o Nauan Awards vai para…"
// em cinza claro, o vencedor grande e o subtítulo (o filme do ator, o país do filme internacional…).
import { CATS, CEREMONY_ORDER } from './data.js';
import { itemOf } from './cerdata.js';
import { esc } from './util.js';
import { WORDMARK } from './icons.js';
import { AWARD } from './award.js';

const CW = 141, CH = 97;            // cartão, em mm
const PW = 297, PH = 210;           // A4 deitada
const MX = (PW - 2 * CW) / 2, MY = (PH - 2 * CH) / 2;
const GOLD = '#B0802A';             // o dourado do app, um pouco mais fundo para ler bem no papel branco

// Os cartões, na ordem da cerimônia. Sem vencedor (sem votos) ou com empate ainda não decidido, o cartão sai
// marcado, para o admin resolver antes de imprimir.
export function envelopeCards(wins, rows) {
  return CEREMONY_ORDER.map(k => {
    const w = wins?.[k]; const v = w?.winner;
    if (!v) return { k, cat: CATS[k].n, missing: true };
    const it = itemOf(rows, k, v);
    // num empate, o cartão leva todos os vencedores, um embaixo do outro, ligados por "e"
    const ties = w.tie && w.tied?.length > 1 ? w.tied.map(x => { const t = itemOf(rows, k, x); return { title: t.title, subtitle: t.subtitle }; }) : null;
    return { k, cat: CATS[k].n, title: it.title, subtitle: it.subtitle, tie: !!ties, ties };
  });
}
const subHtml = (s, n = 2) => s ? `<div class="sub" data-fit-sub>${s.split(/\n/).filter(Boolean).slice(0, n).map(l => `<span>${esc(l)}</span>`).join('')}</div>` : '';

const card = c => `<div class="card">
  <div class="brand">${WORDMARK}</div>
  <div class="cat" data-fit-cat>${esc(c.cat)}</div>
  <i class="sp"></i>
  <div class="eyebrow">E o ${esc(AWARD.nome)} vai para…</div>
  <i class="sp"></i>
  ${c.ties ? `<div class="mid tie">${c.ties.map((t, i) => `${i ? '<div class="and">e</div>' : ''}<div class="win" data-fit data-fit-max="${c.ties.length > 2 ? 22 : 28}">${esc(t.title)}</div>${subHtml(t.subtitle, 1)}`).join('')}</div>`
  : `<div class="mid">
    <div class="win" data-fit>${c.missing ? '<span class="miss">Sem vencedor ainda</span>' : esc(c.title)}</div>
    ${subHtml(c.subtitle)}
  </div>`}
  <i class="sp"></i>
</div>`;

// marcas de corte nas margens, na direção de cada linha de corte
function marks() {
  const xs = [MX, MX + CW, MX + 2 * CW], ys = [MY, MY + CH, MY + 2 * CH]; const L = 5, G = 1.5; let h = '';
  for (const x of xs) h += `<i class="mk v" style="left:${x}mm;top:${MY - G - L}mm;height:${L}mm"></i><i class="mk v" style="left:${x}mm;top:${PH - MY + G}mm;height:${L}mm"></i>`;
  for (const y of ys) h += `<i class="mk h" style="top:${y}mm;left:${MX - G - L}mm;width:${L}mm"></i><i class="mk h" style="top:${y}mm;left:${PW - MX + G}mm;width:${L}mm"></i>`;
  return h;
}

export function envelopeHtml(cards) {
  const sheets = [];
  for (let i = 0; i < cards.length; i += 4) sheets.push(cards.slice(i, i + 4));
  const sheet = list => `<section class="sheet">${marks()}${list.map((c, j) => `<div class="slot" style="left:${MX + (j % 2) * CW}mm;top:${MY + Math.floor(j / 2) * CH}mm">${card(c)}</div>`).join('')}</section>`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(AWARD.nome)} · cartões dos envelopes</title>
<link rel="stylesheet" href="${new URL('css/fonts.css', location.href).href}">
<style>
@page{size:A4 landscape;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.sheet{position:relative;width:${PW}mm;height:${PH}mm;overflow:hidden;background:#fff;break-after:page;page-break-after:always}
.sheet:last-child{break-after:auto;page-break-after:auto}
.mk{position:absolute;display:block;background:#8C8C8C}
.mk.v{width:.2mm;margin-left:-.1mm}.mk.h{height:.2mm;margin-top:-.1mm}
.slot{position:absolute;width:${CW}mm;height:${CH}mm;outline:.1mm dashed #E3E3E3;outline-offset:-.05mm}
.card{position:absolute;inset:0;padding:8mm 9mm 0;display:flex;flex-direction:column;align-items:center;text-align:center;font-family:'Josefin Sans',sans-serif;color:#1F1A14}
.brand{display:inline-flex;align-items:center;font-family:Montserrat,sans-serif;font-size:19pt;line-height:1;letter-spacing:.2em;color:${GOLD}}
.brand b{font-weight:700}.brand .lt{font-weight:300}.brand .wm{margin-right:-.2em}.brand .award-a{height:.72em;width:auto;vertical-align:baseline;margin-right:.2em}
.cat{margin-top:2.5mm;width:100%;overflow:hidden;padding-top:.15em;font-weight:600;font-size:22pt;line-height:1.25;color:${GOLD};text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;max-width:100%}
.sp{flex:1;display:block} /* três espaços iguais: categoria ↔ frase ↔ vencedor ↔ borda de baixo */
.mid{display:flex;flex-direction:column;align-items:center;gap:2.5mm;width:100%}
.eyebrow{font-weight:400;font-size:15pt;color:#A39C93}
.win{font-weight:600;font-size:44pt;line-height:1.04;max-width:100%;overflow-wrap:break-word}
.sub{font-weight:400;font-size:20pt;line-height:1.2;color:#5C544A;max-width:100%;display:flex;flex-direction:column;align-items:center;gap:.5mm}
.sub>span{display:block;max-width:100%}
.miss{color:#C0392B;font-size:20pt}
.mid.tie{gap:1.2mm}.mid.tie .sub{font-size:13pt}.and{font-weight:400;font-size:13pt;color:#A39C93;margin:.5mm 0}
@media screen{
  html{background:#D9D6D2}
  body{padding:24px 0;display:flex;flex-direction:column;align-items:center;gap:24px;zoom:var(--z,1)}
  .sheet{box-shadow:0 6px 24px rgba(0,0,0,.18)}
}
</style></head><body>${sheets.map(sheet).join('')}</body></html>`;
}

// Ajusta o vencedor (até 2 linhas) e o subtítulo (cada linha numa linha só) para caberem no cartão
export function fitEnvelope(doc) {
  doc.querySelectorAll('[data-fit]').forEach(el => {
    const lh = () => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.04;
    const tie = !!el.dataset.fitMax; let pt = +el.dataset.fitMax || 44; el.style.fontSize = pt + 'pt';
    while (pt > (tie ? 14 : 22) && (el.scrollHeight > lh() * (tie ? 1 : 2) + 1 || el.scrollWidth > el.clientWidth + 1)) { pt -= 1; el.style.fontSize = pt + 'pt'; }
  });
  // a categoria (em maiúsculas) numa linha só: a letra diminui até caber
  doc.querySelectorAll('[data-fit-cat]').forEach(el => {
    let pt = 22; el.style.fontSize = pt + 'pt';
    while (pt > 12 && el.scrollWidth > el.clientWidth + 1) { pt -= .5; el.style.fontSize = pt + 'pt'; }
  });
  // subtítulo: cada linha (o filme, "Composta por…", "Baseado em…") cabe numa linha só; se nem em 12 pt couber, quebra
  doc.querySelectorAll('[data-fit-sub]').forEach(el => {
    const n = el.children.length || 1; const tie = !!el.closest('.tie');
    const tooTall = () => el.scrollHeight > parseFloat(getComputedStyle(el).lineHeight) * n + (n - 1) * 3 + 1;
    let pt = tie ? 13 : 20; el.style.fontSize = pt + 'pt';
    while (pt > (tie ? 9 : 12) && tooTall()) { pt -= 1; el.style.fontSize = pt + 'pt'; }
  });
  // empate: com dois ou três vencedores, o cartão inteiro tem de caber. Enquanto passar da altura, os nomes e os
  // créditos diminuem juntos (na mesma proporção), sem nunca encostar na frase nem na categoria
  doc.querySelectorAll('.mid.tie').forEach(mid => {
    const card = mid.closest('.card'); const els = [...mid.querySelectorAll('.win,.sub,.and')];
    const base = els.map(e => parseFloat(e.style.fontSize) || parseFloat(getComputedStyle(e).fontSize) * .75);
    const over = () => card.scrollHeight > card.clientHeight + 1 || [...card.querySelectorAll('.sp')].some(x => x.offsetHeight < 6);
    for (let f = 1; f > .45 && over(); f -= .04) els.forEach((e, i) => { e.style.fontSize = (base[i] * f).toFixed(1) + 'pt'; });
  });
}
