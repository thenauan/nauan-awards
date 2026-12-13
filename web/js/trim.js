// Escolher o trecho de um vídeo, no próprio quadro onde ele aparece (como o recorte das fotos, em crop.js):
// o quadro mostra o trecho escolhido tocando em loop; embaixo, a faixa com os quadros do vídeo e a janela dourada
// do trecho. Arraste a janela para mudar o trecho, puxe as bordas para mudar o tamanho (até o limite de tempo) ou
// toque na faixa para levar o trecho até lá; enquanto arrasta, o vídeo corre pelos quadros. Confirmar ou cancelar
// embaixo do quadro. Devolve { start, end } em segundos ou null se cancelar. O arquivo não é cortado: o trecho vale
// na apresentação (o vídeo começa no início do trecho e para no fim).
// Com framing, dá também para enquadrar o vídeo como as fotos: arrastar no quadro e − e + (ou a roda do mouse, ou
// dois dedos) para o zoom. O enquadramento volta como { x, y, z }: x e y em % (object-position) e o zoom; frameCss
// desenha igual no painel e na apresentação.
import { I } from './icons.js';

const FRAMES = 12;      // quadros na faixa
const MIN_LEN = 1;      // o trecho tem pelo menos 1 segundo
const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; const t = Math.round(r * 10) / 10; return `${m}:${(t < 10 ? '0' : '') + (t % 1 ? t.toFixed(1).replace('.', ',') : t.toFixed(0))}`; };
const secs = s => { const v = Math.round(s * 10) / 10; return `${String(v).replace('.', ',')} s`; };

