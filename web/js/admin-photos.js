// ===== Painel do admin · Configurações → Dados → Fotos =====
// Os pôsteres dos filmes e as fotos das pessoas que o site usa em todo lugar (sugestões das indicações, votação,
// bolão, resultados, apresentação e divulgação). Vêm do TMDB (banco de filmes gratuito) e o admin pode trocar
// qualquer uma. Sem foto, o site mostra a foto genérica (o ícone de filme ou de pessoa).
// A lista fica num arquivo JSON no Storage (settings.award.fotos.ref), como os bancos de sugestões.
// A chave do TMDB fica só neste navegador: nunca vai para o banco nem para o site.
import { esc, split, norm } from './util.js';
import { I } from './icons.js';
import { CATS, ORDER, isPair, isPerson } from './award.js';
import { POOLS, META, PHOTOS, applyPhotos } from './data.js';
import { putMedia, delMedia, shrinkImage } from './media.js';
import { toast, openPop } from './ui.js';

let ctx = null; // { A, render, hb, seg, saveAwardPart }
export function initPhotos(c) { ctx = c; }
const KEY = 'na-tmdb-token';
const token = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
const IMG = (p, size) => (p ? `https://image.tmdb.org/t/p/${size}${p}` : '');
const st = { q: '', show: 'faltam', busy: null, limit: 60 }; // busy: { feito, total } enquanto busca
export const photoShow = () => st.show;

// todos os nomes do site: os filmes (das categorias de filme e os das pessoas e canções) e as pessoas
function names() {
  const films = new Set(), people = new Set();
  const cats = Object.keys(CATS).filter(k => Object.values(ORDER).some(o => o.includes(k)));
  for (const k of cats) for (const v of POOLS[k] || []) {
    const p = split(v);
    if (!isPair(k)) { films.add(v); continue; }
    if (p.sub) films.add(p.sub);
    if (isPerson(k) && p.main) people.add(p.main);
  }
  return { films: [...films].sort((a, b) => a.localeCompare(b, 'pt')), people: [...people].sort((a, b) => a.localeCompare(b, 'pt')) };
}
const filmPhoto = t => PHOTOS.filmes[t]?.p || '';
const personPhoto = n => PHOTOS.pessoas[n] || '';

