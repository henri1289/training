import { bevestigKnop, el, geefBestand, kaart, knop, mut, meld, getalUit, datumTekst } from '../ui.js';
import { maandagVan, plusDagen } from '../datum.js';
import { raceGeldig } from '../lopen.js';
import { importeer } from '../toestand.js';

export const startKeuzes = vandaag => Array.from({ length: 6 }, (_, i) => plusDagen(maandagVan(vandaag), i * 7));

export function tekenStart(root, ctx) {
  const cm = el('input', { type: 'number', inputmode: 'numeric', min: 120, max: 220, step: 1, id: 'cm' });
  const kg = el('input', { type: 'number', inputmode: 'decimal', min: 30, max: 300, step: 0.1, id: 'kg' });
  const start = el('select', { id: 'start' }, startKeuzes(ctx.vandaag).map((d, i) => el('option', { value: d, selected: i === 1 }, datumTekst(d, { weekday: 'short', day: 'numeric', month: 'short' }))));
  const race = el('input', { type: 'date', id: 'race' });
  const fout = el('p', { class: 'fout', role: 'alert', hidden: true });
  const veld = (id, tekst, invoer, eenheid = '') => el('div', { class: 'veld' }, el('label', { for: id }, tekst), el('span', {}, invoer, eenheid));
  const stop = (tekst, waar) => { fout.textContent = tekst; fout.hidden = false; waar.focus(); };
  const begin = () => {
    if (ctx.geblokkeerd) return stop('Kies eerst hieronder wat er met je oude gegevens moet gebeuren.', keuze.querySelector('button'));
    const c = getalUit(cm), k = getalUit(kg);
    if (c === null) return stop('Vul je lengte in, tussen 120 en 220 cm.', cm);
    if (k === null) return stop('Vul je gewicht in, tussen 30 en 300 kg.', kg);
    if (race.value && !raceGeldig(start.value, race.value)) return stop('Kies een marathon die minstens 12 weken na je start valt, of laat dit leeg.', race);
    ctx.wijzig(t => {
      t.profiel = { cm: c, start: start.value };
      t.doelen.race = race.value || null;
      t.metingen = { ...t.metingen, gewicht: { ...t.metingen.gewicht, [ctx.vandaag]: k } };
    });
  };
  const bestand = el('input', { type: 'file', accept: '.json,application/json', id: 'terug', onchange: async () => {
    try { const n = importeer(await bestand.files[0].text()); ctx.vervang(n); meld('Je back-up staat terug.'); } catch { meld('Dit is geen geldige back-up van deze app.'); }
  } });
  const keuze = el('div', {}, (ctx.beschadigd || ctx.geblokkeerd) && kaart(el('h3', {}, 'Je oude gegevens'),
    ctx.beschadigd && knop('Onleesbare gegevens delen', () => geefBestand('training-onleesbaar.txt', ctx.beschadigd, 'text/plain'), { class: 'link' }),
    ctx.geblokkeerd && bevestigKnop('Opnieuw beginnen en oude gegevens wissen', () => { ctx.geefVrij(); }, { class: 'link' })));
  const opBeginscherm = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  root.append(el('h1', {}, 'Welkom'), mut('Vul dit één keer in. Het blijft op dit toestel.'),
    !opBeginscherm && el('p', { class: 'note' }, 'Zet de app eerst op je beginscherm: tik in Safari op Deel en dan op Zet op beginscherm. Open hem daar en vul dan pas je gegevens in, anders gaan ze niet mee.'),
    kaart(veld('cm', 'Lengte', cm, ' cm'), veld('kg', 'Gewicht', kg, ' kg'), veld('start', 'Startdatum', start), veld('race', 'Marathon (mag leeg)', race), fout,
      knop('Beginnen', begin, { class: 'hoofd' })),
    keuze, kaart(el('h3', {}, 'Heb je al een back-up?'), el('label', { class: 'mut', for: 'terug' }, 'Kies het bestand om verder te gaan.'), bestand));
}
