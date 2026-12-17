// ===== Modo demonstração =====
// Imita o Supabase (funções RPC, tabelas e login) com dados guardados no localStorage deste navegador.
// Só funciona depois de ligado (digitando "demo" no e-mail e a senha do admin). Nada aqui vai para o servidor.
// A cena escolhida (indicações, votação ou bolão) define qual fase está aberta agora.
import { POOLS, ORDER, poolOf, demoPool } from './data.js';
import { maxIn, isRank, finCount, isExtra } from './award.js';
import { norm } from './util.js';
import { canVote } from './rules.js';

const DB_KEY = 'na-demo-db';
const SEED_V = 2;
const SESSION_KEY = 'na-demo-session';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const nowIso = () => new Date().toISOString();
const day = 864e5;

// ---------- dados iniciais ----------
function seed() {
  const t = Date.now();
  const db = {
    settings: [{
      id: 1, edition: 2027, notices: 'Participe de quantas categorias quiser: só Melhor Filme é obrigatória.',
      ceremony_info: '', party_place: 'Casa do Nauan (exemplo)', party_address: 'Rua das Estrelas, 27 (exemplo)', party_at: '2027-03-13T20:00:00-03:00', theme: null, invite_text: 'Te espero no Nauan Awards',
      ind_start: new Date(t - day).toISOString(), ind_end: new Date(t + 7 * day).toISOString(),
      win_start: new Date(t + 8 * day).toISOString(), win_end: new Date(t + 15 * day).toISOString(),
      bolao_start: new Date(t + 16 * day).toISOString(), bolao_end: new Date(t + 20 * day).toISOString(),
      paused: false, updated_at: nowIso(),
    }],
    voters: [], registrations: [], votes: [], vote_history: [], finalists: [], merges: [],
  };
  // votantes de exemplo, para a apuração e a cerimônia terem o que mostrar
  const names = ['Ana Souza', 'Bruno Lima', 'Carla Dias', 'Diego Melo', 'Elisa Rocha', 'Fábio Nunes', 'Gabi Torres', 'Heitor Alves'];
  const rot = (arr, n) => arr.map((_, i) => arr[(i + n) % arr.length]);
  names.forEach((full_name, n) => {
    const v = { id: uid(), email: norm(full_name).replace(' ', '.') + '@exemplo.com', created_at: nowIso() };
    db.voters.push(v);
    for (const phase of ['ind', 'win', 'bolao']) {
      db.registrations.push({ id: uid(), voter_id: v.id, phase, full_name, pin: String(10000 + n * 1111), created_at: new Date(Date.now() - (n * 7 % 5) * 864e5 / 2 - n * 36e5).toISOString(), last_access: null, access_count: 1, failed: 0, locked_until: null, pin_resets: 0, reset_until: null, status: 'valid', merged_into: null });
      for (const k of ORDER[phase]) {
        const pool = demoPool(k); if (!pool?.length) continue;
        let values;
        if (phase === 'ind') values = rot(pool, n % 3).slice(0, Math.min(maxIn(k, 'ind'), 6));
        else if (isRank(k) && phase === 'win') values = rot(pool, n % 4).slice(0, 5);
        else values = [pool[(n * (k.length % 3 + 1)) % Math.min(5, pool.length)]];
        values.forEach((value, i) => db.votes.push({ id: uid(), voter_id: v.id, phase, category: k, position: i + 1, value, status: 'valid', reason: null, created_at: nowIso(), updated_at: new Date(Date.now() - n * 6e4).toISOString() }));
      }
    }
  });
  // finalistas publicados, para a votação e o bolão terem o que mostrar
  for (const k of ORDER.win) demoPool(k).slice(0, finCount(k)).forEach((value, i) => db.finalists.push({ category: k, value, position: i + 1 }));
  return db;
}

