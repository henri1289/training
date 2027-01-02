import { el, knop, kaart, mut, nl, datumTekst, DAGEN, DAGNAMEN, bevestigKnop, getalUit, meld, plak, startTimer, stopTimer, logVoor, kgVoor } from '../ui.js';
import { dagIndex, maandagVan, plusDagen } from '../datum.js';
import { aantalSets, alleNamen, doelRir, extraOef, kaleNaam, metSoort, rekPartials, varianten } from '../programma.js';
import { doelLichaam, eenRM, isHulp, opwarmen, setKg, volgende } from '../kracht.js';
import { EXTRA, blokWeekOp, dagPlan, extraDag, isKlaar, laatsteMeting, logSleutel, loopCfg, oefNaam, ruimSessie, staatErAl, verwijderOef, vinkAf, voegMetingen, voegOefToe, volgtTopset, vorigeLog, wissel, zetKg, zetLoop, zetSetKg } from '../toestand.js';
import { wandelen } from '../doelen.js';
import { blokWeekVoor } from '../lopen.js';

const WEEKTEKST = ['', 'Inlopen: 3 reps over, techniek terug opbouwen', '2 reps over, je vindt je werkgewichten',
  'Hard: 0 tot 1 rep over op de meeste oefeningen', 'Hard: 0 tot 1 rep over op de meeste oefeningen',
  'Zwaarste week, met rek-partials op de laatste set', 'Deload: de helft van de sets, ver van falen'];

function stappenBlok(ctx) {
  const { t, vandaag } = ctx, stappen = t.metingen.stappen?.[vandaag], doel = t.doelen.stappen;
  const loops = dagPlan(t, vandaag).loops.filter(l => !t.loops[l.van]), km = loops.reduce((n, l) => n + l.km, 0);
  const veld = el('input', { type: 'number', inputmode: 'numeric', min: 0, max: 100000, step: 1, 'aria-label': 'Stappen vandaag', placeholder: 'stappen' });
  const zelf = el('div', { class: 'acties', hidden: true }, veld, knop('Bewaren', () => {
    const n = getalUit(veld);
    if (n === null) { meld('Vul een getal tussen 0 en 100.000 in.'); veld.focus(); return; }
    ctx.wijzig(x => voegMetingen(x, [{ soort: 'stappen', datum: vandaag, waarde: n }]));
  }));
  const kop = el('div', { class: 'row' }, el('b', {}, 'Stappen vandaag'), knop(`Doel ${nl(doel)}`, () => ctx.ga('Doelen')));
  const acties = el('div', { class: 'acties' }, knop('Plakken', () => plak(ctx)), knop('Zelf invullen', () => { zelf.hidden = false; veld.focus(); }));
  if (stappen === undefined) {
    const l = laatsteMeting(t, 'stappen');
    return el('section', { class: 'hero', 'aria-label': 'Stappen' }, kop, el('p', { class: 'leeg' }, 'Nog geen stappen van vandaag'),
      el('p', { class: 'sub' }, l ? `Laatst: ${nl(l.waarde)} op ${datumTekst(l.datum)}` : 'Voer je opdracht uit en tik op Plakken.'), acties, zelf);
  }
  const w = wandelen({ stappen, doel, cm: t.profiel.cm, loopKm: km });
  return el('section', { class: 'hero', 'aria-label': 'Stappen' }, kop, el('div', { class: 'num' }, nl(stappen)),
    el('div', { class: 'track' }, el('i', { stijl: { width: `${Math.min(100, stappen / doel * 100)}%` } })),
    el('p', { class: 'left' }, w.restStappen ? `Nog ± ${nl(w.km)} km wandelen` : 'Doel gehaald!'),
    el('p', { class: 'sub' }, w.restStappen ? `${nl(w.restStappen)} stappen, ongeveer ${Math.max(1, w.minuten)} minuten` : `${nl(stappen - doel)} stappen boven je doel`),
    w.restStappen > 0 && km > 0 && el('p', { class: 'sub' }, `Je loop van ${nl(km)} km telt mee voor ± ${nl(km * 1200, 0)} stappen. ${w.naLoopKm ? `Daarna rest er nog ± ${nl(w.naLoopKm)} km.` : 'Daarmee haal je je doel.'}`),
    t.stappenOm?.startsWith(vandaag) && el('p', { class: 'sub' }, `Bijgewerkt om ${t.stappenOm.slice(11)}`), acties, zelf);
}

