import React, { useEffect, useMemo, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import {
  merrTemateMuajit, shtoTemenEKlases, fshiTemenEKlases,
  listoMuajtEVitit, etiketaMuaj
} from '../../lib/data';
import { parseDataFleksibel, sotISO, shfaqDitMuaj } from '../../lib/datat';

// Paletë pikash-bullet që rrotullohet për çdo temë të listuar (vetëm për dallim vizual mes
// rreshtave — jo lidhje me ndonjë kuptim tjetër).
const PIKAT_NGJYRE = ['var(--pike-1)', 'var(--pike-2)', 'var(--pike-3)', 'var(--pike-4)', 'var(--pike-5)'];

// Seksioni "Tema": ditar i lëndës PËR KLASË (jo për nxënës) — listë e pakufizuar temash, sipas
// MUAJIT (jo periudhës — periudhat zgjidhen vetëm te "Regjistri" dhe "Nota"), e renditur nga
// tema e fundit e shtuar tek më e vjetra.
export default function TabTemat({ klaseId, lendeId, vitId, vitEmri, lendeEmri }) {
  const muajtEVitit = useMemo(() => listoMuajtEVitit(vitEmri), [vitEmri]);
  const muajSot = sotISO().slice(0, 7);

  const [muajKyc, setMuajKyc] = useState(() => {
    const brendaVitit = muajtEVitit.find(m => m.kyci === muajSot);
    return brendaVitit ? brendaVitit.kyci : (muajtEVitit[0] ? muajtEVitit[0].kyci : null);
  });
  const [dukeZgjedhMuajin, setDukeZgjedhMuajin] = useState(false);
  const [temat, setTemat] = useState(null);

  const [dukeShtuar, setDukeShtuar] = useState(false);
  const [titulliTeme, setTitulliTeme] = useState('');
  const [dataTeme, setDataTeme] = useState('');
  const [shenimeTeme, setShenimeTeme] = useState('');

  async function ringarko() {
    if (!muajKyc) { setTemat([]); return; }
    setTemat(await merrTemateMuajit(klaseId, lendeId, muajKyc));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, muajKyc]);

  function hapPerShtim() {
    setTitulliTeme(''); setShenimeTeme('');
    setDataTeme(muajKyc ? `01.${muajKyc.split('-')[1]}.${muajKyc.split('-')[0]}` : '');
    setDukeShtuar(true);
  }

  async function ruaj() {
    if (!titulliTeme.trim()) return;
    const dataISO = parseDataFleksibel(dataTeme, vitEmri) || sotISO();
    await shtoTemenEKlases({
      klaseId, lendeId, vitId, data: dataISO,
      temaMesimore: titulliTeme.trim(), shenime: shenimeTeme.trim()
    });
    setDukeShtuar(false);
    // kalo automatikisht te muaji i datës së ruajtur, që rreshti i ri të shfaqet menjëherë
    const muajRiISaj = dataISO.slice(0, 7);
    if (muajRiISaj !== muajKyc) setMuajKyc(muajRiISaj); else ringarko();
  }

  async function fshi(id) {
    if (!confirm('Fshi këtë temë?')) return;
    await fshiTemenEKlases(id);
    ringarko();
  }

  return (
    <>
      <div className="krye-seksioni-tema">
        <h2>{lendeEmri}</h2>
        <button className="pulla-muaji" onClick={() => setDukeZgjedhMuajin(true)}>
          {etiketaMuaj(muajKyc) || 'Zgjidh Muajin'} ▾
        </button>
      </div>

      {temat === null && <div className="bosh-info">Duke u ngarkuar…</div>}
      {temat && temat.length === 0 && (
        <div className="bosh-info">S'ka ende asnjë temë për {etiketaMuaj(muajKyc)}. Prek "+" për të shtuar.</div>
      )}
      {temat && temat.length > 0 && (
        <div className="lista-temash">
          {temat.map((t, i) => (
            <div key={t.id} className="rreshti-teme" onClick={() => { if (confirm('Fshi këtë temë?')) fshi(t.id); }}>
              <span className="pike-ngjyre" style={{ background: PIKAT_NGJYRE[i % PIKAT_NGJYRE.length] }} />
              <div>
                <div className="tema-teksti">{t.tema_mesimore}</div>
                <div className="tema-data">{shfaqDitMuaj(t.data)} · {etiketaMuaj(muajKyc)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button className="fab" onClick={hapPerShtim}>+</button>

      {dukeZgjedhMuajin && (
        <Fletushke titulli="Zgjidhni Muajin" onMbyll={() => setDukeZgjedhMuajin(false)}>
          <div className="lista-muajsh">
            {muajtEVitit.map(m => (
              <button
                key={m.kyci}
                className={`rreshti-muaji ${m.kyci === muajKyc ? 'aktiv' : ''}`}
                onClick={() => { setMuajKyc(m.kyci); setDukeZgjedhMuajin(false); }}
              >
                {m.etiketa}
              </button>
            ))}
          </div>
        </Fletushke>
      )}

      {dukeShtuar && (
        <Fletushke titulli="Temë e Re" onMbyll={() => setDukeShtuar(false)}>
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
