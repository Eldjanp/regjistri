import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ekzistojneTeDhena } from '../lib/data';
import { useAuth } from '../lib/AuthContext';

const EMRI_SHKOLLES_KEY = 'regjistri.emriShkolles';

export default function Home() {
  const navigate = useNavigate();
  const { perdoruesi, dil } = useAuth();
  const [kaTeDhena, setKaTeDhena] = useState(null);
  const [emriShkolles] = useState(() => localStorage.getItem(EMRI_SHKOLLES_KEY) || 'Regjistri Digjital Shkollor');

  useEffect(() => { ekzistojneTeDhena().then(setKaTeDhena); }, []);

  return (
    <>
      <div className="krye" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 28px)' }}>
        <div className="krye-titull" style={{ textAlign: 'center' }}>
          <h1 style={{ whiteSpace: 'normal', fontSize: 19 }}>{emriShkolles}</h1>
          <small>Mirë se erdhe, {perdoruesi?.username}</small>
        </div>
        <button
          onClick={dil}
          style={{ background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff', borderRadius: 14, padding: '10px 14px', fontWeight: 700, fontSize: 13 }}
        >
          Dil
        </button>
      </div>
      <div className="permbajtja">
        {kaTeDhena === false && (
          <div style={{
            background: '#FFF4E0', border: '1.5px solid #FFD8A8', borderRadius: 16,
            padding: '14px 16px', marginBottom: 18, fontSize: 13.5, color: '#8A5A00'
          }}>
            S'ka ende asnjë të dhënë në këtë telefon. Shko te <b>"Importo Backup"</b> më poshtë, ose fillo duke shtuar vetë një vit shkollor, klasë e nxënës.
          </div>
        )}
        <div className="menu-shtepi">
          <button className="menu-pulle c2" onClick={() => navigate('/klasat')}>
            <span className="ikona">🏫</span>
            <span>Klasat<small>Temat, regjistri dhe notat e periudhës</small></span>
          </button>
          <button className="menu-pulle c4" onClick={() => navigate('/viti-shkollor')}>
            <span className="ikona">📅</span>
            <span>Viti Shkollor<small>Menaxho vitet shkollore</small></span>
          </button>
          <button className="menu-pulle c6" onClick={() => navigate('/nxenesit')}>
            <span className="ikona">🧑‍🎓</span>
            <span>Nxënësit<small>Lista e plotë, shtim dhe caktim klase</small></span>
          </button>
          <button className="menu-pulle c3" onClick={() => navigate('/lendet')}>
            <span className="ikona">📘</span>
            <span>Lëndët<small>Lista e lëndëve të mësuara</small></span>
          </button>
          <button className="menu-pulle c2b" onClick={() => navigate('/nota-vjetore')}>
            <span className="ikona">🏆</span>
            <span>Nota Vjetore<small>Nota përfundimtare e çdo nxënësi</small></span>
          </button>
          <button className="menu-pulle c5" onClick={() => navigate('/perdoruesit')}>
            <span className="ikona">👤</span>
            <span>Përdoruesit<small>Llogaria jote, userat e tjerë, 2FA</small></span>
          </button>
        </div>

        <div style={{ height: 1, background: 'var(--kufi)', margin: '22px 4px' }} />

        <div className="menu-shtepi">
          <button className="menu-pulle c1" onClick={() => navigate('/importo')}>
            <span className="ikona">⬇️</span>
            <span>Importo Backup<small>Fut të dhënat nga aplikacioni desktop</small></span>
          </button>
          <button className="menu-pulle c1b" onClick={() => navigate('/eksporto')}>
            <span className="ikona">⬆️</span>
            <span>Eksporto Backup<small>Ruaj një kopje të të dhënave të telefonit</small></span>
          </button>
          <button className="menu-pulle c7" onClick={() => navigate('/rreth')}>
            <span className="ikona">ℹ️</span>
            <span>Rreth Aplikacionit<small>Informacion dhe ndihmë</small></span>
          </button>
        </div>
      </div>
    </>
  );
}
