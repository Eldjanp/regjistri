// Importimi i temave mësimore nga një skedar i jashtëm (foto, Word, Excel, PDF, CSV, TXT).
// Dy hapa: (1) lexohet skedari në "rreshta" (secili rresht = listë qelizash), (2) analizohen
// rreshtat për të nxjerrë {titulli, data}. Gjithçka punon offline, brenda telefonit.
import { inferoVitin } from './datat';

const MUAJT = {
  janar: 1, shkurt: 2, mars: 3, prill: 4, maj: 5, qershor: 6,
  korrik: 7, gusht: 8, shtator: 9, tetor: 10, nentor: 11, dhjetor: 12,
};
const pa = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const dyshifra = n => String(n).padStart(2, '0');
const ISO = (y, m, d) => `${y}-${dyshifra(m)}-${dyshifra(d)}`;
const vlefshme = (d, m) => d >= 1 && d <= 31 && m >= 1 && m <= 12;

// ---------------------------------------------------------------- ANALIZA E TEKSTIT

// Gjen datën e parë në një tekst. Kthen {iso, nga, deri} (pozicionet për ta hequr) ose null.
export function gjejDaten(tekst, vitEmri) {
  let m;
  // 2026-11-06
  m = /(?<!\d)(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/.exec(tekst);
  if (m && vlefshme(+m[3], +m[2])) return { iso: ISO(m[1], m[2], m[3]), nga: m.index, deri: m.index + m[0].length };
  // 06.11.2026 | 06/11/26 (OCR mund të shtojë hapësira) | 06-11-2026 (pa hapësira)
  m = /(?<![\d.])(\d{1,2})\s*([./])\s*(\d{1,2})\s*\2\s*(\d{4}|\d{2})(?!\d)/.exec(tekst);
  if (m && vlefshme(+m[1], +m[3])) {
    const y = m[4].length === 2 ? 2000 + +m[4] : +m[4];
    return { iso: ISO(y, m[3], m[1]), nga: m.index, deri: m.index + m[0].length };
  }
  m = /(?<![\d.])(\d{1,2})-(\d{1,2})-(\d{4}|\d{2})(?!\d)/.exec(tekst);
  if (m && vlefshme(+m[1], +m[2])) {
    const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    return { iso: ISO(y, m[2], m[1]), nga: m.index, deri: m.index + m[0].length };
  }
  // 6 Nëntor 2026 | 06 nentor
  const rx = /(?<!\d)(\d{1,2})\s*(?:-?\s*)([A-Za-zËëÇç]{4,9})\.?\s*(\d{4})?/g;
  while ((m = rx.exec(tekst))) {
    const muaj = MUAJT[pa(m[2])];
    if (muaj && vlefshme(+m[1], muaj)) {
      const y = m[3] ? +m[3] : inferoVitin(muaj, vitEmri);
      return { iso: ISO(y, muaj, m[1]), nga: m.index, deri: m.index + m[0].length };
    }
  }
  // 06.11 | 06/11   (pa vit; muajt korrik/gusht përjashtohen — janë pushime, dhe shpesh janë
  // numërim si "1.7" jo datë)
  m = /(?<![\d.\/])(\d{1,2})\s*[./]\s*(\d{1,2})(?![\d])(?!\s*[./]\s*\d)/.exec(tekst);
  if (m && vlefshme(+m[1], +m[2]) && +m[2] !== 7 && +m[2] !== 8) {
    return { iso: ISO(inferoVitin(+m[2], vitEmri), m[2], m[1]), nga: m.index, deri: m.index + m[0].length };
  }
  // Qeliza që është vetëm datë dhe OCR e ka lexuar "/" si 1, I, l ose | (p.sh. "22109" = 22/09)
  m = /^\s*(\d{2})\s*[1Il|]\s*(\d{2})\s*$/.exec(tekst);
  if (m && vlefshme(+m[1], +m[2]) && +m[2] !== 7 && +m[2] !== 8) {
    return { iso: ISO(inferoVitin(+m[2], vitEmri), m[2], m[1]), nga: 0, deri: tekst.length };
  }
  return null;
}

const FJALE_KRYE = new Set(['nr', 'data', 'dt', 'tema', 'temat', 'titulli', 'mesimore', 'mesimit', 'lenda', 'klasa', 'jave', 'java', 'muaji', 'ora', 'tematika']);
const KRYE_DOKUMENTI = /^(shkolla|viti\s+shkollor|klasa|lenda|mesuesi|plani|planifikimi|periudha|trimestri)\b/;

function pastroTitullin(t) {
  return (t || '')
    .replace(/^[\s|]+/, '')
    // mbeturina OCR para titullit: pika/simbole të lexuara si ©, “>, 8 etj.
    .replace(/^[^A-Za-zËëÇç0-9]+/, '')
    .replace(/^[0-9©®@&]{1,2}\s+(?=[A-ZËÇ][a-zëç])/, '')
    .replace(/^\s*(\d{1,3}\s*[.)\-:]\s+|[•·▪●■*\-–—]\s*)/, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—|:;,.]+|[\s\-–—|:;,|]+$/g, '')
    .trim();
}

