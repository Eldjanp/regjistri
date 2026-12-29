import React, { useRef, useState } from 'react';
import Fletushke from './Fletushke';
import { lexoSkedarin, analizoNxenesit } from '../lib/importoTema';
import { listoNxenesitEKlases, shtoNxenesTeShumte } from '../lib/data';

const pa = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

// Importimi i listës së nxënësve nga foto / Word / Excel / PDF / CSV / TXT te një klasë.
// Hapi 1: zgjidhet skedari. Hapi 2: rishikohen emrat (mund të korrigjohen). Hapi 3: importohen.
export default function ImportoNxenes({ klaseId, onMbyll, onPerfunduar }) {
  const inputSkedari = useRef(null);
  const [imp, setImp] = useState({ faza: 'zgjedh' });

  async function shenoEkzistuesit(items) {
    const ekz = await listoNxenesitEKlases(klaseId);
    const set = new Set();
    for (const n of ekz) { set.add(pa(`${n.emri} ${n.mbiemri}`)); set.add(pa(`${n.mbiemri} ${n.emri}`)); }
    return items.map(i => {
      const ekziston = set.has(pa(`${i.emri} ${i.mbiemri}`));
      return { ...i, ekziston, zgjedhur: !ekziston };
    });
  }

  async function zgjidhurSkedar(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setImp({ faza: 'duke', emri: file.name, progresi: null });
    try {
      const { rreshta, tekstiIPlote, detaje } = await lexoSkedarin(file, p => setImp(x => x && ({ ...x, progresi: p })));
      const items = await shenoEkzistuesit(analizoNxenesit(rreshta));
      setImp({ faza: 'rishikim', emri: file.name, tekstiIPlote, detaje, mbiemriPare: null, items });
    } catch (err) {
      setImp({ faza: 'gabim', emri: file.name, mesazhi: err && err.message ? err.message : String(err) });
    }
  }

  async function rianalizo(mbiemriPare = imp.mbiemriPare) {
    const rreshta = imp.tekstiIPlote.split(/\r?\n/).map(l => l.split(' | '));
    const items = await shenoEkzistuesit(analizoNxenesit(rreshta, { mbiemriPare }));
    setImp(x => ({ ...x, mbiemriPare, items }));
  }

  const ndrysho = (id, nd) => setImp(x => ({ ...x, items: x.items.map(i => i.id === id ? { ...i, ...nd } : i) }));

  async function importo() {
    const zgjedhur = imp.items.filter(i => i.zgjedhur && i.emri.trim());
    if (!zgjedhur.length) return;
    const shtuar = await shtoNxenesTeShumte(klaseId, zgjedhur);
    setImp({ faza: 'perfunduar', shtuar });
    onPerfunduar && onPerfunduar();
  }

  const nrZgjedhur = imp.items ? imp.items.filter(i => i.zgjedhur && i.emri.trim()).length : 0;

  return (
    <Fletushke titulli="Importo nxënës nga skedar" onMbyll={onMbyll}>
      <input ref={inputSkedari} type="file" hidden onChange={zgjidhurSkedar} />

      {imp.faza === 'zgjedh' && (
        <>
          <div className="importo-info">
            Zgjidh një foto, Word, Excel, PDF, CSV ose TXT me listën e nxënësve. Emrat shtohen në këtë klasë
            dhe renditen alfabetikisht, njësoj si në klasat e tjera.
          </div>
          <button className="buton-plote" onClick={() => inputSkedari.current && inputSkedari.current.click()}>Zgjidh skedarin</button>
        </>
      )}

      {imp.faza === 'duke' && (
        <div className="importo-duke">
          Duke lexuar "{imp.emri}"…
          {typeof imp.progresi === 'number' && <div className="importo-bar"><div style={{ width: `${Math.round(imp.progresi * 100)}%` }} /></div>}
          <small>Leximi i fotove mund të zgjasë disa sekonda.</small>
        </div>
      )}

      {imp.faza === 'gabim' && (
        <>
          <div className="rezultat-kopjo" style={{ background: "#FFF5F5", color: "#C92A2A" }}>{imp.mesazhi}</div>
          <button className="buton-plote" onClick={() => setImp({ faza: 'zgjedh' })}>Provo përsëri</button>
        </>
      )}

      {imp.faza === 'perfunduar' && (
        <>
          <div className="rezultat-kopjo">U shtuan {imp.shtuar} nxënës në këtë klasë. Ata shfaqen tani edhe te moduli kryesor "Nxënësit".</div>
          <button className="buton-plote" onClick={onMbyll}>Mbyll</button>
        </>
      )}

      {imp.faza === 'rishikim' && (
        <>
          <div className="importo-info">
            {imp.items.length
              ? `U gjetën ${imp.items.length} nxënës në "${imp.emri}". Kontrolloji, korrigjo emrat dhe hiq shenjën te ata që s'i do.`
              : `S'u gjet asnjë emër në "${imp.emri}". Shiko tekstin e lexuar më poshtë.`}
          </div>
          <div className="zgjedhje-kopjo">
            <button className={imp.mbiemriPare !== true ? 'aktiv' : ''} onClick={() => rianalizo(false)}>Emri Mbiemri</button>
            <button className={imp.mbiemriPare === true ? 'aktiv' : ''} onClick={() => rianalizo(true)}>Mbiemri Emri</button>
          </div>
          <div className="importo-lista">
            {imp.items.map((i, k) => (
              <div key={i.id} className={`importo-rresht ${i.zgjedhur ? '' : 'joaktiv'}`}>
                <input type="checkbox" checked={i.zgjedhur} onChange={e => ndrysho(i.id, { zgjedhur: e.target.checked })} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="importo-nx-emrat">
                    <input value={i.emri} placeholder="Emri" onChange={e => ndrysho(i.id, { emri: e.target.value })} />
                    <input value={i.mbiemri} placeholder="Mbiemri" onChange={e => ndrysho(i.id, { mbiemri: e.target.value })} />
                  </div>
                  {i.ekziston && <span className="importo-pa-date">ekziston tashmë në klasë</span>}
                  {!i.ekziston && i.dyshim && !i.mbiemri.trim() && <span className="importo-pa-date">pa mbiemër — kontrolloje</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="importo-teksti">
            <div className="importo-teksti-titull">
              {imp.tekstiIPlote.trim() ? 'Teksti i lexuar nga skedari (mund ta korrigjosh)' : 'Nuk u lexua asnjë tekst. Provo një foto më të qartë, ose shkruaj/ngjit emrat këtu, një për rresht:'}
            </div>
            <textarea rows={8} value={imp.tekstiIPlote} onChange={e => setImp(x => ({ ...x, tekstiIPlote: e.target.value }))} placeholder="Ana Hoxha" />
            <button className="buton-dyte" type="button" onClick={() => rianalizo()}>↻ Gjej emrat nga ky tekst</button>
            {!imp.tekstiIPlote.trim() && imp.detaje && (
              <details className="importo-detaje"><summary>Detaje teknike</summary><pre>{imp.detaje}</pre></details>
            )}
          </div>
          <button className="buton-plote" onClick={importo} disabled={!nrZgjedhur}>Importo {nrZgjedhur} nxënës</button>
        </>
      )}
    </Fletushke>
  );
}
