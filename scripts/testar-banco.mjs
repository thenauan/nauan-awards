// Testa os SQL do Supabase num Postgres local (PGlite), com um Supabase de mentira (auth, storage, papéis).
// Uso: npm install (uma vez, para o PGlite) e depois: node scripts/testar-banco.mjs
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const DIR = process.argv[2] || new URL('../supabase', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const files = readdirSync(DIR).filter(f => /^(0[1-9]|[1-9]\d)_.*\.sql$/.test(f)).sort();
const order = [...files.filter(f => !f.startsWith('07_')), ...files.filter(f => f.startsWith('07_'))];
const old = order.filter(f => !f.startsWith('11_'));
const db = new PGlite({ extensions: { pgcrypto, unaccent } });
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FALHOU:', m); } };
const run = async (sql, label) => { try { return await db.exec(sql); } catch (e) { console.log('ERRO em', label, ':', e.message); throw e; } };
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const ADMIN = '11111111-1111-1111-1111-111111111111';
// como o site (anon) ou como o admin logado (authenticated + uid)
async function as(role, fn) {
  await db.exec(`select set_config('test.uid', '${role === 'admin' ? ADMIN : ''}', false); set role ${role === 'admin' ? 'authenticated' : role};`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
const err = async (p) => { try { await p; return ''; } catch (e) { return e.message; } };
const rpc = (fn, args) => q(`select ${fn}(${args.map((_, i) => '$' + (i + 1)).join(',')}) as r`, args).then(r => r[0].r);

await db.exec(`
  create role anon; create role authenticated;
  create schema auth; create schema storage; create schema extensions;
  grant usage on schema auth, extensions to anon, authenticated;
  create table auth.users(id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
  create table storage.buckets(id text primary key, name text, public boolean);
  create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  insert into auth.users values ('${ADMIN}', 'adm@exemplo.com');
`);
for (const f of old) await run(readFileSync(join(DIR, f), 'utf8'), f);
await db.exec(`insert into admins values ('${ADMIN}')`);
// banco "de antes": indicações abertas, dois votantes com votos
await db.exec(`update settings set ind_start = now() - interval '1 day', ind_end = now() + interval '1 day'`);
await as('anon', async () => {
  await rpc('register_voter', ['ind', 'ana@exemplo.com', 'Ana Souza', '13579']);
  await rpc('save_category', ['ind', 'ana@exemplo.com', '13579', 'filme', '{Anora,Conclave}']);
  await rpc('register_voter', ['ind', 'bia@exemplo.com', 'Bia Lima', '24680']);
  await rpc('save_category', ['ind', 'bia@exemplo.com', '24680', 'br', '{Malu}']);
});
const before = (await q('select count(*)::int n from votes'))[0].n;
ok(before === 3, 'votos antes da migração = 3, veio ' + before);

// ---- a migração ----
await run(readFileSync(join(DIR, '11_fases_bancadas.sql'), 'utf8'), '11');
ok((await q('select count(*)::int n from votes'))[0].n === before, 'votos iguais depois do 11');
ok((await q(`select count(*)::int n from backups where reason like 'antes das fases%'`))[0].n === 1, 'cópia antes do 11');
// rodar tudo de novo (como o instalar.sql) não estraga nada
for (const f of order) await run(readFileSync(join(DIR, f), 'utf8'), f + ' (2ª vez)');
ok((await q('select count(*)::int n from votes'))[0].n === before, 'votos iguais depois de rodar tudo de novo');
ok((await q(`select count(*)::int n from backups where reason like 'antes das fases%'`))[0].n === 1, 'só uma cópia do 11');
ok((await q(`select count(*)::int n from pg_proc where proname = 'register_voter'`))[0].n === 1, 'uma versão só de register_voter');

// a premiação: Melhor Filme passa pela pré-lista; Brasileiro não
const award = { cats: [
  { k: 'filme', fases: ['ind', 'prel', 'win', 'bolao'], max: 10, fin: 5, voto: 'ranking' },
  { k: 'br', fases: ['ind', 'win', 'bolao'], max: 5, fin: 5, voto: 'simples' },
] };
await db.query('update settings set award = $1', [JSON.stringify(award)]);

// ---- regras sem nada configurado: como antes ----
await as('anon', async () => {
  const b = await rpc('get_ballot', ['ind', 'ana@exemplo.com', '13579']);
  ok(JSON.stringify(b['#cats'].sort()) === '["br","filme"]', 'sem regras: todas as categorias, veio ' + JSON.stringify(b['#cats']));
  ok(b.filme.length === 2, 'votos antigos continuam na cédula');
});

// ---- o site não lê nem muda o que é do admin ----
await as('anon', async () => {
  for (const t of ['vote_rules', 'voter_groups', 'group_members', 'phases']) ok(/permission denied/.test(await err(q(`select * from ${t}`))), 'anon não lê ' + t);
  ok(/permission denied/.test(await err(q(`insert into vote_rules(phase) values ('ind')`))), 'anon não grava regra');
  ok(/permission denied/.test(await err(rpc('invite_codes', [['x@exemplo.com']]))), 'anon não pede convites');
  ok(/permission denied/.test(await err(rpc('publish_phase_list', ['prel', '[]']))), 'anon não publica lista');
  ok(/permission denied/.test(await err(q(`select private.can_vote('ind','br','a@exemplo.com')`))), 'anon não chama can_vote');
  ok((await err(q('select * from phase_lists'))) === '', 'anon lê as listas');
});

// ---- admin monta: fase nova, bancada, convite, regras ----
let code = '';
await as('admin', async () => {
  await q(`insert into phases(code, name, position, start_at, end_at, size) values ('prel', 'Pré-lista', 1, now() - interval '1 hour', now() + interval '1 day', 6)`);
  const g = (await q(`insert into voter_groups(name) values ('Júri') returning id`))[0].id;
  await q(`insert into group_members values ($1, 'juri@exemplo.com')`, [g]);
  await q(`insert into vote_rules(phase, category, mode, group_ids) values ('prel', '', 'bancadas', array[$1]::uuid[])`, [g]);
  await q(`insert into vote_rules(phase, category, mode, include) values ('ind', 'br', 'pessoas', array['ana@exemplo.com'])`);
  code = (await rpc('invite_codes', [['juri@exemplo.com']]))[0].code;
  ok(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code), 'código de convite no formato, veio ' + code);
  await rpc('publish_phase_list', ['prel', JSON.stringify([1, 2, 3, 4, 5, 6].map(i => ({ category: 'filme', value: 'Filme ' + i, position: i })))]);
  const pub = (await rpc('public_settings', [])).phases;
  ok(pub.length === 1 && pub[0].code === 'prel', 'public_settings traz a fase nova');
});

await as('anon', async () => {
  // categoria restrita a pessoas: Bia não vota mais em Brasileiro (nem chamando o banco direto)
  ok(/sem_permissao_categoria/.test(await err(rpc('save_category', ['ind', 'bia@exemplo.com', '24680', 'br', '{Baby}']))), 'Bia barrada em br');
  ok((await err(rpc('save_category', ['ind', 'ana@exemplo.com', '13579', 'br', '{Baby}']))) === '', 'Ana (incluída) vota em br');
  const bb = await rpc('get_ballot', ['ind', 'bia@exemplo.com', '24680']);
  ok(JSON.stringify(bb['#cats']) === '["filme"]', 'Bia só vê filme, veio ' + JSON.stringify(bb['#cats']));
  // pré-lista: só a bancada, e só com o convite
  ok(/sem_categorias/.test(await err(rpc('register_voter', ['prel', 'ana@exemplo.com', 'Ana Souza', '13579', null]))), 'fora da bancada não se cadastra na pré-lista');
  ok(/convite_invalido/.test(await err(rpc('register_voter', ['prel', 'juri@exemplo.com', 'Jú Ri', '97531', null]))), 'sem convite: recusado');
  ok(/convite_invalido/.test(await err(rpc('register_voter', ['prel', 'juri@exemplo.com', 'Jú Ri', '97531', 'AAAA-AAAA']))), 'convite errado: recusado');
  ok((await err(rpc('register_voter', ['prel', 'juri@exemplo.com', 'Jú Ri', '97531', code.toLowerCase().replace('-', ' ')]))) === '', 'convite certo (sem traço, minúsculo): aceito');
  ok((await rpc('check_email', ['ind', 'juri@exemplo.com'])).invite === true, 'check_email avisa do convite');
  ok(/fora_da_lista/.test(await err(rpc('save_category', ['prel', 'juri@exemplo.com', '97531', 'filme', '{Anora}']))), 'fora da lista: recusado');
  ok(/itens_demais/.test(await err(rpc('save_category', ['prel', 'juri@exemplo.com', '97531', 'filme', '{"Filme 1","Filme 2","Filme 3","Filme 4","Filme 5","Filme 6"}']))), 'mais que o limite (5): recusado');
  ok((await err(rpc('save_category', ['prel', 'juri@exemplo.com', '97531', 'filme', '{"filme 2","Filme 1"}']))) === '', 'da lista (sem ligar para maiúsculas): aceito');
  ok(/categoria_invalida/.test(await err(rpc('save_category', ['prel', 'juri@exemplo.com', '97531', 'br', '{Malu}']))), 'categoria fora da fase: recusada');
  const jb = await rpc('get_ballot', ['prel', 'juri@exemplo.com', '97531']);
  ok(JSON.stringify(jb['#cats']) === '["filme"]' && jb.filme.length === 2, 'cédula da pré-lista');
});

// ---- excluir na fase vale para tudo; regra da categoria substitui a da fase ----
await as('admin', async () => {
  await q(`update vote_rules set exclude = array['juri@exemplo.com'] where phase = 'prel' and category = ''`);
  await q(`insert into vote_rules(phase, category, mode) values ('prel', 'filme', 'todos')`);
});
await as('anon', async () => {
  ok(/sem_permissao_categoria/.test(await err(rpc('save_category', ['prel', 'juri@exemplo.com', '97531', 'filme', '{"Filme 3"}']))), 'excluído na fase, mesmo com a categoria aberta a todos');
});
ok((await q(`select private.can_vote('prel', 'filme', 'qualquer@exemplo.com') v`))[0].v === true, 'categoria aberta a todos vale no lugar da fase');

// ---- fase com votos não é apagada; cópia e restauração guardam tudo ----
await as('admin', async () => {
  ok(/fase_com_votos/.test(await err(q(`delete from phases where code = 'prel'`))), 'fase com votos não é apagada');
  const id = await rpc('make_backup', ['teste']);
  await q(`update vote_rules set mode = 'todos'`);
  await rpc('restore_backup', [id]);
  ok((await q(`select count(*)::int n from vote_rules where mode <> 'todos'`))[0].n === 2, 'restauração trouxe as regras de volta');
  ok((await q(`select count(*)::int n from phase_lists`))[0].n === 6, 'restauração trouxe a lista');
  ok((await q(`select count(*)::int n from votes where phase = 'prel'`))[0].n === 2, 'restauração trouxe os votos da pré-lista');
  // uma cópia antiga (sem as tabelas novas) não apaga as fases nem as regras de agora
  const oldCopy = (await q(`select data - 'phases' - 'phase_lists' - 'voter_groups' - 'group_members' - 'vote_rules' as d from backups where id = $1`, [id]))[0].d;
  await rpc('restore_from_json', [JSON.stringify(oldCopy)]);
  ok((await q(`select count(*)::int n from phases`))[0].n === 1, 'cópia antiga mantém as fases');
});

console.log(`\n${passes} ok, ${fails} falharam`);
process.exit(fails ? 1 : 0);