function eTitullIVlefshem(t) {
  return t.length >= 3 && /[A-Za-zËëÇçÀ-ÿ]{2}/.test(t);
}

// rreshtat: Array<string[]>  (çdo rresht = qeliza). Kthen [{id, titulli, data|null, zgjedhur, dyshim}]
export function analizoRreshtat(rreshtat, vitEmri) {
  const items = [];
  let dataNePritje = null; // datë e gjetur vetëm në një rresht (titulli vjen në rreshtin tjetër)
  let id = 1;

  for (const rr of rreshtat) {
    const qelizat = rr.map(c => String(c ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!qelizat.length) continue;

    let data = null, qIndex = -1, copa = null;
    for (let i = 0; i < qelizat.length && !data; i++) {
      const g = gjejDaten(qelizat[i], vitEmri);
      if (g) { data = g.iso; qIndex = i; copa = g; }
    }
    const mbetjet = qelizat.map((c, i) => {
      if (i !== qIndex) return c;
      const mbet = c.slice(0, copa.nga) + ' ' + c.slice(copa.deri);
      return mbet.replace(/^\s*[-–—]\s*\d{1,2}\s*[./]\s*\d{1,2}([./]\d{2,4})?/, ' '); // fundi i diapazonit
    });
    const titulli = pastroTitullin(
      mbetjet.map(c => c.trim()).filter(c => c && !/^\d{1,3}[.)]?$/.test(c)).join(' ')
    );

    if (!eTitullIVlefshem(titulli)) {
      if (data) {
        // rresht vetëm me datë: ose i përket titullit të mëparshëm pa datë (si në listën e aplikacionit:
        // titulli, poshtë tij data), ose titullit që vjen më pas (data para titullit)
        const e_meparshme = items[items.length - 1];
        if (e_meparshme && !e_meparshme.data && !dataNePritje) e_meparshme.data = data; else dataNePritje = data;
      }
      continue;
    }
    const fjalet = pa(titulli).split(/[^a-z]+/).filter(Boolean);
    if (!data && fjalet.length && fjalet.every(f => FJALE_KRYE.has(f))) continue; // kreu i tabelës

    const prev = items[items.length - 1];
    // vazhdim i tekstit të thyer në dy rreshta
    if (!data && !dataNePritje && qelizat.length === 1 && prev && /^[a-zëç]/.test(titulli)) {
      prev.titulli = `${prev.titulli} ${titulli}`;
      continue;
    }
    const dataFinale = data || dataNePritje || null;
    dataNePritje = null;
    const dyshim = !dataFinale && KRYE_DOKUMENTI.test(pa(titulli));
    items.push({ id: id++, titulli, data: dataFinale, zgjedhur: !dyshim, dyshim });
  }
  return items;
}

// ---------------------------------------------------------------- ANALIZA E LISTËS SË NXËNËSVE

const FJALE_KRYE_NX = new Set(['nr', 'nxenesi', 'nxenesit', 'emri', 'mbiemri', 'emer', 'mbiemer', 'emrimbiemri', 'mbiemriemri',
  'gjinia', 'gjini', 'datelindja', 'lindja', 'ditelindja', 'adresa', 'telefoni', 'prindi', 'nenshkrimi', 'nr.', 'rendor']);
