import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { listoKlasat, listoTeGjithaLendet, merrNotatPerfundimtare, ruajFushenENotesPerfundimtare } from '../lib/data';

const NGJYRAT_SFOND = ['#FF6B6B', '#5C7CFA', '#2EC4B6', '#FFB03A', '#C965D9', '#37B24D'];
const SHKALLA = ['4', '5', '6', '7', '8', '9', '10'];

export function NotaVjetoreKlasat() {
  const navigate = useNavigate();
  const [klasat, setKlasat] = useState(null);

  useEffect(() => { listoKlasat().then(setKlasat); }, []);

  async function hapKlasen(klase) {
    const lendet = await listoTeGjithaLendet();
    if (lendet.length === 1) navigate(`/nota-vjetore/${klase.id}/lendet/${lendet[0].id}`);
    else navigate(`/nota-vjetore/${klase.id}/lendet`);
  }

  return (
    <>
      <Krye titulli="Nota Vjetore" nentitulli="Zgjidh klasën" />
      <div className="permbajtja">
        {klasat === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {klasat && klasat.length === 0 && <div className="bosh-info">S'ka ende asnjë klasë.</div>}
        {klasat && klasat.length > 0 && (
          <div className="grid-klasa">
            {klasat.map((k, i) => (
              <button key={k.id} className="kutiza-klase" style={{ background: NGJYRAT_SFOND[i % NGJYRAT_SFOND.length] }} onClick={() => hapKlasen(k)}>
                <span>{k.emri}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function NotaVjetoreLendet() {
  const { klaseId } = useParams();
  const navigate = useNavigate();
  const [klase, setKlase] = useState(null);
  const [lendet, setLendet] = useState(null);

  useEffect(() => {
    const id = Number(klaseId);
    listoKlasat().then(ks => setKlase(ks.find(k => k.id === id) || null));
    listoTeGjithaLendet().then(setLendet);
  }, [klaseId]);

  return (
    <>
      <Krye titulli={klase ? klase.emri : 'Klasa'} nentitulli="Zgjidh lëndën" prapa="/nota-vjetore" />
      <div className="permbajtja">
        {lendet && lendet.length === 0 && <div className="bosh-info">Kjo klasë s'ka ende lëndë me të dhëna.</div>}
        {lendet && (
          <div className="menu-shtepi">
            {lendet.map((l, i) => (
              <button key={l.id} className={`menu-pulle c${(i % 5) + 1}`} onClick={() => navigate(`/nota-vjetore/${klaseId}/lendet/${l.id}`)}>
                <span className="ikona">📘</span><span>{l.emri}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// Tregon: Vjetore Nvv / Vjetore Ntv (automatike, mesatarja e 3 periudhave — vetëm për lexim),
// Nvp (nota e provimit vjetor — e EDITUESHME), dhe Nota Përfundimtare (automatike, formula
// zyrtare nvv×0.4 + ntv×0.4 + nvp×0.2, e theksuar). Prekja e rreshtit hap detajet p1/p2/p3.
export default function NotaVjetoreGrid() {
  const { klaseId: klaseIdStr, lendeId: lendeIdStr } = useParams();
  const klaseId = Number(klaseIdStr);
  const lendeId = Number(lendeIdStr);

  const [klase, setKlase] = useState(null);
  const [lende, setLende] = useState(null);
  const [rreshtat, setRreshtat] = useState(null);
  const [duke, setDuke] = useState(null); // rreshti i plotë { nxenes, nota }
  const [dukeNvp, setDukeNvp] = useState(false);

  async function ringarko() { setRreshtat(await merrNotatPerfundimtare(klaseId, lendeId)); }
  useEffect(() => {
    listoKlasat().then(ks => setKlase(ks.find(k => k.id === klaseId) || null));
    listoTeGjithaLendet().then(ls => setLende(ls.find(l => l.id === lendeId) || null));
    ringarko();
  }, [klaseId, lendeId]);

  const vitId = klase ? klase.vit_shkollor_id : null;

  async function vendosNvp(vlera) {
    if (!duke) return;
    await ruajFushenENotesPerfundimtare({ nxenesId: duke.nxenes.id, klaseId, lendeId, vitId, fusha: 'vjetore_nvp', vlera: vlera || null });
    setDukeNvp(false);
    const i = await merrNotatPerfundimtare(klaseId, lendeId);
    setRreshtat(i);
    setDuke(i.find(r => r.nxenes.id === duke.nxenes.id) || null);
  }

  if (rreshtat === null) return (
    <>
      <Krye titulli={lende ? lende.emri : '…'} nentitulli={klase ? klase.emri : ''} prapa={`/nota-vjetore/${klaseId}/lendet`} />
      <div className="permbajtja"><div className="bosh-info">Duke u ngarkuar…</div></div>
    </>
  );

  return (
    <>
      <Krye titulli={lende ? lende.emri : '…'} nentitulli={`${klase ? klase.emri : ''} · Nota Vjetore`} prapa={`/nota-vjetore/${klaseId}/lendet`} />
      <div className="permbajtja">
        {rreshtat.length === 0 && <div className="bosh-info">Kjo klasë s'ka ende nxënës.</div>}
        {rreshtat.length > 0 && (
          <div className="mbeshtjellesi-tabele">
            <table className="regjistri-tabele">
              <thead><tr><th className="kolona-nr">Nr.</th><th>Nxënësi</th><th>Nvv</th><th>Ntv</th><th>Nvp</th><th>Përfundimtare</th></tr></thead>
              <tbody>
                {rreshtat.map((r, i) => (
                  <tr key={r.nxenes.id} onClick={() => setDuke(r)}>
                    <td className="kolona-nr">{i + 1}</td>
                    <td>{r.nxenes.emri} {r.nxenes.mbiemri}</td>
                    <td><span className="qeliza-vlere qeliza-vetem-lexim">{(r.nota && r.nota.vjetore_nvv) || '–'}</span></td>
                    <td><span className="qeliza-vlere qeliza-vetem-lexim">{(r.nota && r.nota.vjetore_nvt) || '–'}</span></td>
                    <td><span className="qeliza-vlere">{(r.nota && r.nota.vjetore_nvp) || '–'}</span></td>
                    <td><strong className="qeliza-vlere">{(r.nota && r.nota.nota_perfundimtare) || '–'}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {duke && !dukeNvp && (
        <Fletushke titulli={`${duke.nxenes.emri} ${duke.nxenes.mbiemri}`} onMbyll={() => setDuke(null)}>
          <div className="lista-temash">
            {['p1', 'p2', 'p3'].map(p => (
              <div key={p} className="rreshti-teme">
                <div>
                  <div className="tema-teksti">Periudha {p === 'p1' ? 'I' : p === 'p2' ? 'II' : 'III'}</div>
                  <div className="tema-data">
                    Nvv: {(duke.nota && duke.nota[`${p}_nvv`]) || '–'} · Ntv: {(duke.nota && duke.nota[`${p}_nvt`]) || '–'}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="fusha" style={{ marginTop: 16 }}>
            <label>Vjetore Nvv (automatike)</label>
            <div className="qeliza-vlere qeliza-vetem-lexim">{(duke.nota && duke.nota.vjetore_nvv) || '–'}</div>
          </div>
          <div className="fusha">
            <label>Vjetore Ntv (automatike)</label>
            <div className="qeliza-vlere qeliza-vetem-lexim">{(duke.nota && duke.nota.vjetore_nvt) || '–'}</div>
          </div>
          <div className="fusha">
            <label>Nvp (nota e provimit vjetor)</label>
            <button className="buton-plote" onClick={() => setDukeNvp(true)}>
              {(duke.nota && duke.nota.vjetore_nvp) || 'Vendos vlerën'}
            </button>
          </div>
          <div className="fusha">
            <label>Nota Përfundimtare (automatike)</label>
            <div className="qeliza-vlere qeliza-vetem-lexim"><strong>{(duke.nota && duke.nota.nota_perfundimtare) || '–'}</strong></div>
          </div>
        </Fletushke>
      )}

      {duke && dukeNvp && (
        <Fletushke titulli="Vendos Nvp" onMbyll={() => setDukeNvp(false)}>
          <div className="rrjeti-shkalla">
            {SHKALLA.map(v => <button key={v} onClick={() => vendosNvp(v)}>{v}</button>)}
          </div>
          <button className="buton-sekondar" onClick={() => vendosNvp('')}>Fshi Vlerën</button>
        </Fletushke>
      )}
    </>
  );
}
