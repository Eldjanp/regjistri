import React, { useEffect, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import { merrNotatPerfundimtare, ruajNotenPerfundimtare } from '../../lib/data';

const SHKALLA = ['4', '5', '6', '7', '8', '9', '10'];
const FUSHAT = [
  { kyci: 'nvv', etiketa: 'NVv' },
  { kyci: 'ntp_dp', etiketa: 'NTp/Dp' },
  { kyci: 'nvp', etiketa: 'NVp' }
];

export default function TabNotat({ klaseId, lendeId, vitId, periudha }) {
  const [rreshtat, setRreshtat] = useState(null);
  const [duke, setDuke] = useState(null); // { nxenesId, fusha, etiketa }

  async function ringarko() {
    setRreshtat(await merrNotatPerfundimtare(klaseId, lendeId, periudha));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, periudha]);

  async function vendos(vlera) {
    if (!duke) return;
    await ruajNotenPerfundimtare({ nxenesId: duke.nxenesId, klaseId, lendeId, vitId, periudha, fusha: duke.fusha, vlera: vlera || null });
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
              <th>Nxënësi</th>
              {FUSHAT.map(f => <th key={f.kyci}>{f.etiketa}</th>)}
            </tr>
          </thead>
          <tbody>
            {rreshtat.map(r => (
              <tr key={r.nxenes.id}>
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
