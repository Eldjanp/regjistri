import React, { useEffect, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import { merrTemat, shtoTeme, fshiTemen } from '../../lib/data';
import { shfaqDataPlote, parseDataFleksibel, sotISO } from '../../lib/datat';

const NGJYRA_PIKE = ['#FF6B6B', '#FFB03A', '#2EC4B6', '#5C7CFA', '#C965D9'];

export default function TabTemat({ klaseId, lendeId, vitId, periudha, vitEmri }) {
  const [temat, setTemat] = useState(null);
  const [duke, setDuke] = useState(false);
  const [titulliTeme, setTitulliTeme] = useState('');
  const [dataTeme, setDataTeme] = useState('');

  async function ringarko() {
    setTemat(await merrTemat(klaseId, lendeId, periudha));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, periudha]);

  async function ruaj() {
    const dataISO = parseDataFleksibel(dataTeme, vitEmri) || sotISO();
    if (!titulliTeme.trim()) return;
    await shtoTeme({ klaseId, lendeId, vitId, periudha, data: dataISO, temaMesimore: titulliTeme.trim() });
    setTitulliTeme(''); setDataTeme(''); setDuke(false);
    ringarko();
  }

  return (
    <>
      {temat === null && <div className="bosh-info">Duke u ngarkuar…</div>}
      {temat && temat.length === 0 && (
        <div className="bosh-info">S'ka ende asnjë temë të shtuar për këtë periudhë. Prek "+" për të shtuar.</div>
      )}
      {temat && temat.length > 0 && (
        <div className="lista-temash">
          {temat.map((t, i) => (
            <div key={t.id} className="rreshti-teme" onClick={() => { if (confirm('Fshi këtë temë?')) fshiTemen(t.id).then(ringarko); }}>
              <span className="pike-ngjyre" style={{ background: NGJYRA_PIKE[i % NGJYRA_PIKE.length] }} />
              <div>
                <div className="tema-teksti">{t.tema_mesimore}</div>
                <div className="tema-data">{shfaqDataPlote(t.data)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <button className="fab" onClick={() => setDuke(true)}>+</button>
      {duke && (
        <Fletushke titulli="Shto Temë" onMbyll={() => setDuke(false)}>
          <div className="fusha">
            <label>Titulli i temës</label>
            <input autoFocus value={titulliTeme} onChange={e => setTitulliTeme(e.target.value)} placeholder="P.sh. Formatimi i tekstit" />
          </div>
          <div className="fusha">
            <label>Data (dt.muaj ose dt.muaj.vit)</label>
            <input value={dataTeme} onChange={e => setDataTeme(e.target.value)} placeholder="p.sh. 04.12" inputMode="numeric" />
          </div>
          <button className="buton-plote" onClick={ruaj}>Ruaj</button>
        </Fletushke>
      )}
    </>
  );
}
