// Comunicação com o Supabase. O votante só chama funções (RPC); nunca lê tabelas.
// Versão final: sempre o Supabase de js/config.js. Versão de demonstração: só quando alguém a liga
// digitando "demo" no e-mail (e a senha do admin); os dados ficam só neste navegador.
import * as CFG from './config.js';
const { SUPABASE_URL, SUPABASE_ANON_KEY } = CFG;
export const DEMO_ENABLED = CFG.DEMO_ENABLED !== false;

export const CONFIGURED = !/SEU-PROJETO|SUA-CHAVE/.test(SUPABASE_URL + SUPABASE_ANON_KEY);
const DEMO_KEY = 'na-demo';
// ?demo no endereço liga a demonstração (é o que o abrir-demonstracao.bat usa); o parâmetro sai do endereço em seguida
// ?demo=cer (ou ind, win, bolao) escolhe a cena; no painel ou na apresentação, entra direto como admin da demonstração
// No site publicado (com o Supabase configurado), o atalho ?demo só vale neste computador (localhost): lá, entrar na
// demonstração sempre pede a senha do admin (enterDemo), para ninguém ver a área de teste pelo link.
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
let DEMO_ADMIN = false;
try { const u = new URL(location.href); if (DEMO_ENABLED && u.searchParams.has('demo') && (LOCAL || !CONFIGURED)) { localStorage.setItem(DEMO_KEY, '1'); const sc = u.searchParams.get('demo'); if (sc) localStorage.setItem('na-demo-scene', sc); DEMO_ADMIN = /admin|cerimonia/.test(u.pathname); u.searchParams.delete('demo'); history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } } catch {}
const readDemo = () => { try { return DEMO_ENABLED && localStorage.getItem(DEMO_KEY) === '1'; } catch { return false; } };
export const DEMO = readDemo();

// Esqueci o PIN pelo link do e-mail: o Supabase volta para o site com a sessão no endereço (#access_token=…).
// Guardado antes de criar o cliente, que lê e limpa o endereço.
const LINK_BACK = /access_token=|error_description=/.test(location.hash);
const LINK_ERR = /error_description=/.test(location.hash);
// A biblioteca do Supabase fica no próprio site (web/vendor), e não numa CDN de terceiros
async function realClient() {
  await import('../vendor/supabase.js');
  return self.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, storageKey: 'na-auth' } });
}
// App instalável e sem internet: o service worker guarda o site e as fotos e vídeos (só em https ou no computador local)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  const reg = () => navigator.serviceWorker.register('sw.js').catch(() => {});
  if (document.readyState === 'complete') reg(); else addEventListener('load', reg);
}
const MOCK = DEMO ? await import('./mock.js') : null;
if (MOCK && DEMO_ADMIN) MOCK.demoLogin();
// painel e apresentação: funcionam sem internet (cópia dos dados neste navegador e fila de mudanças; veja offline.js).
// O site dos votantes fala sempre direto com o servidor: votar precisa de internet.
const ADMIN_PAGE = /admin|cerimonia/.test(location.pathname);
export const sb = MOCK ? MOCK.sb : (CONFIGURED ? (ADMIN_PAGE ? (await import('./offline.js')).wrapOffline(await realClient()) : await realClient()) : null);

// Liga a demonstração. Com o site configurado, confere a senha do admin no Supabase; sem configuração
// (testes no computador), liga direto.
export async function enterDemo(email, password, scene = 'ind') {
  if (!DEMO_ENABLED) throw new Error('Esta versão não tem demonstração.');
  if (CONFIGURED) {
    const c = sb || await realClient();
    const { error } = await c.auth.signInWithPassword({ email, password });
    if (error) throw new Error('E-mail ou senha do admin incorretos.');
    const { data: ok } = await c.rpc('am_i_admin');
    await c.auth.signOut();
    if (!ok) throw new Error('Esta conta não é de administrador.');
  }
  try { localStorage.setItem(DEMO_KEY, '1'); localStorage.setItem('na-demo-scene', scene); } catch {}
}
export function leaveDemo() {
  try { ['na-demo', 'na-demo-scene', 'na-demo-db', 'na-demo-session', 'na-draft', 'na-tip-menu'].forEach(k => localStorage.removeItem(k)); } catch {}
}

