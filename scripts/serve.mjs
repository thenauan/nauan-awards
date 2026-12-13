// Servidor local simples para a pasta web/ (os módulos JS não funcionam abrindo o arquivo direto).
// Uso: node scripts/serve.mjs [porta] [--app]
// Com --app (o atalho do instalar-app: .bat no Windows, .command no Mac, .sh no Linux): recebe do painel o ícone
// da premiação e troca o ícone e o nome do atalho.
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir, readdir, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startVoices } from './vozes.mjs';

const ROOT = resolve(fileURLToPath(new URL('../web', import.meta.url)));
const PROJ = resolve(ROOT, '..');
const PORT = +process.argv[2] || 5500;
const APP = process.argv.includes('--app');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

// ícone do atalho: o PNG que o painel desenhou vira um .ico (com nome novo a cada troca, para o Windows não
// mostrar o antigo guardado) e o atalho é refeito com ele e com o nome da premiação
async function setIcon(req, res) {
  const u = new URL(req.url, 'http://x');
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 2e6) { res.writeHead(413).end(); return; } chunks.push(c); }
  const png = Buffer.concat(chunks);
  if (!APP || !existsSync(join(PROJ, 'app', 'atalhos.txt'))) { res.writeHead(204).end(); return; } // app não instalado: nada a fazer
  if (png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') { res.writeHead(400).end(); return; }
  const id = String(u.searchParams.get('id') || 'icone').replace(/[^a-z0-9-]/gi, '').slice(0, 30) || 'icone';
  const nome = String(u.searchParams.get('nome') || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim().slice(0, 60);
  const dir = join(PROJ, 'app'); await mkdir(dir, { recursive: true });
  // Mac e Linux: o próprio PNG vira o ícone (o atalho.sh faz o .app ou o .desktop com ele)
  if (process.platform !== 'win32') {
    for (const f of await readdir(dir)) if (/^icone-.*\.png$/.test(f)) await unlink(join(dir, f)).catch(() => {});
    const file = join(dir, `icone-${id}-${Date.now().toString(36)}.png`); await writeFile(file, png);
    execFile('sh', [join(PROJ, 'scripts', 'atalho.sh'), '--icone', file, ...(nome ? ['--nome', nome] : [])], () => {});
    res.writeHead(202).end(); return;
  }
  const h = Buffer.alloc(22); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4); h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18);
  for (const f of await readdir(dir)) if (/^icone-.*\.ico$/.test(f)) await unlink(join(dir, f)).catch(() => {});
  const ico = join(dir, `icone-${id}-${Date.now().toString(36)}.ico`);
  await writeFile(ico, Buffer.concat([h, png]));
  execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(PROJ, 'scripts', 'atalho.ps1'), '-Icone', ico, ...(nome ? ['-Nome', nome] : [])], { windowsHide: true }, () => {});
  res.writeHead(202).end(); // 202: o atalho foi trocado (204: app não instalado)
}

createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url.startsWith('/__icone')) return await setIcon(req, res);
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Nauan Awards rodando em http://localhost:${PORT}  (Ctrl+C para parar)`))
  .on('error', e => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORT} já está em uso.` : e.message); process.exit(1); });
// o gerador de vozes liga junto (leve: só trabalha quando o painel pede uma voz)
startVoices({ quiet: true });
