import { el, knop, kaart, mut, bevestigKnop, meld, getalUit, DAGNAMEN } from '../ui.js';
import { STANDAARD } from '../programma.js';
import { vervangSchema, voegDagenIn } from '../toestand.js';
import { leesSchema } from '../invoer.js';
import { leesVrij, maakVrijeDagen } from '../vrijschema.js';
import { leesFotos } from '../foto.js';

// Blijft staan als je van scherm wisselt, tot je het gebruikt of weggooit.
let ontwerp = null, tekst = '', bezig = null;

/** De korte vorm met puntkomma's: ma; Bench press; 3; 6-8; 1; 50 */
const isLijst = s => s.split('\n').some(r => r.split(';').length >= 4);
function uitLijst(s) {
  const regels = leesSchema(s), fout = regels.filter(r => r.fout), dagen = [];
  for (const r of regels) if (r.oef) {
    let d = dagen.find(x => x.dag === r.dag);
    if (!d) { d = { dag: r.dag, naam: '', rust: false, oef: [] }; dagen.push(d); }
    d.oef.push({ naam: r.oef.naam, sets: r.oef.sets, reps: r.oef.lo === r.oef.hi ? `${r.oef.lo}` : `${r.oef.lo}-${r.oef.hi}`, eenheid: 'reps', kg: r.oef.kg, rir: r.oef.rir, aanname: false });
  }
  return { dagen, bericht: fout.length ? `${fout.length === 1 ? 'Eén regel is' : `${fout.length} regels zijn`} overgeslagen. Regel ${fout[0].regel}: ${fout[0].fout}` : '' };
}
function zetOntwerp(regels) {
  const l = leesVrij(regels);
  if (!l.dagen.length) return false;
  ontwerp = { dagen: l.dagen, bericht: l.overgeslagen ? `${l.overgeslagen === 1 ? 'Eén regel was' : `${l.overgeslagen} regels waren`} niet leesbaar. Vul aan wat ontbreekt.` : '' };
  return true;
}

async function fotos(ctx, bestanden, toon) {
  if (!bestanden.length || bezig) return;
  bezig = 'Foto’s klaarzetten… De eerste keer duurt dit langer.'; toon();
  try {
    const regels = await leesFotos(bestanden, deel => { bezig = `Foto lezen… ${Math.round(deel * 100)}%`; toon(); });
    bezig = null;
    if (!zetOntwerp(regels)) meld('Ik vond geen oefeningen op deze foto. Probeer een scherpere foto of plak de tekst.');
  } catch {
    bezig = null;
    meld(navigator.onLine ? 'De foto kon niet gelezen worden. Probeer opnieuw of plak de tekst.' : 'Voor je eerste foto heb je even internet nodig.');
  }
  naarNakijken(ctx);
}
function naarNakijken(ctx) { ctx.hertekenSchema(); document.getElementById('nakijken')?.scrollIntoView(); }

function kiezen(ctx) {
  const stand = el('p', { class: 'note', role: 'status' }, bezig ?? '');
  const foto = el('input', { type: 'file', accept: 'image/*', multiple: true, id: 'schemafoto', class: 'weg', disabled: !!bezig, onchange: () => fotos(ctx, [...foto.files], () => { const p = document.getElementById('fotostand'); if (p) p.textContent = bezig ?? ''; }) });
  stand.id = 'fotostand';
  const veld = el('textarea', { id: 'schematekst', placeholder: 'Maandag: Buik\nPlank 3x45 sec\nRussian twists 3x20 7 kg\n\nDinsdag: Borst\nBench press 3x8-12', spellcheck: 'false', value: tekst, oninput: () => { tekst = veld.value; } });
  return kaart(el('h3', {}, 'Schema uit een foto'), mut('Kies één of meer foto’s of schermafbeeldingen van je schema, in de juiste volgorde. Ze blijven op je toestel. Getypte tekst werkt goed, handschrift meestal niet.'),
    foto, el('label', { for: 'schemafoto', class: 'hoofd knoplabel', 'aria-disabled': String(!!bezig) }, 'Foto’s kiezen'), stand,
    el('details', {}, el('summary', {}, 'Of plak de tekst'), veld, knop('Tekst lezen', () => {
      if (isLijst(tekst)) { const o = uitLijst(tekst); if (o.dagen.length) ontwerp = o; else { meld(o.bericht || 'Ik vond geen oefeningen in deze tekst.'); return; } }
      else if (!zetOntwerp(tekst.split('\n').map(t => ({ tekst: t })))) { meld('Ik vond geen oefeningen in deze tekst.'); return; }
      naarNakijken(ctx);
    }, { class: 'link' })),
    bevestigKnop('Startschema terugzetten', () => { ctx.wijzig(t => vervangSchema(t, STANDAARD)); meld('Het startschema staat terug.'); }, { class: 'link' }));
}

