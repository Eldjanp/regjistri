import React, { useEffect, useState } from 'react';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { listoTeGjithaLendet, shtoLenden, riemertoLenden, fshiLenden } from '../lib/data';

export default function Lendet() {
  const [lendet, setLendet] = useState(null);
  const [dukeShto, setDukeShto] = useState(false);
  const [perEdit, setPerEdit] = useState(null);
  const [emri, setEmri] = useState('');

  async function ringarko() { setLendet(await listoTeGjithaLendet()); }
  useEffect(() => { ringarko(); }, []);

  async function shto() {
    if (!emri.trim()) return;
    await shtoLenden(emri);
    setEmri(''); setDukeShto(false);
    ringarko();
  }
  async function ruajEdit() {
    await riemertoLenden(perEdit.id, emri);
    setPerEdit(null); setEmri('');
    ringarko();
  }
  async function fshi(l) {
    if (!confirm(`Fshi lëndën "${l.emri}"?`)) return;
    await fshiLenden(l.id);
    ringarko();
  }

  return (
    <>
      <Krye titulli="Lëndët" nentitulli="Lista e lëndëve" />
      <div className="permbajtja">
        {lendet === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {lendet && lendet.length === 0 && <div className="bosh-info">S'ka ende asnjë lëndë. Shto një më poshtë.</div>}
        {lendet && lendet.map(l => (
          <div key={l.id} className="rreshti-lista">
            <div style={{ fontWeight: 700 }}>{l.emri}</div>
            <div style={{ display: 'flex', gap: 14 }}>
              <button onClick={() => { setPerEdit(l); setEmri(l.emri); }} style={{ border: 'none', background: 'transparent', fontSize: 18 }}>✏️</button>
              <button onClick={() => fshi(l)} style={{ border: 'none', background: 'transparent', color: '#C92A2A', fontSize: 20 }}>🗑</button>
            </div>
          </div>
        ))}
        <button className="buton-plote" style={{ marginTop: 14 }} onClick={() => { setEmri(''); setDukeShto(true); }}>+ Shto Lëndë</button>
      </div>

      {dukeShto && (
        <Fletushke titulli="Lëndë e Re" onMbyll={() => setDukeShto(false)}>
          <div className="fusha"><label>Emri</label><input autoFocus value={emri} onChange={e => setEmri(e.target.value)} placeholder="p.sh. Matematikë" /></div>
          <button className="buton-plote" onClick={shto}>Shto</button>
        </Fletushke>
      )}
      {perEdit && (
        <Fletushke titulli="Riemërto Lëndën" onMbyll={() => setPerEdit(null)}>
          <div className="fusha"><label>Emri</label><input autoFocus value={emri} onChange={e => setEmri(e.target.value)} /></div>
          <button className="buton-plote" onClick={ruajEdit}>Ruaj</button>
        </Fletushke>
      )}
    </>
  );
}
