// Service worker do Nauan Awards: permite instalar o site como app e usar o painel e a apresentação sem internet.
// - Arquivos do site: todos guardados na instalação; com internet busca sempre a versão mais nova, sem internet
//   usa a cópia guardada.
// - Fotos, vídeos e áudios (Storage do Supabase e fotos do TMDB): guardados na primeira vez e servidos daqui
//   (o painel pede para guardar todos os da apresentação enquanto há internet).
// Os votos e os dados nunca passam por aqui: vão direto ao servidor (a cópia offline do painel fica no IndexedDB).
const CACHE = 'nauan-awards-v23';
const MEDIA = 'na-media';
// todos os arquivos do site (o gerar-versao-limpa avisa se faltar algum)
const ASSETS = [
  './', 'index.html', 'admin.html', 'cerimonia.html', 'manifest.webmanifest', 'manifest-admin.webmanifest', 'favicon.svg',
  'css/app.css', 'css/ceremony.css', 'css/fonts.css',
  'fonts/Inter-latin-2.woff2', 'fonts/Inter-latin-ext-1.woff2', 'fonts/JosefinSans-latin-4.woff2', 'fonts/JosefinSans-latin-ext-3.woff2',
  'fonts/Jost-latin-6.woff2', 'fonts/Jost-latin-ext-5.woff2', 'fonts/Marcellus-latin-8.woff2', 'fonts/Marcellus-latin-ext-7.woff2',
  'fonts/Montserrat-latin-10.woff2', 'fonts/Montserrat-latin-ext-9.woff2', 'fonts/Outfit-latin-12.woff2', 'fonts/Outfit-latin-ext-11.woff2',
  'fonts/Raleway-latin-14.woff2', 'fonts/Raleway-latin-ext-13.woff2',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'js/admin-award.js', 'js/admin-phases.js', 'js/admin-photos.js', 'js/rules.js', 'js/admin.js', 'js/api.js', 'js/app.js', 'js/appicon.js', 'js/award.js', 'js/catalog-default.js', 'js/catalog.js', 'js/cerdata.js',
  'js/ceremony.js', 'js/config.js', 'js/crop.js', 'js/data-tmdb.js', 'js/data.js', 'js/envelope.js', 'js/guard.js', 'js/icons.js', 'js/media.js', 'js/loud.js',
  'js/i18n.js', 'js/en.js', 'js/lite.js', 'js/clip.js', 'js/mock.js', 'js/novidades.js', 'js/offline.js', 'js/paste.js', 'js/photos.js', 'js/presets.js', 'js/promo.js', 'js/results.js', 'js/setup.js',
  'js/share.js', 'js/tally.js', 'js/theme.js', 'js/trim.js', 'js/tutorial.js', 'js/ui.js', 'js/util.js',
  'vendor/supabase.js', 'vendor/xlsx.mjs', 'vendor/mp4box.all.min.js', 'vendor/mp4-muxer.mjs',
];

self.addEventListener('install', e => e.waitUntil(
  // um arquivo que falte (como o da demonstração, na versão limpa) não impede o resto
  caches.open(CACHE).then(c => Promise.allSettled(ASSETS.map(a => c.add(new Request(a, { cache: 'reload' }))))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

const isMedia = url => /\/storage\/v1\/object\/public\//.test(url.pathname) || url.hostname === 'image.tmdb.org';

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // cache: 'no-cache' pergunta ao servidor se há versão nova (sem isso o navegador podia mostrar arquivos antigos)
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())));
    return;
  }
  if (isMedia(url)) e.respondWith(media(req, url));
});

// mídia: do cache quando já guardada (com trechos, para o vídeo poder começar no ponto escolhido)
async function media(req, url) {
  const c = await caches.open(MEDIA);
  const range = req.headers.get('range');
  const hit = await c.match(url.href, { ignoreVary: true });
  if (hit) return range && hit.type !== 'opaque' ? partial(hit, range) : hit;
  try {
    const res = await fetch(req);
    if (!range && (res.ok || res.type === 'opaque')) c.put(url.href, res.clone()).catch(() => {});
    else if (range) keep(url.href); // vídeo pedido em pedaços: guarda o arquivo inteiro em segundo plano
    return res;
  } catch { return Response.error(); }
}
async function partial(res, range) {
  const blob = await res.blob(); const size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - +m[2]); end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || blob.type || 'application/octet-stream',
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
const busy = new Set();
async function keep(href) {
  if (busy.has(href)) return; busy.add(href);
  try {
    const c = await caches.open(MEDIA);
    if (await c.match(href)) return;
    let res; try { res = await fetch(href, { mode: 'cors' }); } catch { res = await fetch(href, { mode: 'no-cors' }); }
    if (res.ok || res.type === 'opaque') await c.put(href, res);
  } catch {} finally { busy.delete(href); }
}
// o painel manda a lista de fotos, vídeos e áudios da apresentação: guarda os que faltam, três de cada vez
self.addEventListener('message', e => {
  const list = Array.isArray(e.data?.warm) ? e.data.warm.filter(u => { try { return isMedia(new URL(u)); } catch { return false; } }) : null;
  if (!list?.length) return;
  e.waitUntil((async () => { const q = [...new Set(list)]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await keep(q.shift()); })); })());
});
