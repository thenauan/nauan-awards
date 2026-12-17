// Carrega os dados (só funciona logado como admin) e calcula resultados.
import { sb } from './api.js';
import { ORDER, ROTEIRO_TIPO, CATS, canonical, loadCatalog, splitBase } from './data.js';
import { finCount, applyAward, applyPhases, phaseList, XPHASES } from './award.js';
import { canVote } from './rules.js';
import { plurality, irv, stv, borda, mentions } from './tally.js';
import { norm } from './util.js';
import { mediaText } from './media.js';

export async function loadAll() {
  const [v, r, s, f, voters] = await Promise.all([
    sb.from('votes').select('*').order('position'),
    sb.from('registrations').select('id,voter_id,phase,full_name,created_at,last_access,access_count,failed,locked_until,pin_resets,reset_until,status,merged_into'),
    sb.from('settings').select('*').eq('id', 1).single(),
    sb.from('finalists').select('*').order('position'),
    sb.from('voters').select('*'),
  ]);
  // fases novas, bancadas e regras (11_fases_bancadas.sql): num banco que ainda não tem, tudo vazio (todos votam)
  const opt = async t => { const r = await sb.from(t).select('*'); return r.error ? { rows: [], missing: true } : { rows: r.data || [] }; };
  const [ph, pl, gr, gm, vr] = await Promise.all(['phases', 'phase_lists', 'voter_groups', 'group_members', 'vote_rules'].map(opt));
  applyPhases(ph.rows);
  // quem se cadastrou com o código de convite (coluna nova: num banco antigo, fica sem a marca)
  if (!ph.missing && r.data) { const vi = await sb.from('registrations').select('id,via_invite'); const m = new Map((vi.data || []).map(x => [x.id, x.via_invite]));
    r.data.forEach(x => { x.via_invite = !!m.get(x.id); }); }
  // sem configurações salvas (linha apagada ou banco recém-criado): segue com o padrão, avisando
  const noSettings = s.error && /no\) rows|PGRST116/i.test(s.error.message || '');
  for (const x of [v, r, f, voters, ...(noSettings ? [] : [s])]) if (x.error) throw new Error(x.error.message);
  applyAward(noSettings ? null : s.data?.award); // a premiação salva (categorias e regras) antes de conferir os votos
  await loadCatalog(noSettings ? null : s.data?.award); // e o banco de filmes (os títulos em outros idiomas contam como o mesmo filme)
  const db = { votes: v.data, regs: r.data, settings: noSettings ? null : s.data, finalists: f.data, voters: voters.data,
    phases: ph.rows, phaseLists: pl.rows, groups: gr.rows, members: gm.rows, rules: vr.rows, missing11: ph.missing };
  return sanitize(await withSheets(db));
}

