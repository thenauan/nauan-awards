// Ajudante local que gera as vozes da apresentação ao vivo (o painel do admin chama este endereço).
// Liga sozinho junto com o servidor local do app (serve.mjs: o atalho do app, open-site e a demonstração);
// sozinho: node scripts/vozes.mjs (ou generate-voices.bat), útil para quem usa o site publicado no GitHub Pages.
// Leve: parado, só espera pedidos; o Python roda só na hora de gerar cada voz. Precisa do Python com o edge-tts
// (o mesmo do Audiobook Generator); se faltar, o ajudante instala sozinho na primeira voz (pip install --user edge-tts).
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PORT = 5599;
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const SCRIPT = fileURLToPath(new URL('./voz.py', import.meta.url));
export const VOICES = ['pt-BR-ThalitaMultilingualNeural', 'pt-BR-FranciscaNeural', 'pt-BR-AntonioNeural', 'en-US-AndrewMultilingualNeural', 'en-US-AvaMultilingualNeural', 'en-US-BrianMultilingualNeural', 'en-US-EmmaMultilingualNeural'];

// falta o edge-tts: instala uma vez (só para este usuário) e tenta de novo
let installing = null;
function installTts() {
  installing ||= new Promise(resolve => {
    console.log('  instalando o edge-tts (só na primeira vez)…');
    const p = spawn(PY, ['-m', 'pip', 'install', '--user', '--quiet', 'edge-tts'], { windowsHide: true });
    p.on('error', () => resolve(false)); p.on('close', code => { if (code !== 0) installing = null; resolve(code === 0); });
  });
  return installing;
}
async function speak(parts, voice, rate) {
  try { return await speakOnce(parts, voice, rate); }
  catch (e) { if (e.missing && await installTts()) return speakOnce(parts, voice, rate); throw e; }
}
function speakOnce(parts, voice, rate) {
  return new Promise((resolve, reject) => {
    const p = spawn(PY, [SCRIPT], { windowsHide: true });
    const out = []; let err = '';
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err += d; });
    p.on('error', e => reject(new Error(`Não achei o Python (${PY}). Instale o Python e rode: pip install edge-tts`)));
    p.on('close', code => { if (code === 0) return resolve(Buffer.concat(out)); const missing = /No module named .edge_tts/.test(err);
      reject(Object.assign(new Error(missing ? 'Falta o edge-tts e não deu para instalar sozinho. Rode: pip install edge-tts' : (err.trim().split('\n').pop() || 'Falha ao gerar a voz.')), { missing })); });
    p.stdin.end(JSON.stringify({ parts, voice, rate }));
  });
}

const cors = res => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true'); // o site publicado (https) pode chamar este computador
};

const server = () => createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (req.method === 'GET' && req.url === '/ping') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ok: true, voices: VOICES }));
  if (req.method !== 'POST' || req.url !== '/tts') return res.writeHead(404).end();
  let body = '';
  req.on('data', d => { body += d; if (body.length > 20000) req.destroy(); });
  req.on('end', async () => {
    try {
      const { parts = [], voice, rate } = JSON.parse(body || '{}');
      const clean = parts.map(p => String(p).slice(0, 400)).filter(p => p.trim()).slice(0, 12);
      if (!clean.length) throw new Error('Nada para ler.');
      const v = VOICES.includes(voice) ? voice : VOICES[0];
      const r = /^[+-]\d{1,2}%$/.test(rate || '') ? rate : '+0%';
      const mp3 = await speak(clean, v, r);
      res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': mp3.length }).end(mp3);
      console.log(`  voz gerada (${v}): ${clean.join(' | ')}`);
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: e.message }));
      console.log('  erro:', e.message);
    }
  });
});
// liga o ajudante; quiet: chamado pelo servidor do app (sem mensagens e sem fechar se a porta já estiver em uso,
// o que quer dizer que ele já está aberto)
export function startVoices({ quiet = false } = {}) {
  const srv = server();
  srv.listen(PORT, '127.0.0.1', () => { if (!quiet) console.log(`Vozes da apresentação prontas em http://127.0.0.1:${PORT}\nDeixe esta janela aberta enquanto gera as vozes no painel do admin (Ctrl+C para fechar).`); })
    .on('error', e => { if (quiet) return; console.error(e.code === 'EADDRINUSE' ? `A porta ${PORT} já está em uso (o ajudante já está aberto?).` : e.message); process.exit(1); });
  return srv;
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) startVoices();