// ---------- TMDB ----------
async function tmdb(path, q) {
  const t = token(); const bearer = t.length > 40; // a chave de leitura (longa) vai no cabeçalho; a curta, no endereço
  const u = new URL('https://api.themoviedb.org/3' + path);
  Object.entries({ ...q, ...(bearer ? {} : { api_key: t }) }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let i = 0; i < 3; i++) {
    const r = await fetch(u, { headers: bearer ? { Authorization: 'Bearer ' + t } : {} });
    if (r.status === 429) { await new Promise(res => setTimeout(res, 1200 * (i + 1))); continue; }
    if (r.status === 401) throw new Error('chave');
    if (!r.ok) return null;
    return r.json();
  }
  return null;
}
// o filme: procura pelo título original (e, sem achar, pelos outros); fica com o de título igual e mais recente
async function tmdbFilm(t) {
  const m = META[t] || {}; const tries = [...new Set([String(m.original || '').split(' / ')[0], m.en, t].filter(Boolean))];
  for (const q of tries) {
    const r = await tmdb('/search/movie', { query: q, language: 'pt-BR', include_adult: 'false' });
    const list = (r?.results || []).filter(x => x.poster_path);
    if (!list.length) continue;
    const same = list.filter(x => [x.title, x.original_title].some(y => norm(y) === norm(q)));
    const best = (same.length ? same : list).sort((a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')))[0];
    return { p: IMG(best.poster_path, 'w342'), ...(best.backdrop_path ? { b: IMG(best.backdrop_path, 'w780') } : {}) };
  }
  return null;
}
async function tmdbPerson(n) {
  const r = await tmdb('/search/person', { query: n, include_adult: 'false' });
  const hit = (r?.results || []).find(x => x.profile_path && norm(x.name) === norm(n)) || (r?.results || []).find(x => x.profile_path);
  return hit ? IMG(hit.profile_path, 'w185') : null;
}

// ---------- Wikipédia (sem chave) ----------
// A imagem principal do artigo (o pôster do filme ou a foto da pessoa). Os arquivos ficam no Wikimedia, que deixa usar
// direto pelo endereço. A Wikipédia limita as consultas (429): por isso pessoas e filmes vão de 50 em 50 pelo título do
// artigo, só os filmes que sobram são buscados um a um (um de cada vez) e, se ela continuar pedindo pausa, a busca para.
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function wikiGet(lang, params) {
  const u = new URL(`https://${lang}.wikipedia.org/w/api.php`);
  Object.entries({ action: 'query', format: 'json', origin: '*', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  // o Api-User-Agent identifica o site (a Wikipédia limita bem mais quem não se identifica)
  for (const wait of [5000, 15000, 30000, 60000, 0]) {
    let r = null; try { r = await fetch(u, { headers: { 'Api-User-Agent': 'NauanAwards/1.0 (https://github.com/thenauan/nauan-awards)' } }); } catch {}
    // o limite às vezes vem como resposta normal com um erro dentro (ratelimited): conta como pedido de pausa
    const j = r && r.status !== 429 ? (r.ok ? await r.json().catch(() => null) : null) : undefined;
    if (j !== undefined && !/ratelimit/i.test(j?.error?.code || '')) return j;
    if (!wait) break; await sleep(wait);
  }
  throw new Error('pausa');
}
// pelo título exato do artigo (seguindo os redirecionamentos), 50 por consulta: Map(título pedido → imagem).
// onStep(n, achadas) recebe cada lote assim que chega, para nada se perder se a Wikipédia pedir pausa no meio
async function wikiTitles(lang, titles, onStep) {
  const out = new Map();
  for (let i = 0; i < titles.length; i += 50) {
    const part = titles.slice(i, i + 50); const j = await wikiGet(lang, { titles: part.join('|'), redirects: '1' });
    const q = j?.query; if (q) {
      const to = new Map(part.map(t => [t, t]));
      for (const step of [q.normalized || [], q.redirects || []]) for (const n of step) for (const [k, v] of to) if (v === n.from) to.set(k, n.to);
      const pages = new Map(Object.values(q.pages || {}).map(p => [p.title, p]));
      for (const [k, v] of to) { const src = pages.get(v)?.thumbnail?.source; if (src) out.set(k, src); }
    }
    onStep?.(part.length, out); if (i + 50 < titles.length) await sleep(500); // devagar, para a Wikipédia não pedir pausa
  }
  return out;
}
// pela busca da Wikipédia (um nome por consulta): o primeiro artigo encontrado
async function wikiSearch(lang, q) {
  const j = await wikiGet(lang, { generator: 'search', gsrsearch: q, gsrlimit: '1', gsrnamespace: '0' });
  return Object.values(j?.query?.pages || {})[0]?.thumbnail?.source || null;
}
const filmTitle = t => { const m = META[t] || {}; return m.en || String(m.original || '').split(' / ')[0] || t; };
const filmTries = t => { const y = +ctx.A.data.settings.edition || new Date().getFullYear() + 1; const e = filmTitle(t); return [`${e} (${y - 1} film)`, `${e} (${y} film)`, `${e} (film)`]; };
async function wikiFilm(t) { const u = (await wikiSearch('en', `${filmTitle(t)} film`)) || (await wikiSearch('pt', `${t} filme`)); return u ? { p: u } : null; }
const wikiPerson = async n => (await wikiTitles('en', [n])).get(n) || (await wikiTitles('pt', [n])).get(n) || (await wikiSearch('en', n));
// um nome só (Buscar de novo): primeiro o TMDB (se houver a chave neste navegador), depois a Wikipédia
const findFilm = async t => (token() ? await tmdbFilm(t) : null) || wikiFilm(t);
const findPerson = async n => (token() ? await tmdbPerson(n) : null) || wikiPerson(n);

// ---------- gravar ----------
// a lista nova vai para o Storage; a antiga é apagada depois que a nova está salva
async function save(map) {
  const { A, saveAwardPart } = ctx;
  const old = A.data.settings.award?.fotos?.ref;
  const data = { em: new Date().toISOString().slice(0, 10), filmes: map.filmes, pessoas: map.pessoas, manual: map.manual || {} };
  const ref = await putMedia(new Blob([JSON.stringify(data)], { type: 'application/json' }), 'json');
  await saveAwardPart({ fotos: { ref, em: data.em, filmes: Object.keys(data.filmes).length, pessoas: Object.keys(data.pessoas).length } });
  applyPhotos(data); PHOTOS.manual = data.manual;
  if (old && old !== ref) delMedia(old);
}
const current = () => ({ filmes: { ...PHOTOS.filmes }, pessoas: { ...PHOTOS.pessoas }, manual: { ...(PHOTOS.manual || {}) } });

// busca as que faltam (as trocadas à mão nunca são trocadas), mostrando o andamento:
// 1) com a chave, o TMDB, de 6 em 6; 2) a Wikipédia pelo título do artigo, em lotes; 3) os filmes que sobraram, pela busca
async function fetchMissing() {
  const { films, people } = names(); const map = current();
  let fs = films.filter(t => !map.filmes[t]?.p && !map.manual['f:' + t]), ps = people.filter(n => !map.pessoas[n] && !map.manual['p:' + n]);
  if (!fs.length && !ps.length) return toast('Todos os filmes e pessoas já têm foto.');
  st.busy = { feito: 0, total: fs.length + ps.length, achou: 0, etapa: '' }; ctx.render();
  const show = () => { const p = document.getElementById('ph-prog'); if (p) p.textContent = progText(); };
  const gotF = (t, f) => { if (f && !map.filmes[t]?.p) { map.filmes[t] = f; st.busy.achou++; } };
  const gotP = (n, u) => { if (u && !map.pessoas[n]) { map.pessoas[n] = u; st.busy.achou++; } };
  const run = async (list, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const x = list[i++]; await fn(x); show(); } })); };
  let bad = false;
  if (token()) {
    st.busy.etapa = 'no TMDB'; st.busy.feito = 0; show();
    await run([...fs.map(t => ['f', t]), ...ps.map(n => ['p', n])], 6, async ([k, x]) => {
      if (bad) return; try { if (k === 'f') gotF(x, await tmdbFilm(x)); else gotP(x, await tmdbPerson(x)); } catch (e) { if (e.message === 'chave') bad = true; } st.busy.feito++; });
    fs = fs.filter(t => !map.filmes[t]?.p); ps = ps.filter(n => !map.pessoas[n]);
  }
  let pausa = false;
  try {
    st.busy.etapa = 'na Wikipédia'; st.busy.feito = 0; st.busy.total = fs.length + ps.length; show();
    const step = n => { st.busy.feito += n / 3; show(); }; // cada nome passa por até três tentativas em lote
    for (const lang of ['en', 'pt']) await wikiTitles(lang, ps.filter(n => !map.pessoas[n]), (n, got) => { got.forEach((u, x) => gotP(x, u)); step(n * 1.5); });
    const tries = fs.flatMap(t => filmTries(t).map(x => [t, x]));
    await wikiTitles('en', tries.map(x => x[1]), (n, got) => { for (const [t, x] of tries) if (got.has(x)) gotF(t, { p: got.get(x) }); step(n); });
    // os filmes que sobraram: pela busca, um de cada vez
    const restF = fs.filter(t => !map.filmes[t]?.p);
    st.busy.etapa = 'na Wikipédia (filmes um a um)'; st.busy.feito = 0; st.busy.total = restF.length; show();
    await run(restF, 1, async t => { gotF(t, await wikiFilm(t)); st.busy.feito++; await sleep(400); });
  } catch (e) { if (e.message !== 'pausa') throw e; pausa = true; }
  const achou = st.busy.achou; st.busy = null;
  if (bad) { try { localStorage.removeItem(KEY); } catch {} toast('O TMDB não aceitou a chave: as fotos vieram só da Wikipédia. Confira a chave.'); }
  try {
    await save(map);
    if (pausa) toast(`A Wikipédia pediu uma pausa. ${achou ? `${achou} fotos salvas; ` : ''}tente de novo daqui a alguns minutos para buscar o resto.`);
    else if (!bad) toast(achou ? `${achou} fotos novas salvas.` : 'Não achei fotos para os que faltam.');
  } catch (e) { toast(e.message || 'Não deu para salvar.'); }
  ctx.render();
}
const progText = () => (st.busy ? `Buscando fotos ${st.busy.etapa}… ${Math.min(st.busy.total, Math.round(st.busy.feito))} de ${st.busy.total} (${st.busy.achou} encontradas até agora)` : '');

