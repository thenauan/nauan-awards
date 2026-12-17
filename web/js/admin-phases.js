// ===== Painel do admin · Configurações → Votação: fases novas, bancadas e quem vota =====
// Fases: as pré-listas entre as Indicações e a Votação (nome, datas, tamanho da lista, categorias) e a publicação
// da lista de cada uma, a partir da apuração da etapa anterior.
// Bancadas: grupos de votantes pelo e-mail, com o código de convite de cada pessoa (o e-mail não é confirmado,
// então quem está numa bancada só se cadastra com o código).
// Quem vota: a regra de cada fase e, se quiser, de cada categoria (a da categoria vale no lugar da da fase).
// O banco confere tudo (11_fases_bancadas.sql); estas telas só montam as regras. A mesma regra em JS: rules.js.
import { sb } from './api.js';
import { esc, norm } from './util.js';
import { I } from './icons.js';
import { AWARD, CATS, ORDER, XPHASES, phaseList, phaseName, isExtra, finCount } from './award.js';
import { toast, openPop, swRow } from './ui.js';
import { MODES, ruleOf, inviteEmails, parseEmails, isOpen } from './rules.js';
import { listOfStage } from './results.js';

let ctx = null; // { A, render, refresh, hb, saveAwardPart }
export function initPhases(c) { ctx = c; }
const D = () => ctx.A.data;
const toLocal = v => (v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '');
const fromLocal = v => (v ? new Date(v).toISOString() : null);
const fail = e => { throw new Error(/does not exist|Could not find|relation|schema cache/i.test(e?.message || '') ? 'Falta preparar o banco: rode o supabase/instalar.sql no SQL Editor do Supabase.' : e?.message || String(e)); };
const ok = r => { if (r?.error) fail(r.error); return r?.data; };
const val = sel => document.querySelector(sel)?.value ?? '';
const missingNote = () => (D().missing11 ? `<div class="panel note"><div class="panel-h"><h3>Falta preparar o banco</h3></div><p class="p">Rode o <b>supabase/instalar.sql</b> de novo no SQL Editor do Supabase (ele já traz o 11_fases_bancadas.sql). Sem isso, nada aqui é salvo.</p></div>` : '');
const sec = (h, body, note = '', right = '') => `<section class="panel"><div class="panel-h"><h3>${h}</h3>${right}</div>${note ? `<p class="hint">${note}</p>` : ''}${body}</section>`;
const btn = (a, label, icon, attrs = '', cls = '') => `<button class="btn ${cls}" data-a="${a}" ${attrs}><span class="bl">${esc(label)}</span>${icon}</button>`;
const emailOf = id => D().voters.find(v => v.id === id)?.email || '';
// quem já se cadastrou (em qualquer fase), pelo e-mail
const regsOf = em => D().regs.filter(r => emailOf(r.voter_id) === em);
const hasVotes = code => D().votes.some(v => v.phase === code) || D().regs.some(r => r.phase === code);
// as categorias que podem entrar numa fase nova: as da votação
const winCats = () => (AWARD.cats || []).filter(c => c.fases?.includes('win') && !c.oculta);
// mudar as fases de uma categoria salva a premiação: com mudanças da Premiação sem salvar, pede para salvar antes
const draftBusy = () => { if (!ctx.A.awDirty) return false; toast('Há mudanças da Premiação sem salvar. Salve ou desfaça antes de mexer nas fases.'); return true; };

