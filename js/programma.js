// Eigen startschema (zie ontwerp, bijlage). Startgewichten vult de gebruiker zelf in.
const lateral = { naam: 'Cable lateral raise', sets: 2, lo: 10, hi: 15, rir: 0, rust: 1.5, spier: 'Zijschouder', stap: 1, kg: null, soort: 'gewoon',
    tip: 'Kabel op polshoogte, zodat de spanning onderaan al begint.',
    alt: ['Dumbbell lateral raise', 'Machine lateral raise'] };
const triceps = { naam: 'Overhead cable extension', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Triceps', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Laat je ellebogen ver buigen voor een diepe rek.',
    alt: ['Skull crusher', 'Triceps pushdown'] };
const biceps = { naam: 'Bayesian cable curl', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Biceps', stap: 1, kg: null, soort: 'gewoon',
    tip: 'Arm licht achter je romp, volledig strekken.',
    alt: ['Incline dumbbell curl', 'Preacher curl'] };
const kuiten = { naam: 'Standing calf raise', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Kuiten', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Eén tel pauze onderaan in de rek.',
    alt: ['Leg press calf raise', 'Seated calf raise'] };
const buik = { naam: 'Cable crunch', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Buik', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Rol je rug op, trek niet met je heupen.',
    alt: ['Machine crunch', 'Hanging leg raise'] };

export const STANDAARD = [
  { id: 'u1', naam: 'Upper 1', focus: 'zwaar benchen', dag: 0, oef: [
    { naam: 'Bench press: topset', sets: 1, lo: 5, hi: 8, rir: 1, rust: 4, spier: 'Borst', stap: 2.5, kg: null, soort: 'topset',
    tip: 'Eén zware set. Laat de stang gecontroleerd zakken en gebruik safeties of een spotter.',
    alt: [] },
    { naam: 'Bench press: back-off', sets: 2, lo: 8, hi: 10, rir: 1, rust: 3, spier: 'Borst', stap: 2.5, kg: null, soort: 'backoff',
    tip: '10% lichter dan je topset, zelfde techniek.',
    alt: [] },
    { naam: 'Chest-supported row', sets: 2, lo: 8, hi: 10, rir: 1, rust: 2.5, spier: 'Rug', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Borst blijft op het kussen. Laat je schouderbladen vooraan los.',
    alt: ['Machine row', 'Dumbbell row'] },
    { naam: 'Pull-ups', sets: 2, lo: 6, hi: 10, rir: 1, rust: 2.5, spier: 'Rug', stap: 2.5, kg: 0, soort: 'eigen',
    tip: 'Volledig uithangen. Het getal is extra gewicht aan je riem.',
    alt: ['Lat pulldown', 'Assisted pull-up'], hulp: ['Assisted pull-up'] },
    lateral,
    triceps,
    biceps
  ] },
  { id: 'l1', naam: 'Lower 1', focus: 'zwaarste beendag', dag: 1, oef: [
    { naam: 'Hack squat', sets: 2, lo: 6, hi: 8, rir: 1, rust: 3, spier: 'Quads', stap: 5, kg: null, soort: 'gewoon',
    tip: 'Zo diep als je met controle kunt.',
    alt: ['Smith machine squat', 'Barbell squat', 'Leg press'] },
    { naam: 'Romanian deadlift', sets: 2, lo: 8, hi: 10, rir: 1, rust: 3, spier: 'Hamstrings', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Heupen naar achter, stop als je rug zou bollen.',
    alt: ['Dumbbell RDL', '45° back extension'] },
    { naam: 'Seated leg curl', sets: 2, lo: 8, hi: 10, rir: 0, rust: 2, spier: 'Hamstrings', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Leun licht voorover voor meer rek.',
    alt: ['Lying leg curl'] },
    { naam: 'Leg extension', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Quads', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Zitting iets achteruit, onderaan volledig buigen.',
    alt: ['Sissy squat'] },
    kuiten,
    buik
  ] },
  { id: 'u2', naam: 'Upper 2', focus: 'incline en rug', dag: 3, oef: [
    { naam: 'Incline dumbbell press', sets: 2, lo: 6, hi: 8, rir: 1, rust: 3, spier: 'Borst', stap: 2, kg: null, soort: 'gewoon',
    tip: 'Bank op 30 tot 45°. Gewicht per hand.',
    alt: ['Incline machine press', 'Incline Smith press'] },
    { naam: 'Lat pulldown', sets: 2, lo: 8, hi: 10, rir: 1, rust: 2, spier: 'Rug', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Bovenaan volledig strekken.',
    alt: ['Pull-ups met band', 'Single-arm pulldown'] },
    { naam: 'Seated cable fly', sets: 2, lo: 10, hi: 12, rir: 0, rust: 1.5, spier: 'Borst', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Laat je borst achteraan goed rekken.',
    alt: ['Pec deck', 'Dumbbell fly'] },
    { naam: 'Seated cable row', sets: 2, lo: 10, hi: 12, rir: 0, rust: 2, spier: 'Rug', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Schouderbladen vooraan los, daarna samen.',
    alt: ['Machine row', 'Meadows row'] },
    lateral,
    triceps,
    biceps
  ] },
  { id: 'l2', naam: 'Lower 2', focus: 'kort en lichter', dag: 4, oef: [
    { naam: 'Smith machine squat', sets: 2, lo: 8, hi: 10, rir: 2, rust: 3, spier: 'Quads', stap: 5, kg: null, soort: 'gewoon',
    tip: 'Bewust één rep verder van falen, zodat je benen fris blijven voor je lange loop.',
    alt: ['Leg press', 'Bulgarian split squat'] },
    { naam: 'Seated leg curl', sets: 2, lo: 10, hi: 12, rir: 1, rust: 2, spier: 'Hamstrings', stap: 2.5, kg: null, soort: 'gewoon',
    tip: 'Rustig laten terugkomen, niet laten vallen.',
    alt: ['Lying leg curl'] },
    kuiten,
    buik
  ] },
];

