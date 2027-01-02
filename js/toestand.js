import { dagIndex, isDatum, vandaag, verschil, weekNr } from './datum.js';
import { STANDAARD, kaleNaam, metSoort } from './programma.js';
import { volgende, backoffKg, isHulp } from './kracht.js';
import { blokWeekVoor, gymIds, loopKm } from './lopen.js';
import { GRENZEN, voegToe } from './invoer.js';
import { geldig } from './kleur.js';

export const SLEUTEL = 'trainingsapp.v1';

export const nieuw = () => ({
  versie: 1, profiel: null,
  doelen: { stappen: 10000, kg: null, race: null, tijdMin: null, lifts: [], testloop: null },
  lopen: { dagen: [2, 6], lang: 6 },
  schema: structuur(STANDAARD), schemaNr: 0, wissels: {},
  trainingen: {}, // [datum|dagId|oefening] -> sets
  sessies: {}, // [datum|dagId] -> de training zoals ze toen was, zodat latere wijzigingen het verleden niet veranderen
  extra: {}, // [datum|dagId] -> oefeningen die je zelf die dag toevoegde
  loops: {}, verplaatst: {}, metingen: {}, stappenOm: null, laatsteBackup: null, kleuren: null,
});
const structuur = x => JSON.parse(JSON.stringify(x));

// --- opslag ---
/** Bewaart onleesbare gegevens apart. Geeft true als er zeker een kopie is. */
function redKopie(opslag, ruw) {
  try {
    for (let n = 1; ; n++) {
      const sleutel = `${SLEUTEL}.beschadigd${n > 1 ? `.${n}` : ''}`, er = opslag.getItem(sleutel);
      if (er === ruw) return true;
      if (er !== null) continue;
      opslag.setItem(sleutel, ruw);
      return opslag.getItem(sleutel) === ruw;
    }
  } catch { return false; }
}
/** `veilig: false` betekent: niet over de oude gegevens schrijven zonder uitdrukkelijke keuze. */
export function laad(opslag) {
  let ruw;
  try { ruw = opslag.getItem(SLEUTEL); } catch {
    return { toestand: nieuw(), ruw: null, veilig: false, fout: 'Je opslag is niet bereikbaar. Sluit de app en probeer opnieuw. Er wordt nu niets bewaard.' };
  }
  if (ruw === null) return { toestand: nieuw(), ruw: null, veilig: true, fout: null };
  try { return { toestand: importeer(ruw), ruw: null, veilig: true, fout: null }; } catch {
    const veilig = redKopie(opslag, ruw);
    return { toestand: nieuw(), ruw, veilig, fout: veilig
      ? 'Je gegevens konden niet gelezen worden. Ze zijn apart bewaard. Zet hieronder een back-up terug of begin opnieuw.'
      : 'Je gegevens konden niet gelezen worden en er is geen plaats voor een kopie. Deel ze hieronder eerst, en zet dan een back-up terug.' };
  }
}
export function maakBewaarder(opslag, veilig) {
  let vrij = veilig;
  return {
    get vrij() { return vrij; },
    geefVrij() { vrij = true; },
    bewaar: t => (vrij ? bewaar(opslag, t) : 'Er wordt nu niets bewaard, om je oude gegevens te beschermen.'),
  };
}
export function bewaar(opslag, t) {
  try { opslag.setItem(SLEUTEL, JSON.stringify(t)); return null; } catch {
    return 'Bewaren is mislukt. Maak nu een back-up bij Meer en sluit de app nog niet.';
  }
}
export const exporteer = t => JSON.stringify(t, null, 1);

