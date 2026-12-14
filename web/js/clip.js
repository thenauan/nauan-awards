// Corta o vídeo no trecho escolhido antes de enviar, para só o trecho ir para o banco (economiza espaço).
// Não recomprime: copia os quadros como estão (rápido e sem perder qualidade). Por isso o corte começa no quadro-chave
// anterior ao início escolhido; os tempos devolvidos já descontam essa sobra, e a apresentação começa no ponto certo.
// Funciona com MP4 e MOV (H.264, H.265, VP9 e AV1, com som AAC ou Opus), que é o que os celulares e câmeras gravam.
// Outros formatos (WebM, por exemplo) voltam null: aí o vídeo vai inteiro, como antes.
// Bibliotecas no próprio site (sem internet): mp4box.js (BSD-3, lê o MP4) e mp4-muxer (MIT, grava o MP4 novo).
let lib;
const loadMp4box = () => lib ||= new Promise((res, rej) => {
  if (self.MP4Box) return res(self.MP4Box);
  const s = document.createElement('script');
  s.src = new URL('../vendor/mp4box.all.min.js', import.meta.url).href;
  s.onload = () => (self.MP4Box ? res(self.MP4Box) : rej(new Error('mp4box')));
  s.onerror = () => { lib = null; rej(new Error('mp4box')); };
  document.head.append(s);
});

const VIDEO = { avc1: 'avc', avc3: 'avc', hvc1: 'hevc', hev1: 'hevc', vp09: 'vp9', av01: 'av1' };
const AUDIO = { mp4a: 'aac', Opus: 'opus' };
const CFG_BOX = { avc: 'avcC', hevc: 'hvcC', vp9: 'vpcC', av1: 'av1C' };

// o conteúdo de uma caixa do MP4 (sem o cabeçalho de 8 bytes), para a configuração do decodificador
function boxBytes(box) {
  const ds = new self.DataStream(undefined, 0, self.DataStream.BIG_ENDIAN);
  box.write(ds);
  return new Uint8Array(ds.buffer.slice(8, ds.getPosition ? ds.getPosition() : ds.byteLength));
}
function audioConfig(entry, buf, stsd) {
  const dc = entry.esds?.esd?.findDescriptor?.(4)?.findDescriptor?.(5);
  if (dc?.data) return new Uint8Array(dc.data);
  // MOV de câmera e de celular (QuickTime): o "esds" fica dentro de uma caixa que a biblioteca não lê; procura nos bytes
  const u = new Uint8Array(buf, stsd.start, Math.min(stsd.size, buf.byteLength - stsd.start));
  for (let i = 0; i + 8 < u.length; i++) {
    if (u[i] !== 0x65 || u[i + 1] !== 0x73 || u[i + 2] !== 0x64 || u[i + 3] !== 0x73) continue; // "esds"
    let q = i + 8; // pula versão e flags
    const desc = () => { const tag = u[q++]; let len = 0, b; do { b = u[q++]; len = (len << 7) | (b & 0x7f); } while (b & 0x80 && q < u.length); return [tag, len]; };
    let [tag] = desc(); if (tag !== 3) continue;
    const fl = u[q + 2]; q += 3; if (fl & 0x80) q += 2; if (fl & 0x40) q += 1 + u[q]; if (fl & 0x20) q += 2;
    [tag] = desc(); if (tag !== 4) continue; q += 13;
    const [t5, l5] = desc(); if (t5 !== 5) continue;
    return u.slice(q, q + l5);
  }
  return null;
}
// início da apresentação na lista de edição (o atraso dos quadros B ou do som), em segundos da mídia
function editStart(trak) {
  const e = trak.edts?.elst?.entries || [];
  let delay = 0, mt = 0, ts = trak.mdia.mdhd.timescale;
  for (const x of e) { if (x.media_time === -1) delay += x.segment_duration / (trak.movieTimescale || 1); else { mt = x.media_time; break; } }
  return { mt, delay, ts };
}
function rotationOf(trak) {
  const m = trak.tkhd?.matrix; if (!m) return 0;
  const a = m[0] | 0, b = m[1] | 0;
  const deg = Math.round(Math.atan2(b, a) * 180 / Math.PI);
  return ((deg % 360) + 360) % 360;
}

