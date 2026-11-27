import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { listoKlasat, listoTeGjithaLendet, shtoKlasen, listoVitetShkollore } from '../lib/data';

const NGJYRAT = ['c1', 'c2', 'c3', 'c4', 'c5'];
const NGJYRAT_SFOND = ['#FF6B6B', '#5C7CFA', '#2EC4B6', '#FFB03A', '#C965D9', '#37B24D'];

export default function Classes() {
  const navigate = useNavigate();
  const [klasat, setKlasat] = useState(null);
  const [vitet, setVitet] = useState([]);
  const [dukeShto, setDukeShto] = useState(false);
  const [emri, setEmri] = useState('');
  const [niveli, setNiveli] = useState('');
  const [vitId, setVitId] = useState(null);

  async function ringarko() {
    setKlasat(await listoKlasat());
    setVitet(await listoVitetShkollore());
  }
  useEffect(() => { ringarko(); }, []);

  async function shto() {
    if (!emri.trim() || !vitId) return;
    await shtoKlasen({ emri, niveli, vitShkollorId: vitId });
    setEmri(''); setNiveli(''); setDukeShto(false);
    ringarko();
  }

  async function hapKlasen(klase) {
    // Nëse ka vetëm 1 lëndë GJITHSEJ (në tërë aplikacionin), s'ka pse të zgjedhësh — shko direkt.
    // Ndryshe gjithmonë shfaq listën e zgjedhjes, që të mund t'i caktosh klasës çdo lëndë, edhe
    // nëse ende s'ka asnjë temë/notë të regjistruar për të (s'ka rreth vicioz "lëndë pa të dhëna").
    const lendet = await listoTeGjithaLendet();
    if (lendet.length === 1) {
      navigate(`/klasat/${klase.id}/lendet/${lendet[0].id}`);
    } else {
      navigate(`/klasat/${klase.id}/lendet`);
    }
  }

  return (
    <>
      <Krye titulli="Zgjidh Klasën" nentitulli={klasat ? `${klasat.length} klasa` : ''} />
      <div className="permbajtja">
        {klasat === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {klasat && klasat.length === 0 && (
          <div className="bosh-info">
            S'ka ende asnjë klasë. Shko te menyja kryesore → <b>Importo Backup</b> për të sjellë të dhënat nga aplikacioni desktop.
          </div>
        )}
        {klasat && klasat.length > 0 && (
          <div className="grid-klasa">
            {klasat.map((k, i) => (
              <button
                key={k.id}
                className="kutiza-klase"
                style={{ background: NGJYRAT_SFOND[i % NGJYRAT_SFOND.length] }}
                onClick={() => hapKlasen(k)}
              >
                <span>{k.emri}</span>
              </button>
            ))}
          </div>
        )}

        <button className="buton-plote" style={{ marginTop: 20 }} onClick={() => { setVitId(vitet.find(v => v.aktiv)?.id || vitet[0]?.id || null); setDukeShto(true); }}>
          + Shto Klasë të Re
        </button>
      </div>

      {dukeShto && (
        <Fletushke titulli="Klasë e Re" onMbyll={() => setDukeShto(false)}>
          {vitet.length === 0 && (
            <div style={{ fontSize: 13.5, color: 'var(--tekst-zbehte)', marginBottom: 14 }}>
              Duhet të shtosh së pari një vit shkollor (menyja "Viti Shkollor").
            </div>
          )}
          <div className="fusha"><label>Emri (p.sh. 6-A)</label><input autoFocus value={emri} onChange={e => setEmri(e.target.value)} /></div>
          <div className="fusha"><label>Niveli (numër klase, p.sh. 6)</label><input inputMode="numeric" value={niveli} onChange={e => setNiveli(e.target.value)} /></div>
          <div className="fusha">
            <label>Viti Shkollor</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {vitet.map(v => (
                <button key={v.id} onClick={() => setVitId(v.id)}
                  style={{
                    padding: '8px 14px', borderRadius: 999, fontWeight: 700, fontSize: 13, border: '1.5px solid var(--kufi)',
                    background: vitId === v.id ? 'var(--ngjyra-4)' : '#fff', color: vitId === v.id ? '#fff' : 'var(--tekst)'
                  }}>
                  {v.emri}
                </button>
              ))}
            </div>
          </div>
          <button className="buton-plote" onClick={shto} disabled={vitet.length === 0}>Shto</button>
        </Fletushke>
      )}
    </>
  );
}