const dagKlaar = (t, p) => (p.gym.length + p.loops.length > 0)
  && p.loops.every(l => t.loops[l.van])
  && p.gym.every(({ dag, van }) => dag.oef.every((o, i) => isKlaar(t.trainingen[logSleutel(van, dag.id, oefNaam(t, dag, i))])));

function weekStrip(ctx) {
  const { t, datum, vandaag } = ctx, ma = maandagVan(datum);
  return [el('div', { class: 'weeknav' }, knop('‹', () => ctx.kies(plusDagen(datum, -7)), { 'aria-label': 'Vorige week', 'data-focus': 'vorige' }),
    el('b', {}, `${datumTekst(ma)} tot ${datumTekst(plusDagen(ma, 6))}`), knop('›', () => ctx.kies(plusDagen(datum, 7)), { 'aria-label': 'Volgende week', 'data-focus': 'volgende' })),
  el('div', { class: 'days' }, DAGEN.map((n, i) => {
    const d = plusDagen(ma, i), p = dagPlan(t, d), soort = p.gym.length && p.loops.length ? 'Beide' : p.gym.length ? 'Gym' : p.loops.length ? 'Loop' : 'Rust';
    const klaar = dagKlaar(t, p);
    return knop([n, el('small', {}, soort)], () => ctx.kies(d), { 'aria-pressed': String(d === datum), 'data-focus': `dag${i}`, class: klaar && 'klaar',
      'aria-label': `${DAGNAMEN[i]} ${datumTekst(d)}, ${soort}${klaar ? ', klaar' : ''}${d === vandaag ? ', vandaag' : ''}` });
  }))];
}

function verschuif(ctx, van, id) {
  const { datum } = ctx;
  return el('label', { class: 'swap mut' }, 'Verplaatsen ', el('select', { onchange: e => {
    const naar = e.target.value; if (!naar) return;
    ctx.wijzig(t => { const k = `${van}|${id}`; if (naar === van) delete t.verplaatst[k]; else t.verplaatst[k] = naar; });
    meld(naar === 'overgeslagen' ? 'Overgeslagen.' : `Verplaatst naar ${datumTekst(naar, { weekday: 'long', day: 'numeric', month: 'short' })}.`);
  } }, el('option', { value: '' }, 'kies…'),
  Array.from({ length: 8 }, (_, i) => plusDagen(van, i)).filter(d => d !== datum).map(d => el('option', { value: d }, `${datumTekst(d, { weekday: 'long', day: 'numeric', month: 'short' })}${d === van ? ' (terug)' : ''}`)),
  el('option', { value: 'overgeslagen' }, 'overslaan')));
}

const eenheid = oef => oef.eenheid ?? 'reps';

function advies(t, oef, naam, log, kg) {
  const hulp = isHulp(oef, naam);
  const uit = [];
  if (isKlaar(log) && oef.soort !== 'backoff') {
    const v = volgende(oef, log, hulp), r = { omhoog: ['Volgende keer ' + nl(v.kg) + ' kg', `Je zit bovenaan ${oef.lo}–${oef.hi} reps. Begin weer rond ${oef.lo}.`],
      zelfde: ['Volgende keer weer ' + nl(v.kg) + ' kg', 'Probeer één rep meer per set.'],
      gemengd: ['Volgende keer ' + nl(v.kg) + ' kg', 'Probeer dat gewicht op al je sets.'],
      lichter: ['Volgende keer ' + nl(v.kg) + ' kg', `Je zat onder ${oef.lo} reps, dus iets lichter.`],
      minderhulp: v.kg ? ['Volgende keer ' + nl(v.kg) + ' kg hulp', 'Je wordt sterker, dus iets minder hulp.'] : ['Klaar voor gewone pull-ups', 'Wissel volgende keer terug.'],
      meerhulp: ['Volgende keer ' + nl(v.kg) + ' kg hulp', `Je zat onder ${oef.lo} reps, dus iets meer hulp.`],
      eigen: ['Volgende keer weer eigen gewicht', `Haal je geen ${oef.lo} reps, wissel dan naar een lichtere variant.`],
      meer: [`Volgende keer ${doelLichaam(oef, log)} ${eenheid(oef)}${log.reps.length > 1 ? ' per set' : ''}`, 'Je haalde je doel, dus er komt iets bij.'],
      nogeens: [`Volgende keer weer ${oef.hi} ${eenheid(oef)}`, 'Probeer dat in elke set te halen.'],
      deload: ['Deload klaar', oef.soort === 'lichaam' ? 'Volgend blok bouw je weer op.' : 'Volgend blok ga je verder met dit gewicht.'] }[v.reden];
    uit.push(el('p', { class: 'next' }, el('b', {}, r[0]), `. ${r[1]}`));
  }
  if (oef.soort === 'topset' && isKlaar(log) && kg) uit.push(el('p', { class: 'next' }, 'Geschatte 1RM: ', el('b', {}, `${nl(eenRM(kg, log.reps[0], log.rir), 0)} kg`)));
  return el('div', { 'aria-live': 'polite' }, uit);
}

