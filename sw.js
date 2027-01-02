const VERSIE = '3dabdbdae5', BESTANDEN = ['./','./icons/icon-180.png','./icons/icon-512.png','./index.html','./js/agenda.js','./js/datum.js','./js/doelen.js','./js/foto.js','./js/invoer.js','./js/kalender.js','./js/kleur.js','./js/kracht.js','./js/lopen.js','./js/main.js','./js/programma.js','./js/schermen/doelen.js','./js/schermen/inladen.js','./js/schermen/kalender.js','./js/schermen/kleuren.js','./js/schermen/meer.js','./js/schermen/schema.js','./js/schermen/start.js','./js/schermen/vandaag.js','./js/toestand.js','./js/ui.js','./js/vrijschema.js','./manifest.webmanifest','./stijl.css'];
// De eerste regel wordt gemaakt door maak-versie.sh.
const NAAM = `training-${VERSIE}`;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAAM).then(c => c.addAll(BESTANDEN.map(b => new Request(b, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('training-') && k !== NAAM).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// De app wacht met vernieuwen tot de gebruiker erop tikt.
self.addEventListener('message', e => { if (e.data === 'vernieuw') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // De fotoherkenner is groot en verandert zelden: pas bewaren bij het eerste gebruik, los van de versie.
  if (e.request.url.includes('/vendor/tesseract/')) {
    e.respondWith(caches.open('herkenner-7').then(async c => {
      const er = await c.match(e.request); if (er) return er;
      const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  e.respondWith(caches.open(NAAM).then(async c =>
    (await c.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === 'navigate' ? await c.match('./') : undefined) ?? fetch(e.request)));
});
