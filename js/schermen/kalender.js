import { el, knop, kaart, mut, nl, datumTekst, DAGEN } from '../ui.js';
import { maandRooster, maandTelling, schuifMaand, sportdagen } from '../kalender.js';

let maand = null;
const naam = (m, opties = { month: 'long', year: 'numeric' }) => { const x = datumTekst(`${m}-01`, opties); return x[0].toUpperCase() + x.slice(1); };
const keer = n => `${n}x`;

export function tekenKalender(root, ctx) {
  const { t, vandaag } = ctx, nu = vandaag.slice(0, 7), dagen = sportdagen(t);
  maand ??= nu;
  const som = maandTelling(dagen, maand), vorige = schuifMaand(maand, -1), toen = maandTelling(dagen, vorige);
  const ga = n => { maand = n; ctx.herteken(); };
  const cel = d => {
    if (!d) return el('span', {});
    const x = dagen[d], km = x?.km > 0, soort = x ? `${x.gym.length ? ' gym' : ''}${km ? ' loop' : ''}` : '';
    const wat = x ? [...x.gym, km && `${nl(x.km)} km gelopen`].filter(Boolean).join(', ') : 'niets gedaan';
    return knop(el('i', { class: `bol${soort}` }, String(Number(d.slice(8)))), () => { ctx.kies(d); ctx.ga('Vandaag'); },
      { class: d === vandaag && 'nu', 'data-focus': `kal${d}`, 'aria-label': `${datumTekst(d, { weekday: 'long', day: 'numeric', month: 'long' })}${d === vandaag ? ', vandaag' : ''}: ${wat}` });
  };
  const tegel = (getal, tekst) => el('div', {}, el('b', { class: 'big' }, getal), el('span', { class: 'mut' }, tekst));
  root.append(el('h1', {}, 'Kalender'),
    kaart(el('div', { class: 'weeknav' }, knop('‹', () => ga(vorige), { 'aria-label': 'Vorige maand', 'data-focus': 'maandterug' }), el('h2', { 'aria-live': 'polite' }, naam(maand)),
      knop('›', () => ga(schuifMaand(maand, 1)), { 'aria-label': 'Volgende maand', 'data-focus': 'maandverder', disabled: maand >= nu })),
    el('div', { class: 'telling' }, tegel(String(som.dagen), som.dagen === 1 ? 'sportdag' : 'sportdagen'), tegel(keer(som.gym), 'gym'), tegel(keer(som.lopen), som.km ? `lopen, ${nl(som.km)} km` : 'lopen')),
    el('div', { class: 'maand' }, DAGEN.map(d => el('span', { class: 'mut', 'aria-hidden': 'true' }, d)), maandRooster(maand).flat().map(cel)),
    el('div', { class: 'legende mut' }, el('span', {}, el('i', { class: 'bol gym' }), 'Gym'), el('span', {}, el('i', { class: 'bol loop' }), 'Lopen'), el('span', {}, el('i', { class: 'bol gym loop' }), 'Beide')),
    maand !== nu && knop('Naar deze maand', () => ga(nu), { class: 'link' })),
    mut(toen.dagen ? `In ${naam(vorige, { month: 'long' }).toLowerCase()} sportte je ${toen.dagen} ${toen.dagen === 1 ? 'dag' : 'dagen'}.` : '', ' Een dag telt mee zodra je één set of een loop afvinkt. Tik op een dag om hem te openen.'));
}
