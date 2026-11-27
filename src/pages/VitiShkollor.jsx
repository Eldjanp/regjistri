import React, { useEffect, useState } from 'react';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { listoVitetShkollore, shtoVitinShkollor, vendosVitinAktiv, fshiVitinShkollor } from '../lib/data';

export default function VitiShkollor() {
  const [vitet, setVitet] = useState(null);
  const [dukeShto, setDukeShto] = useState(false);
  const [emriIRi, setEmriIRi] = useState('');

  async function ringarko() { setVitet(await listoVitetShkollore()); }
  useEffect(() => { ringarko(); }, []);

  async function shto() {
    if (!emriIRi.trim()) return;
    await shtoVitinShkollor(emriIRi);
    setEmriIRi(''); setDukeShto(false);
    ringarko();
  }

  async function beheAktiv(id) { await vendosVitinAktiv(id); ringarko(); }
  async function fshi(v) {
    if (!confirm(`Fshi vitin shkollor "${v.emri}"? (Klasat e këtij viti NUK fshihen vetë.)`)) return;
    await fshiVitinShkollor(v.id); ringarko();
  }

  return (
    <>
      <Krye titulli="Viti Shkollor" nentitulli="Menaxho vitet shkollore" />
      <div className="permbajtja">
        {vitet === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {vitet && vitet.length === 0 && <div className="bosh-info">S'ka ende asnjë vit shkollor. Shto një më poshtë.</div>}
        {vitet && vitet.map(v => (
          <div key={v.id} className="rreshti-lista">
            <div>
              <div style={{ fontWeight: 700 }}>{v.emri}</div>
              {!!v.aktiv && <span className="pulla-aktive">Aktiv</span>}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {!v.aktiv && <button className="buton-sekondar" style={{ width: 'auto', padding: '8px 14px' }} onClick={() => beheAktiv(v.id)}>Bëje Aktiv</button>}
              <button onClick={() => fshi(v)} style={{ border: 'none', background: 'transparent', color: '#C92A2A', fontSize: 20 }}>🗑</button>
            </div>
          </div>
        ))}
        <button className="buton-plote" style={{ marginTop: 14 }} onClick={() => setDukeShto(true)}>+ Shto Vit Shkollor</button>
      </div>

      {dukeShto && (
        <Fletushke titulli="Vit Shkollor i Ri" onMbyll={() => setDukeShto(false)}>
          <div className="fusha">
            <label>Emri (p.sh. 2026-2027)</label>
            <input autoFocus value={emriIRi} onChange={e => setEmriIRi(e.target.value)} placeholder="2026-2027" />
          </div>
          <button className="buton-plote" onClick={shto}>Shto</button>
        </Fletushke>
      )}
    </>
  );
}
