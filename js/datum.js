// Datums zijn lokale tekst 'YYYY-MM-DD'. Rekenen gebeurt in UTC, zodat zomertijd niet meespeelt.
const DAG = 864e5;
const twee = n => String(n).padStart(2, '0');
const naarUtc = d => { const [j, m, g] = d.split('-').map(Number); return Date.UTC(j, m - 1, g); };
const vanUtc = ms => new Date(ms).toISOString().slice(0, 10);

export const vandaag = (nu = new Date()) => `${nu.getFullYear()}-${twee(nu.getMonth() + 1)}-${twee(nu.getDate())}`;
export const plusDagen = (d, n) => vanUtc(naarUtc(d) + n * DAG);
export const verschil = (van, tot) => Math.round((naarUtc(tot) - naarUtc(van)) / DAG);
/** 0 = maandag, 6 = zondag */
export const dagIndex = d => (new Date(naarUtc(d)).getUTCDay() + 6) % 7;
export const maandagVan = d => plusDagen(d, -dagIndex(d));
/** De week waarin `start` valt is week 1; ervoor is het 0 of minder. */
export const weekNr = (start, d) => Math.floor(verschil(maandagVan(start), d) / 7) + 1;
/** Bestaat deze datum echt? Vangt ook 2027-02-30. */
export const isDatum = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(naarUtc(d)) && vanUtc(naarUtc(d)) === d;