/** Lijst met alternatieven, plus een veld om zelf een oefening in te typen. */
function wisselKeuze(ctx, dag, van, i) {
  const { t } = ctx, oef = dag.oef[i], naam = oefNaam(t, dag, i), f = `${van}${dag.id}${i}`;
  const lijst = varianten(oef), keuzes = [...new Set([...lijst, naam])].filter(n => n === naam || !staatErAl(t, dag, i, n));
  const doe = n => ctx.wijzig(x => wissel(x, van, dag, i, n));
  const veld = el('input', { type: 'text', maxlength: 50, placeholder: 'Naam van de oefening', 'aria-label': `Andere oefening in plaats van ${naam}`, autocomplete: 'off' });
  const zelf = el('form', { hidden: true, onsubmit: e => {
    e.preventDefault();
    const tekst = veld.value.trim().replace(/\s+/g, ' ');
    if (!tekst) { meld('Vul een naam in.'); veld.focus(); return; }
    const vol = metSoort(oef, tekst), n = lijst.find(x => x.toLowerCase() === vol.toLowerCase()) ?? vol;
    if (staatErAl(t, dag, i, n)) { meld('Deze oefening staat al in je training van vandaag.'); veld.focus(); return; }
    doe(n);
  } }, veld, el('button', { type: 'submit', class: 'link' }, 'Oefening gebruiken'));
  return el('div', {}, el('label', { class: 'swap mut' }, 'Wissel ', el('select', { 'data-focus': `${f}w`, onchange: e => {
    if (e.target.value) { doe(e.target.value); return; }
    zelf.hidden = false; veld.focus();
  } }, keuzes.map(n => el('option', { value: n, selected: n === naam }, kaleNaam(n))), el('option', { value: '' }, 'Zelf intypen…'))), zelf);
}

/** '40 kg × 12, 10' of, bij verschillende gewichten, '40 kg × 12, 35 kg × 10'. */
const setsTekst = (l, oef) => (oef.soort === 'lichaam' && !l.kg ? `${l.reps.join(', ')} ${eenheid(oef)}` : l.reps.map((r, j) => (j && setKg(l, j) === setKg(l, j - 1) ? r : `${nl(setKg(l, j))} kg × ${r}`)).join(', '));
/** Toont in elk setveld het gewicht dat nu geldt. */
const vulSets = (c, log, kg) => c.querySelectorAll('[data-setkg]').forEach((v, j) => { v.value = log.kgs?.[j] ?? kg ?? ''; });