// Datas das fases conforme a cena escolhida: a fase da cena fica aberta agora; as anteriores, encerradas
function applyScene(db) {
  let scene = 'ind'; try { scene = localStorage.getItem('na-demo-scene') || 'ind'; } catch {}
  if (!['ind', 'win', 'bolao'].includes(scene) || db.scene === scene) return;
  const t = Date.now(); const at = d => new Date(t + d * day).toISOString();
  const plan = { ind: [[-1, 7], [8, 15], [16, 20]], win: [[-16, -9], [-1, 7], [8, 12]], bolao: [[-24, -17], [-12, -5], [-1, 4]] }[scene];
  ['ind', 'win', 'bolao'].forEach((p, i) => { db.settings[0][p + '_start'] = at(plan[i][0]); db.settings[0][p + '_end'] = at(plan[i][1]); });
  db.settings[0].paused = false; db.scene = scene;
}
function load() {
  let db = null;
  try { const raw = localStorage.getItem(DB_KEY); if (raw) db = JSON.parse(raw); } catch {}
  // dados de exemplo de uma versão antiga (escolhidos em ordem alfabética): refeitos na ordem da planilha do banco
  if (db && db.seedV !== SEED_V) db = null;
  if (!db) { db = seed(); db.seedV = SEED_V; save(db); }
  if (!db.ceremony_items) db.ceremony_items = [];
  if (!db.backups) db.backups = [];
  // fases novas, bancadas e quem vota (11_fases_bancadas.sql); a bancada de exemplo tem três votantes da demonstração
  if (!db.voter_groups) {
    Object.assign(db, { phases: [], phase_lists: [], voter_groups: [], group_members: [], vote_rules: [], invites: [] });
    const g = { id: uid(), name: 'Júri (exemplo)', color: null, created_at: nowIso() };
    db.voter_groups.push(g);
    db.voters.slice(0, 3).forEach(v => db.group_members.push({ group_id: g.id, email: v.email }));
    save(db);
  }
  if (db.settings?.[0]?.edition === 2026) { db.settings[0].edition = 2027; save(db); } // a premiação é a de 2027
  const before = db.scene; applyScene(db); if (before !== db.scene || !before) save(db);
  return db;
}
// o navegador guarda até uns 5 MB: as cópias de segurança mais antigas saem para caber; se nem assim couber,
// a gravação avisa (antes falhava calada, e o que se mudava no painel não chegava à apresentação)
const KEEP_BACKUPS = 6;
function save(db) {
  if (db.backups?.length > KEEP_BACKUPS) db.backups = db.backups.slice(-KEEP_BACKUPS);
  for (;;) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); return true; }
    catch { if (!db.backups?.length) return false; db.backups.shift(); }
  }
}
const FULL = 'Sem espaço no navegador para guardar a demonstração. Saia da demonstração e entre de novo.';
const session = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };

// ---------- regras (as mesmas do 01_schema.sql) ----------
const err = message => ({ data: null, error: { message } });
function phaseOpen(db, p) {
  const s = db.settings[0]; const t = Date.now(); const f = (db.phases || []).find(x => x.code === p);
  if (!f && !['ind', 'win', 'bolao'].includes(p)) return false;
  const a = Date.parse(f ? f.start_at : s[p + '_start']); const b = Date.parse(f ? f.end_at : s[p + '_end']);
  return !s.paused && !isNaN(a) && !isNaN(b) && t >= a && t <= b;
}
function catLimit(p, c) {
  return ORDER[p]?.includes(c) ? maxIn(c, p) : 0; // as regras da premiação configurada (como cat_limit no banco)
}
const findReg = (db, phase, email) => {
  const v = db.voters.find(x => x.email === String(email).trim().toLowerCase());
  return v ? db.registrations.find(g => g.voter_id === v.id && g.phase === phase) : null;
};
// quem vota (a mesma regra do banco) e as categorias da fase em que a pessoa pode votar
const elig = db => ({ rules: db.vote_rules || [], members: db.group_members || [] });
const myCats = (db, phase, email) => (ORDER[phase] || []).filter(k => catLimit(phase, k) && canVote(elig(db), phase, k, email));
const codeKey = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map((x, i) => (i === 4 ? '-' : '') + A[x % 32]).join(''); };
// PIN aceito: 5 dígitos, sem ser todos iguais nem sequência (igual ao banco)
const SEQ = ['01234', '12345', '23456', '34567', '45678', '56789', '98765', '87654', '76543', '65432', '54321', '43210'];
export const pinOk = p => /^\d{5}$/.test(p || '') && !/^(\d)\1{4}$/.test(p) && !SEQ.includes(p);
// código por e-mail na demonstração: o código é sempre 000000 e fica marcado só neste navegador
const OTP_KEY = 'na-demo-otp';
function verify(db, phase, email, pin) {
  const r = findReg(db, phase, email);
  if (!r) return { e: 'nao_cadastrado' };
  if (r.locked_until && Date.parse(r.locked_until) > Date.now()) return { e: 'bloqueado' };
  if (r.pin !== pin) {
    r.failed += 1; r.locked_until = r.failed >= 5 ? new Date(Date.now() + 10 * 6e4).toISOString() : null;
    save(db); return { e: 'pin_incorreto' };
  }
  r.failed = 0; r.locked_until = null; r.last_access = nowIso(); r.access_count += 1;
  return { id: r.voter_id };
}

