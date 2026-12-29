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
  const [filtri, setFiltri] = useState('te-gjithe'); // 'te-gjithe' | 'pa-klase' | id klase
  const [kerko, setKerko] = useState('');

  async function ringarko() {
    setNxenesit(await listoTeGjithNxenesit());
    setKlasat(await listoKlasat());
  }
  useEffect(() => { ringarko(); }, []);

  const pa = x => (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const klasatRend = [...klasat].sort((a, b) => (a.niveli || 0) - (b.niveli || 0) || a.emri.localeCompare(b.emri, 'sq', { numeric: true }));
  const nrNeKlase = id => (nxenesit || []).filter(n => n.klasat.some(k => k.id === id)).length;
  const paKlase = (nxenesit || []).filter(n => n.klasat.length === 0).length;
  const dukshem = (nxenesit || [])
    .filter(n => filtri === 'te-gjithe' ? true : filtri === 'pa-klase' ? n.klasat.length === 0 : n.klasat.some(k => k.id === filtri))
    .filter(n => !kerko.trim() || pa(`${n.emri} ${n.mbiemri}`).includes(pa(kerko.trim())));
  const shkurt = emri => (emri || '').replace(/^\s*klasa\s*/i, '');

  return (
    <>
      <Krye titulli="Nxënësit" nentitulli={nxenesit ? (dukshem.length === nxenesit.length ? `${nxenesit.length} nxënës` : `${dukshem.length} nga ${nxenesit.length} nxënës`) : ''} />
      <div className="permbajtja">
        {nxenesit === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {nxenesit && nxenesit.length === 0 && <div className="bosh-info">S'ka ende asnjë nxënës. Shto një më poshtë.</div>}
        {nxenesit && nxenesit.length > 0 && (
          <>
            <input className="kerko-nxenes" type="search" placeholder="Kërko nxënës…" value={kerko} onChange={e => setKerko(e.target.value)} />
            <div className="filtra-klasash">
              <button className={filtri === 'te-gjithe' ? 'aktiv' : ''} onClick={() => setFiltri('te-gjithe')}>Të gjithë ({nxenesit.length})</button>
              {klasatRend.map(k => (
                <button key={k.id} className={filtri === k.id ? 'aktiv' : ''} onClick={() => setFiltri(k.id)}>{shkurt(k.emri)} ({nrNeKlase(k.id)})</button>
              ))}
              {paKlase > 0 && <button className={filtri === 'pa-klase' ? 'aktiv' : ''} onClick={() => setFiltri('pa-klase')}>Pa klasë ({paKlase})</button>}
            </div>
          </>
        )}
        {nxenesit && nxenesit.length > 0 && dukshem.length === 0 && <div className="bosh-info">Asnjë nxënës për këtë filtër.</div>}
        {nxenesit && dukshem.map((n, i) => (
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
  const [shtese, setShtese] = useState({
    emri_prindit: nxenesi?.emri_prindit || '', amze: nxenesi?.amze || '', gjinia: nxenesi?.gjinia || '',
    data_lindjes: nxenesi?.data_lindjes || '', vendlindja: nxenesi?.vendlindja || '',
    adresa: nxenesi?.adresa || '', telefoni_prindit: nxenesi?.telefoni_prindit || '',
  });
  const vendos = (k, v) => setShtese(x => ({ ...x, [k]: v }));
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
      await perditesoNxenesin(nxenesi.id, { emri, mbiemri, ...shtese });
    } else {
      const r = await shtoNxenesin({ emri, mbiemri, ...shtese });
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
      <div className="fusha"><label>Atësia (emri i prindit)</label><input value={shtese.emri_prindit} onChange={e => vendos('emri_prindit', e.target.value)} /></div>
      <div className="fusha"><label>ID (amza)</label><input value={shtese.amze} onChange={e => vendos('amze', e.target.value)} /></div>
      <div className="fusha">
        <label>Gjinia</label>
        <div className="zgjedhje-gjinia">
          <button type="button" className={shtese.gjinia === 'F' ? 'aktiv' : ''} onClick={() => vendos('gjinia', shtese.gjinia === 'F' ? '' : 'F')}>Femër</button>
          <button type="button" className={shtese.gjinia === 'M' ? 'aktiv' : ''} onClick={() => vendos('gjinia', shtese.gjinia === 'M' ? '' : 'M')}>Mashkull</button>
        </div>
      </div>
      <div className="fusha"><label>Datëlindja</label><input type="date" value={shtese.data_lindjes} onChange={e => vendos('data_lindjes', e.target.value)} /></div>
      <div className="fusha"><label>Vendlindja</label><input value={shtese.vendlindja} onChange={e => vendos('vendlindja', e.target.value)} /></div>
      <div className="fusha"><label>Adresa</label><input value={shtese.adresa} onChange={e => vendos('adresa', e.target.value)} /></div>
      <div className="fusha"><label>Telefoni i prindit</label><input type="tel" value={shtese.telefoni_prindit} onChange={e => vendos('telefoni_prindit', e.target.value)} /></div>
      <div className="fusha">
        <label>Klasa</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {[...klasat].sort((a, b) => (a.niveli || 0) - (b.niveli || 0) || a.emri.localeCompare(b.emri, 'sq', { numeric: true })).map(k => (
            <button
              key={k.id}
              onClick={() => zgjidhKlasen(k.id)}
              style={{
                padding: '8px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13,
                border: '1.5px solid var(--kufi)',
                background: klaseZgjedhur === k.id ? 'var(--marka)' : '#fff',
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