const FJALE_TITULLI_NX = /^(lista|klasa|shkolla|viti|mesuesi|mesuesja|drejtori|drejtoria|data|tema|periudha|regjistri|plani|paralelja|totali|gjithsej|nxenes)\b/;
const GJINIA = new Set(['m', 'f', 'mashkull', 'femer', 'mash', 'fem', 'djale', 'vajze', 'm.', 'f.']);
const TOKEN_EMRI = /^[A-Za-zËëÇçÀ-ÿ][A-Za-zËëÇçÀ-ÿ'’.\-]*$/;

function titullo(t) {
  // HOXHA → Hoxha; hoxha → Hoxha; "Ana-Maria" ruhet
  return t.split('-').map(p => p ? p.charAt(0).toLocaleUpperCase('sq') + p.slice(1).toLocaleLowerCase('sq') : p).join('-');
}
const pastroToken = t => t.replace(/^[^A-Za-zËëÇçÀ-ÿ]+|[^A-Za-zËëÇçÀ-ÿ'’\-]+$/g, '');

// rreshtat: Array<string[]>. opsione.mbiemriPare: në skedar mbiemri vjen para emrit.
export function analizoNxenesit(rreshtat, { mbiemriPare = null } = {}) {
  let mbPare = mbiemriPare === true;
  let renditjaZbuluar = false;
  const rezultat = [];
  let id = 1;
  for (const rr of rreshtat) {
    let qel = rr.map(c => String(c ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (!qel.length) continue;
    // kreu i tabelës?
    const fjalet = pa(qel.join(' ')).split(/[^a-z.]+/).filter(Boolean);
    if (fjalet.length && fjalet.every(f => FJALE_KRYE_NX.has(f))) {
      const ie = qel.findIndex(c => /^emri?$|^emer$/.test(pa(c)));
      const im = qel.findIndex(c => /^mbiemri?$|^mbiemer$/.test(pa(c)));
      if (!renditjaZbuluar && mbiemriPare === null && ie >= 0 && im >= 0) { mbPare = im < ie; renditjaZbuluar = true; }
      else if (!renditjaZbuluar && mbiemriPare === null) {
        const tj = pa(qel.join(' '));
        if (/mbiemr\w*\s+emr\w*/.test(tj)) { mbPare = true; renditjaZbuluar = true; }
        else if (/(^|\s)emr\w*\s+mbiemr\w*/.test(tj)) { mbPare = false; renditjaZbuluar = true; }
      }
      continue;
    }
    if (FJALE_TITULLI_NX.test(pa(qel[0]))) continue;
    // hiq qelizat numerike / gjininë / data
    qel = qel.map(c => c.replace(/^\s*\d{1,3}\s*[.)\-:]\s*/, '').replace(/^\s*\d{1,3}\s+(?=[A-Za-zËëÇç])/, '').trim())
      .filter(c => c && !/^[\d\s./\-:,]+$/.test(c) && !GJINIA.has(pa(c)));
    if (!qel.length) continue;
    let emri, mbiemri;
    const emrat = qel.filter(c => /[A-Za-zËëÇçÀ-ÿ]{2}/.test(c));
    const pastaQel = c => c.split(/\s+/).map(pastroToken).filter(t => t && TOKEN_EMRI.test(t) && !GJINIA.has(pa(t)) && !/\d/.test(t));
    if (emrat.length >= 2 && emrat.slice(0, 2).every(c => pastaQel(c).length >= 1 && pastaQel(c).length <= 2)) {
      const a = pastaQel(emrat[0]).map(titullo).join(' '), b = pastaQel(emrat[1]).map(titullo).join(' ');
      [emri, mbiemri] = mbPare ? [b, a] : [a, b];
    } else {
      let tok = pastaQel(emrat.length ? emrat[0] : qel[0]);
      const presje = /,/.test(emrat[0] || '');
      if (!tok.length) continue;
      tok = tok.map(titullo);
      if (tok.length === 1) { emri = tok[0]; mbiemri = ''; }
      else if (presje || mbPare) { mbiemri = tok[0]; emri = tok.slice(1).join(' '); }
      else { mbiemri = tok[tok.length - 1]; emri = tok.slice(0, -1).join(' '); }
    }
    if (!emri || emri.replace(/[^A-Za-zËëÇçÀ-ÿ]/g, '').length < 2) continue;
    if (emri.split(/\s+/).length + (mbiemri ? mbiemri.split(/\s+/).length : 0) > 5) continue; // rresht i gjatë = tekst, jo emër
    rezultat.push({ id: id++, emri, mbiemri, zgjedhur: true, dyshim: !mbiemri });
  }
  // pa dublikate në vetë skedarin
  const pare = new Set();
  return rezultat.filter(r => {
    const k = pa(`${r.emri} ${r.mbiemri}`);
    if (pare.has(k)) return false;
    pare.add(k); return true;
  });
}

// ---------------------------------------------------------------- LEXIMI I SKEDARËVE
// Çdo lexues kthen Array<string[]> (rreshta me qeliza).

const shtrirja = f => (f.name.split('.').pop() || '').toLowerCase();
const rreshtaNgaTeksti = t => t.split(/\r?\n/).map(l => [l]);

async function lexoDocx(buf) {
  const mammoth = await import('mammoth/mammoth.browser');
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buf });
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const rr = [];
  for (const el of doc.body.children) {
    if (el.tagName === 'TABLE') {
      el.querySelectorAll('tr').forEach(tr => rr.push([...tr.children].map(td => td.textContent)));
    } else if (el.tagName === 'UL' || el.tagName === 'OL') {
      el.querySelectorAll('li').forEach(li => rr.push([li.textContent]));
    } else {
      el.textContent.split('\n').forEach(l => rr.push([l]));
    }
  }
  return rr;
}

async function lexoExcel(buf, tipi) {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buf, { type: tipi, cellDates: true });
  const rr = [];
  for (const emri of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[emri], { header: 1, raw: false, dateNF: 'dd.mm.yyyy', blankrows: false });
    rows.forEach(r => rr.push((r || []).map(c => (c instanceof Date ? ISO(c.getFullYear(), c.getMonth() + 1, c.getDate()) : String(c ?? '')))));
  }
  return rr;
}