// ---------- Fases ----------
export function tabFases() {
  const A = ctx.A; A.hdrx = ctx.hb('fxnew', 'Nova fase', I.plus, 'accent');
  const intro = `<p class="hint">As Indicações, a Votação e o Bolão continuam como sempre (as datas ficam em Edição e datas). Uma fase nova fica entre as Indicações e a Votação: a apuração das indicações gera uma lista maior (por exemplo, 15 nomes), quem vota nela escolhe os favoritos, e dessa apuração saem os finalistas. Quem vota em cada fase fica em Quem vota.</p>`;
  if (!XPHASES.length) return missingNote() + intro + sec('Nenhuma fase nova', `<p class="p">Crie uma pré-lista para reduzir as indicações antes da votação final: toque em Nova fase, no alto.</p>`);
  return missingNote() + intro + XPHASES.map((f, i) => phaseCard(f, i)).join('');
}
function phaseCard(f, i) {
  const st = ctx.A.stages || {}; const lists = st.lists?.[f.code] || {};
  const pub = (D().phaseLists || []).filter(l => l.phase === f.code);
  const cats = winCats(); const inPhase = cats.filter(c => c.fases.includes(f.code));
  const used = hasVotes(f.code);
  const field = (k, label, html) => `<label>${label}${html}</label>`;
  const catSw = cats.map(c => swRow(c.n, `<select class="f" data-fxcat="${esc(f.code)}:${esc(c.k)}" aria-label="${esc(c.n)} nesta fase"><option value="true" ${c.fases.includes(f.code) ? 'selected' : ''}>Sim</option><option value="false" ${c.fases.includes(f.code) ? '' : 'selected'}>Não</option></select>`, 'ordered')).join('');
  // a lista que sairia agora da etapa anterior (empates na última vaga entram todos: o app não desempata)
  const preview = inPhase.map(c => { const names = listOfStage(lists[c.k]); const tie = lists[c.k]?.tie;
    const done = pub.filter(l => l.category === c.k).length;
    return `<div class="lrow"><span class="cat">${esc(c.n)}</span><span class="nm" title="${esc(names.join(' · '))}">${names.length ? esc(names.length + ' nomes' + (tie ? ' (com empate na última vaga)' : '')) : 'Sem votos na etapa anterior'}</span><span class="rv-n">${done ? `${done} publicados` : 'Não publicada'}</span></div>`; }).join('');
  const picks = f.picks ? `${f.picks}` : '';
  return `<section class="panel" data-fx="${esc(f.code)}"><div class="panel-h"><h3>${esc(f.name)}</h3><span class="hint">${i + 1}ª fase nova · depois das Indicações${used ? ' · com cadastros' : ''}</span></div>
    <div class="form">
      ${field('name', 'Nome', `<input class="f" data-fxk="name" maxlength="60" value="${esc(f.name)}" placeholder="Ex.: Pré-lista">`)}
      ${field('start_at', 'Início', `<input class="f" type="datetime-local" data-fxk="start_at" value="${toLocal(f.start_at)}">`)}
      ${field('end_at', 'Fim', `<input class="f" type="datetime-local" data-fxk="end_at" value="${toLocal(f.end_at)}">`)}
      ${field('size', 'Nomes na lista de cada categoria', `<input class="f" type="number" min="2" max="60" data-fxk="size" value="${f.size}">`)}
      ${field('picks', 'Quantos cada pessoa escolhe', `<input class="f" type="number" min="1" max="20" data-fxk="picks" value="${picks}" placeholder="Igual aos finalistas">`)}
    </div>
    <p class="hint">Deixe "Quantos cada pessoa escolhe" vazio para valer o número de finalistas de cada categoria. Da apuração desta fase saem ${XPHASES[i + 1] ? `os nomes da ${esc(XPHASES[i + 1].name)}` : 'os finalistas (Resultados → Finalistas)'}.</p>
    <div class="row">${btn('fxsave', 'Salvar a fase', I.check, `data-code="${esc(f.code)}"`, 'accent')}${i ? btn('fxmove', 'Subir', I.up, `data-code="${esc(f.code)}" data-d="-1"`) : ''}${i < XPHASES.length - 1 ? btn('fxmove', 'Descer', I.down, `data-code="${esc(f.code)}" data-d="1"`) : ''}
      ${used ? `<span class="hint">Com cadastros ou votos: dá para mudar as datas, mas não apagar.</span>` : btn('fxdel', 'Apagar a fase', I.trash, `data-code="${esc(f.code)}"`)}</div>
    <details class="aw-cat"><summary><span class="nm">Categorias nesta fase</span><span class="hint">${inPhase.length} de ${cats.length}</span></summary><div class="form">${catSw}</div>
      <p class="hint">Uma categoria fora desta fase vai direto da etapa anterior para os finalistas. A mudança vale ao trocar a opção.</p></details>
    <div class="panel-h"><h3>Lista desta fase</h3><span class="hint">${pub.length ? `${pub.length} nomes publicados` : 'Nada publicado'}</span></div>
    <div class="prows">${preview || '<p class="hint">Nenhuma categoria nesta fase.</p>'}</div>
    <p class="hint">A lista sai da apuração ${i ? `da ${esc(XPHASES[i - 1].name)}` : 'das Indicações'} (os ${f.size} primeiros de cada categoria). Publique quando a etapa anterior terminar: quem vota nesta fase só vê a lista publicada.</p>
    <div class="row">${btn('fxpublish', pub.length ? 'Publicar a lista de novo' : 'Publicar a lista', I.send, `data-code="${esc(f.code)}"`, inPhase.length ? '' : 'off')}</div></section>`;
}
async function newPhase() {
  if (draftBusy()) return;
  const code = 'f' + Date.now().toString(36);
  const n = XPHASES.length + 1;
  ok(await sb.from('phases').insert({ code, name: n === 1 ? 'Pré-lista' : `Pré-lista ${n}`, position: (XPHASES.at(-1)?.position || 0) + 1, size: 15 }));
  // as categorias da votação entram na fase nova (dá para tirar em "Categorias nesta fase")
  const cats = (AWARD.cats || []).map(c => (c.fases?.includes('win') && !c.oculta ? { ...c, fases: [...c.fases, code] } : c));
  await ctx.saveAwardPart({ cats });
  toast('Fase criada. Defina o nome, as datas e o tamanho da lista.');
}
async function savePhase(code) {
  const box = document.querySelector(`[data-fx="${CSS.escape(code)}"]`); const g = k => box.querySelector(`[data-fxk="${k}"]`)?.value ?? '';
  const name = g('name').trim(); if (!name) return toast('Dê um nome para a fase.');
  const size = Math.round(+g('size')); if (!(size >= 2 && size <= 60)) return toast('A lista precisa ter de 2 a 60 nomes.');
  const picks = g('picks').trim() === '' ? null : Math.round(+g('picks')); if (picks !== null && !(picks >= 1 && picks <= 20)) return toast('Cada pessoa escolhe de 1 a 20.');
  const start_at = fromLocal(g('start_at')), end_at = fromLocal(g('end_at'));
  if (start_at && end_at && start_at >= end_at) return toast('O fim precisa ser depois do início.');
  ok(await sb.from('phases').update({ name, size, picks, start_at, end_at }).eq('code', code));
  await ctx.refresh(); toast('Fase salva.');
}
async function movePhase(code, d) {
  const i = XPHASES.findIndex(f => f.code === code); const j = i + d; if (j < 0 || j >= XPHASES.length) return;
  const a = XPHASES[i], b = XPHASES[j];
  ok(await sb.from('phases').update({ position: b.position === a.position ? a.position + d : b.position }).eq('code', a.code));
  ok(await sb.from('phases').update({ position: a.position }).eq('code', b.code));
  await ctx.refresh();
}
async function deletePhase(code, anchor) {
  if (draftBusy()) return;
  const f = XPHASES.find(x => x.code === code);
  openPop({ anchor, title: `Apagar ${f.name}?`, text: 'A fase, a lista publicada e as regras de quem vota nela saem. As categorias voltam a ir direto das indicações para os finalistas.',
    actions: [{ label: 'Apagar a fase', icon: I.trash, cls: 'accent', run: async () => {
      try {
        // só a fase: o banco tira as regras e a lista junto, e recusa tudo se a fase já tiver votos
        ok(await sb.from('phases').delete().eq('code', code));
        await ctx.saveAwardPart({ cats: (AWARD.cats || []).map(c => ({ ...c, fases: c.fases.filter(p => p !== code) })) });
        toast('Fase apagada.');
      } catch (e) { toast(e.message); }
    } }, { label: 'Cancelar', icon: I.x }] });
}
async function publishList(code, anchor) {
  const lists = ctx.A.stages?.lists?.[code] || {};
  const rows = []; for (const k of ORDER[code] || []) listOfStage(lists[k]).forEach((value, i) => rows.push({ category: k, value, position: i + 1 }));
  if (!rows.length) return toast('Ainda não há votos na etapa anterior para montar a lista.');
  const f = XPHASES.find(x => x.code === code);
  openPop({ anchor, title: `Publicar a lista: ${f.name}?`, text: `${rows.length} nomes em ${new Set(rows.map(r => r.category)).size} categorias. Quem vota nesta fase passa a ver esta lista. Antes, o app faz uma cópia de segurança.`,
    actions: [{ label: 'Publicar', icon: I.send, cls: 'accent', run: async () => {
      try { ok(await sb.rpc('publish_phase_list', { p_phase: code, p_rows: rows })); await ctx.refresh(); toast('Lista publicada.'); } catch (e) { toast(e.message); }
    } }, { label: 'Cancelar', icon: I.x }] });
}
async function toggleCat(t) {
  const [code, k] = t.dataset.fxcat.split(':'); const on = t.value === 'true';
  if (draftBusy()) { t.value = String(!on); return; }
  if (!on && D().votes.some(v => v.phase === code && v.category === k)) { t.value = 'true'; return toast('Esta categoria já tem votos nesta fase: não dá para tirar.'); }
  const cats = (AWARD.cats || []).map(c => (c.k !== k ? c : { ...c, fases: on ? [...new Set([...c.fases, code])] : c.fases.filter(p => p !== code) }));
  await ctx.saveAwardPart({ cats });
}

