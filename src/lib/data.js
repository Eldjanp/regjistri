// Pyetje (queries) mbi të dhënat e ruajtura lokalisht — e gjithë logjika që lidh klasat,
// lëndët, nxënësit dhe regjistrin me njëra-tjetrën, e ndërtuar mbi shtresën e IndexedDB (idb.js).
//
// E RËNDËSISHME: strukturat e rreshtave këtu PËRPUTHEN SAKTËSISHT me skemën reale të bazës SQLite
// të aplikacionit desktop (backend/db/database.js), që backup-i JSON të funksionojë në të dy
// drejtimet (desktop→telefon DHE telefon→desktop) pa humbje apo gabime gjatë rikthimit.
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

export async function listoNxenesitEKlases(klaseId) {
  const t = await merrTe(['nxenesit', 'caktimetKlase']);
  const idSet = new Set(t.caktimetKlase.filter(c => c.klase_id === klaseId).map(c => c.nxenes_id));
  const niById = Object.fromEntries(t.nxenesit.map(n => [n.id, n]));
  return [...idSet].map(id => niById[id]).filter(Boolean)
    .sort((a, b) => a.emri.localeCompare(b.emri, 'sq') || (a.mbiemri || '').localeCompare(b.mbiemri || '', 'sq'));
}

function filtroPer(rreshtat, klaseId, lendeId, periudha) {
  return rreshtat.filter(r => r.klase_id === klaseId && r.lende_id === lendeId && r.periudha === periudha);
}

export async function merrPeriudhatEDisponueshme(klaseId, lendeId) {
  const t = await merrTe(['regjistriKolonatDatash', 'regjistriTemaShenime']);
  const set = new Set();
  for (const tabela of [t.regjistriKolonatDatash, t.regjistriTemaShenime]) {
    for (const r of tabela) if (r.klase_id === klaseId && r.lende_id === lendeId) set.add(r.periudha);
  }
  set.add('p1'); set.add('p2'); set.add('p3'); // gjithmonë lejo të tria, si në desktop
  return [...set].sort();
}

// ============== Temat e Mësimit (PËR-KLASË, jo për nxënës — ditar i pakufizuar, i pavarur nga
// periudhat/nxënësit, njësoj si tabela e re "temat_mesimit" e desktop-it: klase_id, lende_id,
// vit_shkollor_id, data, tema_mesimore, shenime, krijuar_me. Shumë tema mund të ekzistojnë brenda
// të njëjtit muaj — ndryshe nga fusha e vjetër "Tema Mësimore" e regjistrit (ajo mbetet, e
// paprekur, 1/nxënës/periudhë, te store-i "regjistriTemaShenime"). ==============
const EMRAT_E_MUAJVE = [
  'Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor',
  'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'
];

// Kthen 12 muajt e vitit shkollor (p.sh. "2026-2027"), secili me vitin kalendarik që i përket
// (Janar–Gusht → viti i dytë, Shtator–Dhjetor → viti i parë), njësoj si zgjedhësi i muajve.
export function periudhaPerMuaj(muaji) {
  if (muaji >= 9 && muaji <= 12) return 'p1';
  if (muaji >= 1 && muaji <= 3) return 'p2';
  return 'p3';
}

export function listoMuajtEVitit(vitEmri) {
  const pjeset = (vitEmri || '').split('-').map(s => parseInt(s, 10));
  const vitiPare = pjeset[0] || new Date().getFullYear();
  const vitiDyte = pjeset[1] || (vitiPare + 1);
  return EMRAT_E_MUAJVE.map((emri, i) => {
    const muaji = i + 1;
    const viti = muaji <= 8 ? vitiDyte : vitiPare;
    return { muaji, viti, etiketa: `${emri} (${viti})`, kyci: `${viti}-${String(muaji).padStart(2, '0')}` };
  });
}

export function etiketaMuaj(muajKyc) {
  if (!muajKyc) return '';
  const [viti, muajiStr] = muajKyc.split('-');
  const muaji = parseInt(muajiStr, 10);
  return `${EMRAT_E_MUAJVE[muaji - 1] || ''} ${viti}`;
}