// Planilhas de votos importadas (Configurações → Planilhas): cada uma é uma fonte, como o banco; as ligadas entram
// juntas na apuração. A lista fica em settings.award.planilhas e o conteúdo de cada uma num arquivo JSON enviado.
export const planilhasOf = award => ({ usaBanco: award?.usaBanco !== false, list: Array.isArray(award?.planilhas) ? award.planilhas : [] });
async function withSheets(db) {
  const { usaBanco, list } = planilhasOf(db.settings?.award);
  const on = list.filter(x => x.on !== false && x.ref);
  const sheets = (await Promise.all(on.map(async x => { try { return { ...JSON.parse(await mediaText(x.ref)), fonte: x.fonte }; } catch { return null; } }))).filter(Boolean);
  const out = mergeSources(db, sheets, usaBanco || !sheets.length);
  out.srcCount = { votes: db.votes?.length || 0, regs: db.regs?.length || 0 }; // o que é só do banco (para a lista de fontes)
  return out;
}
// Junta o banco e as planilhas. A mesma pessoa (pelo e-mail) é uma pessoa só; numa fase, os votos dela vêm da primeira
// fonte que os tem (o banco primeiro, depois as planilhas na ordem): uma planilha exportada do próprio banco não conta
// os votos duas vezes. Os itens das planilhas ganham o id "pl:<n>:…" e a fonte (src), e não são mudados no banco.
export function mergeSources(db, sheets, useDb = true) {
  const base = k => (useDb ? [...(db[k] || [])] : []);
  const out = { ...db, votes: base('votes'), regs: base('regs'), voters: base('voters'), finalists: useDb ? db.finalists || [] : [] };
  const byEmail = new Map(out.voters.filter(x => x.email).map(x => [String(x.email).toLowerCase(), x.id]));
  const seen = new Set([...out.regs.map(g => g.phase + '|' + g.voter_id), ...out.votes.map(x => x.phase + '|' + x.voter_id)]);
  sheets.forEach((sh, n) => {
    const idOf = new Map();
    for (const x of sh.voters || []) { const em = String(x.email || '').toLowerCase(); let id = em && byEmail.get(em);
      if (!id) { id = x.id; if (em) byEmail.set(em, id); if (!out.voters.some(y => y.id === id)) out.voters.push({ ...x, src: sh.fonte }); }
      idOf.set(x.id, id); }
    const vid = id => idOf.get(id) || id; const mine = new Set();
    for (const g of sh.regs || []) { const id = vid(g.voter_id); const key = g.phase + '|' + id; if (seen.has(key) && !mine.has(key)) continue; mine.add(key);
      out.regs.push({ ...g, id: `pl:${n}:${g.id}`, voter_id: id, src: sh.fonte }); }
    // "A Odisseia (baseado em Odisseia, de Homero)": o indicado é A Odisseia; a obra vira a legenda (se o banco não tiver)
    const val = x => { const [v] = splitBase(x.value); return v === x.value ? x : { ...x, value: v }; };
    for (const x0 of sh.votes || []) { const x = val(x0); const id = vid(x.voter_id); const key = x.phase + '|' + id; if (seen.has(key) && !mine.has(key)) continue; mine.add(key);
      out.votes.push({ ...x, id: `pl:${n}:${x.id}`, voter_id: id, src: sh.fonte }); }
    mine.forEach(k => seen.add(k));
    if (!out.finalists.length && sh.finalists?.length) out.finalists = sh.finalists.map(f => ({ ...val(f), src: sh.fonte }));
  });
  return out;
}

// À prova de dados estragados: linhas com fase, categoria ou valor que não fazem sentido ficam de fora
// da apuração (não somem do banco) e o painel avisa quantas foram ignoradas.
const SETTINGS_DEFAULT = { id: 1, edition: 2027, notices: '', ceremony_info: '', party_place: '', party_address: '', party_at: null, theme: null, award: null, invite_text: '', paused: false, ind_start: null, ind_end: null, win_start: null, win_end: null, bolao_start: null, bolao_end: null };
export function sanitize(d) {
  const PHASES = new Set(phaseList());
  const cats = new Set([...ORDER.ind, ...ORDER.win, ...ORDER.bolao, ...Object.keys(CATS)]);
  const issues = [];
  const keep = (list, ok, what) => { const all = Array.isArray(list) ? list : []; const good = all.filter(x => { try { return x && ok(x); } catch { return false; } }); if (good.length < all.length) issues.push(`${all.length - good.length} ${what}`); return good; };
  const voters = keep(d.voters, x => x.id, 'votantes sem identificação');
  const regs = keep(d.regs, x => x.voter_id && PHASES.has(x.phase), 'cadastros com fase desconhecida');
  const votes = keep(d.votes, x => x.voter_id && PHASES.has(x.phase) && cats.has(x.category) && typeof x.value === 'string' && x.value.trim() && Number.isFinite(+x.position), 'votos com categoria, fase ou valor inválido');
  const finalists = keep(d.finalists, x => cats.has(x.category) && typeof x.value === 'string' && x.value.trim(), 'finalistas inválidos');
  if (!d.settings) issues.push('configurações não encontradas (usando o padrão; salve as configurações de novo)');
  // quem vota: votos de quem as regras de agora não deixam votar ficam de fora da apuração (não somem do banco).
  // Votos de planilha sem e-mail não têm como ser conferidos: contam.
  const email = new Map(voters.map(x => [x.id, x.email]));
  const el = { rules: d.rules || [], members: d.members || [] };
  const outIds = new Set(el.rules.length ? votes.filter(x => x.status === 'valid' && email.get(x.voter_id) && !canVote(el, x.phase, x.category, email.get(x.voter_id))).map(x => x.id) : []);
  return { ...d, voters, regs, votes, finalists, outIds, settings: { ...SETTINGS_DEFAULT, ...(d.settings || {}) }, issues };
}

