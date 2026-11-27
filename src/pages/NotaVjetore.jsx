import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { listoKlasat, listoTeGjithaLendet, merrNotatVjetore, ruajNotenVjetore } from '../lib/data';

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

export default function NotaVjetoreGrid() {
  const { klaseId: klaseIdStr, lendeId: lendeIdStr } = useParams();
  const klaseId = Number(klaseIdStr);
  const lendeId = Number(lendeIdStr);

  const [klase, setKlase] = useState(null);
  const [lende, setLende] = useState(null);
  const [rreshtat, setRreshtat] = useState(null);
  const [duke, setDuke] = useState(null); // nxenesId

  async function ringarko() { setRreshtat(await merrNotatVjetore(klaseId, lendeId)); }
  useEffect(() => {
    listoKlasat().then(ks => setKlase(ks.find(k => k.id === klaseId) || null));
    listoTeGjithaLendet().then(ls => setLende(ls.find(l => l.id === lendeId) || null));
    ringarko();
  }, [klaseId, lendeId]);

  async function vendos(vlera) {
    if (!duke) return;
    const vitId = klase ? klase.vit_shkollor_id : null;
    await ruajNotenVjetore({ nxenesId: duke, klaseId, lendeId, vitId, nota: vlera || null });
    setDuke(null);
    ringarko();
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
              <thead><tr><th>Nxënësi</th><th>Nota Vjetore</th></tr></thead>
              <tbody>
                {rreshtat.map(r => (
                  <tr key={r.nxenes.id}>
                    <td>{r.nxenes.emri} {r.nxenes.mbiemri}</td>
                    <td onClick={() => setDuke(r.nxenes.id)}>
                      <span className="qeliza-vlere">{(r.rreshti && r.rreshti.nota) || '–'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {duke && (
        <Fletushke titulli="Vendos Notën Vjetore" onMbyll={() => setDuke(null)}>
          <div className="rrjeti-shkalla">
            {SHKALLA.map(v => <button key={v} onClick={() => vendos(v)}>{v}</button>)}
          </div>
          <button className="buton-sekondar" onClick={() => vendos('')}>Fshi Vlerën</button>
        </Fletushke>
      )}
    </>
  );
}
