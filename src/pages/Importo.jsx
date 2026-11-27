import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Krye from '../components/Krye';
import { zevendesoGjithcka } from '../lib/idb';

export default function Importo() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [gjendja, setGjendja] = useState('gati'); // gati | duke | sukses | gabim
  const [gabimi, setGabimi] = useState('');

  async function perzgjodhiSkedarin(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setGjendja('duke');
    setGabimi('');
    try {
      const teksti = await file.text();
      const tDhena = JSON.parse(teksti);
      if (!Array.isArray(tDhena.klasat)) {
        throw new Error('Ky skedar nuk duket si backup i vlefshëm i regjistrit (mungon "klasat").');
      }
      await zevendesoGjithcka(tDhena);
      setGjendja('sukses');
    } catch (err) {
      setGjendja('gabim');
      setGabimi(err.message || 'Gabim i panjohur gjatë leximit të skedarit.');
    }
  }

  return (
    <>
      <Krye titulli="Importo Backup" nentitulli="Nga aplikacioni desktop" />
      <div className="permbajtja">
        <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--tekst-zbehte)', marginBottom: 22 }}>
          Në aplikacionin desktop shko te <b>Cilësimet → Backup → Eksporto (JSON)</b>, dërgoje skedarin <code>.json</code> në këtë telefon
          (me email, cloud, apo kabllo USB), pastaj zgjidhe këtu poshtë.
          <br /><br />
          <b>Kujdes:</b> importimi zëvendëson TËRË të dhënat që ka tani ky aplikacion në telefon me ato të skedarit.
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={perzgjodhiSkedarin}
        />
        <button className="buton-plote" onClick={() => inputRef.current.click()} disabled={gjendja === 'duke'}>
          {gjendja === 'duke' ? 'Duke importuar…' : '📂 Zgjidh Skedarin JSON'}
        </button>

        {gjendja === 'sukses' && (
          <div style={{ marginTop: 18, background: '#EBFBEE', border: '1.5px solid #B2F2BB', borderRadius: 16, padding: '14px 16px', color: '#2B8A3E', fontSize: 14 }}>
            ✅ Të dhënat u importuan me sukses!
            <div style={{ marginTop: 10 }}>
              <button className="buton-sekondar" onClick={() => navigate('/klasat')}>Shko te Klasat</button>
            </div>
          </div>
        )}
        {gjendja === 'gabim' && (
          <div style={{ marginTop: 18, background: '#FFF5F5', border: '1.5px solid #FFC9C9', borderRadius: 16, padding: '14px 16px', color: '#C92A2A', fontSize: 14 }}>
            ❌ {gabimi}
          </div>
        )}
      </div>
    </>
  );
}