// a chave do TMDB (opcional): com ela, os pôsteres vêm primeiro do TMDB, que tem mais filmes e fotos melhores
function askKey(anchor) {
  openPop({ anchor, title: 'Chave do TMDB',
    text: 'Opcional. Sem ela, as fotos vêm da Wikipédia. Com ela, vêm primeiro do TMDB, um banco de filmes gratuito com mais pôsteres. Crie uma conta em themoviedb.org e, em Configurações → API, copie a "Chave de leitura da API". Ela fica só neste navegador.',
    input: { placeholder: 'Cole a chave aqui', value: token() },
    actions: [{ label: 'Salvar', icon: I.check, cls: 'accent', run: v => { const t = String(v || '').trim(); try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch {} ctx.render(); if (t) fetchMissing(); } },
      { label: 'Abrir o TMDB', icon: I.link || I.next, run: () => window.open('https://www.themoviedb.org/settings/api', '_blank', 'noopener') }] });
}

// ---------- a tela ----------
const row = (kind, x, u) => `<button class="ph-item" data-a="phitem" data-kind="${kind}" data-v="${esc(x)}">
  <span class="nthumb gen ${kind === 'p' ? 'per' : ''}" aria-hidden="true">${kind === 'p' ? I.user : I.film}${u ? `<i class="pimg" style="background-image:url('${esc(u)}')"></i>` : ''}</span>
  <span class="ph-t"><b>${esc(x)}</b><small>${kind === 'p' ? 'Pessoa' : 'Filme'}${u ? (PHOTOS.manual?.[kind + ':' + x] ? ' · trocada' : '') : ' · sem foto'}</small></span></button>`;
