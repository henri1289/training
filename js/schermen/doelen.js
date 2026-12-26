import { el, knop, kaart, mut, nl, stapper, datumTekst, getalUit } from '../ui.js';
import { plusDagen, verschil, weekNr, maandagVan } from '../datum.js';
import { bmi, gewichtPlan, minGewicht, prognose, tempo } from '../doelen.js';
import { piekKm, raceGeldig, weekKm } from '../lopen.js';
import { laatsteMeting, loopCfg } from '../toestand.js';

const duur = min => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, eig, tekst) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(eig)) e.setAttribute(k, v); if (tekst !== undefined) e.textContent = tekst; return e; };

/** Eén balk per week, met een streepje onder de week van nu. */
function kmGrafiek(t, vandaag) {
  const cfg = loopCfg(t), n = cfg.race ? weekNr(cfg.start, cfg.race) : 26, km = Array.from({ length: n }, (_, i) => weekKm(i + 1, cfg));
  const max = Math.max(1, ...km), b = 340 / n, nu = weekNr(cfg.start, vandaag), top = km.indexOf(Math.max(...km));
  const s = svg('svg', { viewBox: '0 0 340 140', role: 'img', 'aria-label': `Van ${nl(km[0])} km in week 1 naar hoogstens ${nl(max)} km in week ${top + 1}` });
  km.forEach((k, i) => {
    const h = k / max * 96;
    s.append(svg('rect', { x: i * b + b * 0.12, y: 116 - h, width: b * 0.76, height: h, rx: Math.min(3, b / 4), fill: 'var(--blue)' }));
    if (i + 1 === nu) s.append(svg('rect', { x: i * b, y: 119, width: b, height: 3, fill: 'var(--ink)' }));
  });
  s.append(svg('text', { x: Math.min(320, Math.max(16, (top + 0.5) * b)), y: 12, 'text-anchor': 'middle' }, `${nl(max)} km`), svg('text', { x: 0, y: 136 }, datumTekst(cfg.start)), svg('text', { x: 340, y: 136, 'text-anchor': 'end' }, datumTekst(plusDagen(cfg.start, (n - 1) * 7))));
  return [el('div', { class: 'chart' }, s), el('details', {}, el('summary', {}, 'Cijfers als tabel'), el('table', {}, km.map((k, i) => el('tr', {}, el('td', {}, `Week ${i + 1}, ${datumTekst(plusDagen(maandagVan(cfg.start), i * 7))}`), el('td', {}, `${nl(k)} km`)))))];
}

function marathon(ctx) {
  const { t, vandaag } = ctx, d = t.doelen, fout = el('p', { class: 'fout', role: 'alert', hidden: true });
  const race = el('input', { type: 'date', id: 'race', value: d.race ?? '', 'data-focus': 'race', onchange: () => {
    if (race.value && !raceGeldig(t.profiel.start, race.value)) { fout.textContent = `Kies een datum vanaf ${datumTekst(plusDagen(t.profiel.start, 84), { day: 'numeric', month: 'long', year: 'numeric' })}. Korter is te weinig om veilig op te bouwen.`; fout.hidden = false; return; }
    if (!race.validity.valid) return;
    ctx.wijzig(x => { x.doelen.race = race.value || null; });
  } });
  const u = el('input', { type: 'number', inputmode: 'numeric', min: 2, max: 8, step: 1, value: d.tijdMin === null ? '' : Math.floor(d.tijdMin / 60), 'aria-label': 'Doeltijd, uren', placeholder: 'u' });
  const m = el('input', { type: 'number', inputmode: 'numeric', min: 0, max: 59, step: 1, value: d.tijdMin === null ? '' : d.tijdMin % 60, 'aria-label': 'Doeltijd, minuten', placeholder: 'min' });
  const tempoTekst = min => (min === null ? 'Vul een doeltijd in om je tempo te zien.' : `Daarvoor loop je gemiddeld ${tempo(min)} per km.`), uitleg = mut(tempoTekst(d.tijdMin));
  const tijd = () => { const a = getalUit(u), b = m.value === '' ? 0 : getalUit(m), min = a === null || b === null ? null : a * 60 + b; if ((u.value === '') !== (a === null) || b === null) return; ctx.stil(x => { x.doelen.tijdMin = min; }); uitleg.textContent = tempoTekst(min); };
  u.addEventListener('input', tijd); m.addEventListener('input', tijd);

  const l = d.testloop, km = el('input', { type: 'number', inputmode: 'decimal', min: 5, max: 42.2, step: 'any', value: l?.km ?? '', id: 'tkm' });
  const min = el('input', { type: 'number', inputmode: 'numeric', min: 10, max: 600, step: 1, value: l?.min ?? '', id: 'tmin' });
  const op = el('input', { type: 'date', max: vandaag, value: l?.datum ?? vandaag, id: 'top' });
  const testfout = el('p', { class: 'fout', role: 'alert', hidden: true });
  const bewaarLoop = knop('Loop bewaren', () => {
    const a = getalUit(km), b = getalUit(min);
    if (a === null || b === null || !op.value || !op.validity.valid) { testfout.textContent = 'Vul minstens 5 km, je tijd in minuten en een datum tot vandaag in.'; testfout.hidden = false; return; }
    ctx.wijzig(x => { x.doelen.testloop = { km: a, min: b, datum: op.value }; });
  }, { class: 'link', 'data-focus': 'testloop' });
  const piek = d.race ? piekKm(loopCfg(t)) : null, n = t.lopen.dagen.length;
  return [kaart(el('div', { class: 'veld' }, el('label', { for: 'race' }, 'Datum'), race), fout, mut('Maak het veld leeg als je geen marathon plant.'),
    el('div', { class: 'veld' }, el('span', {}, 'Doeltijd'), el('span', {}, u, ' u ', m, ' min')), uitleg),
  kaart(el('h3', {}, 'Geschatte marathontijd'), l ? [el('div', { class: 'big' }, `± ${duur(prognose(l.min, l.km))}`), mut(`${verschil(l.datum, vandaag) > 84 ? 'Oude schatting, ' : ''}uit ${nl(l.km)} km in ${duur(l.min)} op ${datumTekst(l.datum, { day: 'numeric', month: 'short', year: 'numeric' })}.`)] : mut('Vul een recente loop in, dan schat de app je eindtijd.'),
    el('details', {}, el('summary', {}, l ? 'Andere loop invullen' : 'Loop invullen'),
      el('div', { class: 'veld' }, el('label', { for: 'tkm' }, 'Afstand in km'), km), el('div', { class: 'veld' }, el('label', { for: 'tmin' }, 'Tijd in minuten'), min), el('div', { class: 'veld' }, el('label', { for: 'top' }, 'Datum'), op), testfout, bewaarLoop)),
  kaart(el('h3', {}, 'Kilometers per week'), kmGrafiek(t, vandaag),
    piek !== null && piek < 38 ? el('p', { class: 'note' }, 'Deze datum is dichtbij om veilig op te bouwen. Een latere marathon is verstandiger.')
      : n < 3 && (piek ?? 30) >= 30 && el('p', { class: 'note' }, 'Vanaf ongeveer 30 km per week loop je best minstens 3 keer. Dat stel je in bij Schema.'))];
}

