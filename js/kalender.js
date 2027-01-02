import { dagIndex, plusDagen } from './datum.js';

/** Alle dagen waarop je echt iets deed: { datum: { gym: [namen], km } }. Een verplaatste training telt op de dag waarop je ging. */
export function sportdagen(t) {
  const uit = {}, op = sleutel => { const naar = t.verplaatst[sleutel], d = naar && naar !== 'overgeslagen' ? naar : sleutel.slice(0, 10); return uit[d] ??= { gym: [], km: 0 }; };
  // Een sessie bestaat enkel zolang er minstens één set is afgevinkt.
  for (const [k, s] of Object.entries(t.sessies)) op(k).gym.push(s.dag.naam);
  for (const [d, l] of Object.entries(t.loops)) op(`${d}|loop`).km += l.km;
  return uit;
}
export function maandTelling(dagen, maand) {
  const van = Object.entries(dagen).filter(([d]) => d.startsWith(maand)).map(([, x]) => x);
  return { dagen: van.length, gym: van.filter(x => x.gym.length).length, lopen: van.filter(x => x.km > 0).length, km: van.reduce((n, x) => n + x.km, 0) };
}
/** Weken van maandag tot zondag; dagen buiten de maand zijn null. */
export function maandRooster(maand) {
  const eerste = `${maand}-01`, cellen = Array(dagIndex(eerste)).fill(null);
  for (let d = eerste; d.startsWith(maand); d = plusDagen(d, 1)) cellen.push(d);
  while (cellen.length % 7) cellen.push(null);
  return Array.from({ length: cellen.length / 7 }, (_, i) => cellen.slice(i * 7, i * 7 + 7));
}
export function schuifMaand(maand, n) {
  const [j, m] = maand.split('-').map(Number), x = j * 12 + m - 1 + n;
  return `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`;
}