const RPC = {
  public_settings(db) { const s = db.settings[0]; return { data: { ...s, now: nowIso(), phases: [...(db.phases || [])].sort((a, b) => a.position - b.position) } }; },
  check_email(db, { p_phase, p_email }) {
    const r = findReg(db, p_phase, p_email);
    if (!r) return { data: { registered: false, invite: (db.invites || []).some(i => i.email === String(p_email).trim().toLowerCase()) } };
    const w = r.full_name.split(' ');
    return { data: { registered: true, name: w[0] + ' ' + w[w.length - 1][0].toUpperCase() + '.', reset: !!(r.reset_until && Date.parse(r.reset_until) > Date.now()) } };
  },
  register_voter(db, { p_phase, p_email, p_name, p_pin, p_code = null }) {
    if (!phaseOpen(db, p_phase)) return err('fase_fechada');
    const nm = String(p_name).trim().replace(/\s+/g, ' '); const em = String(p_email).trim().toLowerCase();
    if (!nm.includes(' ') || nm.length > 120) return err('nome_invalido');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return err('email_invalido');
    if (!pinOk(p_pin)) return err('pin_fraco');
    const inv = (db.invites || []).find(i => i.email === em);
    if (inv && codeKey(p_code) !== codeKey(inv.code)) return err('convite_invalido');
    if (!myCats(db, p_phase, em).length) return err('sem_categorias');
    let v = db.voters.find(x => x.email === em);
    if (!v) { v = { id: uid(), email: em, created_at: nowIso() }; db.voters.push(v); }
    if (db.registrations.some(g => g.voter_id === v.id && g.phase === p_phase)) return err('ja_cadastrado');
    db.registrations.push({ id: uid(), voter_id: v.id, phase: p_phase, full_name: nm, pin: p_pin, created_at: nowIso(), last_access: nowIso(), access_count: 1, failed: 0, locked_until: null, pin_resets: 0, reset_until: null, status: 'valid', merged_into: null, via_invite: !!inv });
    save(db); return { data: { ok: true } };
  },
  // PIN novo: com o e-mail confirmado pelo código ou com a liberação do admin (24 h)
  set_new_pin(db, { p_phase, p_email, p_pin }) {
    const r = findReg(db, p_phase, p_email); const em = String(p_email).trim().toLowerCase();
    if (!r) return { data: { error: 'nao_cadastrado' } };
    let otp = ''; try { otp = localStorage.getItem(OTP_KEY) || ''; } catch {}
    const via = otp === em ? 'email' : (r.reset_until && Date.parse(r.reset_until) > Date.now() ? 'admin' : '');
    if (!via) return { data: { error: 'sem_liberacao' } };
    if (!pinOk(p_pin)) return { data: { error: 'pin_fraco' } };
    Object.assign(r, { pin: p_pin, reset_until: null, failed: 0, locked_until: null, pin_resets: (r.pin_resets || 0) + 1 });
    db.vote_history.push({ id: db.vote_history.length + 1, voter_id: r.voter_id, phase: p_phase, category: null, old_value: null, new_value: { evento: 'pin_novo', via }, actor: 'votante', at: nowIso() });
    save(db); return { data: { ok: true } };
  },
  allow_new_pin(db, { p_reg }) {
    if (!session()) return err('sem_permissao');
    const r = db.registrations.find(g => g.id === p_reg); if (!r) return err('nao_cadastrado');
    r.reset_until = new Date(Date.now() + 864e5).toISOString();
    db.vote_history.push({ id: db.vote_history.length + 1, voter_id: r.voter_id, phase: r.phase, category: null, old_value: null, new_value: { evento: 'pin_liberado' }, actor: 'admin', at: nowIso() });
    save(db); return { data: { ok: true, until: r.reset_until } };
  },
  get_ballot(db, { p_phase, p_email, p_pin }) {
    const v = verify(db, p_phase, p_email, p_pin); if (v.e) return err(v.e);
    save(db);
    const out = {};
    db.votes.filter(x => x.voter_id === v.id && x.phase === p_phase && x.status === 'valid').sort((a, b) => a.position - b.position)
      .forEach(x => (out[x.category] ||= []).push(x.value));
    // o nome e o sobrenome de quem entrou (vão no rodapé das imagens de compartilhar)
    const g = db.registrations.find(r => r.voter_id === v.id && r.phase === p_phase); const w = String(g?.full_name || '').trim().split(/\s+/);
    if (w[0]) out['#nome'] = w.length > 1 ? `${w[0]} ${w[w.length - 1]}` : w[0];
    out['#cats'] = myCats(db, p_phase, db.voters.find(x => x.id === v.id)?.email);
    return { data: out };
  },
  save_category(db, { p_phase, p_email, p_pin, p_category, p_values }) {
    if (!phaseOpen(db, p_phase)) return err('fase_fechada');
    const v = verify(db, p_phase, p_email, p_pin); if (v.e) return err(v.e);
    const lim = catLimit(p_phase, p_category); if (!lim) return err('categoria_invalida');
    if (!canVote(elig(db), p_phase, p_category, db.voters.find(x => x.id === v.id)?.email)) return err('sem_permissao_categoria');
    const vals = p_values || [];
    if (vals.length > lim) return err('itens_demais');
    if (new Set(vals.map(norm)).size !== vals.length) return err('repetido');
    if (isExtra(p_phase) && vals.some(x => !(db.phase_lists || []).some(l => l.phase === p_phase && l.category === p_category && norm(l.value) === norm(x)))) return err('fora_da_lista');
    const mine = x => x.voter_id === v.id && x.phase === p_phase && x.category === p_category;
    const old = db.votes.filter(mine).sort((a, b) => a.position - b.position).map(x => x.value);
    db.votes = db.votes.filter(x => !mine(x));
    vals.forEach((value, i) => db.votes.push({ id: uid(), voter_id: v.id, phase: p_phase, category: p_category, position: i + 1, value: String(value).trim().slice(0, 200), status: 'valid', reason: null, created_at: nowIso(), updated_at: nowIso() }));
    db.vote_history.push({ id: db.vote_history.length + 1, voter_id: v.id, phase: p_phase, category: p_category, old_value: old, new_value: vals, actor: 'votante', at: nowIso() });
    save(db); return { data: { ok: true, at: nowIso() } };
  },
  am_i_admin() { return { data: !!session() }; },
  // acesso de administrador (na demonstração, o código é DEMO-0000)
  claim_admin(db, { p_code }) { if (!session()) return { data: { error: 'sem_login' } }; return { data: !p_code || String(p_code || '').toUpperCase().replace(/[^A-Z0-9]/g, '') === 'DEMO0000' ? { ok: true } : { error: 'codigo_incorreto' } }; },
  admin_code() { return { data: 'DEMO-0000' }; },
  new_admin_code() { return { data: 'DEMO-0000' }; },
  list_admins() { const s = session(); return { data: [{ id: 'demo', email: s?.user?.email || 'admin@demo', me: true }] }; },
  remove_admin() { return err('ultimo_admin'); },
  // cópias de segurança (as mesmas funções do 03_seguranca.sql)
  make_backup(db, { p_reason = 'manual' } = {}) {
    if (!session()) return err('sem_permissao');
    const data = snapshot(db); db.backups ||= [];
    const id = (db.backups.at(-1)?.id || 0) + 1;
    db.backups.push({ id, created_at: nowIso(), reason: String(p_reason).slice(0, 120), counts: { voters: data.voters.length, registrations: data.registrations.length, votes: data.votes.length, finalists: data.finalists.length }, data });
    if (!save(db)) return err(FULL); return { data: id };
  },
  auto_backup(db) {
    if (!session()) return err('sem_permissao');
    if ((db.backups || []).some(b => Date.now() - new Date(b.created_at) < 20 * 36e5)) return { data: null };
    return RPC.make_backup(db, { p_reason: 'automática (diária)' });
  },
  restore_backup(db, { p_id }) {
    if (!session()) return err('sem_permissao');
    const b = (db.backups || []).find(x => x.id === +p_id); if (!b) return err('copia_nao_encontrada');
    RPC.make_backup(db, { p_reason: `antes de restaurar a cópia nº ${p_id}` });
    return applyBackup(db, b.data);
  },
  restore_from_json(db, { p_data }) {
    if (!session()) return err('sem_permissao');
    if (p_data?.kind !== 'nauan-awards-backup') return err('arquivo_invalido');
    RPC.make_backup(db, { p_reason: 'antes de restaurar um arquivo' });
    return applyBackup(db, p_data);
  },
  publish_finalists(db, { p_rows }) {
    if (!session()) return err('sem_permissao');
    if (!Array.isArray(p_rows) || !p_rows.length) return err('sem_finalistas');
    RPC.make_backup(db, { p_reason: 'antes de publicar os finalistas' });
    db.finalists = p_rows.map(r => ({ category: r.category, value: r.value, position: +r.position })); save(db); return { data: { ok: true } };
  },
  // fases novas: a lista de opções de cada categoria (as mesmas funções do 11_fases_bancadas.sql)
  publish_phase_list(db, { p_phase, p_rows }) {
    if (!session()) return err('sem_permissao');
    if (!(db.phases || []).some(f => f.code === p_phase)) return err('fase_invalida');
    if (!Array.isArray(p_rows) || !p_rows.length) return err('lista_vazia');
    RPC.make_backup(db, { p_reason: 'antes de publicar a lista da fase ' + p_phase });
    const seen = new Set();
    db.phase_lists = [...db.phase_lists.filter(l => l.phase !== p_phase), ...p_rows.filter(r => String(r.value || '').trim() && !seen.has(r.category + '|' + r.value) && seen.add(r.category + '|' + r.value))
      .map(r => ({ phase: p_phase, category: r.category, value: String(r.value).trim().slice(0, 200), position: +r.position }))];
    save(db); return { data: { ok: true } };
  },
  // códigos de convite: cria os que faltam e devolve os destes e-mails (sem e-mails: todos)
  invite_codes(db, { p_emails = null, p_renew = false } = {}) {
    if (!session()) return err('sem_permissao');
    const list = (p_emails || []).map(e => String(e).trim().toLowerCase()).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    for (const em of list) { const cur = db.invites.find(i => i.email === em); if (!cur) db.invites.push({ email: em, code: newCode() }); else if (p_renew) cur.code = newCode(); }
    save(db);
    return { data: db.invites.filter(i => !p_emails?.length || list.includes(i.email)).sort((a, b) => a.email.localeCompare(b.email)).map(i => ({ email: i.email, code: i.code })) };
  },
  drop_invite(db, { p_email }) {
    if (!session()) return err('sem_permissao');
    db.invites = db.invites.filter(i => i.email !== String(p_email).trim().toLowerCase()); save(db); return { data: { ok: true } };
  },
};