// Cédulas válidas de uma fase/categoria: [{voter_id, values[], updated_at}]
export function ballots(data, phase, category) {
  const okReg = new Set(data.regs.filter(g => g.phase === phase && g.status === 'valid').map(g => g.voter_id));
  const by = new Map();
  data.votes.filter(x => x.phase === phase && x.category === category && x.status === 'valid' && okReg.has(x.voter_id) && !data.outIds?.has(x.id))
    .sort((a, b) => a.position - b.position)
    .forEach(x => { const b = by.get(x.voter_id) || { voter_id: x.voter_id, values: [], updated_at: x.updated_at }; b.values.push(canonical(category, x.value)); if (x.updated_at > b.updated_at) b.updated_at = x.updated_at; by.set(x.voter_id, b); });
  return [...by.values()];
}

// Indicações (STV), com o número de finalistas de cada categoria. Uma categoria que se divide (Roteiro) gera uma
// lista para cada parte: cada indicação vai para a parte do tipo dela (Original ou Adaptado; sem tipo, a primeira).
// como os finalistas saem das indicações: preferencial (STV, o padrão) ou os mais citados
const pick = k => (CATS[k]?.indic === 'mais' ? mentions : stv);
export function nominations(data, nOf = finCount) {
  const out = {};
  for (const k of ORDER.ind) {
    const bl = ballots(data, 'ind', k).map(b => b.values);
    const parts = CATS[k].divide;
    if (parts?.length) {
      for (const t of parts) {
        const filtered = bl.map(b => b.filter(v => ROTEIRO_TIPO[v] === t || (!parts.includes(ROTEIRO_TIPO[v]) && t === parts[0]))).filter(b => b.length);
        out[t] = { ...pick(k)(filtered, nOf(t)), first: plurality(filtered), ballots: filtered.length };
      }
    } else out[k] = { ...pick(k)(bl, nOf(k)), first: plurality(bl), ballots: bl.length };
  }
  return out;
}

// O caminho de cada categoria: indicações → as fases novas em que ela está (pré-listas) → finalistas.
// Cada etapa apura como as indicações (preferencial ou os mais citados), com as vagas da etapa seguinte: o tamanho da
// lista da próxima fase nova ou, na última etapa, o número de finalistas.
//   ind[k]          a apuração das indicações (com as vagas da primeira etapa depois dela)
//   tallies[f][k]   a apuração da fase nova f
//   lists[f][k]     quem entra na lista da fase f (a apuração da etapa anterior)
//   noms[k]         de onde saem os finalistas (a última etapa), no mesmo formato de antes
export function stages(data) {
  const nextAt = (k, i) => XPHASES.slice(i).find(f => (ORDER[f.code] || []).includes(k));
  const seats = (k, i) => nextAt(k, i)?.size || finCount(k);
  const ind = nominations(data, k => seats(k, 0));
  const prev = { ...ind }; const tallies = {}; const lists = {};
  XPHASES.forEach((f, i) => {
    tallies[f.code] = {}; lists[f.code] = {};
    for (const k of ORDER[f.code] || []) {
      lists[f.code][k] = prev[k] || null;
      const bl = ballots(data, f.code, k).map(b => b.values);
      prev[k] = tallies[f.code][k] = { ...pick(k)(bl, seats(k, i + 1)), first: plurality(bl), ballots: bl.length, from: f.code };
    }
  });
  return { ind, tallies, lists, noms: prev };
}
// quem entra numa lista: os escolhidos e, num empate na última vaga, todos os empatados (o app não desempata)
export const listOfStage = r => (r ? [...new Set([...(r.elected || []), ...(r.tie?.among || [])])] : []);

