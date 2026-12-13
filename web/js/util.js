import { LOCALE } from './i18n.js';
// Utilidades: normalização, ordem alfabética sem artigos, busca aproximada, escape de HTML.
const ART = ['o','a','os','as','um','uma','the','an','el','la','los','las','le','les','il','lo','gli','der','die','das'];

export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/['’]/g, '').replace(/\s+/g, ' ').trim();

export function sortKey(s) {
  const w = norm(s).split(' ');
  if (w.length > 1 && ART.includes(w[0])) w.shift();
  return w.join(' ');
}
export const bySort = (a, b) => sortKey(a).localeCompare(sortKey(b), 'pt');

function bigrams(s) { const a = []; for (let i = 0; i < s.length - 1; i++) a.push(s.slice(i, i + 2)); return a; }
function dice(a, b) {
  a = norm(a); b = norm(b);
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a), B = bigrams(b), m = {};
  B.forEach(x => { m[x] = (m[x] || 0) + 1; });
  let hit = 0; A.forEach(x => { if (m[x] > 0) { hit++; m[x]--; } });
  return 2 * hit / (A.length + B.length);
}
// 3 = começa igual · 2–2.5 = contém · <2 = parecido (correção de digitação)
export function score(q, label) {
  const nq = norm(q); if (!nq) return 0;
  const nl = norm(label); const at = nl.indexOf(nq);
  if (at === 0 || nl.includes(' ' + nq)) return 3;
  if (at > 0) return 2.5;
  if (nq.split(' ').every(t => nl.includes(t))) return 2;
  let best = dice(q, label);
  label.split(' - ').forEach(p => { best = Math.max(best, dice(q, p)); p.split(' ').forEach(w => { if (w.length > 3) best = Math.max(best, dice(q, w)); }); });
  return best;
}
// keys: textos que também encontram cada item (ex.: o título em inglês e o original do filme)
export function suggest(pool, q, exclude = [], keys = x => [x]) {
  if (!q.trim()) return { list: [], approx: false };
  const ex = exclude.map(norm);
  const list = pool.filter(x => !ex.includes(norm(x)))
    .map(x => { let v = 0, by = x; for (const k of keys(x)) { if (!k) continue; const s = score(q, k); if (s > v) { v = s; by = k; } } return { x, v, by }; }).filter(o => o.v >= 0.42)
    .sort((a, b) => (b.v - a.v) || bySort(a.x, b.x)).slice(0, 5);
  return { list, approx: list.length > 0 && list.every(o => o.v < 2) };
}

export const split = v => { const p = String(v).split(' - '); return { main: p[0], sub: p.length > 1 ? p.slice(1).join(' - ') : '' }; };

const TILES = ['linear-gradient(150deg,#F3C66E,#B9772A)','linear-gradient(150deg,#FFB347,#C2571A)','linear-gradient(150deg,#D9A46A,#7A4520)','linear-gradient(150deg,#F0D29A,#B98A3E)','linear-gradient(150deg,#E8935A,#8C3B17)'];
export function tileFor(s) { let h = 0; const n = norm(s); for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return TILES[h % TILES.length]; }
export function initials(s) { const w = sortKey(s).replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(Boolean); return ((w[0] || '')[0] || '').concat((w[1] || '')[0] || '').toUpperCase(); }

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// data e hora sem os segundos (ex.: 13/03/2027 às 20:00)
export function fmtWhen(d) {
  const dt = new Date(d); const o = { timeZone: 'America/Sao_Paulo' };
  return dt.toLocaleDateString(LOCALE, o) + (LOCALE === 'pt-BR' ? ' às ' : ' at ') + dt.toLocaleTimeString(LOCALE, { ...o, hour: '2-digit', minute: '2-digit' });
}
export function fmtDateTime(d) {
  const dt = new Date(d);
  const o = { timeZone: 'America/Sao_Paulo' };
  return dt.toLocaleDateString(LOCALE, o) + (LOCALE === 'pt-BR' ? ' às ' : ' at ') + dt.toLocaleTimeString(LOCALE, o);
}

// Versão leve: agora mora em lite.js (com a escolha de cada aparelho)
export { applyLite } from './lite.js';
