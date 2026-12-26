import { leesGezondheid } from './invoer.js';
import { logSleutel, oefNaam, startKg, voegMetingen } from './toestand.js';

const $ = id => document.getElementById(id);

/** Maakt een element. Kinderen worden altijd tekst, nooit HTML. */
export function el(tag, eig = {}, ...kinderen) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(eig)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'stijl') Object.assign(e.style, v);
    else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinderen.flat(3).filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
export const knop = (tekst, onclick, eig = {}) => el('button', { type: 'button', onclick, ...eig }, tekst);
export const mut = (...t) => el('p', { class: 'mut' }, ...t);
export const kaart = (...k) => el('section', { class: 'card' }, ...k);
export const nl = (n, dec = 1) => n.toLocaleString('nl-BE', { maximumFractionDigits: dec });
export const datumTekst = (d, opties = { day: 'numeric', month: 'short' }) => {
  const [j, m, g] = d.split('-').map(Number);
  return new Date(j, m - 1, g, 12).toLocaleDateString('nl-BE', opties);
};
export const DAGEN = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
export const DAGNAMEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

/** Leest een getal uit een invoerveld; null bij leeg of ongeldig. */
export const getalUit = veld => (veld.value !== '' && veld.validity.valid && Number.isFinite(veld.valueAsNumber) ? veld.valueAsNumber : null);

export function stapper({ waarde, stap, min, max, label, bij, toon = nl, sleutel }) {
  const zet = d => bij(Math.round(Math.max(min, Math.min(max, waarde + d)) * 10) / 10);
  return el('div', { class: 'step' },
    knop('−', () => zet(-stap), { 'aria-label': `${label} verlagen`, 'data-focus': `${sleutel}-min`, disabled: waarde <= min }),
    el('b', {}, toon(waarde)),
    knop('+', () => zet(stap), { 'aria-label': `${label} verhogen`, 'data-focus': `${sleutel}-plus`, disabled: waarde >= max }));
}
/** Knop die pas bij de tweede tik iets doet. */
export function bevestigKnop(tekst, fn, eig = {}) {
  let zeker = false;
  const b = knop(tekst, () => { if (zeker) return fn(); zeker = true; b.textContent = 'Zeker? Tik nog eens.'; }, eig);
  return b;
}

let meldTimer;
export function meld(tekst) {
  const m = $('melding');
  m.textContent = tekst; m.hidden = false;
  clearTimeout(meldTimer); meldTimer = setTimeout(() => { m.hidden = true; }, 6000);
}

// --- rusttimer: bewaart een eindtijd, zodat hij klopt na vergrendelen ---
let eind = 0, tik, slot = null, geluid = null;
async function houdWakker() { try { slot = await navigator.wakeLock?.request('screen'); if (!eind) slot?.release(); } catch { slot = null; } }
function toonTimer() {
  const s = Math.ceil((eind - Date.now()) / 1000);
  if (s > 0) { $('tijd').textContent = `Rust ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; return; }
  $('tijd').textContent = 'Rust voorbij';
  clearInterval(tik); eind = 0; slot?.release?.(); slot = null;
  piep();
}
function piep() {
  try {
    const o = geluid.createOscillator(), g = geluid.createGain();
    g.gain.value = 0.15; o.frequency.value = 880; o.connect(g).connect(geluid.destination);
    o.start(); o.stop(geluid.currentTime + 0.35);
  } catch { /* geen geluid beschikbaar */ }
}
export function startTimer(sec) {
  $('melding').hidden = true;
  try { geluid ??= new AudioContext(); geluid.resume(); } catch { /* geen geluid beschikbaar */ }
  clearInterval(tik); eind = Date.now() + sec * 1000;
  $('timer').hidden = false; toonTimer(); tik = setInterval(toonTimer, 250); houdWakker();
}
export function stopTimer() { clearInterval(tik); eind = 0; slot?.release?.(); slot = null; $('timer').hidden = true; }
export function hervatTimer() { if (eind) { toonTimer(); if (eind) houdWakker(); } }

// --- gezondheidsdata ---
export function verwerkTekst(ctx, tekst) {
  const { metingen, fouten } = leesGezondheid(tekst);
  if (metingen.length) ctx.wijzig(t => voegMetingen(t, metingen));
  const goed = metingen.length ? `${metingen.length} ${metingen.length === 1 ? 'meting' : 'metingen'} bijgewerkt.` : '';
  meld([goed, fouten[0], fouten.length > 1 ? `En nog ${fouten.length - 1} andere regels overgeslagen.` : ''].filter(Boolean).join(' ') || 'Er stonden geen metingen in de tekst.');
  return metingen.length > 0;
}
export async function plak(ctx) {
  let tekst;
  try { tekst = await navigator.clipboard.readText(); } catch {
    ctx.ga('Meer'); meld('Plakken lukte niet. Open "Lukt plakken niet?" en plak je tekst daar.'); return;
  }
  verwerkTekst(ctx, tekst);
}

/** Deelt een bestand via iOS, of downloadt het. Geeft false als de gebruiker annuleert. */
export async function geefBestand(naam, inhoud, type) {
  const bestand = new File([inhoud], naam, { type });
  if (navigator.canShare?.({ files: [bestand] })) {
    try { await navigator.share({ files: [bestand] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(bestand), a = el('a', { href: url, download: naam });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

/** Bestaande log, of een lege die pas bewaard wordt bij de eerste invoer. */
export function logVoor(t, van, dag, i, sets, rir, week) {
  const l = t.trainingen[logSleutel(van, dag.id, oefNaam(t, dag, i))];
  return l ?? { kg: null, reps: Array(sets).fill(null), klaar: Array(sets).fill(false), rir, week };
}
export const kgVoor = (t, van, dag, i, log) => log.kg ?? startKg(t, dag.id, i, van);
