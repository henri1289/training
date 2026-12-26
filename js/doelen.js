import { plusDagen } from './datum.js';

const een = x => Math.round(x * 10) / 10;
const STAPPEN_PER_LOOPKM = 1200, MIN_PER_KM = 12;

/** Hoeveel moet je nog wandelen, met en zonder je geplande loop? */
export function wandelen({ stappen, doel, cm, loopKm }) {
  const stapKm = cm * 0.415 / 1e5;
  const rest = Math.max(0, doel - stappen);
  const naLoop = Math.max(0, rest - loopKm * STAPPEN_PER_LOOPKM);
  return { restStappen: rest, km: een(rest * stapKm), minuten: Math.round(rest * stapKm * MIN_PER_KM), naLoopKm: een(naLoop * stapKm) };
}
export function tempo(minuten) {
  const s = Math.round(minuten * 60 / 42.195);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
/** Verwachte marathontijd in minuten uit een kortere loop. */
export const prognose = (minuten, km) => minuten * (42.195 / km) ** 1.06;
export function gewichtPlan(nu, doel, vanaf) {
  const verschil = een(doel - nu);
  if (!verschil) return { verschil: 0, datum: null };
  const weken = Math.ceil(Math.abs(verschil) / (verschil < 0 ? 0.2 : 0.15) - 1e-9);
  return { verschil, datum: plusDagen(vanaf, weken * 7) };
}
export const bmi = (kg, cm) => kg / (cm / 100) ** 2;
/** Laagste streefgewicht: BMI 18,5, naar boven afgerond op een halve kilo. */
export const minGewicht = cm => Math.ceil(18.5 * (cm / 100) ** 2 * 2) / 2;
