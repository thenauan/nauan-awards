// ===== Painel e apresentação sem internet =====
// Só a votação precisa do servidor. Para o admin, cada leitura que dá certo guarda uma cópia neste navegador;
// sem conexão, as leituras vêm dessa cópia e as mudanças entram numa fila, enviada sozinha quando a internet volta
// (na ordem em que foram feitas). Fotos, vídeos e áudios enviados sem internet ficam no navegador e sobem antes.
// Envolve o cliente do Supabase: o resto do app usa sb.from / sb.rpc / sb.auth como sempre.

const OFF_MSG = 'Sem internet: isso precisa do servidor. Tente de novo quando a conexão voltar.';
const NO_COPY = 'Sem internet, e este navegador ainda não tem uma cópia dos dados. Abra o painel uma vez com internet.';
const BUCKET = 'cerimonia';
export const MEDIA_CACHE = 'na-media'; // o mesmo nome do sw.js
// chave de cada tabela (para gravar por cima na cópia)
const KEYS = { ceremony_items: ['category', 'value'], finalists: ['category', 'value'], settings: ['id'], phases: ['code'], vote_rules: ['phase', 'category'], group_members: ['group_id', 'email'], phase_lists: ['phase', 'category', 'value'] };
// funções que só leem: a última resposta fica guardada
const KEEP_RPC = new Set(['am_i_admin', 'admin_code', 'list_admins', 'public_settings']);

// ---------- IndexedDB ----------
function open(name, store) {
  return new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function idb(name, store, mode, fn) {
  const db = await open(name, store);
  return new Promise((res, rej) => { const tx = db.transaction(store, mode); const r = fn(tx.objectStore(store)); tx.oncomplete = () => res(r?.result); tx.onerror = () => rej(tx.error); });
}
const kvGet = k => idb('na-offline', 'kv', 'readonly', s => s.get(k)).catch(() => undefined);
const kvSet = (k, v) => idb('na-offline', 'kv', 'readwrite', s => s.put(v, k)).catch(() => {});
export const mediaPut = (name, blob) => idb('na-media', 'f', 'readwrite', s => s.put(blob, name));
const mediaGet = name => idb('na-media', 'f', 'readonly', s => s.get(name)).catch(() => null);

// ---------- estado guardado ----------
const st = { db: {}, queue: [], rpc: {}, uploads: [], failed: [] };
for (const k of ['db', 'queue', 'rpc', 'uploads']) { const v = await kvGet(k); if (v) st[k] = v; }
let saveT = null; const dirty = new Set();
function save(...ks) { ks.forEach(k => dirty.add(k)); clearTimeout(saveT); saveT = setTimeout(flush, 250); }
function flush() { clearTimeout(saveT); for (const k of dirty) kvSet(k, st[k]); dirty.clear(); }
addEventListener('pagehide', flush);

// ---------- conexão ----------
let netDown = !navigator.onLine;
const subs = new Set();
const emit = ev => subs.forEach(f => { try { f(ev); } catch {} });
const down = () => netDown || !navigator.onLine;
function mark(ok) { const was = netDown; netDown = !ok; if (was !== netDown) emit(ok ? 'online' : 'offline'); }
// falha de rede (e não erro do banco): o supabase-js devolve status 0 e uma mensagem de fetch
const isNet = r => !r || r.status === 0 || /Failed to fetch|NetworkError|Load failed|FetchError|network|ERR_INTERNET/i.test(r.error?.message || '');

// ---------- a cópia local ----------
const matcher = f => r => f.every(([k, c, v]) => (k === 'eq' ? String(r[c]) === String(v) : String(r[c]) !== String(v)));
function applyLocal(t, q) {
  const rows = (st.db[t] ||= []); const m = matcher(q.f);
  if (q.op === 'update') rows.filter(m).forEach(r => Object.assign(r, q.val));
  else if (q.op === 'delete') st.db[t] = rows.filter(r => !m(r));
  else if (q.op === 'insert') rows.push(...q.val.map(r => ({ ...r })));
  else if (q.op === 'upsert') for (const row of q.val) { const key = KEYS[t] || ['id']; const cur = rows.find(r => key.every(k => r[k] === row[k])); if (cur) Object.assign(cur, row); else rows.push({ ...row }); }
  save('db');
}
function readLocal(t, q) {
  const rows = st.db[t];
  if (!rows) return { data: null, error: { message: NO_COPY }, status: 0 };
  let out = rows.filter(matcher(q.f)).map(r => structuredClone(r));
  if (q.order) { const c = q.order; out.sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0)); }
  if (q.one) return out.length === 1 ? { data: out[0], error: null, status: 200 } : { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' }, status: 406 };
  return { data: out, error: null, status: 200 };
}
// guarda o que veio do servidor: a tabela inteira (sem filtro) ou as linhas pedidas
function keepRead(t, q, data) {
  if (t === 'backups' && q.f.length) return; // o conteúdo das cópias de segurança é grande demais para guardar
  const list = Array.isArray(data) ? data : data ? [data] : [];
  if (!q.f.length && Array.isArray(data)) st.db[t] = structuredClone(data);
  else { const rows = (st.db[t] ||= []); const key = KEYS[t] || ['id'];
    for (const row of list) { const cur = rows.find(r => key.every(k => r[k] === row[k])); if (cur) Object.assign(cur, structuredClone(row)); else rows.push(structuredClone(row)); } }
  save('db');
}

