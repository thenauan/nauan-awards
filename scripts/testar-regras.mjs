// Testa a regra de quem vota (web/js/rules.js), a mesma que o banco confere. Uso: node scripts/testar-regras.mjs
const { canVote, inviteEmails, parseEmails, isOpen } = await import('../web/js/rules.js');
let f = 0; const ok = (c, m) => { if (!c) { f++; console.log('FALHOU', m); } };
const members = [{ group_id: 'g1', email: 'juri@exemplo.com' }];
const rules = [
  { phase: 'prel', category: '', mode: 'bancadas', group_ids: ['g1'], include: [], exclude: ['fora@exemplo.com'] },
  { phase: 'prel', category: 'filme', mode: 'todos', group_ids: [], include: [], exclude: [] },
  { phase: 'ind', category: 'br', mode: 'pessoas', group_ids: [], include: ['ana@exemplo.com'], exclude: [] },
];
const E = { rules, members };
ok(canVote(E, 'win', 'filme', 'a@exemplo.com'), 'sem regra: todos');
ok(canVote(E, 'prel', 'br', 'JURI@exemplo.com '), 'bancada (maiúsculas e espaço)');
ok(!canVote(E, 'prel', 'br', 'a@exemplo.com'), 'fora da bancada');
ok(canVote(E, 'prel', 'filme', 'a@exemplo.com'), 'categoria aberta substitui a fase');
ok(!canVote(E, 'prel', 'filme', 'fora@exemplo.com'), 'excluído na fase vale para a categoria');
ok(canVote(E, 'ind', 'br', 'ana@exemplo.com') && !canVote(E, 'ind', 'br', 'b@exemplo.com') && canVote(E, 'ind', 'filme', 'b@exemplo.com'), 'pessoas');
ok(JSON.stringify(inviteEmails(E)) === '["ana@exemplo.com","juri@exemplo.com"]', 'convites');
ok(JSON.stringify(parseEmails('A@exemplo.com; b@exemplo.com\nruim, a@exemplo.com')) === '["a@exemplo.com","b@exemplo.com"]', 'colar e-mails');
ok(isOpen(null) && !isOpen(rules[0]), 'isOpen');
console.log(f ? f + ' falharam' : 'rules.js: tudo ok');
process.exitCode = f ? 1 : 0;
