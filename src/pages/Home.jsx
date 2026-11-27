import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ekzistojneTeDhena } from '../lib/data';

const EMRI_SHKOLLES_KEY = 'regjistri.emriShkolles';

export default function Home() {
  const navigate = useNavigate();
  const [kaTeDhena, setKaTeDhena] = useState(null);
  const [emriShkolles] = useState(() => localStorage.getItem(EMRI_SHKOLLES_KEY) || 'Regjistri Digjital Shkollor');

  useEffect(() => { ekzistojneTeDhena().then(setKaTeDhena); }, []);

  return (
    <>
      <div className="krye" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 34px)' }}>
        <div className="krye-titull" style={{ textAlign: 'center' }}>
          <h1 style={{ whiteSpace: 'normal', fontSize: 20 }}>{emriShkolles}</h1>
          <small>Versioni për Android</small>
        </div>
      </div>
      <div className="permbajtja">
        {kaTeDhena === false && (
          <div style={{
            background: '#FFF4E0', border: '1.5px solid #FFD8A8', borderRadius: 16,
            padding: '14px 16px', marginBottom: 18, fontSize: 13.5, color: '#8A5A00'
          }}>
            S'ka ende asnjë të dhënë në këtë telefon. Shko te <b>"Importo Backup"</b> më poshtë dhe zgjidh skedarin JSON që eksportove nga aplikacioni desktop.
          </div>
        )}
        <div className="menu-shtepi">
          <button className="menu-pulle c2" onClick={() => navigate('/klasat')}>
            <span className="ikona">🏫</span>
            <span>Klasat<small>Shiko temat, regjistrin dhe notat</small></span>
          </button>
          <button className="menu-pulle c1" onClick={() => navigate('/importo')}>
            <span className="ikona">⬇️</span>
            <span>Importo Backup<small>Fut të dhënat nga aplikacioni desktop</small></span>
          </button>
          <button className="menu-pulle c3" onClick={() => navigate('/eksporto')}>
            <span className="ikona">⬆️</span>
            <span>Eksporto Backup<small>Ruaj një kopje të të dhënave të telefonit</small></span>
          </button>
          <button className="menu-pulle c5" onClick={() => navigate('/rreth')}>
            <span className="ikona">ℹ️</span>
            <span>Rreth Aplikacionit<small>Informacion dhe ndihmë</small></span>
          </button>
        </div>
      </div>
    </>
  );
}
