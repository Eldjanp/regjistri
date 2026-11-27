import React, { useEffect, useMemo, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import {
  listoNxenesitEKlases, merrTemateMuajit, ruajTemenENxenesit,
  listoMuajtEVitit, etiketaMuaj, periudhaPerMuaj
} from '../../lib/data';
import { shfaqDataPlote, parseDataFleksibel, sotISO } from '../../lib/datat';

// Seksioni "Tema": listë e thjeshtë e temave të mësuara, sipas MUAJIT (jo sipas periudhës —
// periudhat zgjidhen vetëm te "Regjistri" dhe "Nota"), pa treguar emrin e nxënësit, e renditur
// nga më e fundit e shtuar tek më e vjetra. (Nën kapuçin, çdo temë ruhet ende te një nxënës i
// caktuar, pasi desktopi lejon vetëm 1 temë/nxënës/periudhë — ky është thjesht pamja e re.)
export default function TabTemat({ klaseId, lendeId, vitId, vitEmri, lendeEmri }) {
  const muajtEVitit = useMemo(() => listoMuajtEVitit(vitEmri), [vitEmri]);
  const muajSot = sotISO().slice(0, 7);

  const [muajKyc, setMuajKyc] = useState(() => {
    const brendaVitit = muajtEVitit.find(m => m.kyci === muajSot);
    return brendaVitit ? brendaVitit.kyci : (muajtEVitit[0] ? muajtEVitit[0].kyci : null);
  });
  const [dukeZgjedhMuajin, setDukeZgjedhMuajin] = useState(false);
  const [temat, setTemat] = useState(null);
  const [nxenesit, setNxenesit] = useState([]);

  const [dukeShtuar, setDukeShtuar] = useState(false); // false | 'zgjidhNxenesin' | nxenesId
  const [titulliTeme, setTitulliTeme] = useState('');
  const [dataTeme, setDataTeme] = useState('');
  const [shenimeTeme, setShenimeTeme] = useState('');

  async function ringarko() {
    if (!muajKyc) { setTemat([]); return; }
    setTemat(await merrTemateMuajit(klaseId, lendeId, muajKyc));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, muajKyc]);
  useEffect(() => { listoNxenesitEKlases(klaseId).then(setNxenesit); }, [klaseId]);

  function hapPerShtim() {
    setTitulliTeme(''); setShenimeTeme('');
    setDataTeme(muajKyc ? `01.${muajKyc.split('-')[1]}.${muajKyc.split('-')[0]}` : '');
    setDukeShtuar('zgjidhNxenesin');
  }

  function zgjidhNxenesin(nxenesId) {
    setDukeShtuar(nxenesId);
  }

  async function ruaj() {
    if (typeof dukeShtuar !== 'number' || !titulliTeme.trim()) return;
    const dataISO = parseDataFleksibel(dataTeme, vitEmri) || sotISO();
    const muaji = parseInt(dataISO.split('-')[1], 10);
    const periudha = periudhaPerMuaj(muaji);
    await ruajTemenENxenesit({
      nxenesId: dukeShtuar, klaseId, lendeId, vitId, periudha,
      data: dataISO, temaMesimore: titulliTeme.trim(), shenime: shenimeTeme.trim()
    });
    setDukeShtuar(false);
    // kalo automatikisht te muaji i datës së ruajtur, që rreshti i ri të shfaqet menjëherë
    const muajRiISaj = dataISO.slice(0, 7);
    if (muajRiISaj !== muajKyc) setMuajKyc(muajRiISaj); else ringarko();
  }

  const emriNxenesit = (id) => {
    const nx = nxenesit.find(n => n.id === id);
    return nx ? `${nx.emri} ${nx.mbiemri}` : '';
  };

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
          {temat.map(t => (
            <div key={t.id} className="rreshti-teme">
              <div>
                <div className="tema-teksti">{t.tema_mesimore}</div>
                <div className="tema-data">{etiketaMuaj(muajKyc)}</div>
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

      {dukeShtuar === 'zgjidhNxenesin' && (
        <Fletushke titulli="Për cilin nxënës?" onMbyll={() => setDukeShtuar(false)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {nxenesit.map(nx => (
              <button key={nx.id} className="buton-sekondar" onClick={() => zgjidhNxenesin(nx.id)}>
                {nx.emri} {nx.mbiemri}
              </button>
            ))}
            {nxenesit.length === 0 && <div className="bosh-info">Kjo klasë s'ka ende nxënës.</div>}
          </div>
        </Fletushke>
      )}

      {typeof dukeShtuar === 'number' && (
        <Fletushke titulli={`Temë — ${emriNxenesit(dukeShtuar)}`} onMbyll={() => setDukeShtuar(false)}>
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
