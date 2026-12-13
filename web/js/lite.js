// ===== Versão leve (como no Audiobook Player) =====
// Neste aparelho: sem desfoque de fundo, sem brilhos nem luzes animadas, vidros mais opacos e animações curtas,
// para computadores e celulares mais simples (ou a TV da festa ligada num notebook antigo). Classe `lite` no <html>
// (regras em app.css e ceremony.css). Vale para o site, o painel e a apresentação, porque fica salva no navegador.
const KEY = 'na-lite';
// sem escolha feita, liga sozinha nos aparelhos bem fracos (ou para quem pede menos transparência no sistema)
const auto = () => { try { const m = navigator.deviceMemory, c = navigator.hardwareConcurrency;
  return !!((m && m <= 2) || (c && c <= 2) || matchMedia('(prefers-reduced-transparency: reduce)').matches); } catch { return false; } };
const read = v => (v === '1' ? true : v === '0' ? false : auto());
let lite = false;
try { lite = read(localStorage.getItem(KEY)); } catch { lite = auto(); }
const apply = () => document.documentElement.classList.toggle('lite', lite);
apply();
// outra aba (a apresentação aberta ao lado do painel) acompanha na hora
addEventListener('storage', e => { if (e.key === KEY) { lite = read(e.newValue); apply(); } });

export const isLite = () => lite;
export function setLite(on) {
  lite = !!on; try { localStorage.setItem(KEY, lite ? '1' : '0'); } catch { /* sem armazenamento */ }
  apply();
}
// aparelho simples (poucos núcleos ou pouca memória): a versão leve aparece como recomendada.
// O iPhone/iPad não informa os números de verdade: aí nada é recomendado.
export function liteRecommended() {
  const n = navigator.hardwareConcurrency || 0, mem = navigator.deviceMemory || 0;
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return false;
  return (n > 0 && n <= 4) || (mem > 0 && mem < 4);
}

// para quem já chamava a versão antiga (util.js): só garante a classe
export const applyLite = apply;
