// Zelfde kleurkeuze als in de Boekenkast- en Macrotracker-app: twee gekozen kleuren, waaruit alle andere volgen.
export const STANDAARD = { hoofd: '#1546b8', tweede: '#ffd23f' };
export const THEMAS = { 'Blauw en geel': STANDAARD, 'Zwart en rood': { hoofd: '#111111', tweede: '#e02f35' }, 'Zwart en wit': { hoofd: '#111111', tweede: '#ffffff' }, 'Zwart en blauw': { hoofd: '#111111', tweede: '#4da3ff' }, 'Zwart en groen': { hoofd: '#111111', tweede: '#3ecf8e' }, 'Zwart en oranje': { hoofd: '#111111', tweede: '#ff8a3d' }, 'Rood en wit': { hoofd: '#a3161d', tweede: '#ffffff' }, 'Blauw en oranje': { hoofd: '#14284b', tweede: '#ff9f45' }, 'Paars en geel': { hoofd: '#4a1d3f', tweede: '#ffc94a' } };

export const isKleur = k => typeof k === 'string' && /^#[0-9a-f]{6}$/i.test(k);
export const geldig = k => isKleur(k?.hoofd) && isKleur(k?.tweede);
/** De standaardkleuren staan in stijl.css en worden niet herrekend. */
export const isStandaard = k => !geldig(k) || (k.hoofd === STANDAARD.hoofd && k.tweede === STANDAARD.tweede);
const rgb = k => [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16));
export const meng = (a, b, deel) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * deel).toString(16).padStart(2, '0')).join('')}`; };
const licht = k => { const [r, g, b] = rgb(k).map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Contrast volgens WCAG: 1 is onzichtbaar, 21 is zwart op wit. */
export const contrast = (a, b) => { const x = licht(a), y = licht(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const tekstOp = k => (contrast(k, '#ffffff') >= 4.5 ? '#ffffff' : '#000000');
function naarHsl(k) {
  const [r, g, b] = rgb(k).map(v => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo;
  if (!d) return [0, 0, l];
  const h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
}
function uitHsl(h, s, l) {
  const f = n => { const x = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(x - 3, 9 - x, 1)); };
  return `#${[f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
}
/** Maakt een kleur net licht of donker genoeg om op te vallen. De tint blijft dezelfde: donkerrood wordt feller rood, geen wit. */
function zichtbaar(k, achter, min) {
  if (contrast(k, achter) >= min) return k;
  const [h, s, l] = naarHsl(k), op = licht(achter) > 0.18 ? -1 : 1;
  for (let n = l; n > 0 && n < 1; n += op * 0.01) { const m = uitHsl(h, s, n); if (contrast(m, achter) >= min) return m; }
  return op > 0 ? '#ffffff' : '#000000';
}

/** Rekent uit twee gekozen kleuren alle kleuren van de app uit, zodat tekst altijd leesbaar blijft. */
export function thema({ hoofd, tweede }, donker) {
  const card = donker ? '#171c26' : '#ffffff', bg = donker ? '#0b0e14' : '#eef1f6';
  // In het donker krijgt een (bijna) zwart stappenblok een tint lichter, anders verdwijnt het in de achtergrond.
  const hero = donker ? zichtbaar(hoofd, bg, 1.25) : hoofd, heroInk = tekstOp(hero);
  // Een knop op het stappenblok schuift richting de tekstkleur, tenzij de tekst erop dan slecht leesbaar wordt.
  const naar = meng(hero, heroInk, 0.16), heroKnop = contrast(heroInk, naar) >= 4.5 ? naar : meng(hero, heroInk === '#ffffff' ? '#000000' : '#ffffff', 0.16);
  const zacht = meng(heroInk, hero, 0.15), heroSub = contrast(zacht, hero) >= 4.5 ? zacht : heroInk;
  const btn = contrast(hoofd, card) >= 3 ? hoofd : zichtbaar(tweede, card, 1.25);
  // Een lichte tweede kleur valt op een witte kaart weg; dan nemen de grafieken de hoofdkleur over.
  const staaf = contrast(tweede, card) >= 3 ? tweede : !donker && contrast(hoofd, card) >= 3 ? hoofd : zichtbaar(tweede, card, 3);
  return { '--hero': hero, '--heroink': heroInk, '--herosub': heroSub, '--heroknop': heroKnop, '--sun': zichtbaar(tweede, hero, 3),
    '--btn': btn, '--btnink': tekstOp(btn), '--blue': staaf, '--soft': meng(card, staaf, 0.14) };
}
