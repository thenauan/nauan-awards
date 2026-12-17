// ===== Quem vota: bancadas e regras de cada fase e categoria =====
// A mesma regra do banco (private.can_vote em supabase/11_fases_bancadas.sql). Aqui ela serve à demonstração
// (mock.js), à apuração do painel (votos de quem saiu da bancada ficam de fora, sem apagar) e às telas do admin.
// Quem decide de verdade é o banco: esconder na tela não basta.
//
// rules:   [{ phase, category ('' = a fase toda), mode: 'todos' | 'bancadas' | 'pessoas', group_ids, include, exclude }]
// members: [{ group_id, email }]
// A regra da categoria (se houver) vale no lugar da regra da fase; sem nenhuma, todos votam.
// "Excluir" na fase tira a pessoa de todas as categorias; "incluir" libera mesmo fora das bancadas.
export const MODES = { todos: 'Todo mundo', bancadas: 'Só algumas bancadas', pessoas: 'Só pessoas escolhidas' };
const mail = e => String(e || '').trim().toLowerCase();
export const ruleOf = (rules, phase, category = '') => (rules || []).find(r => r.phase === phase && (r.category || '') === (category || '')) || null;

export function canVote({ rules, members }, phase, category, email) {
  const em = mail(email);
  const ph = ruleOf(rules, phase, '');
  if (ph && (ph.exclude || []).includes(em)) return false;
  const r = (category && ruleOf(rules, phase, category)) || ph;
  if (!r) return true;
  if ((r.exclude || []).includes(em)) return false;
  if ((r.include || []).includes(em)) return true;
  if (r.mode === 'todos') return true;
  if (r.mode === 'bancadas') return (members || []).some(m => m.email === em && (r.group_ids || []).includes(m.group_id));
  return false;
}

// a fase (ou a categoria) tem alguma restrição?
export const isOpen = r => !r || (r.mode === 'todos' && !(r.exclude || []).length);

// os e-mails que precisam de código de convite: quem está numa bancada ou numa lista de pessoas
export function inviteEmails({ rules, members }) {
  const out = new Set((members || []).map(m => mail(m.email)));
  (rules || []).forEach(r => (r.include || []).forEach(e => out.add(mail(e))));
  out.delete('');
  return [...out].sort();
}

// e-mails digitados ou colados (um por linha, ou separados por vírgula, ponto e vírgula ou espaço)
export const parseEmails = text => [...new Set(String(text || '').split(/[\s,;]+/).map(mail).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)))];