/** Leest een back-up en weigert alles wat de schermen niet kunnen tonen. */
export function importeer(tekst) {
  const t = JSON.parse(tekst);
  const eis = ok => { if (!ok) throw new Error('Dit is geen geldige back-up van deze app.'); };
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const num = x => typeof x === 'number' && Number.isFinite(x);
  const numOfNull = x => x === null || num(x);
  const str = x => typeof x === 'string';
  const dag = x => Number.isInteger(x) && x >= 0 && x <= 6;
  const waarden = (o, f) => Object.values(o).every(f);

  eis(obj(t) && t.versie === 1);
  eis(t.profiel === null || (obj(t.profiel) && num(t.profiel.cm) && isDatum(t.profiel.start)));
  const d = t.doelen;
  eis(obj(d) && num(d.stappen) && numOfNull(d.kg) && numOfNull(d.tijdMin) && (d.race === null || isDatum(d.race)));
  eis(Array.isArray(d.lifts) && d.lifts.every(l => obj(l) && str(l.naam) && num(l.nu) && num(l.doel)));
  eis(d.testloop === null || (obj(d.testloop) && num(d.testloop.km) && num(d.testloop.min) && isDatum(d.testloop.datum)));
  eis(obj(t.lopen) && Array.isArray(t.lopen.dagen) && t.lopen.dagen.every(dag) && (t.lopen.lang === null || dag(t.lopen.lang)));
  const geldigeOef = (o, i) => obj(o) && (o.soort !== 'backoff' || i > 0) && str(o.naam) && str(o.spier) && str(o.tip) && str(o.soort) && [o.sets, o.lo, o.hi, o.rir, o.rust, o.stap].every(num)
    && numOfNull(o.kg) && Array.isArray(o.alt) && o.alt.every(str) && (o.hulp === undefined || (Array.isArray(o.hulp) && o.hulp.every(str)))
    && (o.gekozen === undefined || str(o.gekozen)) && (o.kgNr === undefined || num(o.kgNr)) && [undefined, 'sec', 'min'].includes(o.eenheid);
  const geldigeDag = s => obj(s) && str(s.id) && str(s.naam) && str(s.focus) && dag(s.dag) && Array.isArray(s.oef)
    && s.oef.every(geldigeOef);
  eis(Array.isArray(t.schema) && t.schema.every(geldigeDag) && num(t.schemaNr) && (t.stappenOm === null || str(t.stappenOm)));
  if (!geldig(t.kleuren)) t.kleuren = null; // ontbreekt in oudere gegevens; een kapotte kleur mag je gegevens niet kosten
  t.extra ??= {}; // oudere gegevens kennen dit nog niet
  for (const k of ['extra', 'wissels', 'trainingen', 'sessies', 'loops', 'verplaatst', 'metingen']) eis(obj(t[k]));
  eis(waarden(t.extra, l => Array.isArray(l) && l.every(o => geldigeOef(o, 0) && o.extra === true)));
  eis(waarden(t.wissels, str) && waarden(t.verplaatst, x => x === 'overgeslagen' || isDatum(x)));
  eis(waarden(t.trainingen, l => obj(l) && numOfNull(l.kg) && Array.isArray(l.reps) && l.reps.every(numOfNull)
    && Array.isArray(l.klaar) && l.klaar.length === l.reps.length && (l.kgs === undefined || (Array.isArray(l.kgs) && l.kgs.length === l.reps.length && l.kgs.every(numOfNull))) && num(l.rir) && num(l.week)));
  eis(waarden(t.sessies, s => obj(s) && geldigeDag(s.dag) && num(s.bw)) && waarden(t.loops, l => obj(l) && num(l.km)));
  eis(Object.entries(t.metingen).every(([k, m]) => Object.hasOwn(GRENZEN, k) && obj(m) && waarden(m, num)));
  eis(t.laatsteBackup === null || isDatum(t.laatsteBackup));
  return t;
}
export const backupNodig = (t, nu) => !!t.profiel && verschil(t.laatsteBackup ?? t.profiel.start, nu) > 7;

// --- planning ---
export const loopCfg = t => ({ start: t.profiel.start, race: t.doelen.race, ...t.lopen });

function gymDagen(t, week) {
  if (week < 1) return [];
  const ids = gymIds(week, loopCfg(t));
  if (ids.length === 4) return t.schema;
  // Een (deels) eigen schema heeft andere ids: dan blijven de eerste dagen over.
  return STANDAARD.every(s => t.schema.some(d => d.id === s.id)) ? t.schema.filter(d => ids.includes(d.id)) : t.schema.slice(0, ids.length);
}

/**
 * Wat staat er op deze datum? `van` is de oorspronkelijke datum; daaronder wordt bewaard.
 * Wat al gedaan is, komt uit het logboek en niet uit het huidige schema.
 */
export function dagPlan(t, datum) {
  const cfg = loopCfg(t), week = weekNr(cfg.start, datum);
  const kmOp = d => t.loops[d]?.km ?? loopKm(weekNr(cfg.start, d), dagIndex(d), cfg);
  const blijft = id => !t.verplaatst[`${datum}|${id}`];
  const gedaan = Object.keys(t.sessies).filter(k => k.startsWith(`${datum}|`) && !k.endsWith(`|${EXTRA}`)).map(k => t.sessies[k].dag);
  const gepland = gymDagen(t, week).filter(d => d.dag === dagIndex(datum));
  const gym = (gedaan.length ? gedaan : gepland).filter(d => blijft(d.id)).map(dag => ({ dag: metExtra(t, dag, datum), van: datum }));
  const loops = blijft('loop') && kmOp(datum) ? [{ van: datum, km: kmOp(datum) }] : [];
  for (const [k, naar] of Object.entries(t.verplaatst)) {
    if (naar !== datum) continue;
    const van = k.slice(0, 10), id = k.slice(11), dag = zoekDag(t, id, van);
    if (id === 'loop' && kmOp(van)) loops.push({ van, km: kmOp(van) });
    else if (dag) gym.push({ dag, van });
  }
  if (t.extra[`${datum}|${EXTRA}`]) gym.push({ dag: metExtra(t, extraDag(datum), datum), van: datum });
  return { gym, loops, loopKm: loops.reduce((n, l) => n + l.km, 0), week };
}
function zoekDag(t, id, van) {
  const dag = id === EXTRA ? extraDag(van) : t.sessies[`${van}|${id}`]?.dag ?? t.schema.find(d => d.id === id);
  return dag && metExtra(t, dag, van);
}

