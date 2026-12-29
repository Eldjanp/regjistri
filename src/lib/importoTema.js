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
  return null;
}

const FJALE_KRYE = new Set(['nr', 'data', 'dt', 'tema', 'temat', 'titulli', 'mesimore', 'mesimit', 'lenda', 'klasa', 'jave', 'java', 'muaji', 'ora', 'tematika']);
const KRYE_DOKUMENTI = /^(shkolla|viti\s+shkollor|klasa|lenda|mesuesi|plani|planifikimi|periudha|trimestri)\b/;

function pastroTitullin(t) {
  return (t || '')
    .replace(/^[\s|]+/, '')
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
      if (data) dataNePritje = data; // rresht vetëm me datë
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

// Foton e kamerës (JPG i madh, me rrotullim EXIF) e kthen në një canvas të zvogëluar që Tesseract
// e lexon pa problem; i dërguar drejtpërdrejt si File, në Android jep "Error attempting to read image".
async function fotoNeCanvas(file) {
  let burimi, w, h, pastro = () => {};
  try {
    burimi = await createImageBitmap(file, { imageOrientation: 'from-image' });
    w = burimi.width; h = burimi.height; pastro = () => burimi.close && burimi.close();
  } catch {
    const url = URL.createObjectURL(file);
    burimi = await new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => no(new Error('Fotoja nuk u hap. Provo një foto tjetër (JPG ose PNG).'));
      im.src = url;
    });
    w = burimi.naturalWidth; h = burimi.naturalHeight; pastro = () => URL.revokeObjectURL(url);
  }
  const MAKS = 2200;
  const shk = Math.min(1, MAKS / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * shk));
  canvas.height = Math.max(1, Math.round(h * shk));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(burimi, 0, 0, canvas.width, canvas.height);
  pastro();
  return canvas;
}

async function ocrFoto(burimi, onProgres) {
  const { createWorker } = await import('tesseract.js');
  const baza = new URL('ocr/', document.baseURI).href;
  const worker = await createWorker(['sqi', 'eng'], 1, {
    workerPath: baza + 'worker.min.js',
    corePath: baza,
    langPath: baza + 'lang',
    gzip: false,
    workerBlobURL: false,
    logger: m => { if (m.status === 'recognizing text' && onProgres) onProgres(m.progress); },
  });
  try {
    const { data } = await worker.recognize(burimi);
    return data.text;
  } finally { await worker.terminate(); }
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
  if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'].includes(ext) || file.type.startsWith('image/')) {
    rreshta = rreshtaNgaTeksti(await ocrFoto(await fotoNeCanvas(file), onProgres));
  } else if (ext === 'pdf') {
    rreshta = await lexoPdf(await file.arrayBuffer(), onProgres);
  } else if (ext === 'docx' || ext === 'docm') {
    rreshta = await lexoDocx(await file.arrayBuffer());
  } else if (ext === 'doc') {
    throw new Error('Formati i vjetër .doc nuk lexohet. Ruaje skedarin si .docx (Word → Save As) dhe provo përsëri.');
  } else if (['xlsx', 'xls', 'xlsm', 'ods'].includes(ext)) {
    rreshta = await lexoExcel(await file.arrayBuffer(), 'array');
  } else if (ext === 'csv') {
    rreshta = await lexoExcel(await file.text(), 'string');
  } else if (ext === 'txt' || file.type.startsWith('text/')) {
    rreshta = rreshtaNgaTeksti(await file.text());
  } else {
    throw new Error(`Formati ".${ext}" nuk mbështetet. Përdor foto, Word (.docx), Excel, PDF, CSV ose TXT.`);
  }
  return { rreshta, tekstiIPlote: rreshta.map(r => r.join(' | ')).join('\n') };
}