export function tabFotos() {
  const { A, hb } = ctx; const { films, people } = names();
  const fOk = films.filter(filmPhoto).length, pOk = people.filter(personPhoto).length;
  A.hdrx = hb('phkey', token() ? 'Chave do TMDB' : 'Usar também o TMDB', I.key, st.busy ? 'off' : '') + hb('phfetch', st.busy ? 'Buscando…' : 'Buscar as que faltam', I.download, `accent ${st.busy || A.source ? 'off' : ''}`);
  const q = norm(st.q);
  const all = [...films.map(t => ['f', t, filmPhoto(t)]), ...people.map(n => ['p', n, personPhoto(n)])]
    .filter(([, x, u]) => (st.show === 'todas' || !u) && (!q || norm(x).includes(q)));
  const shown = all.slice(0, st.limit);
  return `<div class="panel"><div class="panel-h"><h3>Fotos dos filmes e das pessoas</h3></div>
    <p class="p">Aparecem em todo o site: pequenas nas sugestões das indicações e grandes na votação, no bolão, nos resultados, na apresentação e na divulgação. Sem foto, aparece a foto genérica.</p>
    <p class="hint" id="ph-prog">${st.busy ? progText() : `${fOk} de ${films.length} filmes e ${pOk} de ${people.length} pessoas com foto.${token() ? ' Vêm do TMDB e, sem achar lá, da Wikipédia.' : ' Vêm da Wikipédia; com a chave do TMDB (opcional), vêm primeiro de lá.'}`}</p>
    <div class="ph-tools"><input class="f" data-phq data-cnt="off" placeholder="Procurar um filme ou uma pessoa" value="${esc(st.q)}" aria-label="Procurar um filme ou uma pessoa">
      ${ctx.seg('phshow', st.show, [['faltam', 'Sem foto'], ['todas', 'Todas']])}</div>
    ${shown.length ? `<div class="ph-grid">${shown.map(([k, x, u]) => row(k, x, u)).join('')}</div>` : `<p class="hint">${st.show === 'faltam' && !q ? 'Todos têm foto.' : 'Nada encontrado.'}</p>`}
    ${all.length > shown.length ? `<div class="row"><button class="btn" data-a="phmore">${I.down || I.plus}<span class="bl">Mostrar mais (${all.length - shown.length})</span></button></div>` : ''}
    <p class="hint">Toque num filme ou numa pessoa para enviar outra foto, buscar de novo ou voltar para a foto genérica. A foto trocada à mão não é substituída nas próximas buscas.</p></div>`;
}

