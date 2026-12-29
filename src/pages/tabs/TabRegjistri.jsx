import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Fletushke from '../../components/Fletushke';
import ImportoNxenes from '../../components/ImportoNxenes';
import { merrGridinERegjistrit, vendosHyrje, shtoKolonaDate, fshiKolonenEDates } from '../../lib/data';
import { shfaqDitMuaj, parseDataFleksibel, sotISO } from '../../lib/datat';

const SHKALLA = ['4', '5', '6', '7', '8', '9', '10'];

export default function TabRegjistri({ klaseId, lendeId, vitId, periudha, vitEmri }) {
  const [gridi, setGridi] = useState(null);
  const [dukeShtoDate, setDukeShtoDate] = useState(false);
  const [dataEre, setDataEre] = useState('');
  const [qeliza, setQeliza] = useState(null); // { nxenesId, data }
  const [dukeImportuar, setDukeImportuar] = useState(false);
  const [kryeCel, setKryeCel] = useState(null);
  useEffect(() => { setKryeCel(document.getElementById('krye-veprime')); }, []);

  async function ringarko() {
    setGridi(await merrGridinERegjistrit(klaseId, lendeId, periudha));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, periudha]);

  async function shtoDaten() {
    const dataISO = parseDataFleksibel(dataEre, vitEmri) || sotISO();
    await shtoKolonaDate({ klaseId, lendeId, vitId, periudha, data: dataISO });
    setDataEre(''); setDukeShtoDate(false);
    ringarko();
  }

  async function fshiDaten(data) {
    if ((gridi.datatTema || []).includes(data)) {
      alert('Kjo datë vjen nga seksioni Tema. Për ta hequr, fshije ose ndryshoje temën përkatëse te Tema.');
      return;
    }
    if (!confirm(`Fshi kolonën e datës ${shfaqDitMuaj(data)} dhe gjithë notat e saj?`)) return;
    await fshiKolonenEDates(klaseId, lendeId, periudha, data);
    ringarko();
  }

  async function vendosVleren(vlera) {
    if (!qeliza) return;
    await vendosHyrje({ nxenesId: qeliza.nxenesId, klaseId, lendeId, vitId, periudha, data: qeliza.data, vlera });
    setQeliza(null);
    ringarko();
  }

  if (gridi === null) return <div className="bosh-info">Duke u ngarkuar…</div>;
  // Butonat jashtë tabelës: në krye të faqes, pranë emrit të lëndës/klasës (që të mos mbulojnë nxënësin e fundit)
  const butonatKrye = kryeCel && createPortal(
    <>
      {gridi.rreshtat.length > 0 && <button className="krye-veprim" onClick={() => setDukeShtoDate(true)} aria-label="Shto datë">+ Datë</button>}
      <button className="krye-veprim" onClick={() => setDukeImportuar(true)} aria-label="Importo nxënës nga skedar">⬆ Nxënës</button>
    </>, kryeCel);
  const panelImporti = dukeImportuar && (
    <ImportoNxenes klaseId={klaseId} onMbyll={() => setDukeImportuar(false)} onPerfunduar={ringarko} />
  );
  if (gridi.rreshtat.length === 0) {
    return (
      <>
        <div className="bosh-info">
          Kjo klasë s'ka ende nxënës.
          <button className="buton-plote" style={{ marginTop: 16 }} onClick={() => setDukeImportuar(true)}>⬆ Importo listën e nxënësve nga skedar</button>
        </div>
        {panelImporti}
        {butonatKrye}
      </>
    );
  }

  return (
    <>
      <div className="mbeshtjellesi-tabele">
        <table className="regjistri-tabele">
          <thead>
            <tr>
              <th className="kolona-nr">Nr.</th>
              <th>Emri</th>
              {gridi.datat.map(d => (
                <th key={d} onClick={() => fshiDaten(d)}>{shfaqDitMuaj(d)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gridi.rreshtat.map((r, i) => (
              <tr key={r.nxenes.id}>
                <td className="kolona-nr">{i + 1}</td>
                <td>{r.nxenes.emri} {r.nxenes.mbiemri}</td>
                {gridi.datat.map(d => {
                  const h = r.hyrjet.find(x => x.data === d);
                  return (
                    <td key={d} onClick={() => setQeliza({ nxenesId: r.nxenes.id, data: d })}>
                      <span className="qeliza-vlere">{h ? h.vlera : '–'}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {gridi.datat.length === 0 && (
        <div className="bosh-info">S'ka ende asnjë datë e shtuar. Prek "+ Datë" lart për ta shtuar.</div>
      )}

      {butonatKrye}
      {panelImporti}

      {dukeShtoDate && (
        <Fletushke titulli="Shto Datë të Re" onMbyll={() => setDukeShtoDate(false)}>
          <div className="fusha">
            <label>Data (dt.muaj ose dt.muaj.vit)</label>
            <input autoFocus value={dataEre} onChange={e => setDataEre(e.target.value)} placeholder="p.sh. 04.12" inputMode="numeric" />
          </div>
          <button className="buton-plote" onClick={shtoDaten}>Shto</button>
        </Fletushke>
      )}

      {qeliza && (
        <Fletushke titulli={`${shfaqDitMuaj(qeliza.data)} — vendos vlerën`} onMbyll={() => setQeliza(null)}>
          <div className="rrjeti-shkalla">
            {SHKALLA.map(v => <button key={v} onClick={() => vendosVleren(v)}>{v}</button>)}
            <button className="m" onClick={() => vendosVleren('M')}>M</button>
          </div>
          <button className="buton-sekondar" onClick={() => vendosVleren('')}>Fshi Vlerën</button>
        </Fletushke>
      )}
    </>
  );
}
