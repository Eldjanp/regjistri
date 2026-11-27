// Pyetje (queries) mbi të dhënat e ruajtura lokalisht — e gjithë logjika që lidh klasat,
// lëndët, nxënësit dhe regjistrin me njëra-tjetrën, e ndërtuar mbi shtresën e IndexedDB (idb.js).
import { merrTe, ruaj, fshi, idENre } from './idb';

const TE_GJITHA = [
  'viteShkollore', 'klasat', 'nxenesit', 'caktimetKlase', 'lendet',
  'regjistriHyrje', 'regjistriKolonatDatash', 'regjistriTemaShenime',
  'regjistriShenimeDate', 'notatPerfundimtare', 'orariMesimor'
];

export async function listoKlasat() {
  const t = await merrTe(['klasat', 'viteShkollore']);
  const viteById = Object.fromEntries(t.viteShkollore.map(v => [v.id, v]));
  return t.klasat
    .map(k => ({ ...k, vit: viteById[k.vit_shkollor_id] || null }))
    .sort((a, b) => (a.niveli - b.niveli) || a.emri.localeCompare(b.emri, 'sq'));
}

// Lëndët e një klase llogariten nga çdo rresht i regjistrit (kolona datash, tema, hyrje, nota
// përfundimtare, shënime datash) që i referohet kësaj klase — s'ka tabelë të veçantë
// "klasa-lëndë" në formatin e backup-it, pra ekzistenca e të dhënave ËSHTË vetë lidhja.
export async function listoLendetEKlases(klaseId) {
  const t = await merrTe(['lendet', 'regjistriKolonatDatash', 'regjistriTemaShenime', 'regjistriHyrje', 'notatPerfundimtare', 'regjistriShenimeDate']);
  const idSet = new Set();
  for (const tabela of [t.regjistriKolonatDatash, t.regjistriTemaShenime, t.regjistriHyrje, t.notatPerfundimtare, t.regjistriShenimeDate]) {
    for (const r of tabela) {
      if (r.klase_id === klaseId) idSet.add(r.lende_id);
    }
  }
  const lendetById = Object.fromEntries(t.lendet.map(l => [l.id, l]));
  return [...idSet].map(id => lendetById[id]).filter(Boolean).sort((a, b) => a.emri.localeCompare(b.emri, 'sq'));
}

export async function listoNxenesitEKlases(klaseId) {
  const t = await merrTe(['nxenesit', 'caktimetKlase']);
  const idSet = new Set(t.caktimetKlase.filter(c => c.klase_id === klaseId).map(c => c.nxenes_id));
  const niById = Object.fromEntries(t.nxenesit.map(n => [n.id, n]));
  return [...idSet].map(id => niById[id]).filter(Boolean)
    .sort((a, b) => (a.mbiemri || '').localeCompare(b.mbiemri || '', 'sq') || a.emri.localeCompare(b.emri, 'sq'));
}

function filtroPer(rreshtat, klaseId, lendeId, periudha) {
  return rreshtat.filter(r => r.klase_id === klaseId && r.lende_id === lendeId && r.periudha === periudha);
}

export async function merrPeriudhatEDisponueshme(klaseId, lendeId) {
  const t = await merrTe(['regjistriKolonatDatash', 'regjistriTemaShenime', 'notatPerfundimtare']);
  const set = new Set();
  for (const tabela of [t.regjistriKolonatDatash, t.regjistriTemaShenime, t.notatPerfundimtare]) {
    for (const r of tabela) if (r.klase_id === klaseId && r.lende_id === lendeId) set.add(r.periudha);
  }
  if (set.size === 0) set.add('p1');
  return [...set].sort();
}

export async function merrTemat(klaseId, lendeId, periudha) {
  const t = await merrTe(['regjistriTemaShenime']);
  return filtroPer(t.regjistriTemaShenime, klaseId, lendeId, periudha)
    .sort((a, b) => (a.data || '').localeCompare(b.data || ''));
}

export async function shtoTeme({ klaseId, lendeId, vitId, periudha, data, temaMesimore }) {
  const rreshti = {
    id: idENre(), klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId,
    periudha, data, tema_mesimore: temaMesimore
  };
  await ruaj('regjistriTemaShenime', rreshti);
  return rreshti;
}

export async function fshiTemen(id) {
  await fshi('regjistriTemaShenime', id);
}