// ---------- arquivos enviados sem internet ----------
// "idb:<nome>" ainda não subiu: sobe antes de qualquer gravação que o cite, e o endereço novo entra no lugar
const pendingIn = v => { const out = new Set(); JSON.stringify(v ?? null).replace(/"(idb:[^"]+)"/g, (_, r) => (st.uploads.includes(r) && out.add(r), '')); return [...out]; };
function swapRefs(v, map) { if (!map.size) return v; let s = JSON.stringify(v ?? null); for (const [a, b] of map) s = s.split(JSON.stringify(a)).join(JSON.stringify(b)); return JSON.parse(s); }
const done = new Map(); // idb:… → endereço público (desta sessão)
async function upload(real, ref) {
  if (done.has(ref)) return done.get(ref);
  const name = ref.slice(4); const blob = await mediaGet(name);
  if (!blob) { st.uploads = st.uploads.filter(r => r !== ref); save('uploads'); return ref; }
  const { error } = await real.storage.from(BUCKET).upload(name, blob, { contentType: blob.type || undefined, upsert: true, cacheControl: '31536000' });
  if (error) { const e = new Error(error.message); e.net = isNet({ error }); throw e; }
  const url = real.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
  // a cópia continua valendo sem internet: vai para o cache de mídia, no endereço novo
  try { await (await caches.open(MEDIA_CACHE)).put(url, new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream', 'Content-Length': String(blob.size) } })); } catch {}
  done.set(ref, url); st.uploads = st.uploads.filter(r => r !== ref);
  // o endereço novo entra na fila e na cópia local
  const map = new Map([[ref, url]]); st.queue = swapRefs(st.queue, map); st.db = swapRefs(st.db, map);
  save('uploads', 'queue', 'db'); // a cópia no navegador fica (a tela aberta ainda pode estar usando)
  return url;
}
async function resolveRefs(real, v) {
  const refs = pendingIn(v); if (!refs.length) return v;
  const map = new Map(); for (const r of refs) map.set(r, await upload(real, r));
  return swapRefs(v, map);
}

// ---------- consultas ----------
class OQuery {
  constructor(real, t) { this.real = real; this.t = t; this.q = { op: 'select', cols: '*', f: [], order: null, one: false, val: null }; }
  select(cols = '*') { this.q.cols = cols; return this; }
  order(c) { this.q.order = c; return this; }
  eq(c, v) { this.q.f.push(['eq', c, v]); return this; }
  neq(c, v) { this.q.f.push(['neq', c, v]); return this; }
  single() { this.q.one = true; return this; }
  update(v) { this.q.op = 'update'; this.q.val = v; return this; }
  insert(v) { this.q.op = 'insert'; this.q.val = Array.isArray(v) ? v : [v]; return this; }
  upsert(v) { this.q.op = 'upsert'; this.q.val = Array.isArray(v) ? v : [v]; return this; }
  delete() { this.q.op = 'delete'; return this; }
  then(ok, fail) { return this.run().then(ok, fail); }
  async run() {
    const { t, q } = this;
    if (q.op === 'select') {
      // com mudanças ainda na fila, a cópia local é a mais nova
      if (!down() && !st.queue.length) {
        let r; try { r = await build(this.real, t, q); } catch { r = null; }
        if (!isNet(r)) { mark(true); if (!r.error) keepRead(t, q, r.data); return r; }
        mark(false);
      }
      return readLocal(t, q);
    }
    if (!down() && !st.queue.length) {
      let r;
      try { r = await build(this.real, t, { ...q, val: await resolveRefs(this.real, q.val) }); } catch (e) { r = e?.net === false ? { error: { message: e.message } } : null; }
      if (!isNet(r)) { mark(true); if (!r.error) applyLocal(t, { ...q, val: swapRefs(q.val, done) }); return r; }
      mark(false);
    }
    // sem internet: muda a cópia e entra na fila
    applyLocal(t, q); st.queue.push({ t, op: q.op, val: q.val, f: q.f }); save('queue'); emit('queue'); kick();
    return { data: null, error: null, status: 202 };
  }
}
function build(real, t, q) {
  let b = real.from(t);
  b = q.op === 'select' ? b.select(q.cols) : q.op === 'update' ? b.update(q.val) : q.op === 'insert' ? b.insert(q.val) : q.op === 'upsert' ? b.upsert(q.val) : b.delete();
  for (const [k, c, v] of q.f) b = b[k](c, v);
  if (q.order) b = b.order(q.order);
  if (q.one) b = b.single();
  return b;
}

// ---------- funções (RPC) ----------
async function rpc(real, fn, args) {
  if (!down() && !(st.queue.length && fn === 'publish_finalists')) {
    let r; try { r = await real.rpc(fn, args); } catch { r = null; }
    if (!isNet(r)) {
      mark(true);
      if (!r.error && KEEP_RPC.has(fn)) { st.rpc[fn] = r.data; save('rpc'); }
      if (!r.error && fn === 'publish_finalists') { st.db.finalists = args.p_rows.map(x => ({ category: x.category, value: x.value, position: +x.position })); save('db'); }
      return r;
    }
    mark(false);
  }
  if (KEEP_RPC.has(fn) && fn in st.rpc) return { data: st.rpc[fn], error: null };
  if (fn === 'am_i_admin') throw new Error(NO_COPY);
  if (fn === 'auto_backup') return { data: null, error: null }; // fica para quando a internet voltar
  if (fn === 'publish_finalists') {
    st.db.finalists = args.p_rows.map(x => ({ category: x.category, value: x.value, position: +x.position }));
    st.queue.push({ rpc: fn, args }); save('db', 'queue'); emit('queue'); kick();
    return { data: { ok: true, later: true }, error: null };
  }
  return { data: null, error: { message: OFF_MSG } };
}

// ---------- envio da fila ----------
let syncing = null;
export function syncNow(real) {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      if (!navigator.onLine || (!st.queue.length && !st.uploads.length)) return;
      try { await real.auth.getSession(); } catch {} // renova o login antes de enviar
      emit('sending');
      for (const ref of [...st.uploads]) { try { await upload(real, ref); } catch (e) { if (e.net !== false) { mark(false); return; } st.uploads = st.uploads.filter(r => r !== ref); st.failed.push(e.message); } }
      while (st.queue.length) {
        const op = st.queue[0]; let r;
        try { r = op.rpc ? await real.rpc(op.rpc, op.args) : await build(real, op.t, op); } catch { r = null; }
        if (isNet(r)) { mark(false); return; }
        mark(true); st.queue.shift(); save('queue');
        if (r.error) st.failed.push(r.error.message);
      }
      flush(); emit('synced');
    } finally { syncing = null; }
  })();
  return syncing;
}
let kickT = null, realRef = null;
function kick() { clearTimeout(kickT); if (realRef && navigator.onLine) kickT = setTimeout(() => syncNow(realRef), 1500); }

