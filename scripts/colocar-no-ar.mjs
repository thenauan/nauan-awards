// Instalador: coloca a premiação no ar quase sozinho.
//  1. Supabase: cria o projeto (ou usa o que já está ligado), roda o banco (supabase/instalar.sql), configura o login
//     e os endereços dos e-mails e preenche o web/js/config.js com a chave pública.
//  2. GitHub (opcional): cria o repositório, envia os arquivos e liga o GitHub Pages.
// No fim, mostra o link do site e o código de administrador.
// As chaves de acesso (Supabase e GitHub) ficam só na memória enquanto ele roda: nada é salvo em arquivo.
// Uso: dois cliques em colocar-no-ar.bat (Windows), colocar-no-ar.command (Mac) ou sh colocar-no-ar.sh (Linux).
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import readline from 'node:readline';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
if (typeof fetch !== 'function') { console.log('\n  Este instalador precisa do Node.js 18 ou mais novo: atualize em https://nodejs.org e rode de novo.\n'); process.exit(1); }
const SB_API = process.env.NA_SUPABASE_API || 'https://api.supabase.com';
const GH_API = process.env.NA_GITHUB_API || 'https://api.github.com';
const GH_GIT = process.env.NA_GITHUB_GIT || 'https://github.com';
const CONFIG = join(ROOT, 'web', 'js', 'config.js');
const DEV = existsSync(join(ROOT, 'scripts', 'versao-limpa.mjs')); // pasta de desenvolvimento: publica a versão limpa
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- conversa no terminal ----------
const say = (s = '') => console.log('  ' + s);
const step = s => console.log('\n  ▸ ' + s);
const ok = s => console.log('    ✓ ' + s);
class Stop extends Error {}
const stop = msg => { throw new Stop(msg); };
let lines = null; // entrada por arquivo/pipe (testes): uma resposta por linha
async function ask(q, { hidden = false, def = '' } = {}) {
  const label = '  ' + q + (def ? ` [${def}]` : '') + ': ';
  if (!process.stdin.isTTY) {
    if (!lines) { let t = ''; for await (const c of process.stdin) t += c; lines = t.split(/\r?\n/); }
    process.stdout.write(label + (hidden ? '(oculto)' : '') + '\n');
    return (lines.shift() ?? '').trim() || def;
  }
  return new Promise(res => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = s => { if (s.startsWith(label) || s === '\r\n' || s === '\n') rl.output.write(s); else rl.output.write('•'); };
    rl.question(label, a => { rl.close(); res(a.trim() || def); });
  });
}
const yes = async (q, def = 's') => /^s/i.test(await ask(q + ' (s/n)', { def }));

