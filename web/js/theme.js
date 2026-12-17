// ===== Nauan Awards · tema da edição =====
// O admin escolhe em Configurações → Aparência: as cores do fundo vivo, a cor dos textos (marca, títulos, anéis),
// a fonte, o efeito de luz da apresentação, o brilho no fundo e a troca de telas. Vale para o site, o painel,
// a apresentação ao vivo e as imagens de divulgação. A marca (NAUAN AWARDS) continua a mesma, só muda de cor.

// o padrão (o primeiro de cada lista): só as cores do fundo se movendo, com brilho forte, tudo dourado e a fonte da marca
// cores do fundo vivo (as manchas que se movem): base, 4 cores, e a luz dos efeitos
export const THEMES = {
  Dourado:   { base: '#0A0705', c: ['#F2B33D', '#FF7A1A', '#9A4A17', '#5A2A0E'], glow: '255,214,140', ink: 'Dourado' },
  Prata:     { base: '#07080A', c: ['#C9D1DC', '#7D8794', '#3E444D', '#1E2228'], glow: '225,232,242', ink: 'Prata' },
  Rubi:      { base: '#0A0405', c: ['#E0303F', '#A3122B', '#5E0A1A', '#2E050C'], glow: '255,200,150', ink: 'Dourado' },
  Safira:    { base: '#04060C', c: ['#3F7BFF', '#1B3A9E', '#122059', '#090F2C'], glow: '190,215,255', ink: 'Champanhe' },
  Esmeralda: { base: '#030806', c: ['#27C08A', '#0C6E52', '#0A3E30', '#05201A'], glow: '200,255,225', ink: 'Champanhe' },
  Ametista:  { base: '#07040C', c: ['#A774F5', '#6430B8', '#36156B', '#190A33'], glow: '230,200,255', ink: 'Champanhe' },
  Champanhe: { base: '#0A0806', c: ['#E9D3A8', '#B89466', '#6B5236', '#2E2216'], glow: '255,236,200', ink: 'Champanhe' },
};
// cor dos textos: [marca e destaques, títulos, o texto mais claro] (nunca branco puro)
export const INKS = {
  Dourado: ['#E8B04A', '#F3C66E', '#F6DFA4'], Champanhe: ['#E6CC98', '#F1DDB4', '#F5E8CF'], Prata: ['#C9D0D9', '#DCE1E8', '#E6E9EE'],
  'Rosé': ['#E9A994', '#F2C1B0', '#F6DCD2'], Marfim: ['#E9DCC0', '#F2E8D2', '#F5EEDF'],
};
export const FONTS = ['Josefin Sans', 'Jost', 'Outfit', 'Raleway', 'Marcellus'];
export const FONTS_URL = 'css/fonts.css'; // guardadas no próprio site (funcionam sem internet)
// efeitos de luz da apresentação (sempre por cima das cores se movendo)
export const BGS = { cores: 'Só as cores se movendo', holofotes: 'Holofotes', feixes: 'Feixes de luz', circulos: 'Círculos de luz', reflexos: 'Reflexos nos textos', tudo: 'Holofotes e reflexos' };
// uma luz clara e grande que passeia devagar pelo fundo, misturada com as cores
export const SHINES = { forte: 'Brilho forte', suave: 'Brilho suave', nenhum: 'Sem brilho' };
// onde ficam a categoria e o nome nas telas dos indicados e do vencedor
export const LAYOUTS = { centro: 'Centralizado, com a marca no alto', esquerda: 'À esquerda, com o triângulo ao lado', lado: 'Centralizado, triângulo ao lado da categoria' };
export const MARCAS = { duas: 'Em duas linhas', uma: 'Numa linha só' };
// como a marca se mexe sozinha na tela (abertura e intervalos)
export const LETRAS = { respira: 'Chegando perto e se afastando', separa: 'Letras se separando e se juntando', linhas: 'Linhas passando uma pela outra', ondas: 'Linhas subindo e descendo', parado: 'Parada' };
export const SIZES = { menor: 'Um pouco menor', normal: 'Normal', maior: 'Um pouco maior' };
export const TRS = { direto: 'De uma imagem direto para a outra', fundo: 'Passando pelo fundo' };
export const THEME_DEFAULT = { tema: 'Dourado', cor: 'Dourado', fonte: 'Josefin Sans', fundo: 'cores', brilho: 'forte', troca: 'direto', luz: true, layout: 'centro', tam: 'normal', marca: 'duas', letras: 'respira' };

