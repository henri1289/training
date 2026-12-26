const rond = (x, stap) => Math.round(x / stap) * stap;

/** Bij deze varianten is het gewicht hulp: minder kilo's is zwaarder. */
export const isHulp = (oef, naam) => !!oef.hulp?.includes(naam);

/** Dubbele progressie: eerst meer reps, bovenaan het bereik pas meer gewicht. */
export function volgende(oef, log, hulp = false) {
  const { kg, reps, week } = log;
  if (week === 6) return { kg, reden: 'deload' };
  if (hulp && reps.every(r => r >= oef.hi)) return { kg: Math.max(0, kg - oef.stap), reden: 'minderhulp' };
  if (hulp && reps.some(r => r < oef.lo)) return { kg: kg + oef.stap, reden: 'meerhulp' };
  if (reps.every(r => r >= oef.hi)) return { kg: kg + oef.stap, reden: 'omhoog' };
  if (reps.every(r => r >= oef.lo)) return { kg, reden: 'zelfde' };
  if (oef.soort === 'eigen' && kg === 0) return { kg: 0, reden: 'eigen' };
  return { kg: Math.max(0, Math.min(kg - oef.stap, rond(kg * 0.95, oef.stap))), reden: 'lichter' };
}
export const backoffKg = topKg => rond(topKg * 0.9, 2.5);
export const eenRM = (kg, reps, rir) => kg * (1 + (reps + rir) / 30);
export const opwarmen = (kg, stap) => [[rond(kg * 0.5, stap), 8], [rond(kg * 0.75, stap), 4]];