const MSG = {
  fase_fechada: 'Esta fase não está aberta agora.',
  nome_invalido: 'Digite nome e sobrenome.',
  email_invalido: 'Digite um e-mail válido.',
  ja_cadastrado: 'Este e-mail já tem cadastro nesta fase.',
  pin_fraco: 'Escolha outro PIN: 5 números, sem todos iguais nem em sequência (como 12345).',
  sem_liberacao: 'Para criar um PIN novo, confirme o e-mail com o código ou peça ao organizador para liberar.',
  nao_cadastrado: 'E-mail sem cadastro nesta fase.',
  bloqueado: 'Muitas tentativas. Tente de novo em alguns minutos.',
  pin_incorreto: 'PIN incorreto. Tente de novo.',
  itens_demais: 'Itens demais nesta categoria.',
  repetido: 'Há itens repetidos.',
  categoria_invalida: 'Categoria inválida.',
  convite_invalido: 'Código de convite incorreto. Confira o código que o organizador mandou.',
  sem_categorias: 'Nesta fase, as categorias são de outras bancadas. Se acha que é engano, fale com o organizador.',
  sem_permissao_categoria: 'Você não vota nesta categoria.',
  fora_da_lista: 'Escolha só entre os nomes da lista.',
  fase_com_votos: 'Esta fase já tem votos ou cadastros: dá para mudar as datas, mas não apagar.',
  nao_configurado: 'O site ainda não está ligado ao banco de dados. Rode o go-live da pasta do app: o passo a passo está no README.',
};

function fail(text) {
  const key = Object.keys(MSG).find(k => String(text).includes(k));
  const e = new Error(key ? MSG[key] : 'Não foi possível falar com o servidor.');
  e.code = key; return e;
}

async function rpc(fn, args) {
  if (!sb) throw fail('nao_configurado');
  let res;
  try { res = await sb.rpc(fn, args); } catch { throw fail(''); }
  const { data, error } = res;
  if (error) throw fail(error.message);
  // PIN incorreto/bloqueio voltam como { error } (e não como exceção) para o contador de tentativas ser gravado
  if (data && typeof data === 'object' && !Array.isArray(data) && typeof data.error === 'string') throw fail(data.error);
  return data;
}

export const getSettings = () => rpc('public_settings', {});
export const checkEmail = (phase, email) => rpc('check_email', { p_phase: phase, p_email: email });
// o código de convite só vai quando existe (um banco sem o 11_fases_bancadas.sql não conhece o p_code)
export const register = (phase, email, name, pin, code = null) => rpc('register_voter', { p_phase: phase, p_email: email, p_name: name, p_pin: pin, ...(code ? { p_code: code } : {}) });
// PIN novo (com o e-mail confirmado pelo código, ou com a liberação do admin)
export const setNewPin = (phase, email, pin) => rpc('set_new_pin', { p_phase: phase, p_email: email, p_pin: pin });
// Esqueci o PIN: o Supabase manda um código para o e-mail (o login por e-mail do próprio Supabase, grátis).
// A sessão do código só serve para trocar o PIN: depois ela é encerrada.
export async function sendEmailCode(email) {
  if (!sb) throw fail('nao_configurado');
  // o e-mail padrão do Supabase traz um link (volta para esta página já com o e-mail confirmado); se o modelo
  // do e-mail tiver {{ .Token }}, traz também o código, que pode ser digitado aqui
  const back = location.href.split('#')[0].split('?')[0];
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back } });
  if (error) throw new Error(/rate|seconds|limit/i.test(error.message) ? 'Muitos e-mails em pouco tempo. Espere alguns minutos e tente de novo.' : 'Não deu para mandar o código agora.');
}
export async function checkEmailCode(email, code) {
  const { error } = await sb.auth.verifyOtp({ email, token: String(code).trim(), type: 'email' });
  if (error) throw new Error('Código incorreto ou vencido. Confira o e-mail ou peça outro.');
}
// Voltou pelo link do e-mail? Devolve o e-mail confirmado (ou 'erro' se o link venceu)
export async function linkEmail() {
  if (!LINK_BACK || !sb) return '';
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  if (LINK_ERR) return 'erro';
  const { data } = await sb.auth.getSession();
  return data?.session?.user?.email || '';
}
export const endEmailCode = () => sb?.auth.signOut().catch(() => {});
export const getBallot = (phase, email, pin) => rpc('get_ballot', { p_phase: phase, p_email: email, p_pin: pin });
export const saveCategory = (phase, email, pin, category, values) =>
  rpc('save_category', { p_phase: phase, p_email: email, p_pin: pin, p_category: category, p_values: values });
// Admin: libera um PIN novo para um cadastro (ninguém vê o PIN, nem o admin)
export const allowNewPin = id => rpc('allow_new_pin', { p_reg: id });

// as opções de cada categoria numa fase nova (pré-lista), na ordem publicada: { categoria: [valores] }
export async function getPhaseList(phase) {
  if (!sb) return {};
  const { data, error } = await sb.from('phase_lists').select('category,value,position').eq('phase', phase).order('position');
  if (error) return {};
  const out = {};
  data.forEach(r => { (out[r.category] ||= []).push(r.value); });
  return out;
}
export async function getFinalists() {
  if (!sb) return {};
  const { data, error } = await sb.from('finalists').select('category,value,position').order('position');
  if (error) return {};
  const out = {};
  data.forEach(r => { (out[r.category] ||= []).push(r.value); });
  return out;
}