// o tema salvo, completado com o padrão (valores desconhecidos voltam ao padrão)
export function themeOf(raw) {
  const t = { ...THEME_DEFAULT, ...(raw && typeof raw === 'object' ? raw : {}) };
  if (!THEMES[t.tema]) t.tema = THEME_DEFAULT.tema; if (!INKS[t.cor]) t.cor = THEMES[t.tema].ink;
  if (!FONTS.includes(t.fonte)) t.fonte = THEME_DEFAULT.fonte; if (!BGS[t.fundo]) t.fundo = THEME_DEFAULT.fundo;
  if (!SHINES[t.brilho]) t.brilho = THEME_DEFAULT.brilho; if (!TRS[t.troca]) t.troca = THEME_DEFAULT.troca;
  if (!LAYOUTS[t.layout]) t.layout = THEME_DEFAULT.layout; if (!SIZES[t.tam]) t.tam = THEME_DEFAULT.tam; if (!MARCAS[t.marca]) t.marca = THEME_DEFAULT.marca; if (!LETRAS[t.letras]) t.letras = THEME_DEFAULT.letras; t.luz = t.luz !== false && t.luz !== 'false';
  return t;
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
// as cores prontas do tema (para o canvas das imagens de divulgação)
export function palette(raw) {
  const t = themeOf(raw); const T = THEMES[t.tema]; const ink = INKS[t.cor];
  return { base: T.base, c: T.c, crgb: T.c.map(rgb), glow: T.glow, gold: ink[0], gold2: ink[1], ink: ink[2], goldRgb: rgb(ink[0]), gold2Rgb: rgb(ink[1]), inkRgb: rgb(ink[2]), font: t.fonte, theme: t };
}
let fontsLoaded = null;
// as outras fontes (guardadas no próprio site) entram só quando alguma delas é escolhida. Devolve uma promessa que termina quando
// a folha das fontes chegou (as imagens de divulgação esperam por ela, para sair já na fonte escolhida)
export function ensureThemeFont(raw) {
  if (themeOf(raw).fonte === 'Josefin Sans') return Promise.resolve();
  if (fontsLoaded) return fontsLoaded;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS_URL;
  fontsLoaded = new Promise(res => { l.onload = l.onerror = res; setTimeout(res, 5000); }); document.head.appendChild(l);
  return fontsLoaded;
}
// aplica o tema: variáveis CSS no <html> e as escolhas da apresentação no <body>; guarda no navegador para a próxima
// abertura já começar com as cores certas
export function applyTheme(raw, { remember = true } = {}) {
  const p = palette(raw); const r = document.documentElement.style; const t = p.theme;
  r.setProperty('--base', p.base); p.c.forEach((c, i) => r.setProperty('--c' + (i + 1), c));
  r.setProperty('--glow', p.glow);
  r.setProperty('--gold', p.gold); r.setProperty('--gold-rgb', p.goldRgb); r.setProperty('--gold-2', p.gold2); r.setProperty('--gold2-rgb', p.gold2Rgb);
  r.setProperty('--ink-t', p.ink); r.setProperty('--ink-t-rgb', p.inkRgb);
  r.setProperty('--font', `'${t.fonte}'`);
  const d = document.documentElement.dataset; d.fundo = t.fundo; d.brilho = t.brilho; d.troca = t.troca; d.luz = t.luz ? 'sim' : 'nao'; d.layout = t.layout; d.tam = t.tam; d.marca = t.marca; d.letras = t.letras;
  ensureThemeFont(t);
  if (remember) try { localStorage.setItem('na-theme', JSON.stringify(t)); } catch {}
  return t;
}
// na abertura: o último tema visto neste navegador (antes de o banco responder)
export function applyRememberedTheme() { try { const t = JSON.parse(localStorage.getItem('na-theme') || 'null'); if (t) applyTheme(t, { remember: false }); } catch {} }
