// Ndihmës datash — njëjtë si në aplikacionin desktop: data ruhet gjithmonë si ISO (YYYY-MM-DD),
// por përdoruesi mund ta shkruajë vetëm dd.mm (viti nënkuptohet nga viti shkollor aktiv) ose
// plotësisht dd.mm.yyyy.

export function inferoVitin(muaji, vitEmri) {
  // p.sh. vitEmri = "2026-2027" -> muaj >= 8 (Gusht e tutje) i përket vitit të parë (2026),
  // muaj < 8 i përket vitit të dytë (2027)
  const pjeset = (vitEmri || '').split(/[-/]/).map(x => parseInt(x, 10)).filter(n => !isNaN(n));
  if (pjeset.length < 2) return new Date().getFullYear();
  return muaji >= 8 ? pjeset[0] : pjeset[1];
}

export function parseDataFleksibel(input, vitEmri) {
  const trim = (input || '').trim();
  let m = trim.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (m) {
    const [, d, mo, y] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  m = trim.match(/^(\d{1,2})\.(\d{1,2})$/);
  if (m) {
    const [, d, mo] = m;
    const y = inferoVitin(parseInt(mo, 10), vitEmri);
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}

export function shfaqDitMuaj(dataISO) {
  if (!dataISO) return '';
  const [, m, d] = dataISO.split('-');
  return `${d}.${m}`;
}

export function shfaqDataPlote(dataISO) {
  if (!dataISO) return '';
  const [y, m, d] = dataISO.split('-');
  return `${d}.${m}.${y}`;
}

export function sotISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
