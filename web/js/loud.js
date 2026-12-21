// Volume por igual: cada narração, vídeo e música é medido antes da cerimônia e recebe um ganho que leva todos à
// mesma altura (a narração gravada baixinha sobe, a música alta desce). Um limitador no fim evita estourar.
// O volume do próprio elemento (as descidas da música e do vídeo durante a narração) continua valendo por cima.
const ALVO = 0.16;            // altura média de todos (RMS das partes com som)
const MIN = 0.2, MAX = 8;     // ganho: no máximo desce 5x ou sobe 8x
let ctx = null, out = null;
const ganhos = new Map();     // endereço -> ganho
const ligados = new WeakSet();

function audio() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -3; out.knee.value = 0; out.ratio.value = 20; out.attack.value = 0.003; out.release.value = 0.25;
    out.connect(ctx.destination);
    // o navegador só libera o som depois de um clique ou tecla
    const go = () => ctx.state === 'suspended' && ctx.resume().catch(() => {});
    addEventListener('pointerdown', go); addEventListener('keydown', go);
  } catch { ctx = null; }
  return ctx;
}

// mede a altura do arquivo: média das janelas de 0,4 s que têm som (os silêncios não puxam a média para baixo)
export async function medir(url) {
  if (!url || ganhos.has(url) || !/^(blob:|data:)/.test(url)) return;
  const c = audio(); if (!c) return;
  try {
    const buf = await c.decodeAudioData(await (await fetch(url)).arrayBuffer());
    const ch = [...Array(buf.numberOfChannels)].map((_, i) => buf.getChannelData(i));
    const win = Math.round(buf.sampleRate * 0.4), blocos = [];
    for (let i = 0; i + win <= buf.length; i += win) {
      let s = 0; for (const d of ch) for (let j = i; j < i + win; j++) s += d[j] * d[j];
      blocos.push(s / (win * ch.length));
    }
    if (!blocos.length) return;
    const media = l => l.reduce((a, b) => a + b, 0) / l.length;
    // tira o silêncio absoluto e depois o que fica 10 dB abaixo da média (pausas, respiração)
    let vivos = blocos.filter(e => e > 1e-6); if (!vivos.length) return;
    const corte = media(vivos) / 10; vivos = vivos.filter(e => e >= corte);
    const rms = Math.sqrt(media(vivos));
    ganhos.set(url, Math.max(MIN, Math.min(MAX, ALVO / rms)));
  } catch { /* sem áudio (vídeo mudo) ou formato que o navegador não decodifica: fica como está */ }
}

// liga o elemento ao ganho medido (só arquivos do próprio computador: de outro site o navegador daria silêncio)
export function nivelar(el) {
  const url = el?.currentSrc || el?.src; const g = ganhos.get(url);
  if (!g || ligados.has(el)) return;
  const c = audio(); if (!c) return;
  try {
    const n = c.createGain(); n.gain.value = g;
    c.createMediaElementSource(el).connect(n); n.connect(out); ligados.add(el);
    if (c.state === 'suspended') c.resume().catch(() => {});
  } catch {}
}