// Detaje teknike të leximit të fotos (shfaqen nëse nuk lexohet asnjë tekst, për të gjetur shkakun).
export const DBG = [];
const dbg = t => { DBG.push(t); try { console.log('[OCR]', t); } catch { /* */ } };

const lexoSiDataUrl = file => new Promise((ok, no) => {
  const fr = new FileReader();
  fr.onload = () => ok(fr.result);
  fr.onerror = () => no(new Error('FileReader dështoi'));
  fr.readAsDataURL(file);
});

const ngaImg = src => new Promise((ok, no) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => no(new Error('Image nuk e hapi fotot'));
  im.src = src;
});

// Statistika e canvas-it (për të zbuluar figurë bosh/të zezë/të bardhë)
function statCanvas(cv) {
  const t = document.createElement('canvas'); t.width = 64; t.height = 64;
  const c = t.getContext('2d'); c.drawImage(cv, 0, 0, 64, 64);
  const d = c.getImageData(0, 0, 64, 64).data;
  let s1 = 0, s2 = 0; const n = 64 * 64;
  for (let i = 0; i < d.length; i += 4) { const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; s1 += g; s2 += g * g; }
  const mes = s1 / n; return { mes: Math.round(mes), std: Math.round(Math.sqrt(Math.max(0, s2 / n - mes * mes))) };
}