function muajiKyciIDates(dataISO) {
  if (!dataISO) return null;
  const pjeset = String(dataISO).split('-');
  if (pjeset.length < 2) return null;
  return `${pjeset[0]}-${pjeset[1]}`; // 'YYYY-MM'
}

export async function merrTemateMuajit(klaseId, lendeId, muajKyc) {
  const t = await merrTe(['temaMesimit']);
  return t.temaMesimit
    .filter(x => x.klase_id === klaseId && x.lende_id === lendeId && muajiKyciIDates(x.data) === muajKyc)
    .sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.id - b.id)); // data më e hershme e para
}

export async function shtoTemenEKlases({ klaseId, lendeId, vitId, data, temaMesimore, shenime }) {
  const rreshti = {
    id: idENre(), klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId,
    data: data || null, tema_mesimore: (temaMesimore || '').trim(), shenime: (shenime || '').trim(),
    krijuar_me: new Date().toISOString()
  };
  await ruaj('temaMesimit', rreshti);
  return rreshti;
}

export async function merrTemateLendes(klaseId, lendeId) {
  const t = await merrTe(['temaMesimit']);
  return t.temaMesimit
    .filter(x => x.klase_id === klaseId && x.lende_id === lendeId)
    .sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.id - b.id));
}

// Kopjon temat (titull + datë + shënime) te klasat e zgjedhura, për të njëjtën lëndë.
// Temat që ekzistojnë tashmë te klasa e synuar (i njëjti titull + e njëjta datë) anashkalohen,
// që të mos dyfishohen nëse kopjimi bëhet dy herë. Kthen {shtuar, anashkaluar}.
export async function kopjoTematTeKlasat(temat, klasatSynim, lendeId) {
  const t = await merrTe(['temaMesimit']);
  const perdorur = new Set(t.temaMesimit.map(x => x.id));
  const celes = x => `${x.klase_id}|${x.lende_id}|${x.data}|${(x.tema_mesimore || '').trim().toLowerCase()}`;
  const ekzistuese = new Set(t.temaMesimit.map(celes));
  let shtuar = 0, anashkaluar = 0;
  for (const k of klasatSynim) {
    for (const tema of temat) {
      const rresht = {
        klase_id: k.id, lende_id: lendeId, vit_shkollor_id: k.vit_shkollor_id,
        data: tema.data, tema_mesimore: tema.tema_mesimore, shenime: tema.shenime || '',
      };
      if (ekzistuese.has(celes(rresht))) { anashkaluar++; continue; }
      let id = idENre();
      while (perdorur.has(id)) id -= 1;
      perdorur.add(id);
      await ruaj('temaMesimit', { ...rresht, id, krijuar_me: new Date().toISOString() });
      ekzistuese.add(celes(rresht));
      shtuar++;
    }
  }
  return { shtuar, anashkaluar };
}

// Shton shumë tema njëherësh (nga importimi i një skedari). Anashkalon ato që ekzistojnë tashmë
// te kjo klasë (i njëjti titull + e njëjta datë). Kthen {shtuar, anashkaluar}.
export async function shtoTemaTeShumta({ klaseId, lendeId, vitId, temat }) {
  const t = await merrTe(['temaMesimit']);
  const perdorur = new Set(t.temaMesimit.map(x => x.id));
  const celes = (kl, le, d, tt) => `${kl}|${le}|${d}|${(tt || '').trim().toLowerCase()}`;
  const ekzistuese = new Set(t.temaMesimit.map(x => celes(x.klase_id, x.lende_id, x.data, x.tema_mesimore)));
  let shtuar = 0, anashkaluar = 0;
  for (const tema of temat) {
    const c = celes(klaseId, lendeId, tema.data, tema.titulli);
    if (ekzistuese.has(c)) { anashkaluar++; continue; }
    let id = idENre();
    while (perdorur.has(id)) id -= 1;
    perdorur.add(id);
    await ruaj('temaMesimit', {
      id, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId,
      data: tema.data, tema_mesimore: tema.titulli.trim(), shenime: '', krijuar_me: new Date().toISOString(),
    });
    ekzistuese.add(c);
    shtuar++;
  }
  return { shtuar, anashkaluar };
}