export async function merrGridinERegjistrit(klaseId, lendeId, periudha) {
  const [nxenesit, t] = await Promise.all([
    listoNxenesitEKlases(klaseId),
    merrTe(['regjistriKolonatDatash', 'regjistriHyrje', 'regjistriShenimeDate'])
  ]);
  const datat = filtroPer(t.regjistriKolonatDatash, klaseId, lendeId, periudha)
    .map(k => k.data).sort();
  const hyrjet = filtroPer(t.regjistriHyrje, klaseId, lendeId, periudha);
  const shenimetDatash = filtroPer(t.regjistriShenimeDate, klaseId, lendeId, periudha);
  const rreshtat = nxenesit.map(nx => ({
    nxenes: nx,
    hyrjet: hyrjet.filter(h => h.nxenes_id === nx.id),
    shenimetDatash: shenimetDatash.filter(s => s.nxenes_id === nx.id)
  }));
  return { datat, rreshtat };
}

export async function vendosHyrje({ nxenesId, klaseId, lendeId, vitId, periudha, data, vlera }) {
  const t = await merrTe(['regjistriHyrje']);
  const ekzistuesja = t.regjistriHyrje.find(h =>
    h.nxenes_id === nxenesId && h.klase_id === klaseId && h.lende_id === lendeId &&
    h.vit_shkollor_id === vitId && h.periudha === periudha && h.data === data);
  if (!vlera) {
    if (ekzistuesja) await fshi('regjistriHyrje', ekzistuesja.id);
    return null;
  }
  const rreshti = ekzistuesja
    ? { ...ekzistuesja, vlera }
    : { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId, periudha, data, vlera };
  await ruaj('regjistriHyrje', rreshti);
  return rreshti;
}

export async function shtoKolonaDate({ klaseId, lendeId, vitId, periudha, data }) {
  const t = await merrTe(['regjistriKolonatDatash']);
  const ekziston = t.regjistriKolonatDatash.find(k =>
    k.klase_id === klaseId && k.lende_id === lendeId && k.vit_shkollor_id === vitId &&
    k.periudha === periudha && k.data === data);
  if (ekziston) return ekziston;
  const rreshti = { id: idENre(), klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId, periudha, data };
  await ruaj('regjistriKolonatDatash', rreshti);
  return rreshti;
}

export async function fshiKolonenEDates(klaseId, lendeId, periudha, data) {
  const t = await merrTe(['regjistriKolonatDatash', 'regjistriHyrje']);
  const kol = t.regjistriKolonatDatash.find(k => k.klase_id === klaseId && k.lende_id === lendeId && k.periudha === periudha && k.data === data);
  if (kol) await fshi('regjistriKolonatDatash', kol.id);
  const hyrjet = t.regjistriHyrje.filter(h => h.klase_id === klaseId && h.lende_id === lendeId && h.periudha === periudha && h.data === data);
  for (const h of hyrjet) await fshi('regjistriHyrje', h.id);
}

export async function merrNotatPerfundimtare(klaseId, lendeId, periudha) {
  const [nxenesit, t] = await Promise.all([
    listoNxenesitEKlases(klaseId),
    merrTe(['notatPerfundimtare'])
  ]);
  const notat = filtroPer(t.notatPerfundimtare, klaseId, lendeId, periudha);
  return nxenesit.map(nx => ({
    nxenes: nx,
    nota: notat.find(n => n.nxenes_id === nx.id) || null
  }));
}

export async function ruajNotenPerfundimtare({ nxenesId, klaseId, lendeId, vitId, periudha, fusha, vlera }) {
  const t = await merrTe(['notatPerfundimtare']);
  const ekzistuesja = t.notatPerfundimtare.find(n =>
    n.nxenes_id === nxenesId && n.klase_id === klaseId && n.lende_id === lendeId &&
    n.vit_shkollor_id === vitId && n.periudha === periudha);
  const rreshti = ekzistuesja
    ? { ...ekzistuesja, [fusha]: vlera }
    : { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId, periudha, nvv: null, ntp_dp: null, nvp: null, [fusha]: vlera };
  await ruaj('notatPerfundimtare', rreshti);
  return rreshti;
}

export async function ekzistojneTeDhena() {
  const t = await merrTe(['klasat']);
  return t.klasat.length > 0;
}

// ============== Viti Shkollor ==============
export async function listoVitetShkollore() {
  const t = await merrTe(['viteShkollore']);
  return t.viteShkollore.sort((a, b) => b.emri.localeCompare(a.emri, 'sq'));
}

export async function shtoVitinShkollor(emri) {
  const rreshti = { id: idENre(), emri: emri.trim(), aktiv: 0 };
  await ruaj('viteShkollore', rreshti);
  return rreshti;
}