// ---------- Supabase (Management API) ----------
let SBT = '';
async function sb(path, { method = 'GET', body } = {}) {
  const r = await fetch(SB_API + path, { method, headers: { Authorization: 'Bearer ' + SBT, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) { const e = new Error((j && (j.message || j.msg || j.error)) || t || r.statusText); e.status = r.status; throw e; }
  return j;
}
const sql = (ref, query) => sb(`/v1/projects/${ref}/database/query`, { method: 'POST', body: { query } });

async function readConfig() {
  const t = await readFile(CONFIG, 'utf8');
  const url = (t.match(/SUPABASE_URL\s*=\s*'([^']*)'/) || [])[1] || '';
  const key = (t.match(/SUPABASE_ANON_KEY\s*=\s*'([^']*)'/) || [])[1] || '';
  const ref = (url.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1] || '';
  return { t, url, key, ref: /SEU-PROJETO/.test(url) ? '' : ref };
}
async function writeConfig(ref, key) {
  let { t } = await readConfig();
  t = t.replace(/(SUPABASE_URL\s*=\s*')[^']*'/, `$1https://${ref}.supabase.co'`).replace(/(SUPABASE_ANON_KEY\s*=\s*')[^']*'/, `$1${key}'`);
  await writeFile(CONFIG, t);
}

async function createProject() {
  const orgs = await sb('/v1/organizations');
  if (!orgs?.length) stop('Sua conta do Supabase ainda não tem uma organização. Entre em supabase.com, crie uma (é grátis) e rode de novo.');
  let org = orgs[0];
  if (orgs.length > 1) {
    orgs.forEach((o, i) => say(`${i + 1}. ${o.name}`));
    org = orgs[(parseInt(await ask('Em qual organização criar', { def: '1' }), 10) || 1) - 1] || orgs[0];
  }
  const name = await ask('Nome do projeto no Supabase', { def: basename(ROOT).replace(/-limpo$/, '') });
  say('Região: sa-east-1 é São Paulo. Outras: us-east-1 (EUA), eu-west-2 (Londres), ap-southeast-1 (Singapura).');
  const region = await ask('Região', { def: 'sa-east-1' });
  const db_pass = randomBytes(18).toString('base64url'); // o app não usa a senha do banco; dá para trocar no painel do Supabase
  step('Criando o projeto no Supabase…');
  let p;
  try { p = await sb('/v1/projects', { method: 'POST', body: { name, organization_slug: org.slug || org.id, region, db_pass } }); }
  catch (e) {
    if (e.status >= 500 || /limit|maximum|free/i.test(e.message)) throw e;
    p = await sb('/v1/projects', { method: 'POST', body: { name, organization_id: org.id, region, db_pass } });
  }
  ok(`Projeto criado: ${p.name} (${p.id || p.ref})`);
  return p.id || p.ref;
}
async function waitReady(ref) {
  step('Esperando o banco ficar pronto (costuma levar de 1 a 3 minutos)…');
  for (let i = 0; i < 90; i++) {
    const p = await sb(`/v1/projects/${ref}`).catch(() => null);
    if (p?.status === 'ACTIVE_HEALTHY') { try { await sql(ref, 'select 1'); ok('Banco pronto.'); return; } catch {} }
    if (p?.status === 'INACTIVE' || p?.status === 'PAUSED') {
      say('O projeto está pausado (o plano grátis pausa projetos parados). Reativando…');
      await sb(`/v1/projects/${ref}/restore`, { method: 'POST' }).catch(() => {});
    }
    process.stdout.write(i % 6 === 5 ? '.\n' : '.');
    await wait(10000);
  }
  stop('O banco demorou demais para ficar pronto. Rode o instalador de novo daqui a pouco: ele continua de onde parou.');
}
async function publicKey(ref) {
  const keys = await sb(`/v1/projects/${ref}/api-keys`);
  const k = keys.find(x => x.type === 'publishable') || keys.find(x => x.name === 'anon');
  if (!k?.api_key || /service_role|secret/i.test(k.name + ' ' + (k.type || ''))) stop('Não achei a chave pública do projeto.');
  return k.api_key;
}

// ---------- GitHub ----------
let GHT = '';
async function gh(path, { method = 'GET', body } = {}) {
  const r = await fetch(GH_API + path, { method, headers: { Authorization: 'Bearer ' + GHT, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'premiacao-instalador' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {}
  if (!r.ok) { const e = new Error((j && j.message) || t || r.statusText); e.status = r.status; throw e; }
  return j;
}
const git = (cwd, args, quiet = true) => execFileSync('git', args, { cwd, stdio: quiet ? 'pipe' : 'inherit', encoding: 'utf8' });
const hide = s => String(s).split(GHT).join('***');

async function publish(owner, repo, pagesUrl) {
  // na pasta de desenvolvimento, publica a versão limpa (sem a demonstração e os rascunhos)
  let dir = ROOT;
  if (DEV) {
    step('Gerando a versão limpa para publicar…');
    execFileSync(process.execPath, [join(ROOT, 'scripts', 'versao-limpa.mjs')], { stdio: 'pipe' });
    dir = resolve(ROOT, '..', basename(ROOT) + '-limpo');
    ok('Versão limpa pronta.');
  }
  step('Enviando os arquivos para o GitHub…');
  try { git(dir, ['--version']); } catch { stop('Para enviar ao GitHub, instale o Git (git-scm.com) e rode de novo.'); }
  if (!existsSync(join(dir, '.git'))) git(dir, ['init', '-q', '-b', 'main']);
  const me = await gh('/user');
  try { git(dir, ['config', 'user.name']); } catch { git(dir, ['config', 'user.name', me.name || me.login]); }
  try { git(dir, ['config', 'user.email']); } catch { git(dir, ['config', 'user.email', `${me.id}+${me.login}@users.noreply.github.com`]); }
  git(dir, ['add', '-A']);
  // no Mac e no Linux, os atalhos (.command e .sh) precisam poder ser executados
  const runnable = (await readdir(dir)).filter(f => /\.(command|sh)$/.test(f)).concat((await readdir(join(dir, 'scripts')).catch(() => [])).filter(f => f.endsWith('.sh')).map(f => 'scripts/' + f));
  if (runnable.length) try { git(dir, ['update-index', '--chmod=+x', ...runnable]); } catch {}
  try { git(dir, ['commit', '-q', '-m', 'Atualização da premiação']); } catch { /* nada mudou */ }
  try { git(dir, ['push', '-q', `${GH_GIT.replace('://', `://x-access-token:${GHT}@`)}/${owner}/${repo}.git`, 'HEAD:main']); }
  catch (e) {
    const m = hide(e.stderr || e.message);
    if (/rejected|fetch first|non-fast-forward/i.test(m)) stop('O repositório no GitHub tem arquivos que esta pasta não tem. Use um repositório novo (vazio) ou baixe o atual antes.');
    if (/workflow/i.test(m)) stop('A chave do GitHub precisa da permissão "workflow" (além de "repo"). Crie outra com as duas marcadas.');
    stop('Não deu para enviar ao GitHub: ' + m.trim().split('\n').pop());
  }
  ok('Arquivos enviados.');
  step('Ligando o GitHub Pages…');
  let created = false;
  const pages = await gh(`/repos/${owner}/${repo}/pages`).catch(e => (e.status === 404 ? null : Promise.reject(e)));
  if (!pages) { await gh(`/repos/${owner}/${repo}/pages`, { method: 'POST', body: { build_type: 'workflow' } }); created = true; }
  else if (pages.build_type !== 'workflow') await gh(`/repos/${owner}/${repo}/pages`, { method: 'PUT', body: { build_type: 'workflow' } });
  // o envio pode ter chegado antes do Pages ligado: publica de novo
  if (created) { await wait(3000); await gh(`/repos/${owner}/${repo}/actions/workflows/pages.yml/dispatches`, { method: 'POST', body: { ref: 'main' } }).catch(() => {}); }
  await gh(`/repos/${owner}/${repo}`, { method: 'PATCH', body: { homepage: pagesUrl } }).catch(() => {});
  ok('GitHub Pages ligado. O site fica pronto em 1 ou 2 minutos.');
}

// ---------- o roteiro ----------
async function main() {
  console.log('\n  ==============================================');
  console.log('   Colocar a premiação no ar');
  console.log('  ==============================================');
  say('Este instalador cria e configura o banco no Supabase e, se você quiser, publica o site no GitHub Pages.');
  say('Ele pede chaves de acesso: elas ficam só na memória enquanto ele roda e não são salvas em lugar nenhum.');

  // 1. Supabase
  step('Supabase');
  say('1. Entre em https://supabase.com (crie a conta, se ainda não tiver; é grátis).');
  say('2. Abra https://supabase.com/dashboard/account/tokens e clique em "Generate new token".');
  say('3. Dê um nome qualquer (por exemplo, instalador), clique em "Generate token" e copie a chave (começa com sbp_).');
  SBT = await ask('Cole aqui a chave do Supabase', { hidden: true });
  if (!SBT) stop('Sem a chave do Supabase não dá para continuar.');
  try { await sb('/v1/organizations'); } catch (e) { stop(e.status === 401 ? 'Essa chave do Supabase não funcionou. Confira se copiou inteira (começa com sbp_) e rode de novo.' : 'Não deu para falar com o Supabase: ' + e.message); }
  ok('Chave aceita.');

  const cur = await readConfig();
  let ref = '';
  if (cur.ref) {
    const has = await sb(`/v1/projects/${cur.ref}`).then(() => true, () => false);
    if (has) {
      say(`Este site já está ligado ao projeto ${cur.ref}.`);
      if (await yes('Usar esse mesmo projeto (atualiza o banco sem apagar nada)?')) ref = cur.ref;
    } else say(`O projeto do config.js (${cur.ref}) não está na sua conta: vou criar um novo.`);
  }
  if (!ref) ref = await createProject();
  await waitReady(ref);

  step('Preparando o banco (tabelas, regras e funções)…');
  const all = await readFile(join(ROOT, 'supabase', 'instalar.sql'), 'utf8').catch(() => null);
  if (!all) stop('Não achei o arquivo supabase/instalar.sql nesta pasta.');
  try { await sql(ref, all); } catch (e) { stop('O banco recusou o supabase/instalar.sql: ' + e.message); }
  const code = (await sql(ref, "select value from private.secrets where name = 'admin_code'").catch(() => []))?.[0]?.value || '';
  ok('Tabelas, regras e funções prontas.');

  const key = await publicKey(ref);
  await writeConfig(ref, key);
  ok('web/js/config.js preenchido com o endereço e a chave pública (a chave secreta nunca vai para o site).');

  // 2. GitHub (opcional)
  step('GitHub (para publicar o site)');
  say('Se quiser que eu publique o site no GitHub Pages:');
  say('1. Entre em https://github.com (crie a conta, se ainda não tiver).');
  say('2. Abra https://github.com/settings/tokens/new');
  say('3. Em "Note", escreva instalador; em "Expiration", 7 days; marque "repo" e "workflow"; clique em "Generate token" e copie (começa com ghp_).');
  say('Para pular esta parte, só aperte Enter.');
  GHT = await ask('Cole aqui a chave do GitHub', { hidden: true });
  let site = '';
  if (GHT) {
    let me; try { me = await gh('/user'); } catch (e) { stop(e.status === 401 ? 'Essa chave do GitHub não funcionou. Confira se copiou inteira e rode de novo.' : 'Não deu para falar com o GitHub: ' + e.message); }
    ok(`Conta do GitHub: ${me.login}`);
    // sugestão: o nome da pasta, sem "-limpo" nem a versão do zip baixado (MyAwards-2026.12.14 → myawards)
    const sug = basename(ROOT).replace(/-limpo$/, '').replace(/-(main|master)$/i, '').replace(/[-_ ]*v?\d+(\.\d+)+$/, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'minha-premiacao';
    const repo = await ask('Nome do repositório', { def: sug });
    const exists = await gh(`/repos/${me.login}/${repo}`).then(() => true, e => (e.status === 404 ? false : Promise.reject(e)));
    const owner = me.login, low = owner.toLowerCase();
    site = repo.toLowerCase() === `${low}.github.io` ? `https://${low}.github.io/` : `https://${low}.github.io/${repo}/`;
    if (!exists) {
      step('Criando o repositório…');
      await gh('/user/repos', { method: 'POST', body: { name: repo, homepage: site, has_wiki: false, private: false, description: 'Premiação de cinema: votação online, painel do admin e cerimônia ao vivo.' } });
      ok(`Repositório criado: github.com/${owner}/${repo} (público: o GitHub Pages grátis só publica repositório público; os votos e cadastros ficam no Supabase, não no GitHub).`);
    } else ok(`Usando o repositório que já existe: github.com/${owner}/${repo}`);
    await publish(owner, repo, site);
  } else {
    say('Sem problemas. Se já sabe qual vai ser o link do site, digite (assim os e-mails de confirmação levam para ele).');
    site = await ask('Link do site (Enter para pular)');
    if (site && !site.endsWith('/')) site += '/';
  }

  // 3. login e e-mails
  step('Configurando o login e os e-mails…');
  const auth = { external_email_enabled: true, mailer_autoconfirm: false, external_anonymous_users_enabled: false, disable_signup: false };
  if (site) Object.assign(auth, { site_url: site, uri_allow_list: site + '**' });
  try { await sb(`/v1/projects/${ref}/config/auth`, { method: 'PATCH', body: auth }); ok(site ? `Os links dos e-mails levam para ${site}` : 'Login por e-mail e senha, com confirmação do e-mail.'); }
  catch (e) { say('Aviso: não deu para ajustar o login sozinho (' + e.message + '). Veja o passo do README "Authentication → URL Configuration".'); }

  // fim
  console.log('\n  ==============================================');
  console.log('   Pronto!');
  console.log('  ==============================================');
  if (site) { say('Site (mande para quem vota):  ' + site); say('Painel do admin:              ' + site + 'admin.html'); }
  else say('O site é a pasta web: publique onde quiser (veja o README) e abra o admin.html.');
  if (code) say('Código de administrador:      ' + code + '   (anote: ele não chega por e-mail)');
  say('');
  say('No painel, digite o seu e-mail e escolha uma senha (ele cria a conta sozinho), toque no link do e-mail e digite o código.');
  say('Depois, se quiser, apague as chaves que você criou (elas não ficaram salvas aqui):');
  say('  Supabase: https://supabase.com/dashboard/account/tokens   GitHub: https://github.com/settings/tokens');
  if (DEV && GHT) say('(Nesta pasta de desenvolvimento, o config.js foi preenchido aqui e na versão limpa.)');
}

main().then(() => process.exit(0), e => {
  console.log('\n  ✗ ' + (e instanceof Stop ? e.message : 'Algo deu errado: ' + hide(e.message)));
  console.log('    Pode rodar o instalador de novo: ele não apaga nada e continua de onde parou.\n');
  process.exit(1);
});