function nakijken(ctx) {
  const { t } = ctx, teken = () => ctx.hertekenSchema();
  const fout = el('p', { class: 'fout', role: 'alert', hidden: true });
  const regel = (d, o, i) => {
    const naam = el('input', { type: 'text', maxlength: 60, value: o.naam, 'aria-label': 'Naam van de oefening', oninput: () => { o.naam = naam.value; } });
    const sets = el('input', { type: 'number', inputmode: 'numeric', min: 1, max: 10, step: 1, value: o.sets ?? '', oninput: () => { o.sets = getalUit(sets); } });
    const reps = el('input', { type: 'text', inputmode: 'text', maxlength: 7, value: o.reps, oninput: () => { o.reps = reps.value; } });
    const soort = el('select', { 'aria-label': `Eenheid van ${o.naam}`, onchange: () => { o.eenheid = soort.value; } }, ['reps', 'sec', 'min'].map(x => el('option', { value: x, selected: x === o.eenheid }, x)));
    const kg = el('input', { type: 'number', inputmode: 'decimal', min: 0, max: 1000, step: 'any', value: o.kg ?? '', placeholder: '–', oninput: () => { o.kg = kg.value === '' && kg.validity.valid ? null : getalUit(kg) ?? NaN; } });
    return el('div', { class: 'nakijk' }, el('div', { class: 'naamrij' }, naam, knop('×', () => { d.oef.splice(i, 1); teken(); }, { 'aria-label': `${o.naam || 'Oefening'} weghalen` })),
      el('div', { class: 'vakken' }, el('label', {}, 'Sets', sets), el('label', {}, 'Aantal', reps), el('label', {}, 'Soort', soort), el('label', {}, 'Kg', kg)),
      o.aanname && mut('Geen sets gevonden, dit is een voorstel.'));
  };
  const dagKaart = (d, i) => {
    const naam = el('input', { type: 'text', maxlength: 40, value: d.naam, placeholder: 'Naam van de training', 'aria-label': 'Naam van de training', oninput: () => { d.naam = naam.value; } });
    const nu = d.dag === null ? null : t.schema.filter(x => x.dag === d.dag).map(x => x.naam).join(' en ');
    return kaart(el('div', { class: 'naamrij' }, el('select', { 'aria-label': 'Dag', onchange: e => { d.dag = e.target.value === '' ? null : Number(e.target.value); teken(); } }, el('option', { value: '' }, 'kies dag…'), DAGNAMEN.map((n, x) => el('option', { value: x, selected: x === d.dag }, n))),
      knop('×', () => { ontwerp.dagen.splice(i, 1); if (!ontwerp.dagen.length) ontwerp = null; teken(); }, { 'aria-label': `${d.naam || 'Dag'} weghalen` })), naam,
    nu && mut(`Komt in de plaats van ${nu}.`), d.rust ? el('p', {}, 'Rustdag') : [d.oef.map((o, j) => regel(d, o, j)),
      knop('+ Oefening', () => { d.oef.push({ naam: '', sets: 3, reps: '8-12', eenheid: 'reps', kg: null, aanname: false }); teken(); }, { class: 'link' })]);
  };
  const gebruik = heel => {
    const m = maakVrijeDagen(ontwerp.dagen);
    if (m.fout) { fout.textContent = m.fout; fout.hidden = false; fout.scrollIntoView({ block: 'center' }); return; }
    if (heel && !m.dagen.length) { fout.textContent = 'Er staat geen training in, enkel rustdagen.'; fout.hidden = false; return; }
    ontwerp = null; tekst = '';
    ctx.wijzig(x => (heel ? vervangSchema(x, m.dagen) : voegDagenIn(x, m.dagen, m.rust)));
    scrollTo(0, 0); meld('Je schema is aangepast. Je geschiedenis blijft bewaard.');
  };
  return [kaart(el('h3', { id: 'nakijken' }, 'Kijk je schema na'), mut('Klopt er iets niet, pas het hier aan. Er verandert niets tot je onderaan kiest.'), ontwerp.bericht && el('p', { class: 'note' }, ontwerp.bericht)),
    ...ontwerp.dagen.map(dagKaart),
    kaart(fout, knop('Enkel deze dagen aanpassen', () => gebruik(false), { class: 'hoofd' }), bevestigKnop('Heel mijn schema vervangen', () => gebruik(true), { class: 'link' }),
      bevestigKnop('Weggooien', () => { ontwerp = null; teken(); }, { class: 'link' }))];
}

export const inladen = ctx => (ontwerp ? nakijken(ctx) : [kiezen(ctx)]);
