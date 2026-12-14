// ===== Fotos e áudios da apresentação ao vivo =====
// Versão final: no Storage do Supabase (bucket "cerimonia"), lidos pelo endereço público.
// Demonstração: dentro deste navegador (IndexedDB), guardados como "idb:<nome>".
import { sb, DEMO } from './api.js';

const BUCKET = 'cerimonia';
const local = () => DEMO || !sb?.storage;

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('na-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idbDo(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => { const tx = db.transaction('f', mode); const st = tx.objectStore('f'); const r = fn(st); tx.oncomplete = () => res(r?.result); tx.onerror = () => rej(tx.error); });
}

const urls = new Map();
// Endereço que dá para usar numa imagem ou num áudio
export async function mediaUrl(ref) {
  if (!ref) return '';
  if (!ref.startsWith('idb:')) return ref;
  if (urls.has(ref)) return urls.get(ref);
  const blob = await idbDo('readonly', st => st.get(ref.slice(4))).catch(() => null);
  if (!blob) return '';
  const u = URL.createObjectURL(blob); urls.set(ref, u); return u;
}

// o próprio arquivo (para cortar um vídeo já guardado, por exemplo)
export async function mediaBlob(ref) {
  if (!ref) return null;
  if (ref.startsWith('idb:')) return idbDo('readonly', st => st.get(ref.slice(4))).catch(() => null);
  const r = await fetch(ref); if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.blob();
}

// o conteúdo de um arquivo enviado (o banco de filmes em JSON, por exemplo)
export async function mediaText(ref) {
  if (!ref) return '';
  if (ref.startsWith('idb:')) { const b = await idbDo('readonly', st => st.get(ref.slice(4))).catch(() => null); return b ? b.text() : ''; }
  const r = await fetch(ref); if (!r.ok) throw new Error('arquivo'); return r.text();
}
export async function putMedia(blob, ext) {
  const name = `${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)}.${ext}`;
  if (local()) { await idbDo('readwrite', st => st.put(blob, name)); return 'idb:' + name; }
  // sem internet: o arquivo fica neste navegador e sobe sozinho quando a conexão voltar
  const later = async () => { await idbDo('readwrite', st => st.put(blob, name)); sb.offline.keepUpload('idb:' + name); return 'idb:' + name; };
  if (sb.offline?.down()) return later();
  let res; try { res = await sb.storage.from(BUCKET).upload(name, blob, { contentType: blob.type || undefined, upsert: false, cacheControl: '31536000' }); } catch { res = null; }
  if (sb.offline && (!res || sb.offline.netError(res))) return later();
  const { error } = res || { error: { message: 'sem resposta' } };
  if (error) throw new Error('Não foi possível enviar o arquivo: ' + error.message);
  return sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
}

// Apaga o arquivo enviado (fotos e links de fora, como os do TMDB, não são apagados)
export async function delMedia(ref) {
  try {
    if (!ref) return;
    if (ref.startsWith('idb:')) { await idbDo('readwrite', st => st.delete(ref.slice(4))); const u = urls.get(ref); if (u) URL.revokeObjectURL(u); urls.delete(ref); return; }
    const mark = `/storage/v1/object/public/${BUCKET}/`;
    if (ref.includes(mark) && !local() && !sb.offline?.down()) await sb.storage.from(BUCKET).remove([decodeURIComponent(ref.split(mark)[1])]);
  } catch {}
}

// Foto enviada: no máximo 1920px no lado maior, em JPEG (fica leve sem perder qualidade no telão)
export async function shrinkImage(file, max = 3200, quality = 0.93) { // alta qualidade: foto grande e pouca compressão
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * s); cv.height = Math.round(img.naturalHeight * s);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise(res => cv.toBlob(b => res(b || file), 'image/jpeg', quality));
  } finally { URL.revokeObjectURL(url); }
}