export async function vendosVitinAktiv(vitId) {
  const t = await merrTe(['viteShkollore']);
  for (const v of t.viteShkollore) {
    await ruaj('viteShkollore', { ...v, aktiv: v.id === vitId ? 1 : 0 });
  }
}

export async function fshiVitinShkollor(vitId) {
  await fshi('viteShkollore', vitId);
}

// ============== Lëndët (globale) ==============
export async function listoTeGjithaLendet() {
  const t = await merrTe(['lendet']);
  return t.lendet.sort((a, b) => a.emri.localeCompare(b.emri, 'sq'));
}

export async function shtoLenden(emri) {
  const rreshti = { id: idENre(), emri: emri.trim() };
  await ruaj('lendet', rreshti);
  return rreshti;
}

export async function riemertoLenden(id, emri) {
  await ruaj('lendet', { id, emri: emri.trim() });
}

export async function fshiLenden(id) {
  await fshi('lendet', id);
}

// ============== Nxënësit (globalë) ==============
export async function listoTeGjithNxenesit() {
  const t = await merrTe(['nxenesit', 'caktimetKlase', 'klasat']);
  const klasatById = Object.fromEntries(t.klasat.map(k => [k.id, k]));
  return t.nxenesit
    .map(n => ({
      ...n,
      klasat: t.caktimetKlase.filter(c => c.nxenes_id === n.id).map(c => klasatById[c.klase_id]).filter(Boolean)
    }))
    .sort((a, b) => (a.mbiemri || '').localeCompare(b.mbiemri || '', 'sq') || a.emri.localeCompare(b.emri, 'sq'));
}

export async function shtoNxenesin({ emri, mbiemri }) {
  const rreshti = { id: idENre(), emri: emri.trim(), mbiemri: (mbiemri || '').trim() };
  await ruaj('nxenesit', rreshti);
  return rreshti;
}

export async function perditesoNxenesin(id, { emri, mbiemri }) {
  await ruaj('nxenesit', { id, emri: emri.trim(), mbiemri: (mbiemri || '').trim() });
}

export async function fshiNxenesin(id) {
  const t = await merrTe(['caktimetKlase']);
  for (const c of t.caktimetKlase.filter(c => c.nxenes_id === id)) await fshi('caktimetKlase', c.id);
  await fshi('nxenesit', id);
}

export async function vendosKlasatENxenesit(nxenesId, klaseIdsTeReja) {
  const t = await merrTe(['caktimetKlase']);
  const ekzistueset = t.caktimetKlase.filter(c => c.nxenes_id === nxenesId);
  for (const c of ekzistueset) {
    if (!klaseIdsTeReja.includes(c.klase_id)) await fshi('caktimetKlase', c.id);
  }
  for (const klaseId of klaseIdsTeReja) {
    if (!ekzistueset.find(c => c.klase_id === klaseId)) {
      await ruaj('caktimetKlase', { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId });
    }
  }
}

// ============== Klasat (krijim i ri) ==============
export async function shtoKlasen({ emri, niveli, vitShkollorId }) {
  const rreshti = { id: idENre(), emri: emri.trim(), niveli: Number(niveli) || 0, vit_shkollor_id: vitShkollorId };
  await ruaj('klasat', rreshti);
  return rreshti;
}

export async function fshiKlasen(klaseId) {
  await fshi('klasat', klaseId);
}

// ============== Nota Vjetore (vetëm në telefon — shih idb.js: STORES_BACKUP) ==============
export async function merrNotatVjetore(klaseId, lendeId) {
  const [nxenesit, t] = await Promise.all([
    listoNxenesitEKlases(klaseId),
    merrTe(['notaVjetore'])
  ]);
  return nxenesit.map(nx => ({
    nxenes: nx,
    rreshti: t.notaVjetore.find(r => r.nxenes_id === nx.id && r.klase_id === klaseId && r.lende_id === lendeId) || null
  }));
}

export async function ruajNotenVjetore({ nxenesId, klaseId, lendeId, vitId, nota }) {
  const t = await merrTe(['notaVjetore']);
  const ekzistuesja = t.notaVjetore.find(r => r.nxenes_id === nxenesId && r.klase_id === klaseId && r.lende_id === lendeId);
  const rreshti = ekzistuesja
    ? { ...ekzistuesja, nota }
    : { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId, nota };
  await ruaj('notaVjetore', rreshti);
  return rreshti;
}

export { TE_GJITHA };
