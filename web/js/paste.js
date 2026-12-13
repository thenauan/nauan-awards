// ===== Colar (Ctrl+V / Cmd+V) ou arrastar fotos e vídeos para qualquer quadro de envio =====
// Com o mouse sobre um quadro (ou com o foco nele), colar uma foto ou um vídeo, ou soltar o arquivo arrastado em cima,
// faz o mesmo que clicar em "Enviar"/"Trocar" e escolher o arquivo: o botão daquele quadro é acionado e recebe o arquivo.
const ZONES = '.mtile,.pe-item,.pr-slot,.aw-media';
const BTN = {
  image: '[data-a=cmedia],[data-a=cphoto],[data-a=pephoto],[data-a=prphoto],[data-a=awfile][data-kind=image]',
  video: '[data-a=cmedia],[data-a=cvideo],[data-a=awfile][data-kind=video]',
};
let hover = null, pending = null, pendT = 0;

// as telas chamam isto antes de abrir o seletor de arquivo: se há um arquivo colado/solto esperando, ele vem no lugar
export function takePasted(accept = '') {
  if (!pending) return null;
  const kind = pending.type.split('/')[0];
  if (accept && !new RegExp(kind).test(accept)) return null;
  const f = pending; pending = null; clearTimeout(pendT); return f;
}

const kindOf = f => (f?.type || '').split('/')[0];
const media = list => [...(list || [])].find(f => ['image', 'video'].includes(kindOf(f)));
// o botão do quadro que aceita esse tipo de arquivo (o primeiro que aparece)
const target = (zone, kind) => zone?.querySelector(BTN[kind]) || null;

function deliver(file, zone) {
  const kind = kindOf(file), btn = target(zone, kind);
  if (!btn) return false;
  const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('quicktime', 'mov');
  pending = new File([file], file.name && !/^image\.png$/.test(file.name) ? file.name : `colada.${ext}`, { type: file.type });
  clearTimeout(pendT); pendT = setTimeout(() => { pending = null; }, 1500); // se ninguém pegou, não fica esperando
  btn.click();
  return true;
}

document.addEventListener('pointerover', e => { hover = e.target; }, true);
document.addEventListener('paste', e => {
  const file = media(e.clipboardData?.files);
  if (!file) return;
  const from = document.activeElement?.closest?.(ZONES) ? document.activeElement : hover;
  if (deliver(file, from?.closest?.(ZONES))) e.preventDefault();
});

// arrastar: o quadro embaixo do arquivo se acende enquanto ele passa por cima
let lit = null;
const light = z => { if (lit === z) return; lit?.classList.remove('drop-on'); lit = z; z?.classList.add('drop-on'); };
const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
document.addEventListener('dragover', e => {
  if (!hasFiles(e)) return;
  const z = e.target.closest?.(ZONES);
  const ok = z && (target(z, 'image') || target(z, 'video'));
  e.preventDefault(); // fora de um quadro, soltar não abre o arquivo no lugar do app
  e.dataTransfer.dropEffect = ok ? 'copy' : 'none';
  light(ok ? z : null);
});
document.addEventListener('dragleave', e => { if (!e.relatedTarget) light(null); });
document.addEventListener('drop', e => {
  if (!hasFiles(e)) return;
  e.preventDefault(); const z = e.target.closest?.(ZONES); light(null);
  const file = media(e.dataTransfer.files);
  if (!z) return;
  if (!file) return import('./ui.js').then(m => m.toast?.('Esse arquivo não é uma foto nem um vídeo.')).catch(() => {});
  if (!deliver(file, z)) import('./ui.js').then(m => m.toast?.(kindOf(file) === 'video' ? 'Esse quadro não aceita vídeo.' : 'Esse quadro não aceita foto.')).catch(() => {});
});