function vizatoNeCanvas(burimi, w, h) {
  // Pamjet e ekranit/fotot e vogla zmadhohen (OCR lexon më mirë tekstin ~30px+), të mëdhatë zvogëlohen.
  const MAKS = 3200, MIN_ANA = 1800;
  let shk = Math.min(w, h) < MIN_ANA ? Math.min(2.5, MIN_ANA / Math.min(w, h)) : 1;
  shk = Math.min(shk, MAKS / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * shk));
  canvas.height = Math.max(1, Math.round(h * shk));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(burimi, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Foton e kthen në canvas të përshtatshëm për OCR. Provon disa mënyra dekodimi, sepse WebView-ja e
// disa telefonave kthen figurë bosh nga createImageBitmap ose nga blob-URL.
async function fotoNeCanvas(file) {
  dbg(`skedari: ${file.name}, ${file.size} bajt, lloji "${file.type}"`);
  const mënyrat = [
    ['createImageBitmap', async () => {
      const bm = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const cv = vizatoNeCanvas(bm, bm.width, bm.height); bm.close && bm.close(); return cv;
    }],
    ['FileReader+Image', async () => { const im = await ngaImg(await lexoSiDataUrl(file)); return vizatoNeCanvas(im, im.naturalWidth, im.naturalHeight); }],
    ['blobURL+Image', async () => {
      const u = URL.createObjectURL(file);
      try { const im = await ngaImg(u); return vizatoNeCanvas(im, im.naturalWidth, im.naturalHeight); } finally { URL.revokeObjectURL(u); }
    }],
  ];
  let fundit = null;
  for (const [emri, fn] of mënyrat) {
    try {
      const cv = await fn();
      const st = statCanvas(cv);
      dbg(`dekodimi ${emri}: ${cv.width}x${cv.height}, ndriçimi ${st.mes}, kontrasti ${st.std}`);
      if (st.std >= 3) return cv; // ka përmbajtje
      fundit = fundit || cv;
    } catch (e) { dbg(`dekodimi ${emri} dështoi: ${e && e.message}`); }
  }
  if (fundit) return fundit;
  throw new Error('Fotoja nuk u hap. Provo një foto tjetër (JPG ose PNG).');
}

// Përgatit variante të figurës për OCR: nivele gri të shtrira (me kthim kur sfondi është i errët)
// dhe një version me prag lokal (për foto me dritë të pabarabartë, hije, tabela).
function variantetEFigures(canvas) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext('2d');
  const id = ctx.getImageData(0, 0, w, h), d = id.data;
  const gri = new Uint8ClampedArray(w * h);
  const hist = new Uint32Array(256);
  let shuma = 0;
  for (let i = 0, k = 0; i < d.length; i += 4, k++) {
    const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    gri[k] = g; hist[g]++; shuma += g;
  }
  const n = w * h;
  const ulet = shuma / n < 120; // sfond i errët → ktheje
  let lo = 0, hi = 255, c = 0;
  for (let v = 0; v < 256; v++) { c += hist[v]; if (c >= n * 0.01) { lo = v; break; } }
  c = 0;
  for (let v = 255; v >= 0; v--) { c += hist[v]; if (c >= n * 0.01) { hi = v; break; } }
  if (hi - lo < 20) { lo = 0; hi = 255; }
  const A = new Uint8ClampedArray(w * h);
  for (let k = 0; k < n; k++) {
    let v = ((gri[k] - lo) * 255) / (hi - lo);
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    A[k] = ulet ? 255 - v : v;
  }
  const dalje = arr => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), o = cx.createImageData(w, h);
    for (let k = 0, i = 0; k < n; k++, i += 4) { o.data[i] = o.data[i + 1] = o.data[i + 2] = arr[k]; o.data[i + 3] = 255; }
    cx.putImageData(o, 0, 0);
    return cv;
  };
  // prag lokal me imazh integral
  const integ = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let rresht = 0;
    for (let x = 0; x < w; x++) {
      rresht += A[y * w + x];
      integ[(y + 1) * (w + 1) + x + 1] = integ[y * (w + 1) + x + 1] + rresht;
    }
  }
  const r = Math.max(12, Math.round(Math.min(w, h) / 40));
  const B = new Uint8ClampedArray(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const sum = integ[y1 * (w + 1) + x1] - integ[y0 * (w + 1) + x1] - integ[y1 * (w + 1) + x0] + integ[y0 * (w + 1) + x0];
      const mes = sum / ((x1 - x0) * (y1 - y0));
      B[y * w + x] = A[y * w + x] < mes * 0.88 ? 0 : 255;
    }
  }
  return { gri: dalje(A), prag: dalje(B) };
}

const sasiaTekstit = t => (t.match(/[A-Za-z0-9ËëÇçÀ-ÿ]/g) || []).length;

