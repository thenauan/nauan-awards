// Apuração: voto simples, segundo turno instantâneo (Melhor Filme final) e voto único transferível (indicações).
import { norm } from './util.js';

const key = v => norm(v);
// "A, B e C"
const andJ = a => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '');

// ballots: array de arrays ordenados (cada cédula). Retorna contagem dos 1º lugares.
export function plurality(ballots) {
  const c = new Map(); const label = new Map();
  ballots.forEach(b => { if (!b.length) return; const k = key(b[0]); label.set(k, b[0]); c.set(k, (c.get(k) || 0) + 1); });
  return [...c.entries()].map(([k, n]) => ({ value: label.get(k), votes: n })).sort((a, b) => b.votes - a.votes);
}

// Pontos (contagem de Borda): numa cédula ordenada, o 1º vale n pontos, o 2º n − 1… (n = número de finalistas)
export function borda(ballots, n) {
  const c = new Map(); const label = new Map();
  ballots.forEach(b => b.slice(0, n).forEach((v, i) => { const k = key(v); label.set(k, v); c.set(k, (c.get(k) || 0) + (n - i)); }));
  return [...c.entries()].map(([k, p]) => ({ value: label.get(k), votes: p })).sort((a, b) => b.votes - a.votes);
}

// IRV: elimina o menos votado até alguém ter mais da metade.
// transfers[i]: quem saiu na rodada i, com quantos votos, e para onde foram (o que sobra é "esgotado":
// cédulas sem mais nenhuma escolha na disputa).
export function irv(ballots) {
  const rounds = []; const transfers = []; const out = new Set(); const label = new Map();
  ballots.forEach(b => b.forEach(v => label.set(key(v), v)));
  const top = b => b.map(key).find(k => !out.has(k));
  while (true) {
    const c = new Map();
    let total = 0;
    ballots.forEach(b => { const v = top(b); if (v) { c.set(v, (c.get(v) || 0) + 1); total++; } });
    label.forEach((_, k) => { if (!out.has(k) && !c.has(k)) c.set(k, 0); });
    const row = [...c.entries()].map(([k, n]) => ({ value: label.get(k), votes: n })).sort((a, b) => b.votes - a.votes);
    rounds.push(row);
    if (!row.length) return { winner: null, rounds, transfers, tie: false };
    if (row[0].votes * 2 > total || row.length === 1) return { winner: row[0].value, rounds, transfers, tie: false, tied: [] };
    const min = row[row.length - 1].votes;
    const lows = row.filter(r => r.votes === min);
    // todos empatados: é empate de verdade (o app não escolhe; todos os empatados vencem)
    if (lows.length === row.length) return { winner: row[0].value, rounds, transfers, tie: true, tied: row.map(r => r.value) };
    // quem não teve nenhum voto sai de uma vez só, na mesma rodada (não há votos para transferir)
    if (min === 0 && lows.length < row.length) {
      lows.forEach(l => out.add(key(l.value)));
      transfers.push({ out: andJ(lows.map(l => l.value)), outs: lows.map(l => l.value), votes: 0, total, to: [], exhausted: 0, many: lows.length });
      continue;
    }
    // empate entre os últimos: saem todos juntos (o app nunca escolhe um deles); sobra pelo menos um na disputa
    const lk = new Set(lows.map(l => key(l.value)));
    const mine = ballots.filter(b => lk.has(top(b)));
    lk.forEach(k => out.add(k));
    const to = new Map(); let exhausted = 0;
    mine.forEach(b => { const n = top(b); if (n) to.set(n, (to.get(n) || 0) + 1); else exhausted++; });
    transfers.push({ out: andJ(lows.map(l => l.value)), outs: lows.map(l => l.value), votes: lows.reduce((a, l) => a + l.votes, 0), total, to: [...to.entries()].map(([k, n]) => ({ value: label.get(k), votes: n })).sort((a, b) => b.votes - a.votes), exhausted, ...(lows.length > 1 ? { many: lows.length } : {}) });
  }
}

