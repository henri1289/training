import { el, geefBestand, knop, kaart, mut, meld, bevestigKnop, datumTekst, getalUit, plak, verwerkTekst } from '../ui.js';
import { maandagVan, plusDagen, verschil } from '../datum.js';
import { raceGeldig } from '../lopen.js';
import { exporteer, importeer } from '../toestand.js';
import { maakAgenda } from '../agenda.js';
import { startKeuzes } from './start.js';
import { kleurKaart } from './kleuren.js';

export async function maakBackup(ctx) {
  if (await geefBestand(`training-${ctx.vandaag}.json`, exporteer({ ...ctx.t, laatsteBackup: ctx.vandaag }), 'application/json')) {
    ctx.wijzig(t => { t.laatsteBackup = ctx.vandaag; });
    meld('Back-up gemaakt. Bewaar het bestand in Bestanden of iCloud.');
  }
}

function backup(ctx) {
  const { t, vandaag } = ctx, plek = el('div');
  const bestand = el('input', { type: 'file', accept: '.json,application/json', id: 'terug', onchange: async () => {
    let n;
    try { n = importeer(await bestand.files[0].text()); if (!n.profiel) throw new Error(); } catch { plek.replaceChildren(el('p', { class: 'fout' }, 'Dit is geen geldige back-up van deze app.')); return; }
    const aantal = x => new Set(Object.keys(x.trainingen).map(k => k.split('|').slice(0, 2).join('|'))).size;
    plek.replaceChildren(el('p', {}, `Deze back-up heeft ${aantal(n)} trainingen. Terugzetten vervangt alles wat nu in de app staat, met ${aantal(t)} trainingen.`),
      bevestigKnop('Back-up terugzetten', () => { ctx.vervang(n); meld('Je back-up staat terug.'); }, { class: 'link' }));
  } });
  const oud = t.laatsteBackup && verschil(t.laatsteBackup, vandaag);
  return kaart(el('h3', {}, 'Back-up'), mut(t.laatsteBackup ? `Laatste back-up: ${oud === 0 ? 'vandaag' : datumTekst(t.laatsteBackup)}.` : 'Nog geen back-up gemaakt.', ' Verwijder je de app van je beginscherm, dan ben je zonder back-up alles kwijt.'),
    knop('Back-up maken', () => maakBackup(ctx), { class: 'hoofd' }), el('div', { class: 'veld' }, el('label', { for: 'terug' }, 'Terugzetten'), bestand), plek,
    ctx.beschadigd && knop('Onleesbare oude gegevens delen', () => geefBestand('training-onleesbaar.txt', ctx.beschadigd, 'text/plain'), { class: 'link' }));
}

export function tekenMeer(root, ctx) {
  const { t, vandaag } = ctx;
  const tekst = el('textarea', { id: 'gezondheid', 'aria-label': 'Tekst van je opdracht', spellcheck: 'false' });
  const uur = el('input', { type: 'time', id: 'uur', value: '18:00' });
  const cm = el('input', { type: 'number', inputmode: 'numeric', min: 120, max: 220, step: 1, value: t.profiel.cm, id: 'cm' });
  // Ook oudere maandagen, zodat je een vergissing kunt terugdraaien.
  const eerder = Array.from({ length: 60 }, (_, i) => plusDagen(maandagVan(vandaag), -7 * (i + 1)));
  const keuzes = [...new Set([t.profiel.start, ...eerder, ...startKeuzes(vandaag)])].sort();
  const start = el('select', { id: 'start' }, keuzes.map(d => el('option', { value: d, selected: d === t.profiel.start }, datumTekst(d, { day: 'numeric', month: 'short', year: 'numeric' }))));
  root.append(el('h1', {}, 'Meer'),
    kaart(el('h3', {}, 'Apple Gezondheid'), mut('Voer je opdracht uit in de Opdrachten-app en tik daarna op Plakken. Opnieuw plakken telt nooit dubbel.'), knop('Plakken', () => plak(ctx), { class: 'hoofd' }),
      el('details', {}, el('summary', {}, 'Lukt plakken niet?'), mut('Hou het veld ingedrukt en kies Plak.'), tekst, knop('Verwerken', () => verwerkTekst(ctx, tekst.value), { class: 'link' }))),
    backup(ctx),
    kleurKaart(ctx),
    kaart(el('h3', {}, 'Herinneringen in je agenda'), mut('Zet je trainingen van de komende 6 weken in je agenda. Wijzig je je schema, verwijder dan de oude afspraken en maak het bestand opnieuw.'), el('div', { class: 'veld' }, el('label', { for: 'uur' }, 'Uur'), uur),
      knop('Agendabestand maken', async () => { if (!uur.value) { uur.focus(); return; } if (await geefBestand('training.ics', maakAgenda(ctx.t, vandaag, 6, uur.value), 'text/calendar')) meld('Open het bestand om je trainingen toe te voegen.'); }, { class: 'link' })),
    kaart(el('h3', {}, 'Jouw gegevens'), el('div', { class: 'veld' }, el('label', { for: 'cm' }, 'Lengte'), el('span', {}, cm, ' cm')), el('div', { class: 'veld' }, el('label', { for: 'start' }, 'Start van je schema'), start), mut('Een andere startdatum verschuift je blokken en je loopopbouw. Je geschiedenis blijft.'),
      knop('Bewaren', () => {
        const c = getalUit(cm); if (c === null) { meld('Vul een lengte in tussen 120 en 220 cm.'); cm.focus(); return; }
        if (t.doelen.race && !raceGeldig(start.value, t.doelen.race)) { meld('Je marathon valt dan te vroeg. Pas eerst de datum aan bij Doelen.'); return; }
        ctx.wijzig(x => { x.profiel = { cm: c, start: start.value }; }); meld('Bewaard.');
      }, { class: 'link' })),
    kaart(el('h3', {}, 'Goed om te weten'), mut('Deze app geeft geen medisch advies. Stop bij pijn en vraag raad als het niet betert.')));
}
