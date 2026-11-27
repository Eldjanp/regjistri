import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Krye from '../components/Krye';
import { listoKlasat, listoLendetEKlases } from '../lib/data';

const NGJYRAT = ['c1', 'c2', 'c3', 'c4', 'c5'];
const NGJYRAT_SFOND = ['#FF6B6B', '#5C7CFA', '#2EC4B6', '#FFB03A', '#C965D9', '#37B24D'];

export default function Classes() {
  const navigate = useNavigate();
  const [klasat, setKlasat] = useState(null);

  useEffect(() => { listoKlasat().then(setKlasat); }, []);

  async function hapKlasen(klase) {
    const lendet = await listoLendetEKlases(klase.id);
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
      </div>
    </>
  );
}