// file: File/Blob; start/end em segundos. Devolve { blob, start, end } (tempos dentro do trecho) ou null.
export async function clipVideo(file, start, end) {
  if (!(end > start)) return null;
  let MP4Box; try { MP4Box = await loadMp4box(); } catch { return null; }
  const buf = await file.arrayBuffer(); buf.fileStart = 0;
  const mp4 = MP4Box.createFile();
  const ready = await new Promise(res => {
    mp4.onReady = () => res(true); mp4.onError = () => res(false);
    try { mp4.appendBuffer(buf); mp4.flush(); } catch { res(false); }
    setTimeout(() => res(false), 20000);
  });
  if (!ready || !mp4.moov) return null;
  const movieTs = mp4.moov.mvhd.timescale;
  const traks = mp4.moov.traks.map(t => (t.movieTimescale = movieTs, t));
  const vt = traks.find(t => VIDEO[t.mdia.minf.stbl.stsd.entries[0]?.type]);
  if (!vt) return null;
  const at = traks.find(t => t.mdia.hdlr.handler === 'soun');
  const ve = vt.mdia.minf.stbl.stsd.entries[0], vcodec = VIDEO[ve.type];
  const ae = at?.mdia.minf.stbl.stsd.entries[0], acodec = ae && AUDIO[ae.type];
  if (at && !acodec) return null; // som num formato que não dá para copiar: melhor mandar inteiro do que sem som
  const cfgBox = ve[CFG_BOX[vcodec]] || ve.boxes?.find(b => b.type === CFG_BOX[vcodec]);
  if (!cfgBox) return null;

  // vídeo: do quadro-chave anterior ao início até o último quadro que aparece antes do fim
  const V = editStart(vt), vs = vt.samples;
  const vpt = s => (s.cts - V.mt) / V.ts + V.delay;
  let k = 0; for (let i = 0; i < vs.length; i++) if (vs[i].is_sync && vpt(vs[i]) <= start + 1e-6) k = i;
  let j = k; for (let i = k; i < vs.length; i++) if (vpt(vs[i]) < end) j = i;
  if (j <= k && vs.length > 1) j = Math.min(vs.length - 1, k + 1);
  const off = (vs[k].cts - vs[k].dts) / V.ts; // atraso de apresentação do primeiro quadro (quadros B)
  const C = vpt(vs[k]) - off; // o instante original que vira o zero do trecho

  const { Muxer, ArrayBufferTarget } = await import('../vendor/mp4-muxer.mjs');
  const target = new ArrayBufferTarget();
  const vopt = { codec: vcodec, width: ve.width, height: ve.height };
  const rot = rotationOf(vt); if ([90, 180, 270].includes(rot)) vopt.rotation = rot;
  let audio = null, aSel = [];
  if (at) {
    const A = editStart(at), as = at.samples;
    const apt = s => (s.cts - A.mt) / A.ts + A.delay;
    let a0 = 0; for (let i = 0; i < as.length; i++) { if (apt(as[i]) >= C - 1e-6) { a0 = i; break; } a0 = i + 1; }
    for (let i = a0; i < as.length && apt(as[i]) < end + 0.05; i++) aSel.push(as[i]);
    if (aSel.length) audio = { codec: acodec, numberOfChannels: ae.channel_count, sampleRate: ae.samplerate };
  }
  const asc = audio && acodec === 'aac' ? audioConfig(ae, buf, at.mdia.minf.stbl.stsd) : null;
  if (audio && acodec === 'aac' && !asc) return null; // sem a configuração do som, o arquivo sairia quebrado
  const muxer = new Muxer({ target, video: vopt, ...(audio ? { audio } : {}), fastStart: 'in-memory', firstTimestampBehavior: 'strict' });
  const bytes = s => new Uint8Array(buf, s.offset, s.size);
  const vmeta = { decoderConfig: { codec: vt.codec || '', codedWidth: ve.width, codedHeight: ve.height, description: boxBytes(cfgBox) } };
  const d0 = vs[k].dts;
  const vlist = vs.slice(k, j + 1), alist = aSel;
  const ad0 = alist[0]?.dts || 0, ats = at?.mdia.mdhd.timescale || 1;
  const ameta = audio ? { decoderConfig: { codec: acodec === 'aac' ? 'mp4a.40.2' : 'opus', numberOfChannels: ae.channel_count, sampleRate: ae.samplerate, description: acodec === 'aac' ? asc : undefined } } : null;
  // intercala por tempo de decodificação (o muxer pede os dois na ordem)
  let vi = 0, ai = 0;
  while (vi < vlist.length || ai < alist.length) {
    const vd = vi < vlist.length ? (vlist[vi].dts - d0) / V.ts : Infinity;
    const adt = ai < alist.length ? (alist[ai].dts - ad0) / ats : Infinity;
    if (vd <= adt) {
      const s = vlist[vi]; const cto = (s.cts - s.dts) / V.ts;
      muxer.addVideoChunkRaw(bytes(s), s.is_sync ? 'key' : 'delta', (vd + cto) * 1e6, s.duration / V.ts * 1e6, vi === 0 ? vmeta : undefined, cto * 1e6);
      vi++;
    } else {
      const s = alist[ai];
      muxer.addAudioChunkRaw(bytes(s), 'key', adt * 1e6, s.duration / ats * 1e6, ai === 0 ? ameta : undefined);
      ai++;
    }
  }
  muxer.finalize();
  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  return { blob, start: Math.max(0, start - C), end: Math.max(0.1, end - C), size: blob.size };
}
