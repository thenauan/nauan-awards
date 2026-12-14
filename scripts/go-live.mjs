// Instalador: coloca a premiação no ar quase sozinho.
//  1. Supabase: cria o projeto (ou usa o que já está ligado), roda o banco (supabase/instalar.sql), configura o login
//     e os endereços dos e-mails e preenche o web/js/config.js com a chave pública.
//  2. GitHub (opcional): cria o repositório, envia os arquivos e liga o GitHub Pages.
// No fim, mostra o link do site e o código de administrador.
// As chaves de acesso (Supabase e GitHub) ficam só na memória enquanto ele roda: nada é salvo em arquivo.
// Uso: dois cliques em go-live.bat (Windows), go-live.command (Mac) ou sh go-live.sh (Linux).
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import readline from 'node:readline';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
if (typeof fetch !== 'function') { console.log('\n  This installer needs Node.js 18 or newer: update it at https://nodejs.org and run it again.\n'); process.exit(1); }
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
    process.stdout.write(label + (hidden ? '(hidden)' : '') + '\n');
    return (lines.shift() ?? '').trim() || def;
  }
  return new Promise(res => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = s => { if (s.startsWith(label) || s === '\r\n' || s === '\n') rl.output.write(s); else rl.output.write('•'); };
    rl.question(label, a => { rl.close(); res(a.trim() || def); });
  });
}
const yes = async (q, def = 'y') => /^[ys]/i.test(await ask(q + ' (y/n)', { def }));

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
  if (!orgs?.length) stop('Your Supabase account has no organization yet. Go to supabase.com, create one (it is free) and run this again.');
  let org = orgs[0];
  if (orgs.length > 1) {
    orgs.forEach((o, i) => say(`${i + 1}. ${o.name}`));
    org = orgs[(parseInt(await ask('Which organization should it go in', { def: '1' }), 10) || 1) - 1] || orgs[0];
  }
  const name = await ask('Project name on Supabase', { def: basename(ROOT).replace(/-limpo$/, '') });
  say('Region (pick the one closest to your guests): us-east-1 (USA), sa-east-1 (São Paulo, Brazil), eu-west-2 (London), ap-southeast-1 (Singapore).');
  const region = await ask('Region', { def: 'us-east-1' });
  const db_pass = randomBytes(18).toString('base64url'); // o app não usa a senha do banco; dá para trocar no painel do Supabase
  step('Creating the Supabase project…');
  let p;
  try { p = await sb('/v1/projects', { method: 'POST', body: { name, organization_slug: org.slug || org.id, region, db_pass } }); }
  catch (e) {
    if (e.status >= 500 || /limit|maximum|free/i.test(e.message)) throw e;
    p = await sb('/v1/projects', { method: 'POST', body: { name, organization_id: org.id, region, db_pass } });
  }
  ok(`Project created: ${p.name} (${p.id || p.ref})`);
  return p.id || p.ref;
}
async function waitReady(ref) {
  step('Waiting for the database to be ready (it usually takes 1 to 3 minutes)…');
  for (let i = 0; i < 90; i++) {
    const p = await sb(`/v1/projects/${ref}`).catch(() => null);
    if (p?.status === 'ACTIVE_HEALTHY') { try { await sql(ref, 'select 1'); ok('Database ready.'); return; } catch {} }
    if (p?.status === 'INACTIVE' || p?.status === 'PAUSED') {
      say('The project is paused (the free plan pauses idle projects). Restoring it…');
      await sb(`/v1/projects/${ref}/restore`, { method: 'POST' }).catch(() => {});
    }
    process.stdout.write(i % 6 === 5 ? '.\n' : '.');
    await wait(10000);
  }
  stop('The database took too long to be ready. Run the installer again in a little while: it picks up where it left off.');
}
async function publicKey(ref) {
  const keys = await sb(`/v1/projects/${ref}/api-keys`);
  const k = keys.find(x => x.type === 'publishable') || keys.find(x => x.name === 'anon');
  if (!k?.api_key || /service_role|secret/i.test(k.name + ' ' + (k.type || ''))) stop('Could not find the project\'s public key.');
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
    step('Building the clean version to publish…');
    execFileSync(process.execPath, [join(ROOT, 'scripts', 'versao-limpa.mjs')], { stdio: 'pipe' });
    dir = resolve(ROOT, '..', basename(ROOT) + '-limpo');
    ok('Clean version ready.');
  }
  step('Uploading the files to GitHub…');
  try { git(dir, ['--version']); } catch { stop('To upload to GitHub, install Git (git-scm.com) and run this again.'); }
  if (!existsSync(join(dir, '.git'))) git(dir, ['init', '-q', '-b', 'main']);
  const me = await gh('/user');
  try { git(dir, ['config', 'user.name']); } catch { git(dir, ['config', 'user.name', me.name || me.login]); }
  try { git(dir, ['config', 'user.email']); } catch { git(dir, ['config', 'user.email', `${me.id}+${me.login}@users.noreply.github.com`]); }
  git(dir, ['add', '-A']);
  // no Mac e no Linux, os atalhos (.command e .sh) precisam poder ser executados
  const runnable = (await readdir(dir)).filter(f => /\.(command|sh)$/.test(f)).concat((await readdir(join(dir, 'scripts')).catch(() => [])).filter(f => f.endsWith('.sh')).map(f => 'scripts/' + f));
  if (runnable.length) try { git(dir, ['update-index', '--chmod=+x', ...runnable]); } catch {}
  try { git(dir, ['commit', '-q', '-m', 'Update the awards site']); } catch { /* nada mudou */ }
  try { git(dir, ['push', '-q', `${GH_GIT.replace('://', `://x-access-token:${GHT}@`)}/${owner}/${repo}.git`, 'HEAD:main']); }
  catch (e) {
    const m = hide(e.stderr || e.message);
    if (/rejected|fetch first|non-fast-forward/i.test(m)) stop('The GitHub repository has files this folder does not have. Use a new (empty) repository or download the current one first.');
    if (/workflow/i.test(m)) stop('The GitHub key needs the "workflow" permission (besides "repo"). Create another one with both ticked.');
    stop('Could not upload to GitHub: ' + m.trim().split('\n').pop());
  }
  ok('Files uploaded.');
  step('Turning on GitHub Pages…');
  let created = false;
  const pages = await gh(`/repos/${owner}/${repo}/pages`).catch(e => (e.status === 404 ? null : Promise.reject(e)));
  if (!pages) { await gh(`/repos/${owner}/${repo}/pages`, { method: 'POST', body: { build_type: 'workflow' } }); created = true; }
  else if (pages.build_type !== 'workflow') await gh(`/repos/${owner}/${repo}/pages`, { method: 'PUT', body: { build_type: 'workflow' } });
  // o envio pode ter chegado antes do Pages ligado: publica de novo
  if (created) { await wait(3000); await gh(`/repos/${owner}/${repo}/actions/workflows/pages.yml/dispatches`, { method: 'POST', body: { ref: 'main' } }).catch(() => {}); }
  await gh(`/repos/${owner}/${repo}`, { method: 'PATCH', body: { homepage: pagesUrl } }).catch(() => {});
  ok('GitHub Pages is on. The site will be ready in 1 or 2 minutes.');
}

// ---------- o roteiro ----------
async function main() {
  console.log('\n  ==============================================');
  console.log('   Put your awards online');
  console.log('  ==============================================');
  say('This installer creates and sets up the database on Supabase and, if you want, publishes the site on GitHub Pages.');
  say('It asks for access keys: they only stay in memory while it runs and are not saved anywhere.');

  // 1. Supabase
  step('Supabase');
  say('1. Go to https://supabase.com (sign up if you do not have an account yet; it is free).');
  say('2. Open https://supabase.com/dashboard/account/tokens and click "Generate new token".');
  say('3. Give it any name (for example, installer), click "Generate token" and copy the key (it starts with sbp_).');
  SBT = await ask('Paste the Supabase key here', { hidden: true });
  if (!SBT) stop('Without the Supabase key the installer cannot go on.');
  try { await sb('/v1/organizations'); } catch (e) { stop(e.status === 401 ? 'That Supabase key did not work. Check that you copied all of it (it starts with sbp_) and run this again.' : 'Could not reach Supabase: ' + e.message); }
  ok('Key accepted.');

  const cur = await readConfig();
  let ref = '';
  if (cur.ref) {
    const has = await sb(`/v1/projects/${cur.ref}`).then(() => true, () => false);
    if (has) {
      say(`This site is already connected to the project ${cur.ref}.`);
      if (await yes('Use that same project (updates the database without deleting anything)?')) ref = cur.ref;
    } else say(`The project in config.js (${cur.ref}) is not in your account: a new one will be created.`);
  }
  if (!ref) ref = await createProject();
  await waitReady(ref);

  step('Preparing the database (tables, rules and functions)…');
  const all = await readFile(join(ROOT, 'supabase', 'instalar.sql'), 'utf8').catch(() => null);
  if (!all) stop('Could not find the file supabase/instalar.sql in this folder.');
  try { await sql(ref, all); } catch (e) { stop('The database rejected supabase/instalar.sql: ' + e.message); }
  const code = (await sql(ref, "select value from private.secrets where name = 'admin_code'").catch(() => []))?.[0]?.value || '';
  ok('Tables, rules and functions ready.');

  const key = await publicKey(ref);
  await writeConfig(ref, key);
  ok('web/js/config.js filled in with the address and the public key (the secret key never goes on the site).');

  // 2. GitHub (opcional)
  step('GitHub (to publish the site)');
  say('To have the site published on GitHub Pages:');
  say('1. Go to https://github.com (sign up if you do not have an account yet).');
  say('2. Open https://github.com/settings/tokens/new');
  say('3. Under "Note" type installer; under "Expiration" choose 7 days; tick "repo" and "workflow"; click "Generate token" and copy it (it starts with ghp_).');
  say('To skip this part, just press Enter.');
  GHT = await ask('Paste the GitHub key here', { hidden: true });
  let site = '';
  if (GHT) {
    let me; try { me = await gh('/user'); } catch (e) { stop(e.status === 401 ? 'That GitHub key did not work. Check that you copied all of it and run this again.' : 'Could not reach GitHub: ' + e.message); }
    ok(`GitHub account: ${me.login}`);
    // sugestão: o nome da pasta, sem "-limpo" nem a versão do zip baixado (MyAwards-2026.12.14 → myawards)
    const sug = basename(ROOT).replace(/-limpo$/, '').replace(/-(main|master)$/i, '').replace(/[-_ ]*v?\d+(\.\d+)+$/, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-awards';
    const repo = await ask('Repository name', { def: sug });
    const exists = await gh(`/repos/${me.login}/${repo}`).then(() => true, e => (e.status === 404 ? false : Promise.reject(e)));
    const owner = me.login, low = owner.toLowerCase();
    site = repo.toLowerCase() === `${low}.github.io` ? `https://${low}.github.io/` : `https://${low}.github.io/${repo}/`;
    if (!exists) {
      step('Creating the repository…');
      await gh('/user/repos', { method: 'POST', body: { name: repo, homepage: site, has_wiki: false, private: false, description: 'Awards site: online voting, admin panel and live ceremony.' } });
      ok(`Repository created: github.com/${owner}/${repo} (public: free GitHub Pages only publishes public repositories; votes and sign-ups stay on Supabase, not on GitHub).`);
    } else ok(`Using the existing repository: github.com/${owner}/${repo}`);
    await publish(owner, repo, site);
  } else {
    say('No problem. If you already know the site link, type it (so the confirmation e-mails point to it).');
    site = await ask('Site link (Enter to skip)');
    if (site && !site.endsWith('/')) site += '/';
  }

  // 3. login e e-mails
  step('Setting up sign-in and e-mails…');
  const auth = { external_email_enabled: true, mailer_autoconfirm: false, external_anonymous_users_enabled: false, disable_signup: false };
  if (site) Object.assign(auth, { site_url: site, uri_allow_list: site + '**' });
  try { await sb(`/v1/projects/${ref}/config/auth`, { method: 'PATCH', body: auth }); ok(site ? `E-mail links point to ${site}` : 'Sign-in with e-mail and password, with e-mail confirmation.'); }
  catch (e) { say('Note: could not set up sign-in automatically (' + e.message + '). See the README step "Authentication → URL Configuration".'); }

  // fim
  console.log('\n  ==============================================');
  console.log('   Done!');
  console.log('  ==============================================');
  if (site) { say('Site (send it to your voters): ' + site); say('Admin panel:                   ' + site + 'admin.html'); }
  else say('The site is the web folder: publish it wherever you like (see the README) and open admin.html.');
  if (code) say('Admin code:                    ' + code + '   (write it down: it does not come by e-mail)');
  say('');
  say('In the panel, type your e-mail and choose a password (it creates the account by itself), tap the link in the e-mail and type the code.');
  say('Afterwards, you can delete the keys you created (they were not saved here):');
  say('  Supabase: https://supabase.com/dashboard/account/tokens   GitHub: https://github.com/settings/tokens');
  if (DEV && GHT) say('(In this development folder, config.js was filled in here and in the clean version.)');
}

main().then(() => process.exit(0), e => {
  console.log('\n  ✗ ' + (e instanceof Stop ? e.message : 'Something went wrong: ' + hide(e.message)));
  console.log('    You can run the installer again: it deletes nothing and picks up where it left off.\n');
  process.exit(1);
});