// enviar uma foto do computador ou do celular
function pickFile(kind, x) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
  f.onchange = async () => {
    const file = f.files?.[0]; if (!file) return;
    try {
      const blob = await shrinkImage(file, 900, 0.9); const ref = await putMedia(blob, 'jpg'); const map = current();
      if (kind === 'f') map.filmes[x] = { ...(map.filmes[x] || {}), p: ref }; else map.pessoas[x] = ref;
      map.manual[kind + ':' + x] = 1; await save(map); toast('Foto trocada.');
    } catch (e) { toast(e.message || 'Não deu para enviar.'); }
    ctx.render();
  };
  f.click();
}
export async function photosClick(a, b) {
  if (a === 'phfetch') { if (!st.busy && !ctx.A.source) fetchMissing(); return true; }
  if (a === 'phkey') { if (!st.busy) askKey(b); return true; }
  if (a === 'phshow') { st.show = b.dataset.v; st.limit = 60; ctx.render(); return true; }
  if (a === 'phmore') { st.limit += 120; ctx.render(); return true; }
  if (a === 'phitem') {
    const kind = b.dataset.kind, x = b.dataset.v; const map = current(); const has = kind === 'f' ? !!map.filmes[x]?.p : !!map.pessoas[x];
    openPop({ anchor: b, title: x, actions: [
      { label: 'Enviar foto', icon: I.upload, cls: 'accent', run: () => pickFile(kind, x) },
      { label: 'Buscar de novo', icon: I.refresh, run: async () => {
        try {
          const r = kind === 'f' ? await findFilm(x) : await findPerson(x);
          if (!r) return toast('Não achei foto para este nome.');
          if (kind === 'f') map.filmes[x] = r; else map.pessoas[x] = r; delete map.manual[kind + ':' + x];
          await save(map); toast('Foto atualizada.'); ctx.render();
        } catch (e) { toast(e.message === 'chave' ? 'O TMDB não aceitou a chave.' : e.message === 'pausa' ? 'A Wikipédia pediu uma pausa. Tente daqui a alguns minutos.' : e.message || 'Erro.'); }
      } },
      ...(has ? [{ label: 'Usar a foto genérica', icon: I.x, run: async () => {
        if (kind === 'f') delete map.filmes[x]; else delete map.pessoas[x]; map.manual[kind + ':' + x] = 1;
        try { await save(map); toast('Agora aparece a foto genérica.'); } catch (e) { toast(e.message); } ctx.render();
      } }] : [])] });
    return true;
  }
  return false;
}
// a busca da lista: filtra sem desenhar a tela toda a cada letra (o campo não perde o foco)
let qT = 0;
export function photosInput(t) {
  if (!t.matches('[data-phq]')) return false;
  st.q = t.value; clearTimeout(qT);
  qT = setTimeout(() => { const pos = t.selectionStart; ctx.render(); const n = document.querySelector('[data-phq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250);
  return true;
}
