import React, { useEffect, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import { merrTemenEKlases, ruajTemenENxenesit } from '../../lib/data';
import { shfaqDataPlote, parseDataFleksibel, sotISO } from '../../lib/datat';

// NJË rresht për NXËNËS (jo një listë e përbashkët klase), njësoj si tabela "regjistri_tema_shenime"
// e desktop-it (nxenes_id, data, tema_mesimore, shenime — një i vetëm për çdo periudhë).
export default function TabTemat({ klaseId, lendeId, vitId, periudha, vitEmri }) {
  const [rreshtat, setRreshtat] = useState(null);
  const [duke, setDuke] = useState(null); // nxenesId
  const [titulliTeme, setTitulliTeme] = useState('');
  const [dataTeme, setDataTeme] = useState('');
  const [shenimeTeme, setShenimeTeme] = useState('');

  async function ringarko() {
    setRreshtat(await merrTemenEKlases(klaseId, lendeId, periudha));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, periudha]);

  function hap(r) {
    setDuke(r.nxenes.id);
    setTitulliTeme(r.temaShenime ? r.temaShenime.tema_mesimore || '' : '');
    setDataTeme(r.temaShenime && r.temaShenime.data ? shfaqDataPlote(r.temaShenime.data) : '');
    setShenimeTeme(r.temaShenime ? r.temaShenime.shenime || '' : '');
  }

  async function ruaj() {
    if (!duke) return;
    const dataISO = parseDataFleksibel(dataTeme, vitEmri) || sotISO();
    await ruajTemenENxenesit({
      nxenesId: duke, klaseId, lendeId, vitId, periudha,
      data: dataISO, temaMesimore: titulliTeme.trim(), shenime: shenimeTeme.trim()
    });
    setDuke(null);
    ringarko();
  }

  if (rreshtat === null) return <div className="bosh-info">Duke u ngarkuar…</div>;
  if (rreshtat.length === 0) return <div className="bosh-info">Kjo klasë s'ka ende nxënës në të dhënat e importuara.</div>;

  return (
    <>
      <div className="lista-temash">
        {rreshtat.map(r => (
          <div key={r.nxenes.id} className="rreshti-teme" onClick={() => hap(r)}>
            <span className="pike-ngjyre" style={{ background: r.temaShenime && r.temaShenime.tema_mesimore ? '#2EC4B6' : '#C9CDD6' }} />
            <div>
              <div className="tema-teksti">{r.nxenes.emri} {r.nxenes.mbiemri}</div>
              <div className="tema-data">
                {r.temaShenime && r.temaShenime.tema_mesimore
                  ? `${r.temaShenime.tema_mesimore}${r.temaShenime.data ? ' · ' + shfaqDataPlote(r.temaShenime.data) : ''}`
                  : 'Pa temë të vendosur'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {duke && (
        <Fletushke titulli="Tema Mësimore" onMbyll={() => setDuke(null)}>
          <div className="fusha">
            <label>Titulli i temës</label>
            <input autoFocus value={titulliTeme} onChange={e => setTitulliTeme(e.target.value)} placeholder="P.sh. Formatimi i tekstit" />
          </div>
          <div className="fusha">
            <label>Data (dt.muaj ose dt.muaj.vit)</label>
            <input value={dataTeme} onChange={e => setDataTeme(e.target.value)} placeholder="p.sh. 04.12" inputMode="numeric" />
          </div>
          <div className="fusha">
            <label>Shënime (opsionale)</label>
            <input value={shenimeTeme} onChange={e => setShenimeTeme(e.target.value)} placeholder="Shënime shtesë" />
          </div>
          <button className="buton-plote" onClick={ruaj}>Ruaj</button>
        </Fletushke>
      )}
    </>
  );
}
