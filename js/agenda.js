import { plusDagen } from './datum.js';
import { dagPlan } from './toestand.js';

const plat = d => d.replaceAll('-', '');
const tekst = s => s.replace(/([\\;,])/g, '\\$1').replace(/\s+/g, ' ').slice(0, 50);

/** Agendabestand met elke training vanaf `vanaf`. Vaste UID's, zodat opnieuw importeren kan bijwerken. */
export function maakAgenda(t, vanaf, weken, uur) {
  const uit = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Training//NL', 'CALSCALE:GREGORIAN'];
  const voeg = (datum, soort, titel) => uit.push(
    'BEGIN:VEVENT', `UID:${plat(datum)}-${soort}@training`, `DTSTAMP:${plat(vanaf)}T000000Z`,
    `DTSTART:${plat(datum)}T${uur.replace(':', '')}00`, 'DURATION:PT1H', `SUMMARY:${tekst(titel)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0S', 'DESCRIPTION:Training', 'END:VALARM', 'END:VEVENT');
  for (let i = 0; i < weken * 7; i++) {
    const datum = plusDagen(vanaf, i), p = dagPlan(t, datum);
    for (const { dag, van } of p.gym) voeg(datum, `${dag.id}-${plat(van)}`, dag.naam);
    if (p.loopKm) voeg(datum, 'loop', p.loopKm > 42 ? 'Marathon' : `Lopen ${String(p.loopKm).replace('.', ',')} km`);
  }
  return [...uit, 'END:VCALENDAR', ''].join('\r\n');
}