const BORST = ['Incline dumbbell press', 'Dumbbell bench press', 'Machine chest press', 'Smith machine bench press'];
const ACHTERVOEGSEL = { topset: ': topset', backoff: ': back-off' };
/** Naam zonder ': topset' of ': back-off'. */
export const kaleNaam = naam => naam.replace(/: (topset|back-off)$/, '');
/** Topset en back-off van dezelfde oefening houden elk hun eigen naam, en dus hun eigen logboek. */
export const metSoort = (oef, naam) => kaleNaam(naam) + (ACHTERVOEGSEL[oef.soort] ?? '');
/** Keuzes om naar te wisselen: eerst de eigen alternatieven, dan alles voor dezelfde spier. Staat los van het bewaarde schema. */
export function varianten(oef) {
  if (oef.soort === 'lichaam') return [oef.naam, ...oef.alt]; // telt tijd of herhalingen, geen gewicht
  const zelfdeSpier = STANDAARD.flatMap(d => d.oef).filter(o => o.spier === oef.spier)
    .flatMap(o => [o.naam, ...o.alt.filter(a => !o.hulp?.includes(a))]); // hulpgewicht werkt enkel bij de eigen oefening
  return [...new Set([oef.naam, ...oef.alt, ...(oef.spier === 'Borst' ? BORST : []), ...zelfdeSpier].map(n => metSoort(oef, n)))];
}

