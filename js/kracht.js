const rond = (x, stap) => Math.round(x / stap) * stap;

/** Bij deze varianten is het gewicht hulp: minder kilo's is zwaarder. */
export const isHulp = (oef, naam) => !!oef.hulp?.includes(naam);

/** Gewicht van set `j`: het eigen gewicht van die set, anders dat van de oefening. */
export const setKg = (log, j) => log.kgs?.[j] ?? log.kg;

/**
 * Dubbele progressie: eerst meer reps, bovenaan het bereik pas meer gewicht.
 * Verschillen de sets in gewicht, dan telt het zwaarste, en gaat het pas omhoog als alle sets daarop gelukt zijn.
 */
export function volgende(oef, log, hulp = false) {
  const { week } = log, kgs = log.reps.map((_, j) => setKg(log, j));
  const kg = hulp ? Math.min(...kgs) : Math.max(...kgs), reps = log.reps.filter((_, j) => kgs[j] === kg), gelijk = reps.length === kgs.length;
  if (week === 6) return { kg, reden: 'deload' };
  if (oef.soort === 'lichaam') return { kg, reden: log.reps.every(r => r >= oef.hi) ? 'meer' : 'nogeens' };
  if (hulp && gelijk && reps.every(r => r >= oef.hi)) return { kg: Math.max(0, kg - oef.stap), reden: 'minderhulp' };
  if (hulp && reps.some(r => r < oef.lo)) return { kg: kg + oef.stap, reden: 'meerhulp' };
  if (gelijk && reps.every(r => r >= oef.hi)) return { kg: kg + oef.stap, reden: 'omhoog' };
  if (reps.every(r => r >= oef.lo)) return { kg, reden: gelijk ? 'zelfde' : 'gemengd' };
  if (oef.soort === 'eigen' && kg === 0) return { kg: 0, reden: 'eigen' };
  return { kg: Math.max(0, Math.min(kg - oef.stap, rond(kg * 0.95, oef.stap))), reden: 'lichter' };
}
/** Op tijd of met je eigen lichaam stijgt niet het gewicht maar het aantal, telkens als alle sets lukten. */
export function doelLichaam(oef, vorige) {
  const laagste = vorige ? Math.min(...vorige.reps) : 0;
  return laagste >= oef.hi ? laagste + (oef.eenheid === 'sec' ? 5 : 2) : oef.hi;
}
export const backoffKg = topKg => rond(topKg * 0.9, 2.5);
export const eenRM = (kg, reps, rir) => kg * (1 + (reps + rir) / 30);
export const opwarmen = (kg, stap) => [[rond(kg * 0.5, stap), 8], [rond(kg * 0.75, stap), 4]];
