// Recorte com zoom antes de enviar uma foto, no próprio quadro onde ela aparece (como a capa no Audiobook Player):
// o quadro vira a moldura, com a grade de terços; arraste para enquadrar, − e + no canto (ou a roda do mouse, ou dois
// dedos) para o zoom, e confirmar ou cancelar embaixo. Devolve a foto recortada (JPEG) ou null se cancelar.
import { I } from './icons.js';

const MAXZ = 5, STEP = 1.25;
export function cropImage(src, ratio, { host, round = false, maxW = 3840 } = {}) {
  return new Promise(async resolve => {
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
    try { await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); } catch { resolve(null); return; }
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const tile = host.closest('.mtile'); tile?.classList.add('cropping');
    const ov = document.createElement('div'); ov.className = 'crop-in' + (round ? ' round' : ''); ov.setAttribute('role', 'group'); ov.setAttribute('aria-label', 'Enquadrar a foto');
    ov.innerHTML = `<div class="crop-frame"><img alt="" draggable="false"><i class="crop-grid" aria-hidden="true"></i></div>
      <div class="crop-zoom"><button type="button" class="btn icon" data-z="1" aria-label="Aumentar o zoom" data-tip="Aumentar o zoom">${I.plus}</button><button type="button" class="btn icon" data-z="-1" aria-label="Diminuir o zoom" data-tip="Diminuir o zoom">${I.minus}</button></div>
      <div class="crop-acts"><button type="button" class="btn icon accent" data-c="ok" aria-label="Usar este enquadramento" data-tip="Usar">${I.check}</button><button type="button" class="btn icon" data-c="no" aria-label="Cancelar" data-tip="Cancelar">${I.x}</button></div>`;
    host.append(ov);
    const fr = ov.querySelector('.crop-frame'), el = fr.querySelector('img'); el.src = url; void ratio;
    let z = 1, ox = 0, oy = 0; const st = () => { const fw = fr.clientWidth, fh = fr.clientHeight; return { fw, fh, s: Math.max(fw / iw, fh / ih) * z }; };
    const clamp = () => { const { fw, fh, s } = st(); const mx = Math.max(0, (iw * s - fw) / 2), my = Math.max(0, (ih * s - fh) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); };
    const paint = anim => { clamp(); const { fw, fh, s } = st();
      el.style.transition = anim ? 'transform var(--sp-ui-d) var(--sp-ui)' : 'none';
      el.style.width = iw * s + 'px'; el.style.height = ih * s + 'px';
      el.style.transform = `translate(${(fw - iw * s) / 2 + ox}px, ${(fh - ih * s) / 2 + oy}px)`;
      ov.querySelector('[data-z="-1"]').disabled = z <= 1; ov.querySelector('[data-z="1"]').disabled = z >= MAXZ; };
    const zoomTo = (nz, cx = 0, cy = 0, anim = true) => { nz = Math.max(1, Math.min(MAXZ, nz)); const k = nz / z; ox = cx + (ox - cx) * k; oy = cy + (oy - cy) * k; z = nz; paint(anim); };
    requestAnimationFrame(() => paint(false));
    // arrastar (mouse e toque) e pinça com dois dedos
    const pts = new Map(); let last = null, pinch = null;
    fr.addEventListener('pointerdown', e => { fr.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z }; } });
    fr.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; zoomTo(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, 0, 0, false); return; }
      ox += e.clientX - last[0]; oy += e.clientY - last[1]; last = [e.clientX, e.clientY]; paint(false); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 1) last = [...pts.values()][0]; };
    fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up);
    fr.addEventListener('wheel', e => { e.preventDefault(); const r = fr.getBoundingClientRect(); zoomTo(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, false); }, { passive: false });
    const done = blob => { ov.classList.add('closing'); setTimeout(() => { ov.remove(); tile?.classList.remove('cropping'); }, 220); if (typeof src !== 'string') URL.revokeObjectURL(url); resolve(blob); };
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') done(null); });
    ov.addEventListener('click', e => { e.stopPropagation();
      const zb = e.target.closest('[data-z]'); if (zb) return zoomTo(+zb.dataset.z > 0 ? z * STEP : z / STEP);
      const c = e.target.closest('[data-c]'); if (!c) return;
      if (c.dataset.c === 'no') return done(null);
      // o pedaço da foto que está na moldura, na maior resolução possível (sem aumentar a original)
      const { fw, fh, s } = st(); const sw = fw / s, sh = fh / s;
      const sx = iw / 2 - (fw / 2 + ox) / s, sy = ih / 2 - (fh / 2 + oy) / s;
      const ow = Math.min(maxW, Math.round(sw)), oh = Math.round(ow * fh / fw);
      const cv = document.createElement('canvas'); cv.width = ow; cv.height = oh;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, sx, sy, sw, sh, 0, 0, ow, oh);
      try { cv.toBlob(b => done(b), 'image/jpeg', 0.95); } catch { done(null); }
    });
    requestAnimationFrame(() => ov.querySelector('[data-c=ok]').focus({ preventScroll: true }));
  });
}
