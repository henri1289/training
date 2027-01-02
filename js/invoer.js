import { isDatum } from './datum.js';
import { herken } from './programma.js';

const DAGEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const DAGNAAM = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
const getal = t => (/^\d+([.,]\d+)?$/.test(t) ? Number(t.replace(',', '.')) : NaN);
const heel = (t, min, max) => (/^\d+$/.test(t) && +t >= min && +t <= max ? +t : NaN);

function leesRegel(tekst) {
  const [dagT = '', naam = '', setsT = '', repsT = '', rirT = '', kgT = ''] = tekst.split(';').map(x => x.trim());
  const dag = DAGEN.indexOf(dagT.toLowerCase());
  const fout = f => ({ dag: dag < 0 ? null : dag, oef: null, fout: f });
  if (dag < 0) return fout('Onbekende dag. Gebruik ma, di, wo, do, vr, za of zo.');
  if (!naam || naam.length > 60) return fout('De naam van de oefening ontbreekt of is te lang.');
  const sets = heel(setsT, 1, 10);
  if (!sets) return fout('Aantal sets moet tussen 1 en 10 liggen.');
  const m = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/.exec(repsT);
  const lo = m ? +m[1] : 0, hi = m ? +(m[2] ?? m[1]) : 0;
  if (!lo || hi < lo || hi > 100) return fout('Reps moeten er zo uitzien: 8 of 8-10.');
  const rir = rirT === '' ? 1 : heel(rirT, 0, 5);
  if (Number.isNaN(rir)) return fout('RIR moet tussen 0 en 5 liggen.');
  const kg = kgT === '' ? null : getal(kgT);
  if (Number.isNaN(kg) || kg > 1000) return fout('Gewicht moet een getal in kg zijn.');
  return { dag, fout: null, oef: { naam, sets, lo, hi, rir, rust: 2, spier: herken(naam).spier, stap: 2.5, kg, soort: 'gewoon', tip: '', alt: [] } };
}

const zelfde = (a, b) => a.dag === b.dag && a.oef.naam.toLowerCase() === b.oef.naam.toLowerCase();

/** Eén oefening per regel: dag; oefening; sets; reps; RIR; kg */
export const leesSchema = tekst => tekst.split(/\r?\n/)
  .map((t, i) => ({ regel: i + 1, tekst: t.trim() }))
  .filter(r => r.tekst)
  .map(r => ({ ...r, ...leesRegel(r.tekst) }))
  .map((r, i, alle) => (r.oef && alle.slice(0, i).some(x => x.oef && zelfde(x, r))
    ? { ...r, oef: null, fout: 'Deze oefening staat al op die dag.' } : r));

export function maakDagen(regels) {
  if (!regels.length || regels.some(r => r.fout)) throw new Error('Verbeter eerst alle regels.');
  return [...new Set(regels.map(r => r.dag))].sort().map(dag => ({
    id: `d${dag}`, naam: `Training ${DAGNAAM[dag].toLowerCase()}`, focus: 'eigen schema', dag,
    oef: regels.filter(r => r.dag === dag).map(r => r.oef),
  }));
}

export const GRENZEN = {
  stappen: [0, 100000], gewicht: [30, 300], vet: [3, 70], buik: [40, 200], hrv: [1, 300],
  rusthartslag: [25, 220], wandelhartslag: [25, 220], ademhaling: [5, 60], vo2max: [10, 90],
};
export const KOP = 'TRAININGSAPP1';

/** Bij stappen scheiden een punt, spatie of komma met drie cijfers erna duizendtallen. Decimalen worden afgerond. */
function leesStappen(ruw) {
  if (/^\d{1,3}([.,\s]\d{3})+$/.test(ruw)) return Number(ruw.replace(/\D/g, ''));
  const m = /^(\d+|\d{1,3}(?:[.\s]\d{3})+)(?:[.,](\d+))?$/.exec(ruw);
  return m ? Math.round(Number(`${m[1].replace(/\D/g, '')}.${m[2] ?? 0}`)) : NaN;
}

export function leesGezondheid(tekst) {
  const regels = tekst.split(/\r?\n/).map(r => r.trim()).filter(Boolean);
  const metingen = [], fouten = [];
  if (regels[0]?.toUpperCase() !== KOP) return { metingen, fouten: ['Dit is geen tekst van je opdracht. Voer eerst je opdracht uit en probeer opnieuw.'] };
  for (const r of regels.slice(1)) {
    const [eerste = '', datum = '', ruw = ''] = r.split(';').map(x => x.trim()), soort = eerste.toLowerCase();
    if (!Object.hasOwn(GRENZEN, soort)) { fouten.push(`Onbekende meting: ${soort}`); continue; }
    if (!ruw) continue; // geen meting die dag
    const waarde = soort === 'stappen' ? leesStappen(ruw) : getal(ruw);
    const [min, max] = GRENZEN[soort];
    if (!isDatum(datum) || !(waarde >= min && waarde <= max)) { fouten.push(`Niet bruikbaar: ${r}`); continue; }
    metingen.push({ soort, datum, waarde });
  }
  return { metingen, fouten };
}

export function voegToe(metingen, nieuw) {
  const uit = Object.fromEntries(Object.entries(metingen).map(([k, v]) => [k, { ...v }]));
  for (const { soort, datum, waarde } of nieuw) (uit[soort] ??= {})[datum] = waarde;
  return uit;
}
