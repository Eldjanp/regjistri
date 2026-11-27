import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Krye from '../components/Krye';
import { listoKlasat, merrPeriudhatEDisponueshme } from '../lib/data';
import { merrTe } from '../lib/idb';
import TabTemat from './tabs/TabTemat';
import TabRegjistri from './tabs/TabRegjistri';
import TabNotat from './tabs/TabNotat';

const ETIKETA_PERIUDHA = { p1: 'I', p2: 'II', p3: 'III' };

export default function ClassPage() {
  const { klaseId: klaseIdStr, lendeId: lendeIdStr } = useParams();
  const klaseId = Number(klaseIdStr);
  const lendeId = Number(lendeIdStr);

  const [klase, setKlase] = useState(null);
  const [lende, setLende] = useState(null);
  const [periudhat, setPeriudhat] = useState(null);
  const [periudha, setPeriudha] = useState('p1');
  const [tabi, setTabi] = useState('temat');

  useEffect(() => {
    listoKlasat().then(ks => setKlase(ks.find(k => k.id === klaseId) || null));
    merrTe(['lendet']).then(t => setLende(t.lendet.find(l => l.id === lendeId) || null));
    merrPeriudhatEDisponueshme(klaseId, lendeId).then(ps => { setPeriudhat(ps); setPeriudha(ps[0]); });
  }, [klaseId, lendeId]);

  const vitId = klase ? klase.vit_shkollor_id : null;
  const vitEmri = klase && klase.vit ? klase.vit.emri : '';

  return (
    <>
      <Krye
        titulli={lende ? lende.emri : '…'}
        nentitulli={klase ? klase.emri : ''}
        prapa={`/klasat/${klaseId}/lendet`}
      />
      <div className="permbajtja">
        {tabi !== 'temat' && periudhat && periudhat.length > 1 && (
          <div className="pilula-periudha">
            {periudhat.map(p => (
              <button key={p} className={p === periudha ? 'aktiv' : ''} onClick={() => setPeriudha(p)}>
                Periudha {ETIKETA_PERIUDHA[p] || p}
              </button>
            ))}
          </div>
        )}

        {klase && lende && periudha && (
          <>
            {tabi === 'temat' && <TabTemat klaseId={klaseId} lendeId={lendeId} vitId={vitId} vitEmri={vitEmri} lendeEmri={lende.emri} />}
            {tabi === 'regjistri' && <TabRegjistri klaseId={klaseId} lendeId={lendeId} vitId={vitId} periudha={periudha} vitEmri={vitEmri} />}
            {tabi === 'notat' && <TabNotat klaseId={klaseId} lendeId={lendeId} vitId={vitId} periudha={periudha} />}
          </>
        )}
      </div>

      <div className="tabs-poshte">
        <button className={`tab-item ${tabi === 'temat' ? 'aktiv' : ''}`} onClick={() => setTabi('temat')}>📖 Tema</button>
        <button className={`tab-item ${tabi === 'regjistri' ? 'aktiv' : ''}`} onClick={() => setTabi('regjistri')}>📝 Regjistri</button>
        <button className={`tab-item ${tabi === 'notat' ? 'aktiv' : ''}`} onClick={() => setTabi('notat')}>🏆 Notat</button>
      </div>
    </>
  );
}