// Empate na vitória: o admin pode escolher um vencedor (guardado na linha '#desempate' da apresentação, só do admin).
// Sem escolha, todos os empatados vencem. A escolha só vale enquanto o escolhido continuar entre os empatados.
export const TIE_KEY = '#desempate';
const WINPICK = {};
export function setWinPicks(rows) {
  for (const k of Object.keys(WINPICK)) delete WINPICK[k];
  for (const r of rows || []) if (r?.value === TIE_KEY && r.title) WINPICK[r.category] = r.title;
}
export const winPick = k => WINPICK[k] || '';
// Vencedores, pela regra de cada categoria: ranking com eliminação, ranking por pontos ou o mais votado.
// Empate na vitória vale: o app não desempata; tied traz todos os vencedores (winner é o primeiro deles), a não ser que
// o admin tenha escolhido um (chosen guarda os empatados de antes).
// Nas indicações, o empate que decide a última vaga fica em noms[k].tie, para o admin escolher em Finalistas.
export function winners(data, noms) {
  const out = winnersRaw(data, noms);
  for (const [k, r] of Object.entries(out)) {
    const p = WINPICK[k]; if (!r.tie || !p) continue;
    const v = r.tied.find(x => norm(x) === norm(p)); if (!v) continue;
    out[k] = { ...r, winner: v, tie: false, tied: [], chosen: r.tied };
  }
  return out;
}
function winnersRaw(data, noms) {
  const out = {};
  for (const k of ORDER.win) {
    const bl = ballots(data, 'win', k).map(b => b.values);
    const how = CATS[k].voto;
    if (how === 'ranking') { const r = irv(bl); out[k] = { winner: r.winner, rounds: r.rounds, transfers: r.transfers, tie: r.tie, tied: r.tied || [], ballots: bl.length, counts: r.rounds[0] || [] }; continue; }
    const counts = how === 'pontos' ? borda(bl, finCount(k)) : plurality(bl);
    const tie = counts.length > 1 && counts[0].votes === counts[1].votes;
    const tied = tie ? counts.filter(c => c.votes === counts[0].votes).map(c => c.value) : [];
    out[k] = { winner: counts[0]?.value || null, counts, tie, tied, ballots: bl.length, points: how === 'pontos' };
  }
  return out;
}

// Bolão: 1 ponto por acerto; desempate pelo horário da última alteração (quem fechou antes).
// os vencedores de uma categoria: um só ou, num empate, todos os empatados
export const winnersOf = w => (w?.tie && w.tied?.length ? w.tied : w?.winner ? [w.winner] : []);
export function bolaoBoard(data, wins) {
  const regs = data.regs.filter(g => g.phase === 'bolao' && g.status === 'valid');
  return regs.map(g => {
    let pts = 0; let last = g.created_at;
    for (const k of ORDER.bolao) {
      const b = ballots(data, 'bolao', k).find(x => x.voter_id === g.voter_id);
      if (!b) continue;
      if (b.updated_at > last) last = b.updated_at;
      if (winnersOf(wins[k]).some(w => norm(b.values[0]) === norm(w))) pts++; // num empate, acertar qualquer um dos vencedores vale
    }
    return { name: g.full_name, voter_id: g.voter_id, pts, last };
  }).sort((a, b) => (b.pts - a.pts) || (a.last < b.last ? -1 : 1));
}