async function krijoWorkerin(onProgres) {
  const { createWorker } = await import('tesseract.js');
  const baza = new URL('ocr/', document.baseURI).href;
  return createWorker(['sqi', 'eng'], 1, {
    workerPath: baza + 'worker.min.js',
    corePath: baza,
    langPath: baza + 'lang',
    gzip: false,
    workerBlobURL: false,
    logger: m => { if (m.status === 'recognizing text' && onProgres) onProgres(m.progress); },
  });
}

// OCR me disa kalime: origjinali → gri i shtrirë → prag lokal → tekst i shpërndarë. Ndalon sapo
// gjen tekst të mjaftueshëm; përndryshe kthen rezultatin më të mirë.
// OCR-ja native e Android-it (Google ML Kit, offline) — shumë më e besueshme se Tesseract në WebView.
const presim = ms => new Promise(r => setTimeout(r, ms));

function tekstNgaMlKit(r) {
  // rreshtat sipas pozicionit vertikal (blloqet vijnë shpesh të ndara në kolona/pika)
  const rreshta = [];
  for (const b of r.blocks || []) for (const l of b.lines || []) {
    const bb = l.boundingBox || { top: 0, left: 0, bottom: 0 };
    rreshta.push({ t: l.text, y: (bb.top + bb.bottom) / 2, x: bb.left || 0, h: (bb.bottom - bb.top) || 1 });
  }
  if (!rreshta.length) return r.text || '';
  rreshta.sort((a, b) => a.y - b.y);
  const grupe = [];
  for (const l of rreshta) {
    const g = grupe[grupe.length - 1];
    if (g && Math.abs(g.y - l.y) < Math.min(g.h, l.h) * 0.5) { g.pjeset.push(l); g.y = (g.y + l.y) / 2; }
    else grupe.push({ y: l.y, h: l.h, pjeset: [l] });
  }
  return grupe.map(g => g.pjeset.sort((a, b) => a.x - b.x).map(p => p.t).join('  ')).join('\n');
}

async function ocrNative(canvas, file) {
  let Capacitor;
  try { ({ Capacitor } = await import('@capacitor/core')); } catch { return ''; }
  if (!Capacitor.isNativePlatform()) { dbg('ML Kit: jo në aplikacion native'); return ''; }
  let P;
  try {
    ({ CapacitorPluginMlKitTextRecognition: P } = await import('@pantrist/capacitor-plugin-ml-kit-text-recognition'));
  } catch (e) { dbg(`ML Kit: plugin-i nuk u ngarkua: ${e && e.message}`); return ''; }
  // dy hyrje: figura e ripunuar (canvas) dhe skedari origjinal
  const hyrjet = [['canvas', () => Promise.resolve(canvas.toDataURL('image/jpeg', 0.92).split(',')[1])]];
  if (file && file.size < 9e6) hyrjet.push(['origjinali', async () => (await lexoSiDataUrl(file)).split(',')[1]]);
  let mire = '';
  for (const [emri, merr] of hyrjet) {
    for (let prov = 1; prov <= 3; prov++) {
      try {
        const base64Image = await merr();
        const r = await P.detectText({ base64Image, rotation: 0 });
        const t = tekstNgaMlKit(r);
        dbg(`ML Kit (${emri}): ${sasiaTekstit(t)} shkronja/shifra`);
        if (sasiaTekstit(t) > sasiaTekstit(mire)) mire = t;
        break;
      } catch (e) {
        const msg = (e && (e.message || e.errorMessage)) || String(e);
        dbg(`ML Kit (${emri}) gabim: ${msg}`);
        // modeli shkarkohet nga Google Play Services herën e parë — pritet pak dhe riprovohet
        if (/download|model|wait/i.test(msg) && prov < 3) { await presim(4000); continue; }
        break;
      }
    }
    if (sasiaTekstit(mire) >= 8) break;
  }
  return mire;
}

async function ocrFoto(canvas, onProgres, file) {
  const nativ = await ocrNative(canvas, file);
  if (sasiaTekstit(nativ) >= 8) return nativ;
  try {
    const t = await ocrTesseract(canvas, onProgres);
    dbg(`Tesseract: ${sasiaTekstit(t)} shkronja/shifra`);
    return t;
  } catch (e) {
    dbg(`Tesseract gabim: ${e && (e.message || e)}`);
    return nativ;
  }
}