export async function perditesoTemenEKlases(id, { data, temaMesimore, shenime }) {
  const t = await merrTe(['temaMesimit']);
  const ekz = t.temaMesimit.find(x => x.id === id);
  if (!ekz) return;
  await ruaj('temaMesimit', {
    ...ekz, data: data || ekz.data,
    tema_mesimore: (temaMesimore || '').trim(), shenime: (shenime || '').trim()
  });
}

export async function fshiTemenEKlases(id) {
  await fshi('temaMesimit', id);
}

// ============== Regjistri (nota/mungesa) ==============
export async function merrGridinERegjistrit(klaseId, lendeId, periudha) {
  const [nxenesit, t] = await Promise.all([
    listoNxenesitEKlases(klaseId),
    merrTe(['regjistriKolonatDatash', 'regjistriHyrje', 'regjistriShenimeDate', 'temaMesimit'])
  ]);
  const kolonat = t.regjistriKolonatDatash.filter(k => k.klase_id === klaseId && k.lende_id === lendeId);
  const set = new Set(kolonat.filter(k => k.periudha === periudha).map(k => k.data));
  // Datat e temave (seksioni Tema) shfaqen automatikisht si kolona në Regjistër, në periudhën
  // sipas muajit, përveç nëse data ka tashmë kolonë në një periudhë tjetër.
  const tjeraKolona = new Set(kolonat.filter(k => k.periudha !== periudha).map(k => k.data));
  for (const tm of t.temaMesimit || []) {
    if (tm.klase_id !== klaseId || tm.lende_id !== lendeId || !tm.data) continue;
    const muaji = parseInt(String(tm.data).slice(5, 7), 10);
    if (muaji && periudhaPerMuaj(muaji) === periudha && !tjeraKolona.has(tm.data)) set.add(tm.data);
  }
  const datat = [...set].sort();
  const datatTema = (t.temaMesimit || []).filter(tm => tm.klase_id === klaseId && tm.lende_id === lendeId).map(tm => tm.data);
  const hyrjet = filtroPer(t.regjistriHyrje, klaseId, lendeId, periudha);
  const shenimetDatash = filtroPer(t.regjistriShenimeDate, klaseId, lendeId, periudha);
  const rreshtat = nxenesit.map(nx => ({
    nxenes: nx,
    hyrjet: hyrjet.filter(h => h.nxenes_id === nx.id),
    shenimetDatash: shenimetDatash.filter(s => s.nxenes_id === nx.id)
  }));
  return { datat, datatTema, rreshtat };
}

