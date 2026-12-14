// Ícones em SVG de traço, no mesmo desenho dos ícones do player e do generator (Lucide, traço 2).
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const I = {
  next: svg('<path d="m9 18 6-6-6-6"/>'),
  chevD: svg('<path d="m6 9 6 6 6-6"/>'),
  arrowRight: svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>'),
  back: svg('<path d="m15 18-6-6 6-6"/>'),
  left: svg('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'),
  up: svg('<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>'),
  ai: svg('<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>'),
  micOff: svg('<path d="M12 19v3"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M16.95 16.95A7 7 0 0 1 5 12v-2"/><path d="M18.89 13.23A7 7 0 0 0 19 12v-2"/><path d="m2 2 20 20"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>'),
  pause: svg('<rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2.5"/>'),
  volumeX: svg('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  cut: svg('<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>'),
  volume: svg('<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.7"/>'),
  more: svg('<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>'),
  eye: svg('<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: svg('<path d="M10.73 5.08A10.74 10.74 0 0 1 21.94 11.65a1 1 0 0 1 0 .7 10.8 10.8 0 0 1-1.44 2.49"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5a10.75 10.75 0 0 1-15.42-5.15 1 1 0 0 1 0-.7 10.75 10.75 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/>'),
  swap: svg('<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>'),
  down: svg('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>'),
  x: svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  checkBold: svg('<path d="M20 6 9 17l-5-5"/>', 'stroke-width="3"'),
  skip: svg('<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>'),
  upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>'),
  detail: svg('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 16h8"/><path d="M7 11h12"/><path d="M7 6h3"/>'),
  list: svg('<path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/>'),
  grid: svg('<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>'),
  ordered: svg('<path d="M10 12h11"/><path d="M10 18h11"/><path d="M10 6h11"/><path d="M4 10h2"/><path d="M4 6h1v4"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>'),
  trophy: svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'),
  lock: svg('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  unlock: svg('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>'),
  user: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
  users: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  key: svg('<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>'),
  mail: svg('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
  userEdit: svg('<path d="M11.5 15H7a4 4 0 0 0-4 4v2"/><path d="M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/><circle cx="10" cy="7" r="4"/>'),
  chat: svg('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>'),
  copy: svg('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
  send: svg('<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>'),
  share: svg('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>'),
  focus: svg('<circle cx="12" cy="12" r="3"/><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>'),
  undo: svg('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'),
  plus: svg('<path d="M5 12h14"/><path d="M12 5v14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  pencil: svg('<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>'),
  logout: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'),
  home: svg('<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  info: svg('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'),
  play: svg('<path d="M6 3l14 9-14 9z"/>'),
  // Menu lateral: abrir e minimizar (o mesmo desenho, com a seta para dentro ou para fora)
  panelOpen: svg('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>'),
  panelClose: svg('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>'),
  // Admin
  chart: svg('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
  vote: svg('<path d="m9 12 2 2 4-4"/><path d="M5 7c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v12H5V7Z"/><path d="M22 19H2"/>'),
  settings: svg('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),
  download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'),
  refresh: svg('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'),
  tv: svg('<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>'),
  mapPin: svg('<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'),
  calendar: svg('<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>'),
  clock: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  image: svg('<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
  video: svg('<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
  crop: svg('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),
  expand: svg('<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>'),
  trash: svg('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'),
  mic: svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>'),
  globeSite: svg('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  // Categorias
  film: svg('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>'),
  flag: svg('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>'),
  globe: svg('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'),
  sparkles: svg('<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>'),
  drama: svg('<path d="M10 11h.01"/><path d="M14 6h.01"/><path d="M18 6h.01"/><path d="M6.5 13.1h.01"/><path d="M22 5c0 9-4 12-6 12s-6-3-6-12c0-2 2-3 6-3s6 1 6 3"/><path d="M17.4 9.9c-.8.8-2 .8-2.8 0"/><path d="M10.1 7.1C9 7.2 7.7 7.7 6 8.6c-3.5 2-4.7 3.9-3.7 5.6 4.5 7.8 9.5 8.4 11.2 7.4.9-.5 1.9-2.1 1.9-4.7"/><path d="M9.1 16.5c.3-1.1 1.4-1.7 2.4-1.4"/>'),
  camera: svg('<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
  script: svg('<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>'),
  pen: svg('<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>'),
  book: svg('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
  clapper: svg('<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>'),
  music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
};
// Ícone e degradê de cada categoria (cards no estilo dos cards de idioma e coleção do player)
export const CAT_LOOK = {
  filme:  { i: I.film,     g: 'linear-gradient(135deg,#F0B840,#C27A12 55%,#7A420A)' },
  br:     { i: I.flag,     g: 'linear-gradient(135deg,#E6A325,#A8650C 55%,#5E3507)' },
  intl:   { i: I.globe,    g: 'linear-gradient(135deg,#F08A2C,#B9520E 55%,#6B2A06)' },
  anim:   { i: I.sparkles, g: 'linear-gradient(135deg,#F5A35A,#C8632A 55%,#7A3214)' },
  doc:    { i: I.clapper,   g: 'linear-gradient(135deg,#C9A15A,#8C6526 55%,#4C3510)' },
  ator:   { i: I.drama,    g: 'linear-gradient(135deg,#D9893F,#9C5320 55%,#57290D)' },
  atriz:  { i: I.drama,    g: 'linear-gradient(135deg,#E0795A,#A84A2E 55%,#5E2414)' },
  atorc:  { i: I.users,    g: 'linear-gradient(135deg,#C98B4E,#8A5528 55%,#4A2A12)' },
  atrizc: { i: I.users,    g: 'linear-gradient(135deg,#D27A6A,#97483B 55%,#52221B)' },
  direcao:{ i: I.camera,   g: 'linear-gradient(135deg,#B8864A,#7E5424 55%,#432A10)' },
  roteiro:{ i: I.script,   g: 'linear-gradient(135deg,#D6A050,#9A6824 55%,#53350F)' },
  rorig:  { i: I.pen,      g: 'linear-gradient(135deg,#D6A050,#9A6824 55%,#53350F)' },
  radap:  { i: I.book,     g: 'linear-gradient(135deg,#C69A6A,#8A6236 55%,#4A3218)' },
  cancao: { i: I.music,    g: 'linear-gradient(135deg,#E8A83A,#B4661A 55%,#6E330C)' },
};
// ---------- O ícone da premiação ----------
// Silhuetas vazadas dentro do triângulo (como a estatueta do Oscar), todas nas coordenadas 40 × 76 com a base em 75,
// feitas de formas que não se sobrepõem (assim o "evenodd" recorta tudo de uma vez, no SVG e no canvas).
const FIG_ESTATUETA = 'M20 1C22.8 1 24.6 3 24.4 6C24.3 8.2 23.6 9.6 22.6 10.6L22.6 11.6C26.5 12.6 30.5 13.4 31.2 16.5C31.6 19.5 30.4 24.5 29.4 27.5C28.8 29 27.6 29.6 26.4 29.8C27 33 27.2 37 26.3 41C25.6 44 25.9 47 25.6 50C25.2 54 24.4 58 24.6 62L28 62L28 64L33 64L33 75H7V64L12 64L12 62L15.4 62C15.6 58 14.8 54 14.4 50C14.1 47 14.4 44 13.7 41C12.8 37 13 33 13.6 29.8C12.4 29.6 11.2 29 10.6 27.5C9.6 24.5 8.4 19.5 8.8 16.5C9.5 13.4 13.5 12.6 17.4 11.6L17.4 10.6C16.4 9.6 15.7 8.2 15.6 6C15.4 3 17.2 1 20 1Z';
export const ICONS = {
  estatueta: { n: 'Estatueta', d: FIG_ESTATUETA },
  gramofone: { n: 'Gramofone', d: 'M31 39C34 33 33 25 27 19L22 14C26 8 24 -4 17 -8C11 -11 5 -5 6 3C6.5 8 9 12 13 14L19 18C25 23 29 30 28 39Z M13.2 33.4L24 30.6L24.6 33L13.8 35.8Z M8 35.2A2.6 2.6 0 1 0 13.2 35.2A2.6 2.6 0 1 0 8 35.2Z M6 39.4H34V42.4H6Z M4 44.5L20 47L36 44.5V56.5L20 59L4 56.5Z M-1 61.5L20 64L41 61.5L48 75H-8Z' },
  livro: { n: 'Livro', d: 'M-4 26Q8 20 18.5 26V75Q8 69 -4 75Z M21.5 26Q32 20 44 26V75Q32 69 21.5 75Z' },
  claquete: { n: 'Claquete', d: 'M-4 33L40 18L42.5 25L-1.5 40Z M-4 42H44V75H-4Z' },
  microfone: { n: 'Microfone', d: 'M7 15A13 13 0 0 1 33 15V29A13 13 0 0 1 7 29Z M17 46H23V64H17Z M4 64H36V75H4Z' },
  nota: { n: 'Nota musical', d: 'M18 4H22C24 16 38 20 36 36C32 26 28 23 22 22V66A10 9 0 1 1 18 58.8Z' },
  tv: { n: 'Televisão', d: 'M-6 24H46V60H-6Z M16 60H24V67H16Z M5 67H35V75H5Z' },
  trofeu: { n: 'Troféu', d: 'M6 18H34V37C34 41 29 44.5 23 45.5V58H17V45.5C11 44.5 6 41 6 37Z M6 21H1C-2 21-3 24-3 27C-3 32 1 36 6 37V33C3 32 1 30 1 27.5C1 25.8 1.6 25 3 25H6Z M34 21H39C42 21 43 24 43 27C43 32 39 36 34 37V33C37 32 39 30 39 27.5C39 25.8 38.4 25 37 25H34Z M11 58H29V65H11Z M5 67H35V75H5Z' },
  taca: { n: 'Taça', d: 'M0 6H40V18C40 31 31 37 23 38.5V63H17V38.5C9 37 0 31 0 18Z M6 63H34L36 75H4Z' },
  play: { n: 'Play', d: 'M-6 28H46V75H-6Z M12 38L33 51.5L12 65Z' },
  tv2: { n: 'Televisão antiga', d: 'M18 29L10 13L13 11.5L20 25.5L27 11.5L30 13L22 29Z M-4 30H44V68H-4Z M0 34H31V64H0Z M35.0 42A2.5 2.5 0 1 0 40.0 42A2.5 2.5 0 1 0 35.0 42Z M35.0 51A2.5 2.5 0 1 0 40.0 51A2.5 2.5 0 1 0 35.0 51Z M2 68H8L6 75H0Z M32 68H38L40 75H34Z' },
  computador: { n: 'Computador', d: 'M-5 18H45V56H-5Z M-1 22H41V50H-1Z M16 56H24V66H16Z M5 66H35L37 75H3Z' },
  notebook: { n: 'Notebook', d: 'M-2 24H42V64H-2Z M2 28H38V60H2Z M-10 66H50L46 75H-6Z' },
  controle: { n: 'Controle de jogo', d: 'M-6 44C-6 36 0 32 8 32H32C40 32 46 36 46 44L49 68Q49.5 75 43 75Q39.5 75 37 71L31 62H9L3 71Q0.5 75 -3 75Q-9.5 75 -9 68Z M3.5 40H8.5V43.5H12V48.5H8.5V52H3.5V48.5H0V43.5H3.5Z M28 48A3 3 0 1 0 34 48A3 3 0 1 0 28 48Z M34 41A3 3 0 1 0 40 41A3 3 0 1 0 34 41Z' },
  dado: { n: 'Jogos (dado)', d: 'M-4 27H44V75H-4Z M0.5 36A4.5 4.5 0 1 0 9.5 36A4.5 4.5 0 1 0 0.5 36Z M30.5 36A4.5 4.5 0 1 0 39.5 36A4.5 4.5 0 1 0 30.5 36Z M15.5 51A4.5 4.5 0 1 0 24.5 51A4.5 4.5 0 1 0 15.5 51Z M0.5 66A4.5 4.5 0 1 0 9.5 66A4.5 4.5 0 1 0 0.5 66Z M30.5 66A4.5 4.5 0 1 0 39.5 66A4.5 4.5 0 1 0 30.5 66Z' },
  livros: { n: 'Livros', d: 'M-2 20H10V75H-2Z M12 28H24V75H12Z M27 26L35 24L44 73L36 75Z' },
  pena: { n: 'Pena (escrita)', d: 'M17 54C14 36 20 12 37 3C38 20 32 40 21 54Z M12 54H28V60H12Z M6 60H34V75H6Z' },
  camera: { n: 'Câmera de cinema', d: 'M-4 25A9 9 0 1 0 14 25A9 9 0 1 0 -4 25Z M15 22A11 11 0 1 0 37 22A11 11 0 1 0 15 22Z M-4 35H32V56H-4Z M32 40L44 34V58L32 52Z M13 56H17V75H13Z M8.5 56H12.5L3 75H-1Z M17.5 56H21.5L31 75H27Z' },
  fone: { n: 'Fone de ouvido', d: 'M-2 50A22 34 0 0 1 42 50H37A17 29 0 0 0 3 50Z M-6 50H10V75H-6Z M30 50H46V75H30Z' },
  estrela: { n: 'Estrela', d: 'M20 5L26.8 24.7L47.6 25L30.9 37.6L37 57.5L20 45.5L3 57.5L9.1 37.6L-7.6 25L13.2 24.7Z M18 50H22V63H18Z M7 63H33V75H7Z' },
};
const TRI_PATH = 'M20 -45L79 75H-39Z';
// O "A" da premiação: um A triangular, sem a barra, com o ícone vazado no meio, aberto embaixo. Em currentColor.
const triSvg = d => `<svg class="award-a" viewBox="-40 -46 120 122" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="${TRI_PATH} ${d}"/></svg>`;
export let FIGURE = FIG_ESTATUETA;
export let STATUE = '';
export let AWARD_A = '';
export let WORDMARK = '';
export let BRAND = '';
export let BRAND_TXT = '';
export let MARK = { forte: 'NAUAN', fino: 'AWARDS', iconeNoA: true };
const escT = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// a parte em negrito com os A trocados pelo ícone (quando escolhido)
export const markStrong = () => [...MARK.forte].map(c => (MARK.temA && c === 'A' ? AWARD_A : escT(c))).join('');
// troca a marca (nome em negrito e em fino) e o ícone, em todo o app
export function setBrand({ forte = 'NAUAN', fino = 'AWARDS', icone = 'estatueta', iconeNoA = true } = {}) {
  // só o A maiúsculo do nome próprio vira o ícone (a parte fina, como AWARDS, nunca); sem A, o ícone fica ao lado
  MARK = { forte: String(forte || ''), fino: String(fino || ''), iconeNoA: iconeNoA !== false, icone };
  MARK.temA = MARK.iconeNoA && MARK.forte.includes('A');
  FIGURE = (ICONS[icone] || ICONS.estatueta).d;
  STATUE = `<svg viewBox="0 0 40 76" fill="#E8B04A" aria-hidden="true"><path d="${FIGURE}"/></svg>`;
  AWARD_A = triSvg(FIGURE);
  // A marca: a parte em negrito (com os A no estilo do troféu) e a parte fina. Sem ícone ao lado.
  WORDMARK = `<span class="wm">${MARK.temA ? '' : `<span class="wm-ic">${AWARD_A}</span>`}<b>${markStrong()}</b>${MARK.fino ? `<span class="lt">${escT(MARK.fino)}</span>` : ''}</span>`;
  BRAND = `<span class="brand">${WORDMARK}</span>`; BRAND_TXT = BRAND;
}
export const iconSvg = id => triSvg((ICONS[id] || ICONS.estatueta).d);
setBrand();