// De volgorde telt: 'plank shoulder taps' is buik, en 'leg extension' geen triceps.
const SPIEREN = [
  ['Cardio', /cardio|loopband|treadmill|\bbike|fiets|rowing machine|roei|stair|elliptical|crosstrainer|\brun(ning)?\b/],
  ['Buik', /plank|dead ?bug|crunch|(leg|knee) raise|twist|sit-?up|\babs?\b|abdom|hollow|mountain climber|buik|v-?up|flutter|woodchop/],
  ['Hamstrings', /romanian|\brdl|leg curl|hamstring|good ?morning|nordic|stiff/],
  ['Kuiten', /\bcal(f|ves)|kuit/],
  ['Billen', /hip thrust|glute|abduct|\bbil/],
  ['Quads', /squat|leg press|leg extension|lunge|step-?up|\bquad/],
  ['Triceps', /tricep|skull|push-?down|overhead .*extension|close.grip|kickback/],
  ['Biceps', /curl|bicep|hammer/],
  ['Zijschouder', /(lateral|side) raise|zijwaarts/],
  ['Schouder', /shoulder|overhead press|\bohp\b|arnold|military|front raise|face ?pull|rear delt|reverse fl|upright|schouder/],
  ['Rug', /\brows?\b|pull-?down|pull-?up|chin-?up|\blats?\b|pullover|deadlift|back extension|\brug\b|shrug/],
  ['Borst', /bench|chest|press|\bfl(y|ye|ies)\b|\bdips?\b|push-?up|\bpec|borst/],
];
const MET_GEWICHT = /weight|dumb|barbell|kabel|cable|machine|kettle|gewicht|assisted/, LICHAAM = /plank|dead ?bug|raise|twist|sit-?up|crunch|hollow|climber|v-?up|flutter|push-?up|burpee|jump/, EIGEN = /pull-?ups?|chin-?ups?|\bdips?\b/;
/** Schat spiergroep en soort uit de naam. Kent de app de oefening al, dan komen tip en alternatieven mee. */
export function herken(naam) {
  const n = naam.toLowerCase(), bekend = STANDAARD.flatMap(d => d.oef).find(o => kaleNaam(o.naam).toLowerCase() === n);
  const spier = bekend?.spier ?? SPIEREN.find(([, re]) => re.test(n))?.[0] ?? 'Overig';
  const soort = MET_GEWICHT.test(n) ? 'gewoon' : EIGEN.test(n) ? 'eigen' : spier !== 'Zijschouder' && spier !== 'Kuiten' && spier !== 'Schouder' && LICHAAM.test(n) ? 'lichaam' : 'gewoon';
  return { spier, soort, rust: spier === 'Buik' ? 1 : 2, stap: bekend?.stap ?? (/dumbbell/.test(n) ? 2 : ['Zijschouder', 'Biceps'].includes(spier) ? 1 : 2.5), tip: bekend?.tip ?? '', alt: bekend?.alt ?? [], hulp: bekend?.hulp };
}

/** Alle namen die de app kent, als suggesties bij het toevoegen. */
export const alleNamen = () => [...new Set([...BORST, ...STANDAARD.flatMap(d => d.oef).flatMap(o => [kaleNaam(o.naam), ...o.alt])])];
export const extraOef = (naam, sets, lo, hi) => ({ naam, sets, lo, hi, rir: 1, rust: 2, spier: 'Overig', stap: 2.5, kg: null, soort: 'gewoon', tip: '', alt: [], extra: true });

/** Week binnen het blok van 6 weken. */
export const blokWeek = week => ((week - 1) % 6 + 6) % 6 + 1;
export const doelRir = (oef, bw) => (bw === 1 ? 3 : bw === 2 ? 2 : bw === 6 ? 4 : oef.rir);
export const aantalSets = (oef, bw) => (bw === 6 && !oef.extra ? Math.ceil(oef.sets / 2) : oef.sets);
export const rekPartials = (oef, bw) => bw === 5 && oef.rir === 0;
export function setsPerSpier(dagen) {
  const uit = {};
  for (const d of dagen) for (const o of d.oef) if (o.spier !== 'Cardio') uit[o.spier] = (uit[o.spier] || 0) + o.sets;
  return uit;
}