function lifts(ctx) {
  const { t } = ctx, rest = l => (l.doel > l.nu ? `Nog ${nl(l.doel - l.nu)} kg te gaan` : l.doel > 0 ? 'Doel gehaald, tijd voor een nieuw' : 'Vul je doel in');
  return [t.doelen.lifts.map((l, i) => {
    const status = mut(rest(l)), getal = (k, tekst) => { const v = el('input', { type: 'number', inputmode: 'decimal', min: 0, max: 1000, step: 'any', value: l[k], oninput: () => { const x = getalUit(v); if (x === null) return; ctx.stil(s => { s.doelen.lifts[i][k] = x; }); status.textContent = rest(ctx.t.doelen.lifts[i]); } }); return el('label', {}, tekst, v); };
    const naam = el('input', { type: 'text', maxlength: 40, value: l.naam, 'aria-label': 'Naam van de oefening', 'data-focus': `lift${i}`, oninput: () => ctx.stil(s => { s.doelen.lifts[i].naam = naam.value; }) });
    return kaart(naam, el('div', { class: 'goal' }, getal('nu', 'Nu (kg)'), getal('doel', 'Doel (kg)'), knop('×', () => ctx.wijzig(s => { s.doelen.lifts.splice(i, 1); }), { 'aria-label': `Verwijder ${l.naam || 'doel'}` })), status);
  }), knop('Gymdoel toevoegen', () => {
    ctx.wijzig(s => { s.doelen.lifts.push({ naam: '', nu: 0, doel: 0 }); });
    document.querySelector(`[data-focus="lift${ctx.t.doelen.lifts.length - 1}"]`).focus();
  }, { class: 'link' })];
}

export function tekenDoelen(root, ctx) {
  const { t, vandaag } = ctx, d = t.doelen, cm = t.profiel.cm, g = laatsteMeting(t, 'gewicht'), laagst = minGewicht(cm);
  const doel = d.kg ?? (g ? Math.max(laagst, Math.round(g.waarde * 2) / 2) : null), plan = g && doel !== null ? gewichtPlan(g.waarde, doel, vandaag) : null;
  const nu = el('input', { type: 'number', inputmode: 'decimal', min: 30, max: 300, step: 'any', value: g?.waarde ?? '', id: 'nukg' });
  root.append(el('h1', {}, 'Doelen'), mut('Pas aan wat je wilt, de rest van de app rekent mee.'),
    kaart(el('div', { class: 'row' }, el('h3', {}, 'Stappen per dag'), stapper({ waarde: d.stappen, stap: 500, min: 1000, max: 40000, label: 'Stappendoel', sleutel: 'stappen', bij: x => ctx.wijzig(s => { s.doelen.stappen = x; }) })), mut(`Ongeveer ${nl(d.stappen * cm * 0.415 / 1e5)} km wandelen, geschat op je lengte.`)),
    kaart(el('div', { class: 'veld' }, el('label', { for: 'nukg' }, el('h3', {}, 'Gewicht nu')), el('span', {}, nu, ' kg')), knop('Gewicht van vandaag bewaren', () => { const x = getalUit(nu); if (x === null) { nu.focus(); return; } ctx.wijzig(s => { (s.metingen.gewicht ??= {})[vandaag] = x; }); }, { class: 'link' }),
      g && mut(`Laatst gemeten op ${datumTekst(g.datum)}. BMI ${nl(bmi(g.waarde, cm))}.`),
      doel !== null && el('div', { class: 'row', stijl: { marginTop: '14px' } }, el('h3', {}, 'Streefgewicht'), stapper({ waarde: doel, stap: 0.5, min: laagst, max: 300, label: 'Streefgewicht', sleutel: 'streef', toon: x => `${nl(x)} kg`, bij: x => ctx.wijzig(s => { s.doelen.kg = x; }) })),
      plan && mut(plan.datum ? `Nog ${nl(Math.abs(plan.verschil))} kg ${plan.verschil < 0 ? 'eraf' : 'erbij'}. Rustig aan is dat rond ${datumTekst(plan.datum, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Je zit op je streefgewicht.')),
    el('h2', {}, 'Marathon'), ...marathon(ctx), el('h2', {}, "Gym-PR's"), ...lifts(ctx).flat());
}
