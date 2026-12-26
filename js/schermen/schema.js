import { el, knop, kaart, mut, nl, stapper, bevestigKnop, meld, datumTekst, DAGEN, DAGNAMEN } from '../ui.js';
import { maandagVan, plusDagen } from '../datum.js';
import { STANDAARD, setsPerSpier } from '../programma.js';
import { fases, suggestie, waarschuwing } from '../lopen.js';
import { dagPlan, loopCfg, vervangSchema } from '../toestand.js';
import { leesSchema, maakDagen } from '../invoer.js';

const BEEN = new Set(['Quads', 'Hamstrings']);
/** Dagen met beenoefeningen. Bij een ingeladen schema zijn spieren onbekend en telt geen enkele dag. */
const beendagen = t => t.schema.filter(d => d.oef.some(o => BEEN.has(o.spier))).map(d => d.dag);

const gebruik = (ctx, dagen, tekst) => { ctx.wijzig(t => vervangSchema(t, dagen)); meld(tekst); };

function inladen(ctx) {
  const veld = el('textarea', { id: 'schematekst', placeholder: 'ma; Bench press; 3; 6-8; 1; 50\nma; Row; 3; 8-10; 1; 40\nwo; Squat; 3; 5; 2;', spellcheck: 'false', autocapitalize: 'off' });
  const lijst = el('ul', { class: 'regels', 'aria-live': 'polite' });
  const bewaar = knop('Schema gebruiken', () => gebruik(ctx, maakDagen(leesSchema(veld.value)), 'Je nieuwe schema staat klaar. Je geschiedenis blijft bewaard.'), { class: 'hoofd', disabled: true });
  const kijk = () => {
    const r = leesSchema(veld.value);
    bewaar.disabled = !r.length || r.some(x => x.fout);
    lijst.replaceChildren(...r.map(x => el('li', {}, x.fout ? el('p', { class: 'fout' }, `Regel ${x.regel}: ${x.fout}`)
      : `${DAGEN[x.dag]}: ${x.oef.naam}, ${x.oef.sets} × ${x.oef.lo === x.oef.hi ? x.oef.lo : `${x.oef.lo}–${x.oef.hi}`}, ${x.oef.rir} RIR${x.oef.kg === null ? '' : `, ${nl(x.oef.kg)} kg`}`)));
  };
  veld.addEventListener('input', kijk);
  const bestand = el('input', { type: 'file', accept: '.csv,.txt,text/plain,text/csv', id: 'schemabestand', onchange: async () => {
    try { veld.value = await bestand.files[0].text(); kijk(); } catch { meld('Dit bestand kon niet gelezen worden.'); }
  } });
  return kaart(el('label', { for: 'schematekst' }, el('h3', {}, 'Schema inladen')), mut('Eén oefening per regel: dag; oefening; sets; reps; RIR; kg. RIR en kg mogen leeg zijn.'), veld,
    el('div', { class: 'veld' }, el('label', { for: 'schemabestand' }, 'Of kies een bestand'), bestand), lijst, bewaar,
    bevestigKnop('Startschema terugzetten', () => gebruik(ctx, STANDAARD, 'Het startschema staat terug.'), { class: 'link' }));
}

export function tekenSchema(root, ctx) {
  const { t, datum } = ctx, { dagen, lang } = t.lopen, n = dagen.length, cfg = loopCfg(t);
  const start = maandagVan(t.profiel.start), ma = maandagVan(datum) < start ? start : maandagVan(datum), week = DAGEN.map((_, i) => dagPlan(t, plusDagen(ma, i))), km = week.reduce((q, p) => q + p.loopKm, 0);
  const zetDagen = (x, l) => ctx.wijzig(s => { s.lopen = { dagen: x, lang: x.length ? (x.includes(l) ? l : Math.max(...x)) : null }; });
  const spieren = Object.entries(setsPerSpier(t.schema)).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...spieren.map(x => x[1]));
  const let_op = waarschuwing(cfg, beendagen(t));
  root.append(el('h1', {}, 'Schema'), mut(`${datumTekst(ma)} tot ${datumTekst(plusDagen(ma, 6))} · ${week.reduce((q, p) => q + p.gym.length, 0)}x gym · ${nl(km)} km lopen`),
    kaart(el('div', { class: 'row' }, el('h3', {}, 'Lopen per week'), stapper({ waarde: n, stap: 1, min: 0, max: 7, label: 'Aantal loopdagen', sleutel: 'loopdagen', toon: x => `${x}x`, bij: x => zetDagen(suggestie(x), 6) })),
      mut('Of tik zelf je loopdagen aan:'),
      el('div', { class: 'days pick' }, DAGEN.map((d, i) => knop(d, () => zetDagen(dagen.includes(i) ? dagen.filter(x => x !== i) : [...dagen, i].sort(), lang), { 'aria-pressed': String(dagen.includes(i)), 'aria-label': `Lopen op ${DAGNAMEN[i]}`, 'data-focus': `kies${i}` }))),
      n > 0 && el('div', { class: 'veld' }, el('label', { for: 'lang' }, 'Lange loop op'), el('select', { id: 'lang', 'data-focus': 'lang', onchange: e => zetDagen(dagen, Number(e.target.value)) }, dagen.map(i => el('option', { value: i, selected: i === lang }, DAGNAMEN[i])))),
      let_op && el('p', { class: 'note' }, let_op)),
    el('h2', {}, 'Je week'), kaart(week.map((p, i) => el('div', { class: 'phase' }, el('b', {}, DAGEN[i]), el('span', {},
      p.gym.map(({ dag }) => el('div', {}, dag.naam, el('div', { class: 'mut' }, `${dag.focus}, ${dag.oef.length} oefeningen`))),
      p.loops.map(l => el('div', {}, l.km > 42 ? 'Marathon' : `Lopen, ${nl(l.km)} km`)), !p.gym.length && !p.loops.length && 'Rust')))),
    el('h2', {}, t.doelen.race ? 'Tot aan de marathon' : 'Je fases'), kaart(fases(cfg).map(f => el('div', { class: 'phase' }, el('span', { class: 'mut' }, datumTekst(f.datum)), el('span', {}, el('b', {}, f.naam), el('div', { class: 'mut' }, f.tekst))))),
    el('h2', {}, 'Werksets per spier'), kaart(spieren.map(([s, x]) => el('div', { class: 'vol' }, el('span', {}, s), el('i', { stijl: { width: `${x / max * 100}%` } }), el('b', {}, String(x)))), mut('In een gewone week, alleen sets die de spier rechtstreeks trainen.')),
    inladen(ctx));
}
