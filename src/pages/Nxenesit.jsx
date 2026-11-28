import React, { useEffect, useState } from 'react';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import {
  listoTeGjithNxenesit, shtoNxenesin, perditesoNxenesin, fshiNxenesin,
  vendosKlasenENxenesit, listoKlasat
} from '../lib/data';

export default function Nxenesit() {
  const [nxenesit, setNxenesit] = useState(null);
  const [klasat, setKlasat] = useState([]);
  const [dukeShto, setDukeShto] = useState(false);
  const [perEdit, setPerEdit] = useState(null);

  async function ringarko() {
    setNxenesit(await listoTeGjithNxenesit());
    setKlasat(await listoKlasat());
  }
  useEffect(() => { ringarko(); }, []);

  return (
    <>
      <Krye titulli="Nxënësit" nentitulli={nxenesit ? `${nxenesit.length} nxënës` : ''} />
      <div className="permbajtja">
        {nxenesit === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {nxenesit && nxenesit.length === 0 && <div className="bosh-info">S'ka ende asnjë nxënës. Shto një më poshtë.</div>}
        {nxenesit && nxenesit.map((n, i) => (
          <button key={n.id} className="rreshti-lista" onClick={() => setPerEdit(n)}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <span className="numri-rendor">{i + 1}</span>
              <div>
                <div style={{ fontWeight: 700 }}>{n.emri} {n.mbiemri}</div>
                <div style={{ fontSize: 12, color: 'var(--tekst-zbehte)' }}>
                  {n.klasat.length > 0 ? n.klasat.map(k => k.emri).join(', ') : 'Pa klasë të caktuar'}
                </div>
              </div>
            </div>
            <span style={{ color: 'var(--tekst-zbehte)' }}>›</span>
          </button>
        ))}
        <button className="buton-plote" style={{ marginTop: 14 }} onClick={() => setDukeShto(true)}>+ Shto Nxënës</button>
      </div>

      {dukeShto && (
        <FormularNxenesi
          klasat={klasat}
          onMbyll={() => setDukeShto(false)}
          onRuajtur={() => { setDukeShto(false); ringarko(); }}
        />
      )}
      {perEdit && (
        <FormularNxenesi
          nxenesi={perEdit}
          klasat={klasat}
          onMbyll={() => setPerEdit(null)}
          onRuajtur={() => { setPerEdit(null); ringarko(); }}
          onFshive={() => { setPerEdit(null); ringarko(); }}
        />
      )}
    </>
  );
}

function FormularNxenesi({ nxenesi, klasat, onMbyll, onRuajtur, onFshive }) {
  const [emri, setEmri] = useState(nxenesi?.emri || '');
  const [mbiemri, setMbiemri] = useState(nxenesi?.mbiemri || '');
  // Vetëm NJË klasë e zgjedhur — njësoj si kufizimi i desktop-it (çdo nxënës i përket vetëm
  // një klase për vit shkollor, UNIQUE(nxenes_id, vit_shkollor_id)).
  const [klaseZgjedhur, setKlaseZgjedhur] = useState((nxenesi?.klasat || [])[0]?.id || null);

  function zgjidhKlasen(klaseId) {
    setKlaseZgjedhur(aktuale => (aktuale === klaseId ? null : klaseId));
  }

  async function ruaj() {
    if (!emri.trim()) return;
    let id = nxenesi?.id;
    if (nxenesi) {
      await perditesoNxenesin(nxenesi.id, { emri, mbiemri });
    } else {
      const r = await shtoNxenesin({ emri, mbiemri });
      id = r.id;
    }
    await vendosKlasenENxenesit(id, klaseZgjedhur);
    onRuajtur();
  }

  async function fshi() {
    if (!confirm(`Fshi nxënësin "${nxenesi.emri} ${nxenesi.mbiemri}"?`)) return;
    await fshiNxenesin(nxenesi.id);
    onFshive();
  }

  return (
    <Fletushke titulli={nxenesi ? 'Edito Nxënësin' : 'Nxënës i Ri'} onMbyll={onMbyll}>
      <div className="fusha"><label>Emri</label><input autoFocus value={emri} onChange={e => setEmri(e.target.value)} /></div>
      <div className="fusha"><label>Mbiemri</label><input value={mbiemri} onChange={e => setMbiemri(e.target.value)} /></div>
      <div className="fusha">
        <label>Klasa</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {klasat.map(k => (
            <button
              key={k.id}
              onClick={() => zgjidhKlasen(k.id)}
              style={{
                padding: '8px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13,
                border: '1.5px solid var(--kufi)',
                background: klaseZgjedhur === k.id ? 'var(--ngjyra-4)' : '#fff',
                color: klaseZgjedhur === k.id ? '#fff' : 'var(--tekst)'
              }}
            >
              {k.emri}
            </button>
          ))}
          {klasat.length === 0 && <span style={{ fontSize: 13, color: 'var(--tekst-zbehte)' }}>S'ka ende asnjë klasë.</span>}
        </div>
      </div>
      <button className="buton-plote" onClick={ruaj}>Ruaj</button>
      {nxenesi && (
        <button className="buton-sekondar" style={{ marginTop: 12, color: '#C92A2A', borderColor: '#FFC9C9' }} onClick={fshi}>
          Fshi Nxënësin
        </button>
      )}
    </Fletushke>
  );
}
