// Shtresë e thjeshtë mbi IndexedDB — e gjithë baza e të dhënave e aplikacionit Android
// qëndron brenda vetë telefonit/tabletit (pa server, pa internet). Format i të dhënave
// është i njëjtë me eksportimin JSON të aplikacionit desktop (backend/routes/backup.js),
// kështu që një backup i bërë në kompjuter importohet direkt këtu pa asnjë konvertim.

const DB_NAME = 'regjistri-shkollor';
const DB_VERSION = 4;

// Storet që eksportohen/importohen në backup-in JSON, njësoj si desktop-i. ("notaVjetore" nuk
// ekziston si tabelë në desktop — u hoq, pasi "nota vjetore" tani llogaritet nga fushat
// vjetore_nvv/vjetore_nvt/vjetore_nvp/nota_perfundimtare brenda vetë "notatPerfundimtare".
// "temaMesimit" është tabelë e re (edhe në desktop): ditar i lëndës PËR KLASË, e pakufizuar,
// e pavarur nga nxënësit — ndryshe nga "regjistriTemaShenime" e vjetër, që mbetet 1/nxënës/periudhë.)
export const STORES_BACKUP = [
  'viteShkollore',
  'klasat',
  'nxenesit',
  'caktimetKlase',
  'lendet',
  'regjistriHyrje',
  'regjistriKolonatDatash',
  'regjistriTemaShenime',
  'regjistriShenimeDate',
  'notatPerfundimtare',
  'orariMesimor',
  'temaMesimit'
];

// Storet lokale (vetëm në telefon) që NUK bëjnë pjesë te backup-i i përbashkët me desktop-in —
// llogaritë/përdoruesit e këtij aplikacioni mobil ruhen vetëm këtu, kurrë në backup-in e
// të dhënave shkollore (që mos u përziejnë kredencialet me të dhënat që shkojnë mbrapa-para).
export const STORES_LOKALE = ['perdoruesit'];

export const STORES = [...STORES_BACKUP, ...STORES_LOKALE];

let dbPromise = null;

function hapDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const emri of STORES) {
        if (!db.objectStoreNames.contains(emri)) {
          db.createObjectStore(emri, { keyPath: 'id' });
        }
      }
      // Hiq store-in e vjetër "notaVjetore" (ishte i trilluar, s'ekziston te desktop-i).
      if (db.objectStoreNames.contains('notaVjetore')) {
        db.deleteObjectStore('notaVjetore');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function merrTe(emriStores) {
  const db = await hapDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(emriStores, 'readonly');
    const rezultati = {};
    let mbetur = emriStores.length;
    if (mbetur === 0) return resolve(rezultati);
    for (const emri of emriStores) {
      const req = tx.objectStore(emri).getAll();
      req.onsuccess = () => {
        rezultati[emri] = req.result || [];
        mbetur--;
        if (mbetur === 0) resolve(rezultati);
      };
      req.onerror = () => reject(req.error);
    }
  });
}

export async function merrNjenen(emriStore) {
  const r = await merrTe([emriStore]);
  return r[emriStore];
}

// Zëvendëson TËRË përmbajtjen e çdo "store" me rreshtat e dhënë — përdoret nga importimi i
// backup-it, që puna e fillon gjithmonë nga e para, njësoj si rikthimi JSON në desktop.
export async function zevendesoGjithcka(tDhena) {
  const db = await hapDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES_BACKUP, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    for (const emri of STORES_BACKUP) {
      const store = tx.objectStore(emri);
      store.clear();
      const rreshtat = Array.isArray(tDhena[emri]) ? tDhena[emri] : [];
      for (const r of rreshtat) {
        if (r && r.id != null) store.put(r);
      }
    }
  });
}

export async function ruaj(emriStore, rreshti) {
  const db = await hapDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([emriStore], 'readwrite');
    tx.objectStore(emriStore).put(rreshti);
    tx.oncomplete = () => resolve(rreshti);
    tx.onerror = () => reject(tx.error);
  });
}

export async function fshi(emriStore, id) {
  const db = await hapDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([emriStore], 'readwrite');
    tx.objectStore(emriStore).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ID-të e reja gjenerohen lokalisht (numra negativë të vegjël të rastësishëm, që të mos
// përplasen kurrë me ID-të pozitive të njëra-numëruara që vijnë nga baza SQLite e desktop-it).
let idEFundit = 0;
export function idENre() {
  let id = Math.floor(Date.now() * 1000 + Math.random() * 1000);
  if (id <= idEFundit) id = idEFundit + 1; // asnjëherë dy ID të njëjta rresht (p.sh. import i shumë nxënësve)
  idEFundit = id;
  return -id;
}

export async function eksportoNeJSON() {
  const tDhena = await merrTe(STORES_BACKUP);
  tDhena.eksportuarMe = new Date().toISOString();
  tDhena.versioni = 4;
  return tDhena;
}
