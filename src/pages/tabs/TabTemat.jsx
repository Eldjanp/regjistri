import React, { useEffect, useMemo, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import {
  merrTemateMuajit, merrTemateLendes, shtoTemenEKlases, perditesoTemenEKlases, fshiTemenEKlases, kopjoTematTeKlasat,
  listoMuajtEVitit, etiketaMuaj, listoKlasat
} from '../../lib/data';
import { sotISO, shfaqDitMuaj } from '../../lib/datat';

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
  const [temaEdit, setTemaEdit] = useState(null); // tema që po redaktohet (null = shtim i ri)
  const [titulliTeme, setTitulliTeme] = useState('');
  const [dataTeme, setDataTeme] = useState('');
  const [shenimeTeme, setShenimeTeme] = useState('');

  const [dukeKopjuar, setDukeKopjuar] = useState(false);
  const [klasatE, setKlasatE] = useState([]);
  const [zgjedhur, setZgjedhur] = useState([]);
  const [gjitha, setGjitha] = useState(false);
  const [perMuajin, setPerMuajin] = useState(true);
  const [rezultati, setRezultati] = useState(null);

  async function hapKopjimin() {
    const te = await listoKlasat();
    setKlasatE(te);
    const kjo = te.find(k => k.id === klaseId);
    setZgjedhur([]); setGjitha(false); setPerMuajin(true); setRezultati(null);
    setNiveliKyc(kjo ? kjo.niveli : null);
    setDukeKopjuar(true);
  }
  const [niveliKyc, setNiveliKyc] = useState(null);

  async function kopjo() {
    const temaPerKopjim = perMuajin ? (temat || []) : await merrTemateLendes(klaseId, lendeId);
    const synim = klasatE.filter(k => zgjedhur.includes(k.id));
    if (!temaPerKopjim.length || !synim.length) return;
    setRezultati(await kopjoTematTeKlasat(temaPerKopjim, synim, lendeId));
  }

  async function ringarko() {
    if (!muajKyc) { setTemat([]); return; }
    setTemat(await merrTemateMuajit(klaseId, lendeId, muajKyc));
  }
  useEffect(() => { ringarko(); }, [klaseId, lendeId, muajKyc]);

  function hapPerShtim() {
    setTemaEdit(null);
    setTitulliTeme(''); setShenimeTeme('');
    setDataTeme(muajKyc ? (sotISO().startsWith(muajKyc) ? sotISO() : `${muajKyc}-01`) : sotISO());
    setDukeShtuar(true);
  }

  function hapPerEdit(t) {
    setTemaEdit(t);
    setTitulliTeme(t.tema_mesimore || ''); setShenimeTeme(t.shenime || '');
    setDataTeme(t.data || sotISO());
    setDukeShtuar(true);
  }

  async function ruaj() {
    if (!titulliTeme.trim()) return;
    const dataISO = dataTeme || sotISO();
    if (temaEdit) {
      await perditesoTemenEKlases(temaEdit.id, { data: dataISO, temaMesimore: titulliTeme, shenime: shenimeTeme });
    } else {
      await shtoTemenEKlases({
        klaseId, lendeId, vitId, data: dataISO,
        temaMesimore: titulliTeme.trim(), shenime: shenimeTeme.trim()
      });
    }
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
            <div key={t.id} className="rreshti-teme" onClick={() => hapPerEdit(t)}>
              <span className="pike-ngjyre" style={{ background: PIKAT_NGJYRE[i % PIKAT_NGJYRE.length] }} />
              <div>
                <div className="tema-teksti">{t.tema_mesimore}</div>
                <div className="tema-data">{shfaqDitMuaj(t.data)} · {etiketaMuaj(muajKyc)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {temat && temat.length > 0 && (
        <button className="buton-kopjo" onClick={hapKopjimin}>⧉ Kopjo temat te klasa të tjera</button>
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

      {dukeKopjuar && (
        <Fletushke titulli="Kopjo temat" onMbyll={() => setDukeKopjuar(false)}>
          <div className="fusha">
            <label>Çfarë të kopjohet</label>
            <div className="zgjedhje-kopjo">
              <button className={perMuajin ? 'aktiv' : ''} onClick={() => setPerMuajin(true)}>Vetëm {etiketaMuaj(muajKyc)}</button>
              <button className={!perMuajin ? 'aktiv' : ''} onClick={() => setPerMuajin(false)}>Të gjitha temat e lëndës</button>
            </div>
          </div>
          <div className="fusha">
            <label>Te cilat klasa?</label>
            {klasatE
              .filter(k => k.id !== klaseId && (gjitha || k.niveli === niveliKyc))
              .map(k => (
                <label key={k.id} className="rresht-kopjo">
                  <input type="checkbox" checked={zgjedhur.includes(k.id)}
                    onChange={e => setZgjedhur(z => e.target.checked ? [...z, k.id] : z.filter(x => x !== k.id))} />
                  <span>{k.emri}</span>
                </label>
              ))}
            <button className="lidhje-kopjo" onClick={() => setGjitha(g => !g)}>
              {gjitha ? 'Shfaq vetëm paralelet e kësaj klase' : 'Shfaq të gjitha klasat'}
            </button>
          </div>
          {rezultati && (
            <div className="rezultat-kopjo">
              U kopjuan {rezultati.shtuar} tema{rezultati.anashkaluar ? `, ${rezultati.anashkaluar} ekzistonin tashmë (u anashkaluan)` : ''}.
            </div>
          )}
          <button className="buton-plote" onClick={kopjo} disabled={zgjedhur.length === 0}>Kopjo</button>
        </Fletushke>
      )}

      {dukeShtuar && (
        <Fletushke titulli={temaEdit ? 'Ndrysho Temën' : 'Temë e Re'} onMbyll={() => setDukeShtuar(false)}>
          <div className="fusha">
            <label>Titulli i temës</label>
            <input autoFocus value={titulliTeme} onChange={e => setTitulliTeme(e.target.value)} placeholder="P.sh. Formatimi i tekstit" />
          </div>
          <div className="fusha">
            <label>Data e zhvillimit të temës</label>
            <input type="date" value={dataTeme} onChange={e => setDataTeme(e.target.value)} />
          </div>
          <div className="fusha">
            <label>Shënime (opsionale)</label>
            <input value={shenimeTeme} onChange={e => setShenimeTeme(e.target.value)} placeholder="Shënime shtesë" />
          </div>
          <button className="buton-plote" onClick={ruaj}>Ruaj</button>
          {temaEdit && (
            <button className="buton-fshi-teme" onClick={async () => { setDukeShtuar(false); await fshi(temaEdit.id); }}>Fshi këtë temë</button>
          )}
        </Fletushke>
      )}
    </>
  );
}
