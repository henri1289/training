// Zet vrije tekst, zoals uit een notitie of een foto, om in trainingsdagen die de gebruiker daarna nakijkt.
import { herken } from './programma.js';

const DAGNAAM = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const LANG = { maandag: 0, dinsdag: 1, woensdag: 2, donderdag: 3, vrijdag: 4, zaterdag: 5, zondag: 6, monday: 0, tuesday: 1, wednesday: 2, thursday: 3, friday: 4, saturday: 5, sunday: 6 };
const KORT = { ma: 0, di: 1, wo: 2, do: 3, vr: 4, za: 5, zo: 6, mon: 0, tue: 1, tues: 1, wed: 2, thu: 3, thur: 3, thurs: 3, fri: 4, sat: 5, sun: 6 };
const LEESTEKEN = /^[\s:;.,|–—-]+|[\s:;.,|–—-]+$/g;
const netjes = s => { const x = s.replace(LEESTEKEN, '').replace(/\s+/g, ' ').slice(0, 40); return x && x[0].toUpperCase() + (x === x.toUpperCase() ? x.slice(1).toLowerCase() : x.slice(1)); };
const letters = s => (s.match(/\p{L}/gu) ?? []).length;

function kop(tekst) {
  const m = /^(\p{L}+)(.*)$/u.exec(tekst);
  if (!m) return null;
  const w = m[1].toLowerCase(), rest = m[2];
  const dag = LANG[w] ?? (/^\s*($|[:;.–—-])/.test(rest) ? KORT[w] : undefined);
  if (dag !== undefined && !SETS.test(rest)) return { dag, titel: rest };
  if (SETS.test(tekst) || DUUR.test(tekst)) return null;
  const g = /^(?:day|dag)\s*\d*(?:\s*[:;.–—-]\s*(.*))?$/i.exec(tekst) ?? /^(.{2,30}?)\s+(?:day|dag)$/i.exec(tekst);
  return g ? { dag: null, titel: g[1] ?? '' } : null;
}