async function ocrTesseract(canvas, onProgres) {
  let kalimi = 0;
  const NR = 4;
  const worker = await krijoWorkerin(p => onProgres && onProgres((kalimi + p) / NR));
  const PSM = { AUTO: '3', BLLOK: '6', SPARSE: '11' };
  try {
    let mire = '';
    const provo = async (cv, psm) => {
      await worker.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' });
      const { data } = await worker.recognize(cv);
      kalimi++;
      const t = data.text || '';
      if (sasiaTekstit(t) > sasiaTekstit(mire)) mire = t;
      return sasiaTekstit(mire) >= 60;
    };
    if (await provo(canvas, PSM.AUTO)) return mire;
    let v;
    try { v = variantetEFigures(canvas); } catch { v = null; }
    if (v) {
      if (await provo(v.gri, PSM.BLLOK)) return mire;
      if (await provo(v.prag, PSM.AUTO)) return mire;
      await provo(v.gri, PSM.SPARSE);
    }
    return mire;
  } finally { await worker.terminate(); }
}

// ODT/ODP (LibreOffice) dhe PPTX (PowerPoint) janë ZIP me XML — nxirret teksti nga paragrafët.
async function lexoZipXml(buf, tipi) {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(buf);
  const rr = [];
  const nga = x => new DOMParser().parseFromString(x, 'application/xml');
  if (tipi === 'pptx') {
    const slidet = Object.keys(zip.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => parseInt(a.match(/(\d+)\.xml/)[1], 10) - parseInt(b.match(/(\d+)\.xml/)[1], 10));
    for (const f of slidet) {
      const doc = nga(await zip.files[f].async('string'));
      doc.querySelectorAll('tr').forEach(tr => rr.push([...tr.querySelectorAll('tc')].map(tc => tc.textContent)));
      [...doc.getElementsByTagName('a:p')].forEach(par => {
        if (par.closest && par.closest('tc')) return;
        const t = [...par.getElementsByTagName('a:t')].map(x => x.textContent).join('');
        if (t.trim()) rr.push([t]);
      });
    }
  } else {
    const doc = nga(await zip.files['content.xml'].async('string'));
    const rreshtaTabeles = new Set();
    [...doc.getElementsByTagName('table:table-row')].forEach(tr => {
      const qel = [...tr.getElementsByTagName('table:table-cell')].map(c => c.textContent);
      if (qel.some(x => x.trim())) { rr.push(qel); rreshtaTabeles.add(tr); }
    });
    [...doc.getElementsByTagName('text:p'), ...doc.getElementsByTagName('text:h')].forEach(par => {
      let q = par.parentNode, ndaj = false;
      while (q) { if (q.nodeName === 'table:table-cell') { ndaj = true; break; } q = q.parentNode; }
      if (!ndaj && par.textContent.trim()) rr.push([par.textContent]);
    });
  }
  return rr;
}

function lexoRtf(tekst) {
  return tekst
    .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, n) => String.fromCharCode(n < 0 ? n + 65536 : +n))
    .replace(/\\(par|line|row)\b ?/g, '\n').replace(/\\tab ?/g, '\t').replace(/\\cell ?/g, ' | ')
    .replace(/\{\\\*[^{}]*\}/g, '').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '');
}