// --- zelf toegevoegde oefeningen: staan altijd achteraan en nooit in een sessie ---
export const EXTRA = 'extra';
/** Training op een dag zonder gym, die enkel uit toegevoegde oefeningen bestaat. */
export const extraDag = datum => ({ id: EXTRA, naam: 'Extra training', focus: 'zelf gekozen', dag: dagIndex(datum), oef: [] });
const metExtra = (t, dag, van) => ({ ...dag, oef: [...dag.oef, ...(t.extra[`${van}|${dag.id}`] ?? [])] });
export function voegOefToe(t, van, dagId, oef) { (t.extra[`${van}|${dagId}`] ??= []).push(oef); }
/** Haalt een toegevoegde oefening weg, samen met haar sets van die dag. */
export function verwijderOef(t, van, dagId, naam) {
  const k = `${van}|${dagId}`, rest = t.extra[k].filter(o => o.naam !== naam);
  if (rest.length) t.extra[k] = rest; else delete t.extra[k];
  delete t.trainingen[logSleutel(van, dagId, naam)];
  ruimSessie(t, k);
}
export const blokWeekOp = (t, van, dagId) => t.sessies[`${van}|${dagId}`]?.bw ?? blokWeekVoor(weekNr(t.profiel.start, van), loopCfg(t));

export function vervangSchema(t, dagen) {
  t.schemaNr += 1; t.schema = structuur(dagen); t.wissels = {};
  // Een gewicht dat je zelf opgeeft, telt tot je de oefening opnieuw gedaan hebt.
  merkGewicht(t, t.schema);
  for (const k of Object.keys(t.verplaatst)) if (!k.endsWith('|loop') && !t.sessies[k]) delete t.verplaatst[k];
}

const merkGewicht = (t, dagen) => { for (const d of dagen) for (const o of d.oef) if (o.kg !== null && !['eigen', 'lichaam'].includes(o.soort)) o.kgNr = t.schemaNr; };
/** Vervangt enkel de weekdagen die in `dagen` of `rust` staan. Andere dagen houden hun oefeningen, wissels en gewichten. */
export function voegDagenIn(t, dagen, rust) {
  const weg = new Set([...dagen.map(d => d.dag), ...rust]), oud = new Set(t.schema.filter(d => weg.has(d.dag)).map(d => d.id)), nieuwe = structuur(dagen);
  t.schemaNr += 1; merkGewicht(t, nieuwe);
  t.schema = [...t.schema.filter(d => !weg.has(d.dag)), ...nieuwe].sort((a, b) => a.dag - b.dag);
  for (const k of Object.keys(t.wissels)) if (oud.has(k.slice(0, k.lastIndexOf('.')))) delete t.wissels[k];
  for (const k of Object.keys(t.verplaatst)) if (oud.has(k.slice(11)) && !t.sessies[k]) delete t.verplaatst[k];
}

// --- logboek ---
export const logSleutel = (datum, dagId, naam) => `${datum}|${dagId}|${naam}`;
export const oefNaam = (t, dag, i) => dag.oef[i].gekozen ?? t.wissels[`${dag.id}.${i}`] ?? dag.oef[i].naam;
export const isKlaar = l => !!l && l.kg !== null && l.klaar.length > 0 && l.klaar.every(Boolean) && l.reps.every(r => r !== null);

