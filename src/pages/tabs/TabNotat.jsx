import React, { useEffect, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import { merrNotatPerfundimtare, ruajFushenENotesPerfundimtare } from '../../lib/data';

const SHKALLA = ['4', '5', '6', '7', '8', '9', '10'];

// Vetëm 2 kolona për periudhë — Nvv (vlerësim i vazhduar) dhe Ntv (vlerësim me test) — njësoj
// si desktop-i (p{1,2,3}_nvv / p{1,2,3}_nvt). Këto vlera përdoren më pas te "Nota Vjetore".
export default function TabNotat({ klaseId, lendeId, vitId, periudha }) {
  const [rreshtat, setRreshtat] = useState(null);
  const [duke, setDuke] = useState(null); // { nxenesId, fusha, etiketa }

  const fushaNvv = `${periudha}_nvv`;
  const fushaNtv = `${periudha}_nvt`;
  const FUSHAT = [
    { kyci: fushaNvv, etiketa: 'Nvv' },
    { kyci: fushaNtv, etiketa: 'Ntv' }
  ];

  async function ringarko() {
    setRreshtat(await merrNotatPerfundimtare(klaseId, lendeId));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, periudha]);

  async function vendos(vlera) {
    if (!duke) return;
    await ruajFushenENotesPerfundimtare({ nxenesId: duke.nxenesId, klaseId, lendeId, vitId, fusha: duke.fusha, vlera: vlera || null });
    setDuke(null);
    ringarko();
  }

  if (rreshtat === null) return <div className="bosh-info">Duke u ngarkuar…</div>;
  if (rreshtat.length === 0) return <div className="bosh-info">Kjo klasë s'ka ende nxënës në të dhënat e importuara.</div>;

  return (
    <>
      <div className="mbeshtjellesi-tabele">
        <table className="regjistri-tabele">
          <thead>
            <tr>
              <th className="kolona-nr">Nr.</th>
              <th>Nxënësi</th>
              {FUSHAT.map(f => <th key={f.kyci}>{f.etiketa}</th>)}
            </tr>
          </thead>
          <tbody>
            {rreshtat.map((r, i) => (
              <tr key={r.nxenes.id}>
                <td className="kolona-nr">{i + 1}</td>
                <td>{r.nxenes.emri} {r.nxenes.mbiemri}</td>
                {FUSHAT.map(f => (
                  <td key={f.kyci} onClick={() => setDuke({ nxenesId: r.nxenes.id, fusha: f.kyci, etiketa: f.etiketa })}>
                    <span className="qeliza-vlere">{(r.nota && r.nota[f.kyci]) || '–'}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {duke && (
        <Fletushke titulli={`Vendos ${duke.etiketa}`} onMbyll={() => setDuke(null)}>
          <div className="rrjeti-shkalla">
            {SHKALLA.map(v => <button key={v} onClick={() => vendos(v)}>{v}</button>)}
          </div>
          <button className="buton-sekondar" onClick={() => vendos('')}>Fshi Vlerën</button>
        </Fletushke>
      )}
    </>
  );
}
