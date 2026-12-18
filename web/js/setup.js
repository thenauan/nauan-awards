// Configuração inicial do painel: aparece só para o administrador, enquanto a premiação nunca foi salva.
// Quem vota nunca vê esta tela (até lá, o site usa o modelo padrão). Quatro passos: nome e marca,
// modelo de premiação, datas das fases e pronto. Dá para deixar para depois; volta na próxima vez que abrir.
import { esc } from './util.js';
import { I, BRAND } from './icons.js';
import { bg, toast, flow } from './ui.js';
import { PRESETS } from './presets.js';

const LATER = 'na-setup-later';
export const needsSetup = A => !A.source && !!A.data?.settings && !A.data.settings.award && !sessionStorage.getItem(LATER);

const MODEL_IC = { oscar: 'trophy', emmyint: 'tv', emmy: 'tv', tony: 'drama', pulitzer: 'book', grammy: 'music', grammylat: 'music', brasil: 'flag', zero: 'plus' };
const PHASES = [['ind', 'Indicações'], ['win', 'Votação'], ['bolao', 'Bolão']];

export function openSetup({ A, saveAward, saveSettings, done }) {
  const s = A.data.settings;
  const st = { step: 0, nome: 'Nauan Awards', forte: 'NAUAN', fino: 'AWARDS', dono: '', preset: 'oscar', edition: s.edition || new Date().getFullYear() + 1, dates: {} };
  const models = [['oscar', 'Oscar', 'Cinema · o padrão do app', 24], ...PRESETS.map(p => [p.k, p.nome, p.area, p.cats.length]), ['zero', 'Do zero', 'Você cria todas as categorias', 0]];
  const ov = document.createElement('div'); ov.className = 'ovl setup';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Configuração inicial');
  const inp = (k, l, max, ph = '') => `<label class="fl">${l}<input class="f" data-s="${k}" maxlength="${max}" value="${esc(st[k])}" placeholder="${esc(ph)}"></label>`;
  const dt = (k, l) => `<label class="fl">${l}<input class="f" type="datetime-local" data-d="${k}" value="${esc(st.dates[k] || '')}"></label>`;
  const steps = [
    () => ['Vamos preparar a sua premiação', 'Quatro passos rápidos. Tudo pode ser mudado depois em Configurações.',
      `<div class="setup-form">${inp('nome', 'Nome da premiação', 60, 'Ex.: Nauan Awards')}
        <div class="setup-2">${inp('forte', 'Marca: parte em negrito', 20, 'NAUAN')}${inp('fino', 'Marca: parte fina', 20, 'AWARDS')}</div>
        ${inp('dono', 'Quem organiza (aparece nos textos)', 40, 'Ex.: Nauan')}</div>`],
    () => ['Escolha um modelo', 'As categorias já vêm prontas e adaptadas; depois dá para ocultar, editar, adicionar e reordenar.',
      `<div class="setup-models" role="radiogroup" aria-label="Modelo de premiação">${models.map(([k, n, d, c]) => `<button type="button" role="radio" aria-checked="${st.preset === k}" class="pop-opt setup-m ${st.preset === k ? 'on' : ''}" data-m="${k}">
        <i class="po-ic">${I[MODEL_IC[k]] || I.trophy}</i><span class="sm-t"><b>${esc(n)}</b><small>${esc(d)}${c ? ` · ${c} categorias` : ''}</small></span></button>`).join('')}</div>`],
    () => ['Quando cada fase acontece', 'Cada fase abre e fecha sozinha nessas datas. Pode deixar em branco e preencher depois.',
      `<div class="setup-form"><label class="fl">Ano da edição<input class="f" type="number" data-s="edition" value="${esc(st.edition)}"></label>
        ${PHASES.map(([k, l]) => `<div class="setup-2">${dt(k + '_start', l + ' · início')}${dt(k + '_end', l + ' · fim')}</div>`).join('')}</div>`],
    () => ['Tudo pronto', 'Ao concluir, a premiação é salva e passa a valer no site. Em seguida abre a página da premiação, para ajustar as categorias e as regras.',
      `<ul class="ovl-list setup-sum"><li>${I.sparkles}<span>${esc(st.nome)}</span></li><li>${I[MODEL_IC[st.preset]] || I.trophy}<span>Modelo: ${esc(models.find(m => m[0] === st.preset)[1])}</span></li>
        <li>${I.calendar || I.clock || I.check}<span>${PHASES.filter(([k]) => st.dates[k + '_start']).length ? 'Datas das fases definidas' : 'Datas das fases: preencher depois'}</span></li></ul>`],
  ];
  // navegação como nos outros apps, mas centralizada: a marca no cabeçalho, o título logo abaixo e os botões presos
  // embaixo (voltar, os pontinhos, avançar), com o nome da etapa vizinha; só o conteúdo do meio rola
  const NAMES = ['Nome', 'Modelo', 'Datas', 'Pronto'];
  const paint = dir => {
    const [t, sub, body] = steps[st.step]();
    const last = st.step === steps.length - 1;
    ov.innerHTML = bg() + flow({ title: esc(t), sub: esc(sub), body, mid: 'setup-mid', wide: 'style="max-width:720px"', anim: dir || '',
      foot: `${st.step ? `<button class="btn" data-back>${I.back}<span class="bl">${NAMES[st.step - 1]}</span></button>` : `<button class="btn" data-later>${I.clock || I.x}<span class="bl">Fazer depois</span></button>`}
        <div class="setup-dots" aria-label="Etapa ${st.step + 1} de ${steps.length}">${steps.map((_, i) => `<i class="${i === st.step ? 'on' : i < st.step ? 'done' : ''}"></i>`).join('')}</div>
        <button class="btn accent" data-next ${st.busy ? 'disabled' : ''}><span class="bl">${last ? (st.busy ? 'Salvando…' : 'Concluir') : NAMES[st.step + 1]}</span>${last ? I.check : I.next}</button>` })
      .replace('<footer class="fl-foot">', '<footer class="fl-foot steps">');
  };
  const read = () => {
    ov.querySelectorAll('[data-s]').forEach(i => { st[i.dataset.s] = i.type === 'number' ? +i.value : i.value.trim(); });
    ov.querySelectorAll('[data-d]').forEach(i => { st.dates[i.dataset.d] = i.value; });
  };
  const close = () => { ov.classList.add('closing'); setTimeout(() => ov.remove(), 320); };
  ov.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]'); if (m) { st.preset = m.dataset.m; ov.querySelectorAll('[data-m]').forEach(b => { const on = b === m; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); return; }
    if (e.target.closest('[data-later]')) { sessionStorage.setItem(LATER, '1'); return close(); }
    if (e.target.closest('[data-back]')) { read(); st.step--; return paint('to-back'); }
    if (!e.target.closest('[data-next]')) return;
    read();
    if (st.step === 0 && !st.nome) return toast('Dê um nome para a premiação.');
    if (st.step < steps.length - 1) { st.step++; return paint('to-next'); }
    st.busy = true; paint();
    const up = { edition: st.edition };
    for (const [k] of PHASES) for (const e2 of ['_start', '_end']) { const v = st.dates[k + e2]; if (v) up[k + e2] = new Date(v).toISOString(); }
    try { await saveSettings(up); const ok = await saveAward({ nome: st.nome, forte: st.forte || st.nome, fino: st.fino, ...(st.dono.trim() ? { dono: st.dono.trim() } : {}), preset: st.preset }); if (!ok) throw new Error(''); close(); done(); }
    catch (err) { st.busy = false; paint(); if (err.message) toast(err.message); }
  });
  paint(); document.body.append(ov);
}
