import React, { useEffect, useMemo, useRef, useState } from 'react';
import Fletushke from '../../components/Fletushke';
import {
  merrTemateMuajit, merrTemateLendes, shtoTemenEKlases, shtoTemaTeShumta, perditesoTemenEKlases, fshiTemenEKlases, kopjoTematTeKlasat,
  listoMuajtEVitit, etiketaMuaj, listoKlasat
} from '../../lib/data';
import { sotISO, shfaqDitMuaj } from '../../lib/datat';
import { lexoSkedarin, analizoRreshtat } from '../../lib/importoTema';

// Paletë pikash-bullet që rrotullohet për çdo temë të listuar (vetëm për dallim vizual mes
// rreshtave — jo lidhje me ndonjë kuptim tjetër).
// Numri total i temave për një lëndë gjatë gjithë vitit shkollor.
const TOTALI_TEMAVE = 35;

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

  // ---- Importimi nga skedar i jashtëm (foto / Word / Excel / PDF / CSV / TXT)
  const inputSkedari = useRef(null);
  const [imp, setImp] = useState(null); // {faza:'duke'|'rishikim'|'gabim'|'perfunduar', ...}

  async function zgjidhurSkedar(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setImp({ faza: 'duke', emri: file.name, progresi: null });
    try {
      const { rreshta, tekstiIPlote, detaje } = await lexoSkedarin(file, p => setImp(x => x && ({ ...x, progresi: p })));
      const gjetur = analizoRreshtat(rreshta, vitEmri);
      const parazgjedhja = muajKyc ? `${muajKyc}-01` : sotISO();
      setImp({
        faza: 'rishikim', emri: file.name, tekstiIPlote, detaje,
        items: gjetur.map(g => ({ ...g, paDate: !g.data, data: g.data || parazgjedhja })),
      });
    } catch (err) {
      setImp({ faza: 'gabim', emri: file.name, mesazhi: err && err.message ? err.message : String(err) });
    }
  }
  function rianalizo() {
    const rreshta = imp.tekstiIPlote.split(/\r?\n/).map(l => [l]);
    const gjetur = analizoRreshtat(rreshta, vitEmri);
    const parazgjedhja = muajKyc ? `${muajKyc}-01` : sotISO();
    setImp(x => ({ ...x, items: gjetur.map(g => ({ ...g, paDate: !g.data, data: g.data || parazgjedhja })) }));
  }
  const ndryshoItem = (id, ndryshim) => setImp(x => ({ ...x, items: x.items.map(i => i.id === id ? { ...i, ...ndryshim } : i) }));

  async function importoTemat() {
    const zgjedhura = imp.items.filter(i => i.zgjedhur && i.titulli.trim() && i.data);
    if (!zgjedhura.length) return;
    const r = await shtoTemaTeShumta({ klaseId, lendeId, vitId, temat: zgjedhura });
    const datatE = zgjedhura.map(i => i.data).sort();
    setImp({ faza: 'perfunduar', rezultati: r });
    const muajRi = datatE[0].slice(0, 7);
    if (muajRi !== muajKyc) setMuajKyc(muajRi); else ringarko();
  }

  const [hedhur, setHedhur] = useState(null); // sa tema janë hedhur gjithsej (gjithë viti) për këtë klasë+lëndë

  async function ringarko() {
    setHedhur((await merrTemateLendes(klaseId, lendeId)).length);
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

      {hedhur !== null && (
        <div className={`numruesi-temave ${hedhur > TOTALI_TEMAVE ? 'teper' : ''}`}>
          <div className="numruesi-rresht">
            <span>Tema të hedhura</span>
            <b>{hedhur} / {TOTALI_TEMAVE}</b>
          </div>
          <div className="numruesi-bar"><div style={{ width: `${Math.min(100, (hedhur / TOTALI_TEMAVE) * 100)}%` }} /></div>
        </div>
      )}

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
      <input ref={inputSkedari} type="file" hidden onChange={zgjidhurSkedar} />
      <button className="fab fab-importo" onClick={() => inputSkedari.current && inputSkedari.current.click()} aria-label="Importo tema nga skedar">⬆</button>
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

      {imp && (
        <Fletushke titulli="Importo tema nga skedar" onMbyll={() => { if (imp.faza !== 'duke') setImp(null); }}>
          {imp.faza === 'duke' && (
            <div className="importo-duke">
              Duke lexuar "{imp.emri}"…
              {imp.progresi != null && <div className="importo-bar"><div style={{ width: `${Math.round(imp.progresi * 100)}%` }} /></div>}
              <small>Fotot lexohen me OCR dhe mund të zgjasin disa sekonda.</small>
            </div>
          )}
          {imp.faza === 'gabim' && (
            <>
              <div className="rezultat-kopjo" style={{ background: '#FFF5F5', color: '#C92A2A' }}>{imp.mesazhi}</div>
              <button className="buton-plote" onClick={() => setImp(null)}>Mbyll</button>
            </>
          )}
          {imp.faza === 'perfunduar' && (
            <>
              <div className="rezultat-kopjo">
                U importuan {imp.rezultati.shtuar} tema{imp.rezultati.anashkaluar ? `, ${imp.rezultati.anashkaluar} ekzistonin tashmë (u anashkaluan)` : ''}.
              </div>
              <button className="buton-plote" onClick={() => setImp(null)}>Mbyll</button>
            </>
          )}
          {imp.faza === 'rishikim' && (
            <>
              <div className="importo-info">
                {imp.items.length
                  ? <>U gjetën <b>{imp.items.length}</b> tema nga "{imp.emri}". Kontrolloji, ndrysho titullin/datën nëse duhet, dhe hiq shenjën te ato që s'i do.</>
                  : <>S'u gjet asnjë temë në "{imp.emri}". Shiko tekstin e lexuar më poshtë.</>}
              </div>
              <div className="importo-lista">
                {imp.items.map(i => (
                  <div key={i.id} className={`importo-rresht ${i.zgjedhur ? '' : 'joaktiv'}`}>
                    <input type="checkbox" checked={i.zgjedhur} onChange={e => ndryshoItem(i.id, { zgjedhur: e.target.checked })} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <textarea rows={2} value={i.titulli} onChange={e => ndryshoItem(i.id, { titulli: e.target.value })} />
                      <input type="date" value={i.data} onChange={e => ndryshoItem(i.id, { data: e.target.value, paDate: false })} />
                      {i.paDate && <span className="importo-pa-date">pa datë në skedar — zgjidhe</span>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="importo-teksti">
                <div className="importo-teksti-titull">
                  {imp.tekstiIPlote.trim() ? 'Teksti i lexuar nga skedari (mund ta korrigjosh)' : 'Nuk u lexua asnjë tekst nga skedari. Provo një foto më të qartë, ose shkruaj/ngjit temat këtu, një për rresht (p.sh. 05.01.2027 - Titulli i temës):'}
                </div>
                <textarea
                  rows={8}
                  value={imp.tekstiIPlote}
                  onChange={e => setImp(x => ({ ...x, tekstiIPlote: e.target.value }))}
                  placeholder="05.01.2027 - Hyrje në kompjuter"
                />
                <button className="buton-dyte" type="button" onClick={rianalizo}>↻ Gjej temat nga ky tekst</button>
                {!imp.tekstiIPlote.trim() && imp.detaje && (
                  <details className="importo-detaje"><summary>Detaje teknike (dërgoji mbështetjes)</summary><pre>{imp.detaje}</pre></details>
                )}
              </div>
              <button className="buton-plote" onClick={importoTemat} disabled={!imp.items.some(i => i.zgjedhur && i.titulli.trim() && i.data)}>
                Importo {imp.items.filter(i => i.zgjedhur).length} tema
              </button>
            </>
          )}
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