// endereços de fotos, vídeos e áudios guardados num objeto (para baixar tudo antes de ficar sem internet)
export function mediaUrlsIn(v, out = new Set()) {
  JSON.stringify(v ?? null).replace(/"(https?:\/\/[^"]+)"/g, (_, u) => { if (/\/storage\/v1\/object\/public\/|image\.tmdb\.org/.test(u)) out.add(u); return ''; });
  return out;
}
// pede ao service worker para guardar esses arquivos (os que já estão guardados não baixam de novo)
export function warmMedia(urls) {
  const list = [...urls]; if (!list.length || down()) return;
  navigator.serviceWorker?.ready.then(r => r.active?.postMessage({ warm: list })).catch(() => {});
}

// ---------- o cliente envolvido ----------
export function wrapOffline(real) {
  realRef = real;
  addEventListener('online', () => { netDown = false; emit('online'); kick(); });
  addEventListener('offline', () => mark(false));
  // sem internet, tenta de novo de tempos em tempos (o navegador nem sempre avisa quando volta)
  setInterval(() => { if ((st.queue.length || st.uploads.length) && navigator.onLine && !syncing) syncNow(real); }, 30000);
  if (st.queue.length || st.uploads.length) kick();
  const auth = new Proxy(real.auth, {
    get(t, k) {
      if (k === 'getSession') return async () => {
        let r = null; try { r = await t.getSession(); } catch {}
        if (r?.data?.session) return r;
        // sem internet o login não renova: vale o último guardado neste navegador
        if (down()) { try { const raw = JSON.parse(localStorage.getItem('na-auth') || 'null'); const s = raw?.currentSession || raw; if (s?.user) return { data: { session: s }, error: null }; } catch {} }
        return r || { data: { session: null }, error: null };
      };
      // ao sair, a cópia dos dados (votantes, e-mails, votos) é apagada deste navegador, para ninguém que use o
      // computador depois ver nada; só fica se ainda houver mudanças esperando a internet para subir
      if (k === 'signOut') return async (o) => {
        const r = await t.signOut(down() ? { scope: 'local' } : o);
        if (!st.queue.length && !st.uploads.length) { st.db = {}; st.rpc = {}; flush(); await kvSet('db', {}); await kvSet('rpc', {}); try { localStorage.removeItem('na-auth'); } catch {} }
        return r;
      };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  return {
    from: t => new OQuery(real, t),
    rpc: (fn, args) => rpc(real, fn, args),
    auth, storage: real.storage,
    offline: {
      down, pending: () => st.queue.length + st.uploads.length, failed: () => st.failed.splice(0),
      on: f => (subs.add(f), () => subs.delete(f)), sync: () => syncNow(real),
      // arquivo enviado sem internet: fica no navegador até subir
      keepUpload: ref => { if (!st.uploads.includes(ref)) { st.uploads.push(ref); save('uploads'); emit('queue'); kick(); } },
      netError: isNet,
    },
  };
}