// ---------- Bancadas e convites ----------
export function tabBancadas() {
  const A = ctx.A; A.hdrx = ctx.hb('fxgnew', 'Nova bancada', I.plus, 'accent');
  if (!A.invites && !A.invitesBusy) loadInvites();
  const groups = D().groups || []; const members = D().members || [];
  const intro = `<p class="hint">Uma bancada é um grupo de votantes, como um júri. Cole os e-mails de quem está nela. Uma pessoa pode estar em mais de uma bancada. Em Quem vota, você escolhe as bancadas de cada fase ou categoria.</p>`;
  const body = !groups.length ? sec('Nenhuma bancada', `<p class="p">Crie uma bancada para separar, por exemplo, o júri do público: toque em Nova bancada, no alto.</p>`)
    : groups.map(g => { const ms = members.filter(m => m.group_id === g.id).map(m => m.email).sort();
      const regd = ms.filter(e => regsOf(e).length).length;
      return `<section class="panel" data-fxg="${esc(g.id)}"><div class="panel-h"><h3>${esc(g.name)}</h3><span class="hint">${ms.length} ${ms.length === 1 ? 'pessoa' : 'pessoas'} · ${regd} com cadastro</span></div>
        <div class="form"><label>Nome<input class="f" data-fxgk="name" maxlength="60" value="${esc(g.name)}"></label>
        <label class="full">E-mails (um por linha)<textarea class="f grow" data-fxgk="emails" maxlength="20000" rows="${Math.min(12, Math.max(3, ms.length + 1))}" placeholder="ana@exemplo.com">${esc(ms.join('\n'))}</textarea></label></div>
        <div class="row">${btn('fxgsave', 'Salvar a bancada', I.check, `data-id="${esc(g.id)}"`, 'accent')}${btn('fxgdel', 'Apagar a bancada', I.trash, `data-id="${esc(g.id)}"`)}</div></section>`; }).join('');
  return missingNote() + intro + body + invitesPanel();
}
// os códigos: cada pessoa de bancada ou de lista de pessoas tem o seu; quem organiza manda para ela
function invitesPanel() {
  const A = ctx.A; const need = inviteEmails({ rules: D().rules, members: D().members });
  if (!need.length) return '';
  const codes = new Map((A.invites || []).map(x => [x.email, x.code]));
  const early = need.filter(e => regsOf(e).some(r => !r.via_invite));
  const rows = need.map(e => { const c = codes.get(e);
    return `<div class="lrow"><span class="nm">${esc(e)}</span><span class="rv-n" translate="no">${c ? esc(c) : A.invitesBusy ? 'Gerando…' : '—'}</span>${c ? `<button class="btn icon tipb" data-a="fxcopy" data-v="${esc(e + ' · ' + c)}" aria-label="Copiar o código de ${esc(e)}" data-tip="Copiar">${I.copy}</button><button class="btn icon tipb" data-a="fxrenew" data-v="${esc(e)}" aria-label="Trocar o código de ${esc(e)}" data-tip="Trocar o código">${I.refresh}</button>` : ''}</div>`; }).join('');
  return sec('Códigos de convite', `<div class="prows">${rows}</div>
    ${early.length ? `<p class="p env-warn">Já tinham cadastro antes do convite: ${esc(early.join(', '))}. Confira com essas pessoas se o cadastro é delas; se não for, invalide em Votantes.</p>` : ''}
    <div class="row">${btn('fxcopyall', 'Copiar todos', I.copy)}${btn('fxinvites', 'Gerar os que faltam', I.key)}</div>`,
  'Mande a cada pessoa o código dela (por mensagem ou e-mail). No cadastro, o site pede o código: assim ninguém se cadastra no lugar de um jurado só sabendo o e-mail dele. Quem já tem cadastro entra só com o PIN.');
}
async function loadInvites(emails = null, renew = false) {
  const A = ctx.A; A.invitesBusy = true;
  try {
    const need = emails || inviteEmails({ rules: D().rules, members: D().members });
    if (need.length) await sb.rpc('invite_codes', { p_emails: need, p_renew: renew }).then(ok);
    A.invites = ok(await sb.rpc('invite_codes', { p_emails: null })) || [];
  } catch (e) { A.invites = []; if (!D().missing11) toast(e.message); }
  A.invitesBusy = false; if (A.tab === 'cfg_bancadas') ctx.render();
}
async function newGroup() {
  const n = (D().groups || []).length + 1;
  ok(await sb.from('voter_groups').insert({ id: crypto.randomUUID(), name: n === 1 ? 'Júri' : `Bancada ${n}` }));
  await ctx.refresh(); toast('Bancada criada. Dê um nome e cole os e-mails.');
}
async function saveGroup(id) {
  const box = document.querySelector(`[data-fxg="${CSS.escape(id)}"]`);
  const name = box.querySelector('[data-fxgk=name]').value.trim(); if (!name) return toast('Dê um nome para a bancada.');
  const raw = box.querySelector('[data-fxgk=emails]').value; const emails = parseEmails(raw);
  const bad = raw.split(/[\s,;]+/).filter(x => x.trim() && !emails.includes(x.trim().toLowerCase()));
  ok(await sb.from('voter_groups').update({ name }).eq('id', id));
  const cur = (D().members || []).filter(m => m.group_id === id).map(m => m.email);
  for (const e of cur.filter(e => !emails.includes(e))) ok(await sb.from('group_members').delete().eq('group_id', id).eq('email', e));
  const add = emails.filter(e => !cur.includes(e)); if (add.length) ok(await sb.from('group_members').insert(add.map(email => ({ group_id: id, email }))));
  await ctx.refresh(); await loadInvites();
  toast(bad.length ? `Bancada salva. Ficaram de fora (não parecem e-mails): ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? '…' : ''}` : 'Bancada salva.');
}
async function deleteGroup(id, anchor) {
  const g = (D().groups || []).find(x => x.id === id);
  openPop({ anchor, title: `Apagar ${g?.name || 'a bancada'}?`, text: 'A bancada sai das regras de Quem vota. Os votos já dados continuam no banco; os de quem deixar de poder votar ficam de fora da apuração.',
    actions: [{ label: 'Apagar a bancada', icon: I.trash, cls: 'accent', run: async () => {
      try {
        ok(await sb.from('group_members').delete().eq('group_id', id));
        for (const r of (D().rules || []).filter(r => (r.group_ids || []).includes(id))) ok(await sb.from('vote_rules').update({ group_ids: r.group_ids.filter(x => x !== id) }).eq('phase', r.phase).eq('category', r.category));
        ok(await sb.from('voter_groups').delete().eq('id', id));
        await ctx.refresh(); toast('Bancada apagada.');
      } catch (e) { toast(e.message); }
    } }, { label: 'Cancelar', icon: I.x }] });
}