/** Voegt een oefening toe aan deze ene training. */
function toevoegen(ctx, dag, van) {
  const { t } = ctx, id = `nieuw${van}${dag.id}`;
  const gedaan = Object.keys(t.trainingen).map(k => kaleNaam(k.split('|').slice(2).join('|')));
  const namen = [...new Map([...gedaan, ...alleNamen()].map(n => [n.toLowerCase(), n])).values()].sort();
  const veld = el('input', { type: 'text', id, maxlength: 50, list: `${id}l`, placeholder: 'Bv. abdominal crunch machine', autocomplete: 'off' });
  const getal = (label, value, max) => { const v = el('input', { type: 'number', inputmode: 'numeric', min: 1, max, step: 1, value }); return { v, rij: el('div', { class: 'veld' }, el('label', {}, label, ' ', v)) }; };
  const sets = getal('Sets', 3, 10), lo = getal('Reps van', 8, 100), hi = getal('tot', 12, 100);
  const form = el('form', { hidden: true, novalidate: true, onsubmit: e => {
    e.preventDefault();
    const tekst = veld.value.trim().replace(/\s+/g, ' '), naam = namen.find(n => n.toLowerCase() === tekst.toLowerCase()) ?? tekst;
    const [s, a, b] = [sets, lo, hi].map(x => getalUit(x.v));
    if (!naam) { meld('Vul een naam in.'); veld.focus(); return; }
    if (staatErAl(t, dag, -1, naam)) { meld('Deze oefening staat al in deze training.'); veld.focus(); return; }
    if (s === null) { meld('Vul 1 tot 10 sets in.'); sets.v.focus(); return; }
    if (a === null || b === null || b < a) { meld('Vul je reps in van laag naar hoog, bijvoorbeeld 8 tot 12.'); lo.v.focus(); return; }
    ctx.wijzig(x => voegOefToe(x, van, dag.id, extraOef(naam, s, a, b)));
    meld(`${naam} toegevoegd.`);
  } }, el('label', { for: id }, 'Oefening'), veld, el('datalist', { id: `${id}l` }, namen.map(n => el('option', { value: n }))),
  sets.rij, el('div', { class: 'reeks' }, lo.rij, hi.rij), el('button', { type: 'submit', class: 'hoofd' }, 'Toevoegen'));
  const open = knop('+ Oefening toevoegen', () => { open.hidden = true; form.hidden = false; veld.focus(); }, { class: 'link', stijl: { margin: 0 } });
  return kaart(open, form);
}

