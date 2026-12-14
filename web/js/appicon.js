// O ícone do app acompanha o ícone escolhido para a premiação (Configurações → Identidade):
// - na aba do navegador e no app instalado pelo navegador (o manifesto é refeito com o ícone novo);
// - no atalho do computador (instalar-app.bat): o painel manda o ícone ao servidor local, que troca o do atalho.
// Desenhado como o ícone original: fundo escuro com brilhos dourados e o A com a figura vazada.
import { ICONS } from './icons.js';

const TRI = 'M20 -45L79 75H-39Z';
function draw(id, size, pad = .19) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d');
  g.fillStyle = '#0A0705'; g.fillRect(0, 0, size, size);
  const orb = (x, y, r, a) => { const o = g.createRadialGradient(x * size, y * size, 0, x * size, y * size, r * size); o.addColorStop(0, `rgba(232,176,74,${a})`); o.addColorStop(1, 'rgba(232,176,74,0)'); g.fillStyle = o; g.fillRect(0, 0, size, size); };
  orb(.22, .2, .55, .32); orb(.85, .9, .45, .18);
  // o A (viewBox -40 -46 120 122) no meio, com a figura vazada
  const s = size * (1 - pad * 2) / 122; g.save();
  g.translate(size / 2 - 20 * s, size * pad + 46 * s - 1 * s); g.scale(s, s);
  const lg = g.createLinearGradient(0, -45, 0, 75); lg.addColorStop(0, '#F3C66E'); lg.addColorStop(1, '#D89A35');
  g.fillStyle = lg; g.fill(new Path2D(`${TRI} ${(ICONS[id] || ICONS.estatueta).d}`), 'evenodd'); g.restore();
  return cv;
}
const blobOf = cv => new Promise(res => cv.toBlob(res, 'image/png'));

let applied = '';
export async function applyAppIcon(id = 'estatueta', nome = '') {
  const key = id + '|' + nome; if (key === applied || typeof document === 'undefined') return; applied = key;
  try {
    // aba do navegador e ícone do iPhone
    const setLink = (rel, href, extra = {}) => { let l = document.querySelector(`link[rel="${rel}"]`); if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); } Object.assign(l, extra); l.removeAttribute('type'); l.href = href; };
    setLink('icon', draw(id, 64, .14).toDataURL('image/png'));
    setLink('apple-touch-icon', draw(id, 180).toDataURL('image/png'));
    // app instalado pelo navegador: o manifesto com o ícone e o nome da premiação
    const m = document.querySelector('link[rel="manifest"]');
    if (m) {
      const base = new URL('./', location.href).href; const start = /admin/.test(location.pathname) ? new URL('admin.html', base).href : base;
      const man = { name: nome || 'Nauan Awards', short_name: nome || 'Nauan Awards', lang: 'pt-BR', start_url: start, scope: base, id: start, display: 'standalone', background_color: '#0A0705', theme_color: '#0A0705',
        icons: [{ src: draw(id, 192).toDataURL('image/png'), sizes: '192x192', type: 'image/png' }, { src: draw(id, 512).toDataURL('image/png'), sizes: '512x512', type: 'image/png' }, { src: draw(id, 512, .26).toDataURL('image/png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
      m.href = URL.createObjectURL(new Blob([JSON.stringify(man)], { type: 'application/manifest+json' }));
    }
    // atalho do computador: só no servidor local do app (ele ignora quando não foi instalado)
    if (['localhost', '127.0.0.1'].includes(location.hostname) && /admin/.test(location.pathname)) {
      let last = ''; try { last = localStorage.getItem('na-app-icon') || ''; } catch {}
      if (last !== key) {
        const r = await fetch(`/__icone?id=${encodeURIComponent(id)}&nome=${encodeURIComponent(nome)}`, { method: 'POST', body: await blobOf(draw(id, 256)) }).catch(() => null);
        if (r?.status === 202) try { localStorage.setItem('na-app-icon', key); } catch {}
      }
    }
  } catch {}
}
export { draw as drawAppIcon }; // para gerar os ícones fixos (versão MyAwards)