const EENHEID = String.raw`(sec\p{L}*|s(?!\p{L})|"|min\p{L}*|reps?|herh\p{L}*)?`;
const SETS = new RegExp(String.raw`(\d{1,2})\s*(?:sets?\s*(?:of|van|[x×*])?|[x×*])\s*(\d{1,3})(?:\s*(?:-|–|to|tot)\s*(\d{1,3}))?\s*${EENHEID}`, 'iu');
const DUUR = /(\d{1,3})\s*(sec\p{L}*|min\p{L}*)/iu;
const ALLEEN_SETS = /(\d{1,2})\s*sets?\b/i;
const KG = /(\d{1,3}(?:[.,]\d+)?)\s*(kg|kilo\p{L}*|lbs?)(?!\p{L})/iu;
const eenheid = e => (!e ? 'reps' : /^(s|")/i.test(e) ? 'sec' : /^min/i.test(e) ? 'min' : 'reps');

function oefening(ruw) {
  let s = ruw.replace(/^[^\p{L}\d]+/u, '').replace(/^[OoQ0]\s+(?=\p{Lu})/u, '').replace(/^\d{1,2}[.)]\s+/, '');
  const o = { naam: '', sets: 3, reps: '8-12', eenheid: 'reps', kg: null, aanname: true };
  const pak = re => { const m = re.exec(s); if (m) s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`; return m; };
  const kg = pak(KG);
  if (kg) { const n = Number(kg[1].replace(',', '.')); o.kg = /^lb/i.test(kg[2]) ? Math.round(n * 0.4536 * 2) / 2 : n; }
  let m = pak(SETS);
  if (m) Object.assign(o, { sets: +m[1], reps: m[3] ? `${m[2]}-${m[3]}` : m[2], eenheid: eenheid(m[4]), aanname: false });
  else if ((m = pak(DUUR))) Object.assign(o, { sets: 1, reps: m[1], eenheid: eenheid(m[2]), aanname: false });
  else if ((m = pak(ALLEEN_SETS))) o.sets = +m[1];
  o.naam = s.replace(/@|\(\s*\)|\[\s*\]/g, ' ').replace(/\s*:\s*/g, ', ').replace(/\s+/g, ' ').replace(/(,\s*)+/g, ', ').replace(LEESTEKEN, '').slice(0, 60);
  return letters(o.naam) >= 3 ? o : null;
}

/** `regels` is een lijst { tekst, zeker? }; `zeker` loopt van 0 tot 100. */
export function leesVrij(regels) {
  const dagen = []; let nu = null, overgeslagen = 0, vorigeKop = null;
  const heeftKop = regels.some(r => kop(r.tekst.trim()));
  const open = (dag, titel) => {
    nu = dag !== null && dagen.find(d => d.dag === dag);
    if (!nu) { nu = { dag, naam: '', rust: false, oef: [] }; dagen.push(nu); }
    if (titel && !nu.naam) nu.naam = titel;
    nu.rust ||= /^(rest|rust)/i.test(titel);
  };
  for (const { tekst, zeker = 100 } of regels) {
    const s = tekst.trim(), k = kop(s);
    if (k) { open(k.dag, netjes(k.titel)); vorigeKop = s; continue; }
    const patroon = SETS.test(s) || DUUR.test(s), na = vorigeKop; vorigeKop = null;
    if (!s || /^\d{1,2}[:.]\d{2}(\s|$)/.test(s)) continue; // klok bovenaan een schermafbeelding
    // Een titel die over twee regels loopt, zoals 'CHEST &' / 'TRICEPS', of een titel onder de dag.
    if (na && !patroon && letters(s) >= 3 && (/[&+/,]\s*$/.test(na) || (!nu.naam && s === s.toUpperCase()) || /^(rest|rust)(dag| day)?$/i.test(s))) { nu.naam = netjes(`${nu.naam} ${s.toLowerCase()}`); nu.rust ||= /^(rest|rust)/i.test(s); continue; }
    if (!nu && !patroon) continue; // titel van de notitie
    if (zeker < 60) { if (letters(s) >= 3) overgeslagen++; continue; }
    const o = oefening(s);
    if (!o) continue;
    if (!nu) open(null, '');
    if (!nu.oef.some(x => x.naam.toLowerCase() === o.naam.toLowerCase())) nu.oef.push(o);
  }
  return { dagen: dagen.filter(d => d.oef.length || (d.rust && d.dag !== null)).map(d => ({ ...d, rust: d.rust && !d.oef.length })), overgeslagen, heeftKop };
}

const MAX = { reps: 100, sec: 600, min: 180 };
/** Maakt van de nagekeken dagen echte trainingsdagen, of zegt wat er nog niet klopt. */
export function maakVrijeDagen(lijst) {
  const fout = f => ({ fout: f, dagen: [], rust: [] }), gezien = new Set(), dagen = [], rust = [];
  for (const d of lijst) {
    if (d.dag === null) return fout(`Kies een dag voor ${d.naam || 'je training'}.`);
    const dagnaam = DAGNAAM[d.dag];
    if (gezien.has(d.dag)) return fout(`Er staat twee keer een training op ${dagnaam}. Kies een andere dag.`);
    gezien.add(d.dag);
    if (d.rust || !d.oef.length) { rust.push(d.dag); continue; }
    const oef = [];
    for (const o of d.oef) {
      const naam = o.naam.trim().replace(/\s+/g, ' '), m = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/.exec(String(o.reps).trim()), lo = m ? +m[1] : 0, hi = m ? +(m[2] ?? m[1]) : 0;
      if (letters(naam) < 2) return fout(`Een oefening op ${dagnaam} heeft nog geen naam.`);
      if (oef.some(x => x.naam.toLowerCase() === naam.toLowerCase())) return fout(`${naam} staat twee keer op ${dagnaam}.`);
      if (!Number.isInteger(o.sets) || o.sets < 1 || o.sets > 10) return fout(`${naam}: kies 1 tot 10 sets.`);
      if (!lo || hi < lo || hi > MAX[o.eenheid]) return fout(`${naam}: vul een aantal in zoals 8 of 8-12.`);
      if (o.kg !== null && !(o.kg >= 0 && o.kg <= 1000)) return fout(`${naam}: dit gewicht klopt niet.`);
      const h = herken(naam), tijd = o.eenheid !== 'reps', soort = tijd ? 'lichaam' : o.kg ? 'gewoon' : h.soort;
      oef.push({ naam, sets: o.sets, lo, hi, rir: o.rir ?? 1, rust: o.eenheid === 'min' ? 0 : h.rust, spier: h.spier, stap: h.stap, kg: o.kg ?? (soort === 'gewoon' ? null : 0), soort, tip: h.tip, alt: [...h.alt],
        ...(h.hulp && { hulp: [...h.hulp] }), ...(tijd && { eenheid: o.eenheid }) });
    }
    dagen.push({ id: `d${d.dag}`, naam: d.naam.trim() || `Training ${dagnaam}`, focus: 'eigen schema', dag: d.dag, oef });
  }
  if (!dagen.length && !rust.length) return fout('Er staat nog geen training in.');
  return { fout: null, dagen: dagen.sort((a, b) => a.dag - b.dag), rust };
}
