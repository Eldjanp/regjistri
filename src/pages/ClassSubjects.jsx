import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Krye from '../components/Krye';
import { listoKlasat, listoLendetEKlases } from '../lib/data';

export default function ClassSubjects() {
  const { klaseId } = useParams();
  const navigate = useNavigate();
  const [klase, setKlase] = useState(null);
  const [lendet, setLendet] = useState(null);

  useEffect(() => {
    const id = Number(klaseId);
    listoKlasat().then(ks => setKlase(ks.find(k => k.id === id) || null));
    listoLendetEKlases(id).then(setLendet);
  }, [klaseId]);

  return (
    <>
      <Krye titulli={klase ? klase.emri : 'Klasa'} nentitulli="Zgjidh lëndën" prapa="/klasat" />
      <div className="permbajtja">
        {lendet === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {lendet && lendet.length === 0 && (
          <div className="bosh-info">Kjo klasë s'ka ende asnjë lëndë me të dhëna.</div>
        )}
        {lendet && lendet.length > 0 && (
          <div className="menu-shtepi">
            {lendet.map((l, i) => (
              <button
                key={l.id}
                className={`menu-pulle c${(i % 5) + 1}`}
                onClick={() => navigate(`/klasat/${klaseId}/lendet/${l.id}`)}
              >
                <span className="ikona">📘</span>
                <span>{l.emri}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