// ---------- Quem vota ----------
export function tabQuem() {
  const A = ctx.A; const phases = phaseList(); if (!phases.includes(A.qph)) A.qph = 'ind';
  const p = A.qph; A.hdrx = ctx.hb('fxqsave', 'Salvar', I.check, 'accent');
  const tabs = `<div class="seg" role="tablist">${phases.map(x => `<button class="${x === p ? 'on' : ''}" role="tab" aria-selected="${x === p}" data-a="fxqph" data-v="${esc(x)}">${esc(phaseName(x))}</button>`).join('')}</div>`;
  const rules = D().rules || [];
  const cats = (ORDER[p] || []).map(k => { const r = ruleOf(rules, p, k);
    return `<details class="aw-cat" ${r ? 'open' : ''}><summary><span class="nm">${esc(CATS[k].n)}</span><span class="hint">${esc(r ? summary(r) : 'Igual à fase')}</span></summary>${editor(p, k, r, true)}</details>`; }).join('');
  return missingNote() + tabs + `<p class="hint">Sem regra, todo mundo com o link vota, como antes. A regra de uma categoria vale no lugar da regra da fase. "Não votam" na fase vale para todas as categorias dela. Quem está numa bancada ou numa lista de pessoas recebe um código de convite (em Bancadas e convites).</p>`
    + sec(`Toda a fase: ${esc(phaseName(p))}`, editor(p, '', ruleOf(rules, p, ''), false))
    + sec('Por categoria', cats || '<p class="hint">Nenhuma categoria nesta fase.</p>', 'Abra uma categoria para dar a ela uma regra própria.');
}
const groupName = id => (D().groups || []).find(g => g.id === id)?.name || 'bancada apagada';
function summary(r) {
  const base = r.mode === 'bancadas' ? (r.group_ids?.length ? 'Só ' + r.group_ids.map(groupName).join(', ') : 'Ninguém (escolha as bancadas)') : r.mode === 'pessoas' ? 'Só pessoas escolhidas' : 'Todo mundo';
  return [base, r.include?.length ? `+${r.include.length} ${r.include.length === 1 ? 'pessoa' : 'pessoas'}` : '', r.exclude?.length ? `−${r.exclude.length}` : ''].filter(Boolean).join(' · ');
}
function editor(p, k, r, isCat) {
  const id = `${p}|${k}`; const mode = r ? r.mode : (isCat ? 'herda' : 'todos');
  const modes = isCat ? { herda: 'Igual à fase', ...MODES } : MODES;
  const groups = D().groups || [];
  const gsel = groups.length ? groups.map(g => `<label class="chkrow"><input type="checkbox" data-fxqg="${esc(id)}" value="${esc(g.id)}" ${r?.group_ids?.includes(g.id) ? 'checked' : ''}> ${esc(g.name)}</label>`).join('')
    : '<p class="hint">Nenhuma bancada ainda: crie em Bancadas e convites.</p>';
  return `<div class="form" data-fxq="${esc(id)}">
    <label>Quem vota<select class="f" data-fxqm="${esc(id)}">${Object.entries(modes).map(([v, l]) => `<option value="${v}" ${v === mode ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <div class="full"><span class="label">Bancadas (para "Só algumas bancadas")</span>${gsel}</div>
    <label class="full">Também votam (e-mails, um por linha)<textarea class="f grow" data-fxqi="${esc(id)}" maxlength="20000" rows="2" placeholder="convidado@exemplo.com">${esc((r?.include || []).join('\n'))}</textarea></label>
    <label class="full">Não votam${isCat ? ' nesta categoria' : ' nesta fase'} (e-mails)<textarea class="f grow" data-fxqx="${esc(id)}" maxlength="20000" rows="2">${esc((r?.exclude || []).join('\n'))}</textarea></label></div>`;
}
async function saveRules() {
  const p = ctx.A.qph; const out = [];
  for (const box of document.querySelectorAll('[data-fxq]')) {
    const id = box.dataset.fxq; const category = id.slice(id.indexOf('|') + 1);
    const mode = box.querySelector('[data-fxqm]').value; if (mode === 'herda') continue;
    const group_ids = [...box.querySelectorAll('[data-fxqg]:checked')].map(x => x.value);
    const include = parseEmails(box.querySelector('[data-fxqi]').value), exclude = parseEmails(box.querySelector('[data-fxqx]').value);
    if (mode === 'bancadas' && !group_ids.length && !include.length) return toast(`${category ? CATS[category]?.n : 'A fase'}: escolha pelo menos uma bancada.`);
    if (mode === 'pessoas' && !include.length) return toast(`${category ? CATS[category]?.n : 'A fase'}: digite os e-mails de quem vota em "Também votam".`);
    const r = { phase: p, category, mode, group_ids, include, exclude, updated_at: new Date().toISOString() };
    if (!category && isOpen(r) && !include.length) continue; // a fase sem restrição: não precisa de regra
    out.push(r);
  }
  // grava regra por regra (atualiza a que já existe) e só depois tira as que saíram: se algo falhar no meio,
  // nenhuma categoria fica aberta para todo mundo sem querer
  const cur = (D().rules || []).filter(r => r.phase === p);
  for (const r of out) {
    if (cur.some(c => c.category === r.category)) ok(await sb.from('vote_rules').update(r).eq('phase', p).eq('category', r.category));
    else ok(await sb.from('vote_rules').insert(r));
  }
  for (const c of cur.filter(c => !out.some(r => r.category === c.category))) ok(await sb.from('vote_rules').delete().eq('phase', p).eq('category', c.category));
  await ctx.refresh();
  const need = inviteEmails({ rules: D().rules, members: D().members }); if (need.length) await loadInvites(need);
  toast(out.length ? `Regras de ${phaseName(p)} salvas.${need.length ? ' Os códigos de convite estão em Bancadas e convites.' : ''}` : `${phaseName(p)}: todo mundo vota.`);
}

// ---------- ações ----------
export async function phasesClick(a, b) {
  const A = ctx.A;
  try {
    if (a === 'fxnew') { await newPhase(); return true; }
    if (a === 'fxsave') { await savePhase(b.dataset.code); return true; }
    if (a === 'fxmove') { await movePhase(b.dataset.code, +b.dataset.d); return true; }
    if (a === 'fxdel') { await deletePhase(b.dataset.code, b); return true; }
    if (a === 'fxpublish') { await publishList(b.dataset.code, b); return true; }
    if (a === 'fxgnew') { await newGroup(); return true; }
    if (a === 'fxgsave') { await saveGroup(b.dataset.id); return true; }
    if (a === 'fxgdel') { await deleteGroup(b.dataset.id, b); return true; }
    if (a === 'fxinvites') { await loadInvites(); toast('Códigos prontos.'); return true; }
    if (a === 'fxrenew') { await loadInvites([b.dataset.v], true); toast('Código trocado: o antigo não vale mais.'); return true; }
    if (a === 'fxcopy' || a === 'fxcopyall') {
      const text = a === 'fxcopy' ? b.dataset.v : (A.invites || []).map(x => `${x.email} · ${x.code}`).join('\n');
      await navigator.clipboard.writeText(text); toast('Copiado.'); return true;
    }
    if (a === 'fxqph') { A.qph = b.dataset.v; ctx.render(); return true; }
    if (a === 'fxqsave') { await saveRules(); return true; }
  } catch (e) { toast(e.message); return true; }
  return false;
}
export async function phasesChange(t) {
  if (!t.dataset.fxcat) return false;
  try { await toggleCat(t); } catch (e) { toast(e.message); }
  return true;
}
// o painel: votos que as regras de agora deixam de fora (e quantas fases novas ainda sem lista com a fase aberta)
export function phaseAlerts(d) {
  const out = [];
  if (d.outIds?.size) out.push({ tab: 'cfg_quem', n: d.outIds.size, text: `${d.outIds.size} ${d.outIds.size === 1 ? 'voto ficou' : 'votos ficaram'} fora da apuração porque as regras de Quem vota não deixam mais essas pessoas votar. Os votos continuam no banco: mudando a regra, eles voltam.` });
  const now = Date.now();
  for (const f of XPHASES) if (f.start_at && Date.parse(f.start_at) <= now + 864e5 && (ORDER[f.code] || []).length && !(d.phaseLists || []).some(l => l.phase === f.code))
    out.push({ tab: 'cfg_fases', n: 1, text: `${f.name} abre ${Date.parse(f.start_at) <= now ? 'agora' : 'em menos de um dia'} e ainda não tem lista publicada.` });
  return out;
}
export { isExtra, finCount, norm };
