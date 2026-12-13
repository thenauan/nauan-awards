// ===== Idioma (português ou inglês) =====
// O app é escrito em português. Em inglês, um tradutor troca na tela cada texto da interface pelo do dicionário
// (en.js), inclusive os que aparecem depois (pop-ups, avisos, telas novas): textos, legendas (aria-label, data-tip),
// dicas dos campos e o título da aba. O que as pessoas escrevem (nomes, títulos de filmes, campos) não muda.
// Textos que não vão para a tela como HTML (imagens geradas, narração) usam t() direto.
// Fica salvo por aparelho; sem escolha, segue o idioma do navegador (português no Brasil e em Portugal).
const KEY = 'na-lang';
export const LANGS = [['pt', 'Português'], ['en', 'English']];
const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
export const LANG = saved === 'pt' || saved === 'en' ? saved : (/^pt\b/i.test(navigator.language || 'pt') ? 'pt' : 'en');
// o formato de datas, horas e números acompanha o idioma
export const LOCALE = LANG === 'en' ? 'en-US' : 'pt-BR';
document.documentElement.lang = LANG === 'en' ? 'en' : 'pt-BR';

export function setLang(l) {
  if (l === LANG) return;
  try { localStorage.setItem(KEY, l); } catch { /* sem armazenamento */ }
  location.reload(); // troca tudo de uma vez (inclusive o que já foi desenhado)
}

let DICT = null, PATS = [];
const norm = s => s.replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function load(d) {
  DICT = new Map(Object.entries(d).map(([k, v]) => [norm(k), v]));
  // textos com partes que mudam ("{0} votos"): viram um molde
  // Moldes com pouca palavra fixa ("{0} de {1}", "{0} e {1}") pegariam qualquer título com "de": neles, as partes que
  // mudam só podem ser números (ou datas e horas).
  const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'as', 'os', 'com', 'no', 'na', 'ao', 'por', 'para', 'ou', 'x']);
  PATS = [...DICT].filter(([k]) => /\{\d\}/.test(k)).map(([k, v]) => {
    const words = k.replace(/\{\d\}/g, ' ').match(/[A-Za-zÀ-ú]+/g) || [];
    const weak = words.every(w => STOP.has(w.toLowerCase()));
    // poucas palavras fixas ("Escolha {0}", "{0} votos"): a parte que muda não pode ser uma frase inteira
    const names = / por \{0\}\.?$|^por \{0\}/.test(k); // créditos: nomes podem ter ponto (Warner Bros., Brian K.)
    const slot = weak ? '(\\d[\\d.,:/%hmin ]*)' : names ? '(.+?)' : words.length <= 2 ? '([^.!?;]{1,80}?)' : '(.+?)';
    const order = []; const re = new RegExp('^' + k.split(/(\{\d\})/).map(p => { const m = p.match(/^\{(\d)\}$/); if (m) { order.push(+m[1]); return slot; } return esc(p); }).join('') + '$');
    // créditos ("Dirigido por {0}"): os nomes ligados por "e" passam a "and"
    return { re, order, v, lit: k.replace(/\{\d\}/g, '').length, names };
  }).sort((a, b) => b.lit - a.lit); // os mais específicos primeiro
}

// traduz um texto; devolve o mesmo quando não conhece
export function t(s) {
  if (LANG === 'pt' || !DICT || s == null) return s;
  const raw = String(s); const k = norm(raw); if (!k) return raw;
  const hit = DICT.get(k);
  if (hit != null) return keepSpace(raw, hit);
  for (const p of PATS) { const m = k.match(p.re); if (m) { const vals = m.slice(1);
    return keepSpace(raw, p.v.replace(/\{(\d)\}/g, (_, i) => { const x = vals[p.order.indexOf(+i)] ?? ''; return p.names ? x.replace(/ e (?=[^ ]+( [^ ]+)*$)/g, ' and ') : t(x); })); } }
  // juntados com separadores ("Indicações · 12 votos"): traduz cada parte
  for (const sep of [' · ', ' — ', ' – ', ' | ']) if (k.includes(sep)) { const parts = k.split(sep); const tr = parts.map(x => t(x)); if (tr.some((x, i) => x !== parts[i])) return keepSpace(raw, tr.join(sep)); }
  const c = k.match(/^(.+?)([:.!?…]+)$/); if (c && DICT.has(c[1])) return keepSpace(raw, DICT.get(c[1]) + c[2]);
  // várias frases juntas ("Escolha seu favorito. Em X, ordene todos."): traduz frase por frase
  const sent = k.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/); if (sent.length > 1) { const tr = sent.map(x => t(x)); if (tr.some((x, i) => x !== sent[i])) return keepSpace(raw, tr.join(' ')); }
  return raw;
}
const keepSpace = (raw, out) => (raw.match(/^\s*/)[0]) + out + (raw.match(/\s*$/)[0]);

// ---- na tela ----
const ATTRS = ['aria-label', 'data-tip', 'placeholder', 'title', 'alt'];
const SKIP = 'script,style,textarea,input,select option[data-raw],[contenteditable],[translate=no],.notranslate,svg,canvas';
const done = new WeakMap(); // nó → o texto já traduzido (para não traduzir de novo o que já é inglês)
function textNode(n) {
  const v = n.nodeValue; if (!v || !/[A-Za-zÀ-ú]/.test(v) || done.get(n) === v) return;
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  const out = t(v); if (out !== v) n.nodeValue = out; done.set(n, n.nodeValue);
}
function element(e) {
  if (e.closest?.(SKIP) && !e.matches('input,textarea')) return;
  for (const a of ATTRS) { const v = e.getAttribute?.(a); if (v && /[A-Za-zÀ-ú]/.test(v)) { const out = t(v); if (out !== v) e.setAttribute(a, out); } }
}
function walk(root) {
  if (root.nodeType === 3) return textNode(root);
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) element(root);
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = it.nextNode(); n; n = it.nextNode()) n.nodeType === 3 ? textNode(n) : element(n);
}
let busy = false;
function start() {
  walk(document.body); document.title = t(document.title);
  new MutationObserver(list => {
    if (busy) return; busy = true;
    try { for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') textNode(m.target);
      else if (m.type === 'attributes') element(m.target);
    } } finally { busy = false; }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  new MutationObserver(() => { const n = t(document.title); if (n !== document.title) document.title = n; }).observe(document.querySelector('title') || document.head, { childList: true, characterData: true, subtree: true });
}

// em inglês: carrega o dicionário antes de as telas aparecerem (as páginas esperam por isto)
export const ready = LANG === 'en'
  ? import('./en.js').then(m => { load(m.EN); if (document.body) start(); else addEventListener('DOMContentLoaded', start, { once: true }); }).catch(() => {})
  : Promise.resolve();

// para conferir o que falta traduzir (no modo de teste): textos em português ainda na tela
export function missing() {
  const out = new Set(); const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = it.nextNode(); n; n = it.nextNode()) { const v = norm(n.nodeValue || ''); if (v.length > 2 && /[a-zà-ú]{3}/i.test(v) && !n.parentElement?.closest(SKIP)) out.add(v); }
  return [...out];
}