const BACKUP_TABLES = ['settings', 'voters', 'registrations', 'votes', 'finalists', 'merges', 'ceremony_items'];
// as tabelas do 11 (uma cópia antiga, sem elas, não mexe nas de agora)
const NEW_TABLES = ['phases', 'phase_lists', 'voter_groups', 'group_members', 'vote_rules'];
function snapshot(db) { const d = { kind: 'nauan-awards-backup', version: 2, at: nowIso() }; for (const t of [...BACKUP_TABLES, ...NEW_TABLES]) d[t] = structuredClone(db[t] || []); return d; }
function applyBackup(db, d) {
  if (d?.kind !== 'nauan-awards-backup' || !Array.isArray(d.votes) || !Array.isArray(d.voters)) return err('arquivo_invalido');
  for (const t of BACKUP_TABLES) if (t !== 'settings' || d.settings?.length) db[t] = structuredClone(d[t] || []);
  if (Array.isArray(d.phases)) for (const t of NEW_TABLES) db[t] = structuredClone(d[t] || []);
  db.vote_history.push({ id: db.vote_history.length + 1, actor: 'admin', new_value: { restaurado: d.at }, at: nowIso() });
  save(db); return { data: { ok: true } };
}

// ---------- tabelas (só o admin lê; finalistas são públicos) ----------
class Query {
  constructor(table) { this.table = table; this.op = 'select'; this.filters = []; this.orderBy = null; this.one = false; this.val = null; }
  select() { return this; }
  order(col) { this.orderBy = col; return this; }
  eq(col, v) { this.filters.push(r => String(r[col]) === String(v)); return this; }
  neq(col, v) { this.filters.push(r => String(r[col]) !== String(v)); return this; }
  single() { this.one = true; return this; }
  update(obj) { this.op = 'update'; this.val = obj; return this; }
  insert(rows) { this.op = 'insert'; this.val = Array.isArray(rows) ? rows : [rows]; return this; }
  delete() { this.op = 'delete'; return this; }
  upsert(rows) { this.op = 'upsert'; this.val = Array.isArray(rows) ? rows : [rows]; return this; }
  then(ok, fail) { return Promise.resolve().then(() => this.run()).then(ok, fail); }
  run() {
    const db = load(); const t = db[this.table];
    if (!t) return err(`relation "${this.table}" does not exist`);
    const admin = !!session();
    const match = r => this.filters.every(f => f(r));
    if (this.op === 'select') {
      if (this.table === 'invites') return err('permission denied for table invites');
      if (!admin && this.table !== 'finalists' && this.table !== 'phase_lists') return this.one ? err('JSON object requested, multiple (or no) rows returned') : { data: [], error: null };
      let rows = t.filter(match).map(r => { const o = { ...r }; if (this.table === 'registrations') delete o.pin; return o; });
      if (this.orderBy) rows.sort((a, b) => (a[this.orderBy] > b[this.orderBy] ? 1 : a[this.orderBy] < b[this.orderBy] ? -1 : 0));
      if (this.one) return rows.length === 1 ? { data: rows[0], error: null } : err('JSON object requested, multiple (or no) rows returned');
      return { data: rows, error: null };
    }
    if (!admin) return err('new row violates row-level security policy');
    if (this.op === 'update') t.filter(match).forEach(r => Object.assign(r, this.val));
    if (this.op === 'delete' && ['voters', 'registrations', 'votes', 'settings', 'ceremony_items', 'backups', 'vote_history'].includes(this.table)) return err('new row violates row-level security policy');
    if (this.op === 'delete' && this.table === 'invites') return err('permission denied for table invites');
    // fase com votos não é apagada; a lista e as regras dela saem junto (como no banco)
    if (this.op === 'delete' && this.table === 'phases') {
      const gone = t.filter(match).map(f => f.code);
      if (gone.some(c => db.votes.some(x => x.phase === c) || db.registrations.some(x => x.phase === c))) return err('fase_com_votos');
      db.phase_lists = db.phase_lists.filter(l => !gone.includes(l.phase)); db.vote_rules = db.vote_rules.filter(r => !gone.includes(r.phase));
    }
    if (this.op === 'delete' && this.table === 'voter_groups') { const gone = t.filter(match).map(g => g.id); db.group_members = db.group_members.filter(m => !gone.includes(m.group_id)); }
    if (this.op === 'delete') db[this.table] = t.filter(r => !match(r));
    if (this.op === 'upsert') for (const row of this.val) { // chave: categoria + valor (apresentação ao vivo)
      const cur = t.find(r => r.category === row.category && r.value === row.value);
      if (cur) Object.assign(cur, row); else t.push({ ...row });
    }
    if (this.op === 'insert') {
      for (const row of this.val) {
        if (this.table === 'finalists' && t.some(f => f.category === row.category && f.value === row.value)) return err('duplicate key value violates unique constraint "finalists_pkey"');
        t.push({ id: this.table === 'vote_history' ? t.length + 1 : uid(), at: nowIso(), ...row });
      }
    }
    return save(db) ? { data: null, error: null } : err(FULL);
  }
}