// STV (cota Droop, transferência fracionada do excedente) para escolher `seats` indicados.
// Os mais citados: cada nome numa cédula vale 1, em qualquer posição; entram os N com mais citações
// Empate na última vaga: o app não escolhe; devolve os empatados em tie, para o admin decidir. Mesmo formato do STV.
export function mentions(ballots, seats) {
  const c = new Map(); const label = new Map(); const first = new Map();
  ballots.forEach(b => { new Set(b.map(key)).forEach(k => c.set(k, (c.get(k) || 0) + 1)); b.forEach(v => label.set(key(v), v)); if (b.length) first.set(key(b[0]), (first.get(key(b[0])) || 0) + 1); });
  const row = [...c.entries()].sort((a, b) => b[1] - a[1] || (first.get(b[0]) || 0) - (first.get(a[0]) || 0)).map(([k, n]) => ({ value: label.get(k), votes: n }));
  let elected = row.slice(0, seats).map(x => x.value); let tie = null;
  if (row.length > seats && row[seats - 1].votes === row[seats].votes) {
    const v = row[seats - 1].votes; const sure = row.filter(x => x.votes > v).map(x => x.value);
    tie = { seats: seats - sure.length, among: row.filter(x => x.votes === v).map(x => x.value) }; elected = sure;
  }
  return { elected, tie, rounds: [{ quota: 0, row }], quota: 0, mentions: true };
}
export function stv(ballots, seats) {
  const label = new Map(); ballots.forEach(b => b.forEach(v => label.set(key(v), v)));
  const cands = new Set(label.keys());
  const elected = []; const out = new Set(); const rounds = [];
  let pile = ballots.filter(b => b.length).map(b => ({ prefs: b.map(key), w: 1 }));
  const quota = Math.floor(pile.length / (seats + 1)) + 1;
  const top = p => p.prefs.find(k => !out.has(k) && !elected.includes(k));
  while (elected.length < seats) {
    const remaining = [...cands].filter(k => !out.has(k) && !elected.includes(k));
    if (!remaining.length) break;
    if (remaining.length <= seats - elected.length) { elected.push(...remaining); break; }
    const c = new Map(remaining.map(k => [k, 0]));
    pile.forEach(p => { const t = top(p); if (t) c.set(t, c.get(t) + p.w); });
    const row = [...c.entries()].map(([k, n]) => ({ value: label.get(k), votes: +n.toFixed(3) })).sort((a, b) => b.votes - a.votes);
    rounds.push({ quota, row });
    const winners = [...c.entries()].filter(([, n]) => n >= quota).sort((a, b) => b[1] - a[1]);
    if (winners.length) {
      const [k, n] = winners[0];
      elected.push(k);
      const factor = (n - quota) / n; // excedente transferido
      pile.forEach(p => { if (top(p) === undefined) return; });
      pile = pile.map(p => (p.prefs.find(x => !out.has(x) && !elected.slice(0, -1).includes(x)) === k ? { ...p, w: p.w * factor } : p));
    } else {
      const min = Math.min(...c.values());
      const lows = [...c.entries()].filter(([, n]) => n === min).map(([k]) => k);
      const left = seats - elected.length;
      // empate entre os últimos: se tirar todos ainda sobram candidatos para as vagas, saem todos juntos; se não,
      // o empate decide quem entra: o app para e devolve os empatados, para o admin escolher (o sistema não decide)
      if (lows.length > 1 && remaining.length - lows.length < left) {
        const sure = remaining.filter(k => !lows.includes(k));
        return { elected: [...elected, ...sure].map(k => label.get(k)), tie: { seats: left - sure.length, among: lows.map(k => label.get(k)) }, rounds, quota };
      }
      lows.forEach(k => out.add(k));
    }
  }
  return { elected: elected.map(k => label.get(k)), tie: null, rounds, quota };
}
