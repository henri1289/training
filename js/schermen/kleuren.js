import { el, knop, kaart, mut } from '../ui.js';
import { STANDAARD, THEMAS, geldig, isStandaard, thema } from '../kleur.js';

const donker = matchMedia('(prefers-color-scheme: dark)');
let nu = STANDAARD;
/** Zet de kleuren op de pagina. Zonder geldige keuze geldt de standaard. */
export function pasToe(keuze) {
  nu = geldig(keuze) ? keuze : STANDAARD;
  const t = thema(nu, donker.matches), stijl = document.documentElement.style, gewoon = isStandaard(nu);
  for (const [k, v] of Object.entries(t)) if (gewoon) stijl.removeProperty(k); else stijl.setProperty(k, v);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', gewoon ? STANDAARD.hoofd : t['--hero']);
}
donker.addEventListener('change', () => pasToe(nu));

export function kleurKaart(ctx) {
  const vak = kaart(), kies = k => { ctx.stil(t => { t.kleuren = k; }); pasToe(k); teken(); };
  function teken() {
    const focus = document.activeElement?.dataset?.focus;
    const zelfde = k => k.hoofd === nu.hoofd && k.tweede === nu.tweede;
    const veld = (naam, sleutel) => {
      const i = el('input', { type: 'color', value: nu[sleutel], oninput: () => pasToe({ ...nu, [sleutel]: i.value }), onchange: () => kies({ ...nu, [sleutel]: i.value }) });
      return el('label', { class: 'kleurveld' }, i, naam);
    };
    vak.replaceChildren(el('h3', {}, 'Kleuren'),
      el('div', { class: 'themas' }, Object.entries(THEMAS).map(([naam, k]) => knop([el('span', { class: 'staal', stijl: { background: `linear-gradient(135deg, ${k.hoofd} 50%, ${k.tweede} 50%)` }, 'aria-hidden': 'true' }), naam], () => kies(k), { 'aria-pressed': String(zelfde(k)), 'data-focus': `thema${naam}` }))),
      el('p', { class: 'eigen' }, 'Of kies ze zelf'), el('div', { class: 'twee' }, veld('Hoofdkleur', 'hoofd'), veld('Tweede kleur', 'tweede')),
      mut('Is een kleur slecht leesbaar, dan past de app ze op die plaats een beetje aan.'));
    if (focus?.startsWith('thema')) vak.querySelector(`[data-focus="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }
  teken();
  return vak;
}
