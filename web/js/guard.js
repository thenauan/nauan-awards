// Proteção contra o site ser aberto escondido dentro de outra página (clique enganoso).
// O GitHub Pages não deixa configurar o cabeçalho que faz isso, então a página se protege sozinha.
// Exceção: dentro de uma página do próprio site (a amostra do tema, em Configurações → Aparência).
(function () {
  if (window.top === window.self) return;
  var same = false;
  try { same = window.top.location.origin === window.location.origin; } catch (e) { same = false; }
  if (same) return;
  document.documentElement.style.display = 'none';
  try { window.top.location.href = window.self.location.href; } catch (e) { /* outro site: fica em branco */ }
})();