const MAXZ = 4, STEP = 1.25;
export const frameCss = f => (f && f.z && (f.z > 1 || f.x !== 50 || f.y !== 50) ? `object-fit:cover;object-position:${f.x}% ${f.y}%;transform:scale(${f.z});transform-origin:${f.x}% ${f.y}%` : '');
export function trimVideo(src, { host, max = 0, start = null, end = null, framing = false, frame = null } = {}) {
  return new Promise(resolve => {
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    const tile = host.closest('.mtile') || host.parentElement; tile?.classList.add('cropping', 'trimming');
    const ov = document.createElement('div'); ov.className = 'crop-in trim-in'; ov.setAttribute('role', 'group'); ov.setAttribute('aria-label', 'Escolher o trecho do vídeo');
    ov.innerHTML = `<div class="trim-view ${framing ? 'framing' : ''}"><video playsinline muted preload="auto"></video>${framing ? '<i class="crop-grid" aria-hidden="true"></i>' : ''}</div>
      <div class="trim-ctl"><button type="button" class="btn icon" data-t="play" aria-label="Pausar" data-tip="Pausar">${I.pause}</button><button type="button" class="btn icon" data-t="mute" aria-label="Ligar o som" data-tip="Ligar o som">${I.volume}</button></div>
      ${framing ? `<div class="crop-zoom"><button type="button" class="btn icon" data-z="1" aria-label="Aumentar o zoom" data-tip="Aumentar o zoom">${I.plus}</button><button type="button" class="btn icon" data-z="-1" aria-label="Diminuir o zoom" data-tip="Diminuir o zoom">${I.minus}</button></div>` : ''}
      <div class="crop-acts"><button type="button" class="btn icon accent" data-c="ok" aria-label="Usar este trecho" data-tip="Usar este trecho">${I.check}</button><button type="button" class="btn icon" data-c="no" aria-label="Cancelar" data-tip="Cancelar">${I.x}</button></div>`;
    const bar = document.createElement('div'); bar.className = 'trim-bar';
    bar.innerHTML = `<div class="trim-strip" tabindex="0" role="slider" aria-label="Trecho do vídeo (setas movem o trecho)">
        <div class="trim-frames"></div><i class="trim-dim l"></i><i class="trim-dim r"></i>
        <div class="trim-win"><i class="trim-h l" aria-hidden="true"></i><i class="trim-h r" aria-hidden="true"></i></div><i class="trim-head" aria-hidden="true"></i></div>
      <div class="trim-info"><span class="trim-a"></span><b class="trim-len"></b><span class="trim-z"></span></div>`;
    host.append(ov); host.after(bar);
    const v = ov.querySelector('video'), strip = bar.querySelector('.trim-strip'), frames = bar.querySelector('.trim-frames');
    const win = bar.querySelector('.trim-win'), dl = bar.querySelector('.trim-dim.l'), dr = bar.querySelector('.trim-dim.r'), head = bar.querySelector('.trim-head');
    let dur = 0, s = 0, e = 0, playing = true, drag = null, closed = false;
    // enquadramento: x e y (0 a 100, o ponto do vídeo que fica no mesmo ponto do quadro) e o zoom
    let fx = frame?.x ?? 50, fy = frame?.y ?? 50, fz = frame?.z ?? 1;
    const view = ov.querySelector('.trim-view');
    const fpaint = () => { if (!framing) return; fz = Math.max(1, Math.min(MAXZ, fz)); fx = Math.max(0, Math.min(100, fx)); fy = Math.max(0, Math.min(100, fy));
      v.style.cssText = `object-fit:cover;object-position:${fx}% ${fy}%;transform:scale(${fz});transform-origin:${fx}% ${fy}%`;
      ov.querySelector('[data-z="-1"]').disabled = fz <= 1; ov.querySelector('[data-z="1"]').disabled = fz >= MAXZ; };
    // quanto o vídeo sobra para cada lado (em px), para o arrastar acompanhar o dedo
    const spare = () => { const W = view.clientWidth, H = view.clientHeight, vw = v.videoWidth || 16, vh = v.videoHeight || 9; const c = Math.max(W / vw, H / vh);
      return [Math.max(1, vw * c * fz - W), Math.max(1, vh * c * fz - H)]; };
    if (framing) {
      const pts = new Map(); let last = null, pinch = null;
      view.addEventListener('pointerdown', ev => { view.setPointerCapture(ev.pointerId); pts.set(ev.pointerId, [ev.clientX, ev.clientY]); last = [ev.clientX, ev.clientY];
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: fz }; } });
      view.addEventListener('pointermove', ev => { if (!pts.has(ev.pointerId)) return; pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
        if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; fz = pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d; return fpaint(); }
        const [sx, sy] = spare(); fx -= (ev.clientX - last[0]) / sx * 100; fy -= (ev.clientY - last[1]) / sy * 100; last = [ev.clientX, ev.clientY]; fpaint(); });
      const fup = ev => { pts.delete(ev.pointerId); if (pts.size < 2) pinch = null; if (pts.size === 1) last = [...pts.values()][0]; };
      view.addEventListener('pointerup', fup); view.addEventListener('pointercancel', fup);
      view.addEventListener('wheel', ev => { ev.preventDefault(); fz *= ev.deltaY < 0 ? 1.1 : 1 / 1.1; fpaint(); }, { passive: false });
    }
    const lim = () => (max && max < dur ? max : dur);
    const paint = () => {
      const a = s / dur * 100, b = e / dur * 100;
      win.style.left = a + '%'; win.style.width = (b - a) + '%'; dl.style.width = a + '%'; dr.style.left = b + '%';
      bar.querySelector('.trim-a').textContent = fmt(s) + ' – ' + fmt(e);
      bar.querySelector('.trim-len').textContent = secs(e - s) + (max && dur > max ? ` de até ${secs(max)}` : '');
      bar.querySelector('.trim-z').textContent = 'Vídeo: ' + fmt(dur);
      strip.setAttribute('aria-valuetext', `${fmt(s)} a ${fmt(e)}`);
    };
    const tick = () => { if (closed) return; if (dur) { if (!drag && v.currentTime >= e - .03) { v.currentTime = s; } head.style.left = (v.currentTime / dur * 100) + '%'; } requestAnimationFrame(tick); };
    const seek = t => { try { v.currentTime = Math.max(0, Math.min(dur - .05, t)); } catch {} };
    const resume = () => { seek(s); if (playing) v.play().catch(() => {}); };
    v.addEventListener('loadedmetadata', () => {
      dur = v.duration || 0; if (!dur || !isFinite(dur)) { done(null); return; }
      s = Math.max(0, Math.min(start ?? 0, dur - MIN_LEN)); e = end != null ? Math.min(dur, end) : s + lim(); if (e > dur) { e = dur; s = Math.max(0, e - lim()); }
      if (e - s > lim()) e = s + lim(); if (e - s < MIN_LEN) e = Math.min(dur, s + MIN_LEN);
      paint(); fpaint(); resume(); requestAnimationFrame(tick); thumbs();
    }, { once: true });
    v.addEventListener('error', () => done(null), { once: true });
    v.src = url;
    // a faixa: quadros tirados de um segundo vídeo (o primeiro continua tocando o trecho)
    async function thumbs() {
      const t = document.createElement('video'); t.muted = true; t.preload = 'auto'; t.playsInline = true; t.src = url;
      await new Promise(r => { t.onloadeddata = r; t.onerror = r; setTimeout(r, 4000); });
      const cw = 120, ch = Math.round(cw * (t.videoHeight || 9) / (t.videoWidth || 16));
      const cvs = Array.from({ length: FRAMES }, () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; frames.append(c); return c; });
      for (let i = 0; i < FRAMES && !closed; i++) {
        await new Promise(r => { t.onseeked = r; setTimeout(r, 1500); try { t.currentTime = (i + .5) * dur / FRAMES; } catch { r(); } });
        try { cvs[i].getContext('2d').drawImage(t, 0, 0, cw, ch); cvs[i].classList.add('on'); } catch {}
      }
      t.removeAttribute('src'); t.load();
    }
    // arrastar: a janela inteira (move o trecho) ou uma borda (muda o tamanho); tocar fora leva o trecho até lá
    const at = x => { const r = strip.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * dur; };
    strip.addEventListener('pointerdown', ev => {
      if (!dur) return; ev.preventDefault(); strip.setPointerCapture(ev.pointerId); strip.focus({ preventScroll: true });
      const h = ev.target.closest('.trim-h'); const t = at(ev.clientX);
      if (h) drag = { kind: h.classList.contains('l') ? 'l' : 'r' };
      else if (ev.target.closest('.trim-win')) drag = { kind: 'm', off: t - s };
      else { const len = e - s; s = Math.max(0, Math.min(dur - len, t - len / 2)); e = s + len; drag = { kind: 'm', off: t - s }; paint(); }
      v.pause(); win.classList.add('drag'); seek(drag.kind === 'r' ? e : s);
    });
    strip.addEventListener('pointermove', ev => {
      if (!drag) return; const t = at(ev.clientX);
      if (drag.kind === 'm') { const len = e - s; s = Math.max(0, Math.min(dur - len, t - drag.off)); e = s + len; seek(s); }
      else if (drag.kind === 'l') { s = Math.max(Math.max(0, e - lim()), Math.min(e - MIN_LEN, t)); seek(s); }
      else { e = Math.min(Math.min(dur, s + lim()), Math.max(s + MIN_LEN, t)); seek(e); }
      head.style.left = (v.currentTime / dur * 100) + '%'; paint();
    });
    const up = () => { if (!drag) return; drag = null; win.classList.remove('drag'); resume(); };
    strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
    // teclado: setas movem o trecho (Shift: de 5 em 5 segundos); Enter usa; Esc cancela
    const keys = ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); return done(null); }
      if (ev.key === 'Enter' && ev.target === strip) { ev.preventDefault(); return ok(); }
      if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && ev.target === strip) { ev.preventDefault();
        const d = (ev.key === 'ArrowLeft' ? -1 : 1) * (ev.shiftKey ? 5 : 1); const len = e - s; s = Math.max(0, Math.min(dur - len, s + d)); e = s + len; paint(); resume(); }
    };
    ov.addEventListener('keydown', keys); bar.addEventListener('keydown', keys);
    const setBtn = (b, icon, tip) => { b.innerHTML = icon; b.setAttribute('aria-label', tip); b.dataset.tip = tip; };
    const ok = () => done({ start: Math.round(s * 10) / 10, end: Math.round(e * 10) / 10, dur: Math.round(dur * 10) / 10, ...(framing ? { x: Math.round(fx * 10) / 10, y: Math.round(fy * 10) / 10, z: Math.round(fz * 100) / 100 } : {}) });
    ov.addEventListener('click', ev => { ev.stopPropagation();
      const zb = ev.target.closest('[data-z]'); if (zb) { fz = +zb.dataset.z > 0 ? fz * STEP : fz / STEP; v.style.transition = 'transform var(--sp-ui-d) var(--sp-ui)'; fpaint(); setTimeout(() => { v.style.transition = ''; fpaint(); }, 420); return; }
      const t = ev.target.closest('[data-t]');
      if (t?.dataset.t === 'play') { playing = !playing; if (playing) v.play().catch(() => {}); else v.pause(); return setBtn(t, playing ? I.pause : I.play, playing ? 'Pausar' : 'Tocar o trecho'); }
      if (t?.dataset.t === 'mute') { v.muted = !v.muted; return setBtn(t, v.muted ? I.volume : I.volumeX, v.muted ? 'Ligar o som' : 'Tirar o som'); }
      const c = ev.target.closest('[data-c]'); if (!c) return;
      if (c.dataset.c === 'no') return done(null);
      ok();
    });
    function done(res) {
      if (closed) return; closed = true; v.pause();
      ov.classList.add('closing'); bar.classList.add('closing');
      setTimeout(() => { ov.remove(); bar.remove(); tile?.classList.remove('cropping', 'trimming'); }, 220);
      if (typeof src !== 'string') setTimeout(() => URL.revokeObjectURL(url), 400);
      resolve(res);
    }
    requestAnimationFrame(() => ov.querySelector('[data-c=ok]').focus({ preventScroll: true }));
  });
}
// para mostrar o trecho escolhido nas legendas ("trecho 0:03 – 0:18")
export const trimText = t => (t && t.end ? `trecho ${fmt(t.start || 0)} – ${fmt(t.end)}` : '');