export const sb = {
  rpc: async (fn, args = {}) => {
    const f = RPC[fn]; if (!f) return err(`function ${fn} does not exist`);
    const r = f(load(), args); return { data: r.data ?? null, error: r.error ?? null };
  },
  from: table => new Query(table),
  auth: {
    getSession: async () => ({ data: { session: session() } }),
    signInWithPassword: async ({ email, password }) => {
      if (!email || !password) return { data: null, error: { message: 'Invalid login credentials' } };
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user: { email } }));
      return { data: { session: session() }, error: null };
    },
    signUp: async ({ email, password }) => {
      if (!email || !password) return { data: null, error: { message: 'Invalid' } };
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user: { email } }));
      return { data: { session: session() }, error: null };
    },
    signOut: async () => { localStorage.removeItem(SESSION_KEY); return { error: null }; },
    // código por e-mail (na demonstração não sai e-mail: o código é 000000)
    signInWithOtp: async ({ email }) => (email ? { data: {}, error: null } : { data: null, error: { message: 'email' } }),
    verifyOtp: async ({ email, token }) => {
      if (String(token).trim() !== '000000') return { data: null, error: { message: 'Token has expired or is invalid' } };
      try { localStorage.setItem(OTP_KEY, String(email).trim().toLowerCase()); } catch {}
      return { data: {}, error: null };
    },
  },
};

// Etiqueta avisando que é demonstração, com trocar de cena e sair (não aparece na cerimônia)
export const demoLogin = () => { try { localStorage.setItem(SESSION_KEY, JSON.stringify({ user: { email: 'admin@demo' } })); } catch {} };
function badge() {
  if (location.pathname.endsWith('cerimonia.html')) return;
  const b = document.createElement('div');
  b.className = 'demo-badge';
  b.innerHTML = '<span title="Votantes de exemplo: PIN 10000, 11111, 12222…">Demonstração<span class="long"> · dados só neste navegador</span></span><button type="button" data-d="swap">Trocar</button><button type="button" data-d="exit">Sair</button>';
  b.addEventListener('click', e => {
    const d = e.target.closest('[data-d]')?.dataset.d; if (!d) return;
    if (d === 'swap') { try { localStorage.removeItem('na-demo-scene'); } catch {} location.href = 'index.html'; }
    if (d === 'exit') { ['na-demo', 'na-demo-scene', DB_KEY, SESSION_KEY, 'na-draft', 'na-tip-menu'].forEach(k => { try { localStorage.removeItem(k); } catch {} }); location.href = 'index.html'; }
  });
  document.body.appendChild(b);
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', badge); else badge();