function oefening(ctx, dag, van, i) {
  const { t } = ctx, oef = dag.oef[i], naam = oefNaam(t, dag, i), bw = blokWeekOp(t, van, dag.id), hulp = isHulp(oef, naam);
  const sets = aantalSets(oef, bw), rir = doelRir(oef, bw), log = logVoor(t, van, dag, i, sets, rir, bw), kg = kgVoor(t, van, dag, i, log);
  const vorige = vorigeLog(t, dag.id, naam, van), sleutel = logSleutel(van, dag.id, naam), f = `${van}${dag.id}${i}`;
  // Bewaart zonder te hertekenen, zodat het toetsenbord openblijft.
  const zet = fn => ctx.stil(x => { fn(x.trainingen[sleutel] ??= structuredClone(log)); ruimSessie(x, `${van}|${dag.id}`); });
  const lichaam = oef.soort === 'lichaam', doel = lichaam ? doelLichaam(oef, vorige) : oef.lo === oef.hi ? oef.lo : `${oef.lo}–${oef.hi}`;
  const opwarmTekst = k => (k === null ? (volgtTopset(t, dag, i) ? 'Vul eerst je topset in.' : `Kies iets waarmee je ${oef.lo} tot ${oef.hi} reps haalt en er nog ${rir} over hebt.`)
    : k >= 10 && i < 3 && !hulp && oef.soort !== 'backoff' ? `Opwarmen: ${opwarmen(k, oef.stap).map(([a, b]) => `${nl(a)} kg × ${b}`).join(', ')}` : '');
  const warm = mut(opwarmTekst(kg));
  const kgVeld = el('input', { type: 'number', inputmode: 'decimal', min: 0, max: 1000, step: 'any', value: kg ?? '', placeholder: 'kies', id: `${f}kg`, 'data-focus': `${f}kg`, 'data-kg': i,
    oninput: () => {
      const v = getalUit(kgVeld); if (v === null && kgVeld.value !== '') return;
      const oud = kgVoor(ctx.t, van, dag, i, logVoor(ctx.t, van, dag, i, sets, rir, bw));
      zet(l => zetKg(l, v, oud)); vulSets(c, ctx.t.trainingen[sleutel], v); warm.textContent = opwarmTekst(v);
      const volgendVeld = dag.oef[i + 1]?.soort === 'backoff' && c.nextElementSibling?.querySelector('[data-kg]');
      if (volgendVeld) { const l2 = logVoor(ctx.t, van, dag, i + 1, 0, 0, bw); if (l2.kg === null) { const k = kgVoor(ctx.t, van, dag, i + 1, l2); volgendVeld.value = k ?? ''; vulSets(c.nextElementSibling, l2, k); } }
    } });
  const rijen = log.reps.map((r, j) => {
    const veld = el('input', { type: 'number', inputmode: 'numeric', min: 0, max: oef.eenheid ? 999 : 100, step: 1, value: r ?? '', placeholder: doel, 'aria-label': `${naam}, ${eenheid(oef)} in set ${j + 1}`, 'data-focus': `${f}r${j}`,
      oninput: () => { const v = getalUit(veld); if (v === null && veld.value !== '') return; zet(l => { l.reps[j] = v; if (v === null) l.klaar[j] = false; }); } });
    const klaar = log.klaar[j];
    // Bij één set is het gewicht van de oefening genoeg.
    const eigenKg = !lichaam && log.reps.length > 1 && el('input', { type: 'number', inputmode: 'decimal', min: 0, max: 1000, step: 'any', value: log.kgs?.[j] ?? kg ?? '', placeholder: 'kg', 'aria-label': `${naam}, gewicht in set ${j + 1}`, 'data-focus': `${f}g${j}`, 'data-setkg': j,
      oninput: () => { const v = getalUit(eigenKg); if (v === null && eigenKg.value !== '') return; zet(l => zetSetKg(l, j, v)); },
      onchange: () => { if (eigenKg.value === '' && eigenKg.validity.valid) { const l = logVoor(ctx.t, van, dag, i, sets, rir, bw); eigenKg.value = kgVoor(ctx.t, van, dag, i, l) ?? ''; } } });
    return el('div', { class: `srow${eigenKg ? ' metkg' : ''}` }, el('span', {}, `Set ${j + 1}`), eigenKg, eigenKg && el('span', {}, 'kg ×'), veld, !eigenKg && el('span', {}, eenheid(oef)), knop(klaar ? '✓ Klaar' : 'Klaar', () => {
      const nu = logVoor(ctx.t, van, dag, i, sets, rir, bw), gewicht = kgVoor(ctx.t, van, dag, i, nu) ?? nu.kgs?.[j] ?? null;
      if (gewicht === null || !kgVeld.validity.valid) { meld('Vul eerst een gewicht in.'); kgVeld.focus(); return; }
      if (eigenKg && !eigenKg.validity.valid) { meld('Dit gewicht klopt niet.'); eigenKg.focus(); return; }
      if (nu.reps[j] === null || !veld.validity.valid) { meld(oef.eenheid ? 'Vul eerst je tijd in.' : 'Vul eerst je reps in.'); veld.focus(); return; }
      const aan = !nu.klaar[j];
      if (aan && oef.rust) startTimer(oef.rust * 60); else stopTimer();
      ctx.wijzig(x => vinkAf(x, { dag, van, i, sets, rir, bw, j, kg: gewicht, reps: nu.reps[j], aan }));
    }, { class: `set${klaar ? ' ok' : ''}`, 'aria-pressed': String(klaar), 'aria-label': `${naam}, set ${j + 1} ${klaar ? 'klaar' : 'afvinken'}`, 'data-focus': `${f}k${j}` }));
  });
  const c = kaart(el('h3', {}, naam), mut(`${log.reps.length} ${log.reps.length === 1 ? 'set' : 'sets'} · ${doel} ${eenheid(oef)}${lichaam ? '' : ` · ${rir} RIR`}${oef.rust ? ` · ${nl(oef.rust)} min rust` : ''}`),
    naam !== oef.naam ? el('p', { class: 'cue' }, `Alternatief voor ${kaleNaam(oef.naam)}.`) : oef.tip && el('p', { class: 'cue' }, oef.tip),
    vorige && mut(`${datumTekst(vorige.datum)}: ${setsTekst(vorige, oef)}`),
    el('div', { class: 'row kg' }, el('label', { for: `${f}kg` }, hulp ? 'Hulpgewicht' : (lichaam || oef.soort === 'eigen') && naam === oef.naam ? 'Extra gewicht' : 'Gewicht'), el('span', {}, kgVeld, ' kg')),
    warm, rijen, rekPartials(oef, bw) && el('p', { class: 'next' }, el('b', {}, 'Laatste set: '), 'na je laatste volledige rep nog halve reps in de gerekte stand.'),
    advies(t, oef, naam, log, kg),
    oef.extra ? bevestigKnop('Verwijderen', () => ctx.wijzig(x => verwijderOef(x, van, dag.id, naam)), { class: 'link', 'aria-label': `${naam} verwijderen` }) : wisselKeuze(ctx, dag, van, i));
  return c;
}

