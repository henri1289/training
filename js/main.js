import { vandaag } from './datum.js';
import { SLEUTEL, backupNodig, laad, maakBewaarder } from './toestand.js';
import { el, knop, stopTimer, hervatTimer } from './ui.js';
import { tekenStart } from './schermen/start.js';
import { tekenVandaag } from './schermen/vandaag.js';
import { tekenSchema } from './schermen/schema.js';
import { tekenKalender } from './schermen/kalender.js';
import { tekenDoelen } from './schermen/doelen.js';
import { tekenMeer } from './schermen/meer.js';
import { pasToe } from './schermen/kleuren.js';

const SCHERMEN = {
  Vandaag: [tekenVandaag, 'M4 13l3-9 5 16 4-10 2 3h3'],
  Schema: [tekenSchema, 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'],
  Kalender: [tekenKalender, 'M4 6h16v14H4zM8 3v4M16 3v4M9 14l2 2 4-4'],
  Doelen: [tekenDoelen, 'M5 21V4h13l-3 4 3 4H5'],
  Meer: [tekenMeer, 'M5 12h.01M12 12h.01M19 12h.01'],
};
let opslag;
try { opslag = localStorage; } catch { opslag = { getItem() { throw new Error(); }, setItem() { throw new Error(); } }; }

const begin = laad(opslag), bewaarder = maakBewaarder(opslag, begin.veilig);
let beschadigd = begin.ruw;
try { beschadigd ??= opslag.getItem(`${SLEUTEL}.beschadigd`); } catch { /* geen toegang */ }
let t = begin.toestand, fout = begin.fout, scherm = 'Vandaag', nu = vandaag(), datum = nu;
const root = document.getElementById('app'), nav = document.getElementById('nav'), balk = document.getElementById('balk');

const slaOp = () => { const f = bewaarder.bewaar(t); if (f !== fout) { fout = f; tekenBalk(); } };
const ctx = {
  get t() { return t; }, get datum() { return datum; }, get vandaag() { return nu; },
  wijzig(fn) { fn(t); slaOp(); teken(); },
  stil(fn) { fn(t); slaOp(); },
  get beschadigd() { return beschadigd; }, get geblokkeerd() { return !bewaarder.vrij; },
  geefVrij() { bewaarder.geefVrij(); fout = null; teken(); },
  vervang(n) { bewaarder.geefVrij(); t = n; fout = null; slaOp(); stopTimer(); datum = nu; pasToe(t.kleuren); teken(true); },
  ga(s) { document.getElementById('melding').hidden = true; scherm = s; teken(true); },
  kies(d) { datum = d; teken(); },
  herteken() { teken(); },
  /** Hertekent enkel als het schemascherm openstaat; een foto lezen kan doorlopen terwijl je elders kijkt. */
  hertekenSchema() { if (scherm === 'Schema') teken(); },
};

let backupWeg = false, wachtend = null;
function tekenBalk() {
  const note = (tekst, label, fn) => el('div', { class: 'note' }, el('span', {}, tekst), knop(label, fn));
  balk.replaceChildren(...(fout ? [note(fout, 'Sluit', () => { fout = null; tekenBalk(); })]
    : wachtend ? [note('Nieuwe versie klaar.', 'Vernieuwen', () => wachtend.postMessage('vernieuw'))]
    : !backupWeg && scherm === 'Vandaag' && backupNodig(t, nu) ? [note('Tijd voor een back-up.', 'Naar Meer', () => { backupWeg = true; ctx.ga('Meer'); })] : []));
}
function icoon(pad) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', pad); s.append(p); return s;
}
function teken(boven = false) {
  const focus = document.activeElement?.dataset?.focus;
  root.replaceChildren(); tekenBalk();
  document.body.classList.toggle('bezig-start', !t.profiel);
  if (!t.profiel) { tekenStart(root, ctx); return; }
  SCHERMEN[scherm][0](root, ctx);
  nav.replaceChildren(...Object.entries(SCHERMEN).map(([n, [, pad]]) => knop([icoon(pad), n], () => ctx.ga(n), { 'aria-current': n === scherm && 'page', 'data-focus': `nav${n}` })));
  if (focus) document.querySelector(`[data-focus="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  if (boven) scrollTo(0, 0);
}
document.getElementById('stop').addEventListener('click', stopTimer);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  hervatTimer();
  const d = vandaag();
  if (d !== nu) { if (datum === nu) datum = d; nu = d; if (t.profiel) teken(); }
});
pasToe(t.kleuren);
teken();

navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) {
  const eerste = !navigator.serviceWorker.controller;
  // Bij de allereerste installatie is er niets te vernieuwen.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!eerste) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const klaar = () => { if (reg.waiting && navigator.serviceWorker.controller) { wachtend = reg.waiting; tekenBalk(); } };
    klaar();
    reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', klaar));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => { /* zonder service worker werkt de app enkel online */ });
}
