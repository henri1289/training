import { dagIndex, maandagVan, plusDagen, verschil, weekNr } from './datum.js';
import { blokWeek } from './programma.js';

const TOTAAL = [10, 11, 13, 14, 16, 10];
const LANG = [6, 7, 8, 9, 10, 6];
const FACTOR = [0, 0.6, 1, 1.25, 1.45, 1.6, 1.7, 1.8];
const SUGGESTIE = [[], [6], [2, 6], [0, 2, 6], [0, 2, 3, 6], [0, 2, 3, 5, 6], [0, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]];
const half = x => Math.round(x * 2) / 2;

const raceWeek = cfg => (cfg.race ? weekNr(cfg.start, cfg.race) : null);
/** Het marathonblok begint nooit in het eerste blok van 6 weken. */
const marathonBlok = cfg => Math.max(7, raceWeek(cfg) - 16);
const langeDag = cfg => (cfg.dagen.includes(cfg.lang) ? cfg.lang : Math.max(...cfg.dagen));

export const suggestie = n => [...SUGGESTIE[Math.max(0, Math.min(7, n))]];
export const raceGeldig = (start, race) => verschil(start, race) >= 84;
export const piekWeek = cfg => (cfg.race ? raceWeek(cfg) - 3 : null);
export const piekKm = cfg => (cfg.race ? Math.min(46, 10 * 1.07 ** piekWeek(cfg)) : null);

export function weekTotaal(week, cfg) {
  if (week < 1 || !cfg.dagen.length) return 0;
  if (week <= 6) return half(TOTAAL[week - 1] * FACTOR[cfg.dagen.length]);
  if (!cfg.race) return Math.min(30, 16 + (week - 6));
  const p = piekWeek(cfg), piek = piekKm(cfg), r = raceWeek(cfg);
  if (week <= p) {
    const km = 16 + (piek - 16) * (week - 5) / (p - 5);
    return half(week % 4 === 0 && week !== p ? km * 0.75 : km);
  }
  if (week <= r) return half(piek * [0.8, 0.6, 0.4][week - p - 1]);
  return week <= r + 4 ? 10 : 15;
}

/** In de laatste dagen voor de marathon geen lange loops meer. */
function grens(week, dag, cfg) {
  if (!cfg.race) return Infinity;
  const nog = verschil(plusDagen(maandagVan(cfg.start), (week - 1) * 7 + dag), cfg.race);
  return nog === 1 ? 3 : nog > 0 && nog < 7 ? 8 : Infinity;
}
export const loopKm = (week, dag, cfg) => Math.min(ruweKm(week, dag, cfg), grens(week, dag, cfg));
/** Som van de geplande loops, zonder de marathon zelf. */
export const weekKm = (week, cfg) => [0, 1, 2, 3, 4, 5, 6].map(d => loopKm(week, d, cfg)).reduce((n, km) => (km > 42 ? n : n + km), 0);

function ruweKm(week, dag, cfg) {
  const race = cfg.race && week === raceWeek(cfg) ? dagIndex(cfg.race) : null;
  if (race !== null) {
    if (dag === race) return 42.2;
    const ervoor = cfg.dagen.filter(d => d < race);
    return ervoor.includes(dag) ? half(weekTotaal(week, cfg) / ervoor.length) : 0;
  }
  if (week < 1 || !cfg.dagen.includes(dag)) return 0;
  const n = cfg.dagen.length;
  const totaal = week <= 6 ? TOTAAL[week - 1] * FACTOR[n] : weekTotaal(week, cfg);
  const lang = week > 6 ? Math.min(totaal * 0.6, 30) : n === 1 ? totaal : LANG[week - 1];
  return half(dag === langeDag(cfg) ? lang : (totaal - lang) / (n - 1));
}

export function gymIds(week, cfg) {
  const alle = ['u1', 'l1', 'u2', 'l2'], r = raceWeek(cfg);
  if (r === null || week > r + 2 || week < marathonBlok(cfg)) return alle;
  return week === r || week === r + 1 ? [] : ['u1', 'l1'];
}
/** Blokweek, met een deload voor de marathon en een rustige opbouw erna. Vanaf het PR-blok telt het opnieuw. */
export function blokWeekVoor(week, cfg) {
  const na = cfg.race ? week - raceWeek(cfg) : -Infinity;
  if (na < -1) return blokWeek(week);
  return na <= 2 ? 6 : na <= 4 ? na - 2 : blokWeek(na - 4);
}

export function fases(cfg) {
  const start = maandagVan(cfg.start), week = n => plusDagen(start, (n - 1) * 7), r = raceWeek(cfg);
  const uit = [{ datum: start, naam: 'Herstart', tekst: 'Blok 1: ritme terug, werkgewichten vinden.' }];
  if (r === null) return [...uit, { datum: week(7), naam: 'Basis', tekst: 'Sterker worden en rustig meer kilometers.' }];
  const m = marathonBlok(cfg);
  if (m > 7) uit.push({ datum: week(7), naam: 'Basis', tekst: 'Sterker worden en rustig meer kilometers.' });
  return [...uit,
    { datum: week(m), naam: 'Marathonblok', tekst: 'Lopen krijgt voorrang. Gym zakt naar 2x per week.' },
    { datum: week(r - 2), naam: 'Taper', tekst: 'Minder kilometers, zodat je uitgerust start.' },
    { datum: cfg.race, naam: 'Marathon', tekst: '42,2 km. Geen gym deze week.' },
    { datum: week(r + 1), naam: 'Herstel', tekst: 'Een week zonder gym, daarna rustig opbouwen.' },
    { datum: week(r + 5), naam: 'PR-blok', tekst: 'Gym krijgt voorrang, lopen onderhouden.' }];
}

export function waarschuwing(cfg, beendagen) {
  const n = cfg.dagen.length;
  if (!n) return 'Zonder loopdagen bouw je niet op naar een marathon.';
  if (n === 7) return 'Zo heb je geen enkele loopvrije dag. Laat er minstens één vrij.';
  if (n > 4) return 'Dat is veel als je pas terug begint. Met 2 of 3 keer start je veiliger.';
  const lang = langeDag(cfg);
  if (beendagen.includes(lang)) return 'Je lange loop valt samen met een beendag. Een andere dag is beter.';
  if (beendagen.includes((lang + 6) % 7)) return 'Je lange loop komt vlak na een beendag. Een dag later heb je frissere benen.';
  if (n === 1 && cfg.race) return 'Eén loop per week is te weinig om een marathon voor te bereiden.';
  return '';
}