// vlera: '1'-'10' (notë) ose 'M' (mungesë) — fusha "lloji" ("note"/"mungese") e tabelës
// regjistri_hyrje e desktop-it ESHTE E DETYRUESHME (NOT NULL), prandaj e vendosim gjithmonë.
export async function vendosHyrje({ nxenesId, klaseId, lendeId, vitId, periudha, data, vlera }) {
  const t = await merrTe(['regjistriHyrje']);
  const ekzistuesja = t.regjistriHyrje.find(h =>
    h.nxenes_id === nxenesId && h.klase_id === klaseId && h.lende_id === lendeId &&
    h.vit_shkollor_id === vitId && h.periudha === periudha && h.data === data);
  if (!vlera) {
    if (ekzistuesja) await fshi('regjistriHyrje', ekzistuesja.id);
    return null;
  }
  const lloji = vlera.toUpperCase() === 'M' ? 'mungese' : 'note';
  const rreshti = ekzistuesja
    ? { ...ekzistuesja, vlera, lloji }
    : { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId, periudha, data, lloji, vlera };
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

// ============== Notat Përfundimtare (NJË rresht për nxënës+lëndë+vit — JO për periudhë; vetë
// periudha përcakton VETËM cilat 2 kolona (p{1,2,3}_nvv / p{1,2,3}_nvt) janë të editueshme) ==============
const FUSHAT_E_LEJUARA_NOTA = [
  'p1_nvv', 'p1_nvt', 'p2_nvv', 'p2_nvt', 'p3_nvv', 'p3_nvt',
  'vjetore_nvv', 'vjetore_nvt', 'vjetore_nvp', 'nota_perfundimtare'
];

export async function merrNotatPerfundimtare(klaseId, lendeId) {
  const [nxenesit, t] = await Promise.all([
    listoNxenesitEKlases(klaseId),
    merrTe(['notatPerfundimtare'])
  ]);
  const notat = t.notatPerfundimtare.filter(n => n.klase_id === klaseId && n.lende_id === lendeId);
  return nxenesit.map(nx => ({
    nxenes: nx,
    nota: notat.find(n => n.nxenes_id === nx.id) || null
  }));
}

async function merrOseKrijoRreshtinENotave(nxenesId, klaseId, lendeId, vitId) {
  const t = await merrTe(['notatPerfundimtare']);
  return t.notatPerfundimtare.find(n => n.nxenes_id === nxenesId && n.klase_id === klaseId && n.lende_id === lendeId && n.vit_shkollor_id === vitId)
    || { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, lende_id: lendeId, vit_shkollor_id: vitId };
}

// Vendos NJË fushë të vetme (si /nota-perfundimtare e desktop-it), pastaj rillogarit automatikisht
// "vjetore_nvv/nvt" (mesatarja e p1/p2/p3) dhe "nota_perfundimtare" (formula zyrtare: nvv×0.4 +
// nvt×0.4 + nvp×0.2), që vlerat e ruajtura të jenë GJITHMONË po ato që do të llogariste desktopi.
export async function ruajFushenENotesPerfundimtare({ nxenesId, klaseId, lendeId, vitId, fusha, vlera }) {
  if (!FUSHAT_E_LEJUARA_NOTA.includes(fusha)) throw new Error('Fushë e panjohur: ' + fusha);
  let rreshti = await merrOseKrijoRreshtinENotave(nxenesId, klaseId, lendeId, vitId);
  rreshti = { ...rreshti, [fusha]: vlera || null };
  await ruaj('notatPerfundimtare', rreshti);
  if (fusha.startsWith('p')) await rillogaritNotenVjetore(nxenesId, klaseId, lendeId, vitId);
  else await rillogaritPerfundimin(nxenesId, klaseId, lendeId, vitId);
  return merrOseKrijoRreshtinENotave(nxenesId, klaseId, lendeId, vitId);
}

function mesatarja(...vlerat) {
  const numra = vlerat.map(v => parseFloat(v)).filter(v => !isNaN(v));
  return numra.length > 0 ? String(Math.round(numra.reduce((a, b) => a + b, 0) / numra.length)) : null;
}

async function rillogaritNotenVjetore(nxenesId, klaseId, lendeId, vitId) {
  let r = await merrOseKrijoRreshtinENotave(nxenesId, klaseId, lendeId, vitId);
  r = { ...r, vjetore_nvv: mesatarja(r.p1_nvv, r.p2_nvv, r.p3_nvv), vjetore_nvt: mesatarja(r.p1_nvt, r.p2_nvt, r.p3_nvt) };
  await ruaj('notatPerfundimtare', r);
  await rillogaritPerfundimin(nxenesId, klaseId, lendeId, vitId);
}

// Formula zyrtare (njësoj si desktop-i): (NVV×0.4) + (NVT×0.4) + (NVP×0.2), e rrumbullakosur
async function rillogaritPerfundimin(nxenesId, klaseId, lendeId, vitId) {
  let r = await merrOseKrijoRreshtinENotave(nxenesId, klaseId, lendeId, vitId);
  const nvv = parseFloat(r.vjetore_nvv), nvt = parseFloat(r.vjetore_nvt), nvp = parseFloat(r.vjetore_nvp);
  const perfundimtare = (!isNaN(nvv) && !isNaN(nvt) && !isNaN(nvp)) ? String(Math.round(nvv * 0.4 + nvt * 0.4 + nvp * 0.2)) : null;
  await ruaj('notatPerfundimtare', { ...r, nota_perfundimtare: perfundimtare });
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

// E RËNDËSISHME: RUAJ fushat ekzistuese (p.sh. mesues_id/mesues_emri të ardhura nga desktop-i),
// mos i mbishkruaj me vetëm {id, emri} — ndryshe humbasin në eksportimin e ardhshëm të backup-it.
export async function riemertoLenden(id, emri) {
  const t = await merrTe(['lendet']);
  const ekzistuesja = t.lendet.find(l => l.id === id);
  await ruaj('lendet', { ...(ekzistuesja || {}), id, emri: emri.trim() });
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
    .sort((a, b) => a.emri.localeCompare(b.emri, 'sq') || (a.mbiemri || '').localeCompare(b.mbiemri || '', 'sq'));
}

// Fushat shtesë përdorin të njëjtat kolona si desktop-i (amze = ID/amza, data_lindjes, vendlindja,
// adresa, emri_prindit = atësia, telefoni_prindit, gjinia 'M'/'F'), që backup-i të shkojë në të dy drejtimet.
const FUSHAT_SHTESE = ['amze', 'data_lindjes', 'vendlindja', 'adresa', 'emri_prindit', 'telefoni_prindit', 'gjinia'];
function pastroShtesat(f = {}) {
  const r = {};
  for (const k of FUSHAT_SHTESE) if (k in f) r[k] = typeof f[k] === 'string' ? f[k].trim() : (f[k] ?? '');
  return r;
}

export async function shtoNxenesin({ emri, mbiemri, ...shtese }) {
  const rreshti = { id: idENre(), emri: emri.trim(), mbiemri: (mbiemri || '').trim(), ...pastroShtesat(shtese) };
  await ruaj('nxenesit', rreshti);
  return rreshti;
}

// RUAJ fushat ekzistuese (amzë, datëlindja, adresa, emri/telefoni i prindit, gjinia — të ardhura
// nga desktop-i) — mos i mbishkruaj me vetëm {id, emri, mbiemri}.
export async function perditesoNxenesin(id, { emri, mbiemri, ...shtese }) {
  const t = await merrTe(['nxenesit']);
  const ekzistuesi = t.nxenesit.find(n => n.id === id);
  await ruaj('nxenesit', { ...(ekzistuesi || {}), id, emri: emri.trim(), mbiemri: (mbiemri || '').trim(), ...pastroShtesat(shtese) });
}

export async function fshiNxenesin(id) {
  const t = await merrTe(['caktimetKlase']);
  for (const c of t.caktimetKlase.filter(c => c.nxenes_id === id)) await fshi('caktimetKlase', c.id);
  await fshi('nxenesit', id);
}

// Çdo nxënës mund të jetë NË VETËM NJË klasë për një vit shkollor të caktuar — pikërisht siç e
// kufizon desktopi (UNIQUE(nxenes_id, vit_shkollor_id) te tabela caktimet_klase). Prandaj këtu
// zgjedhja është NJË klasë e vetme, jo listë — që mos krijohen rreshta që desktopi do t'i
// refuzonte (ose do t'i mbishkruante në heshtje) gjatë rikthimit të backup-it.
export async function vendosKlasenENxenesit(nxenesId, klaseId) {
  const t = await merrTe(['caktimetKlase', 'klasat']);
  for (const c of t.caktimetKlase.filter(c => c.nxenes_id === nxenesId)) await fshi('caktimetKlase', c.id);
  if (!klaseId) return;
  const klase = t.klasat.find(k => k.id === klaseId);
  if (!klase) return;
  await ruaj('caktimetKlase', { id: idENre(), nxenes_id: nxenesId, klase_id: klaseId, vit_shkollor_id: klase.vit_shkollor_id });
}

// Shton shumë nxënës menjëherë në një klasë (import nga skedar). Renditja alfabetike del vetvetiu
// nga listoNxenesitEKlases. Rikthen numrin e shtuar.
export async function shtoNxenesTeShumte(klaseId, lista) {
  let shtuar = 0;
  for (const n of lista) {
    if (!n.emri || !n.emri.trim()) continue;
    const r = await shtoNxenesin({ emri: n.emri, mbiemri: n.mbiemri });
    await vendosKlasenENxenesit(r.id, klaseId);
    shtuar++;
  }
  return shtuar;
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

export { TE_GJITHA };