/** Vinkt set `j` af of weer uit, en legt vast hoe de training er die dag uitzag. */
export function vinkAf(t, { dag, van, i, sets, rir, bw, j, kg, reps, aan }) {
  const sessie = `${van}|${dag.id}`;
  const l = t.trainingen[logSleutel(van, dag.id, oefNaam(t, dag, i))] ??= { kg: null, reps: Array(sets).fill(null), klaar: Array(sets).fill(false), rir, week: bw };
  l.kg = kg; l.reps[j] = reps; l.klaar[j] = aan; l.nr = t.schemaNr;
  if (aan) t.sessies[sessie] ??= { bw, dag: { ...structuur(dag), oef: dag.oef.filter(o => !o.extra).map((o, n) => ({ ...structuur(o), gekozen: oefNaam(t, dag, n) })) } };
  else ruimSessie(t, sessie);
}
/** Gewicht voor de hele oefening. Sets die al klaar zijn, houden het gewicht waarmee je ze deed. */
export function zetKg(l, kg, oud) {
  if (l.klaar.some(Boolean)) {
    l.kgs ??= l.reps.map(() => null);
    l.klaar.forEach((k, j) => { if (k) l.kgs[j] ??= oud; });
  }
  l.kg = kg;
}
/** Eigen gewicht voor één set; null volgt weer de oefening. */
export function zetSetKg(l, j, kg) { (l.kgs ??= l.reps.map(() => null))[j] = kg; }
/** Een training zonder enige afgevinkte set is niet gedaan. */
export function ruimSessie(t, sessie) {
  if (!Object.entries(t.trainingen).some(([k, x]) => k.startsWith(`${sessie}|`) && x.klaar.some(Boolean))) delete t.sessies[sessie];
}
/** Hoort deze back-off bij de topset erboven? Na een aparte wissel niet meer. */
export const volgtTopset = (t, dag, i) => dag.oef[i]?.soort === 'backoff' && kaleNaam(oefNaam(t, dag, i)) === kaleNaam(oefNaam(t, dag, i - 1));
/** Staat deze oefening die dag al op een andere plaats? Dan zouden ze hetzelfde logboek delen. */
export const staatErAl = (t, dag, i, naam) => dag.oef.some((_, n) => n !== i && oefNaam(t, dag, n).toLowerCase() === naam.toLowerCase());
/** Wisselt een oefening. Een back-off volgt zijn topset, behalve vandaag als hij al begonnen is. */
export function wissel(t, van, dag, i, naam) {
  const volgt = volgtTopset(t, dag, i + 1);
  const begonnen = volgt && t.trainingen[logSleutel(van, dag.id, oefNaam(t, dag, i + 1))]?.klaar.some(Boolean);
  zetWissel(t, van, dag, i, naam);
  if (volgt) zetWissel(t, van, dag, i + 1, metSoort(dag.oef[i + 1], naam), !begonnen);
}
function zetWissel(t, van, dag, i, naam, ookVandaag = true) {
  const nu = t.schema.find(d => d.id === dag.id)?.oef[i], k = `${dag.id}.${i}`, sessie = t.sessies[`${van}|${dag.id}`];
  if (sessie && ookVandaag) sessie.dag.oef[i].gekozen = naam;
  if (nu?.naam !== dag.oef[i].naam) return;
  if (naam === nu.naam) delete t.wissels[k]; else t.wissels[k] = naam;
}
export function zetLoop(t, van, km) { if (km === null) delete t.loops[van]; else t.loops[van] = { km }; }

export function voegMetingen(t, lijst, nu = new Date()) {
  t.metingen = voegToe(t.metingen, lijst);
  const d = vandaag(nu);
  if (lijst.some(m => m.soort === 'stappen' && m.datum === d)) t.stappenOm = `${d} ${String(nu.getHours()).padStart(2, '0')}:${String(nu.getMinutes()).padStart(2, '0')}`;
}

/** Laatste afgewerkte log vóór `voor`: liefst van deze trainingsdag, anders van dezelfde oefening elders. */
export function vorigeLog(t, dagId, naam, voor) {
  let eigen = null, elders = null;
  for (const [k, l] of Object.entries(t.trainingen)) {
    const datum = k.slice(0, 10), rest = k.slice(11), p = rest.indexOf('|');
    if (datum >= voor || rest.slice(p + 1).toLowerCase() !== naam.toLowerCase() || !isKlaar(l)) continue;
    const x = { ...l, datum };
    if (rest.slice(0, p) === dagId) { if (!eigen || datum > eigen.datum) eigen = x; } else if (!elders || datum > elders.datum) elders = x;
  }
  return eigen ?? elders;
}
export function startKg(t, dagId, i, datum) {
  const dag = zoekDag(t, dagId, datum), oef = dag.oef[i];
  if (volgtTopset(t, dag, i)) {
    const top = t.trainingen[logSleutel(datum, dagId, oefNaam(t, dag, i - 1))]?.kg ?? startKg(t, dagId, i - 1, datum);
    return top === null ? null : backoffKg(top);
  }
  const naam = oefNaam(t, dag, i), vorige = vorigeLog(t, dagId, naam, datum);
  if (naam === oef.naam && oef.kgNr && (vorige?.nr ?? 0) < oef.kgNr) return oef.kg;
  if (vorige) return volgende(oef, vorige, isHulp(oef, naam)).kg;
  return naam === oef.naam ? oef.kg : null;
}

export function laatsteMeting(t, soort) {
  const d = Object.keys(t.metingen[soort] ?? {}).sort().at(-1);
  return d ? { datum: d, waarde: t.metingen[soort][d] } : null;
}
