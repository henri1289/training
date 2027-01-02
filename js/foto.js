// Leest tekst van een foto, volledig op het toestel zelf. De herkenner (Tesseract) wordt pas geladen als je hem nodig hebt.
const MAP = new URL('../vendor/tesseract/', import.meta.url).href;
const MAX = 2000, MIN = 1400;

/** Grijswaarden, donkere schermafbeeldingen omgekeerd, en groot genoeg om kleine letters te lezen. */
async function klaarzetten(bestand) {
  const url = URL.createObjectURL(bestand);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const b = img.naturalWidth, h = img.naturalHeight, kort = Math.min(b, h), lang = Math.max(b, h);
    const schaal = Math.min(kort < MIN ? MIN / kort : 1, lang > 3 * MAX ? 3 * MAX / lang : Infinity, kort > MAX ? MAX / kort : Infinity);
    const c = document.createElement('canvas'); c.width = Math.round(b * schaal); c.height = Math.round(h * schaal);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const beeld = g.getImageData(0, 0, c.width, c.height), p = beeld.data;
    let som = 0;
    for (let i = 0; i < p.length; i += 4) { const y = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = y; som += y; }
    if (som / (p.length / 4) < 110) for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = 255 - p[i];
    g.putImageData(beeld, 0, 0);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

/** Geeft alle regels van alle foto's, met hoe zeker de herkenning was (0 tot 100). */
export async function leesFotos(bestanden, voortgang = () => {}) {
  const { createWorker, PSM } = (await import(`${MAP}tesseract.esm.min.js`)).default;
  let nr = 0;
  const w = await createWorker('eng', 1, {
    workerPath: `${MAP}worker.min.js`, corePath: `${MAP}tesseract-core-simd-lstm.wasm.js`, langPath: MAP.slice(0, -1),
    workerBlobURL: false, cacheMethod: 'none',
    logger: m => { if (m.status === 'recognizing text') voortgang((nr + m.progress) / bestanden.length); },
  });
  try {
    await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_COLUMN });
    const uit = [];
    for (const b of bestanden) {
      const { data } = await w.recognize(await klaarzetten(b), {}, { text: true, blocks: true });
      for (const blok of data.blocks ?? []) for (const al of blok.paragraphs) for (const r of al.lines) uit.push({ tekst: r.text.trim(), zeker: r.confidence });
      nr++;
    }
    return uit;
  } finally { await w.terminate(); }
}