function verplaatstVanHier(ctx) {
  const { t, datum } = ctx;
  return Object.entries(t.verplaatst).filter(([k]) => k.startsWith(`${datum}|`)).map(([k, naar]) => {
    const id = k.slice(11), naam = id === 'loop' ? 'Loop' : t.schema.find(d => d.id === id)?.naam;
    return naam && kaart(el('p', {}, naar === 'overgeslagen' ? `${naam} overgeslagen.` : `${naam} verplaatst naar ${datumTekst(naar, { weekday: 'long', day: 'numeric', month: 'short' })}.`),
      knop('Terugzetten', () => ctx.wijzig(x => { delete x.verplaatst[k]; }), { class: 'link' }));
  });
}

export function tekenVandaag(root, ctx) {
  const { t, datum, vandaag } = ctx, p = dagPlan(t, datum), bw = p.gym[0] ? blokWeekOp(t, p.gym[0].van, p.gym[0].dag.id) : blokWeekVoor(p.week, loopCfg(t));
  const titel = p.gym.find(g => g.dag.id !== EXTRA)?.dag.naam ?? (p.loops.length ? (p.loopKm > 42 ? 'Marathon' : 'Loopdag') : p.gym.length ? 'Extra training' : 'Rustdag');
  root.append(stappenBlok(ctx), ...weekStrip(ctx),
    el('h1', {}, titel), mut(`${datum === vandaag ? 'Vandaag' : datumTekst(datum, { weekday: 'long', day: 'numeric', month: 'long' })}${p.week > 0 ? ` · week ${p.week}, blokweek ${bw} van 6` : ''}`));
  if (datum !== vandaag) root.append(knop('Naar vandaag', () => ctx.kies(vandaag), { class: 'link' }));
  if (p.week < 1 && !p.gym.length && !p.loops.length) { root.append(kaart(el('p', {}, `Je schema start op ${datumTekst(t.profiel.start, { weekday: 'long', day: 'numeric', month: 'long' })}.`))); return; }
  if (p.gym.length) root.append(mut(WEEKTEKST[bw]));
  for (const l of p.loops) {
    const klaar = !!t.loops[l.van];
    root.append(kaart(el('div', { class: 'row' }, el('h3', {}, l.km > 42 ? 'Marathon' : p.gym.length ? 'Loop, na je gym' : 'Afstand'), el('span', { class: 'big' }, `${nl(l.km)} km`)),
      mut(l.km > 42 ? 'Start rustig. Succes!' : 'Zo traag dat je nog kunt praten. Start je loop in de Workout-app op je Watch.'),
      knop(klaar ? '✓ Loop gedaan' : 'Loop gedaan', () => ctx.wijzig(x => zetLoop(x, l.van, klaar ? null : l.km)), { class: `set${klaar ? ' ok' : ''}`, 'aria-pressed': String(klaar), 'data-focus': `loop${l.van}`, stijl: { width: '100%' } }),
      !klaar && l.km < 42 && verschuif(ctx, l.van, 'loop')));
  }
  p.gym.forEach(({ dag, van }, n) => {
    if (n || (dag.id === EXTRA && p.loops.length)) root.append(el('h2', {}, dag.naam));
    if (van !== datum) root.append(mut(`Verplaatst van ${datumTekst(van)}.`));
    root.append(...dag.oef.map((_, i) => oefening(ctx, dag, van, i)), toevoegen(ctx, dag, van));
    if (dag.id !== EXTRA) root.append(kaart(el('h3', {}, 'Lukt het niet vandaag?'), verschuif(ctx, van, dag.id)));
  });
  root.append(...verplaatstVanHier(ctx).filter(Boolean));
  if (!p.gym.length && !p.loops.length) root.append(kaart(el('p', {}, 'Geen training. Een wandeling helpt je aan je stappen.')));
  if (!p.gym.length) root.append(toevoegen(ctx, extraDag(datum), datum));
}