async function lexoPdf(buf, onProgres) {
  const pdfjs = await import('pdfjs-dist');
  // Worker-i ngarkohet si skedar .js i zakonshëm (jo .mjs) — WebView-ja e Android nuk i shërben
  // gjithmonë .mjs me llojin e duhur MIME.
  const PdfWorker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?worker')).default;
  if (!pdfjs.GlobalWorkerOptions.workerPort) pdfjs.GlobalWorkerOptions.workerPort = new PdfWorker();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  const rr = [];
  let karaktere = 0;
  for (let n = 1; n <= pdf.numPages; n++) {
    const faqe = await pdf.getPage(n);
    const tc = await faqe.getTextContent();
    const rreshta = new Map(); // y -> items
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3);
      (rreshta.get(y) || rreshta.set(y, []).get(y)).push(it);
    }
    [...rreshta.entries()].sort((a, b) => b[0] - a[0]).forEach(([, its]) => {
      its.sort((a, b) => a.transform[4] - b.transform[4]);
      const qeliza = []; let fund = null;
      for (const it of its) {
        const x = it.transform[4];
        if (fund !== null && x - fund < 8) qeliza[qeliza.length - 1] += ' ' + it.str;
        else qeliza.push(it.str);
        fund = x + (it.width || 0);
      }
      karaktere += qeliza.join('').length;
      rr.push(qeliza);
    });
  }
  if (karaktere >= 30) return rr;
  // PDF e skanuar (pa tekst): renderoje faqen si imazh dhe bëj OCR
  const tekste = [];
  const faqet = Math.min(pdf.numPages, 8);
  for (let n = 1; n <= faqet; n++) {
    const faqe = await pdf.getPage(n);
    const vp = faqe.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    await faqe.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    tekste.push(await ocrFoto(canvas, p => onProgres && onProgres((n - 1 + p) / faqet)));
  }
  return rreshtaNgaTeksti(tekste.join('\n'));
}

// Kthen {rreshta, tekstiIPlote}
export async function lexoSkedarin(file, onProgres) {
  const ext = shtrirja(file);
  let rreshta;
  if (['heic', 'heif'].includes(ext) || /hei[cf]/.test(file.type)) {
    throw new Error('Formati HEIC/HEIF nuk lexohet këtu. Bëje foton JPG/PNG (ose bëj pamje ekrani) dhe provo përsëri.');
  } else if (['png', 'jpg', 'jpeg', 'jfif', 'webp', 'bmp', 'gif', 'avif', 'tif', 'tiff'].includes(ext) || file.type.startsWith('image/')) {
    DBG.length = 0;
    const cv = await fotoNeCanvas(file);
    window.__ocrCanvas = cv;
    rreshta = rreshtaNgaTeksti(await ocrFoto(cv, onProgres, file));
  } else if (ext === 'pdf') {
    rreshta = await lexoPdf(await file.arrayBuffer(), onProgres);
  } else if (ext === 'docx' || ext === 'docm') {
    rreshta = await lexoDocx(await file.arrayBuffer());
  } else if (ext === 'doc') {
    throw new Error('Formati i vjetër .doc nuk lexohet. Ruaje skedarin si .docx (Word → Save As) dhe provo përsëri.');
  } else if (['xlsx', 'xls', 'xlsm', 'xlsb'].includes(ext)) {
    rreshta = await lexoExcel(await file.arrayBuffer(), 'array');
  } else if (ext === 'csv') {
    rreshta = await lexoExcel(await file.text(), 'string');
  } else if (ext === 'odt' || ext === 'ods' || ext === 'odp') {
    rreshta = await lexoZipXml(await file.arrayBuffer(), 'odf');
  } else if (ext === 'pptx') {
    rreshta = await lexoZipXml(await file.arrayBuffer(), 'pptx');
  } else if (ext === 'rtf') {
    rreshta = rreshtaNgaTeksti(lexoRtf(await file.text()));
  } else if (ext === 'html' || ext === 'htm') {
    const doc = new DOMParser().parseFromString(await file.text(), 'text/html');
    rreshta = [];
    doc.querySelectorAll('tr').forEach(tr => rreshta.push([...tr.children].map(td => td.textContent)));
    if (!rreshta.length) rreshta = rreshtaNgaTeksti(doc.body.innerText || doc.body.textContent || '');
  } else if (['txt', 'md', 'tsv', 'json', 'log'].includes(ext) || file.type.startsWith('text/')) {
    rreshta = rreshtaNgaTeksti(await file.text());
  } else {
    throw new Error(`Formati ".${ext}" nuk mbështetet. Përdor foto, Word (.docx), Excel, PDF, PowerPoint, ODT, RTF, CSV ose TXT.`);
  }
  return { rreshta, tekstiIPlote: rreshta.map(r => r.join(' | ')).join('\n'), detaje: DBG.join('\n') };
}
