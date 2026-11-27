import React, { useState } from 'react';
import { provoLogin, provoKodin2FA } from '../lib/auth';
import { useAuth } from '../lib/AuthContext';

export default function Login() {
  const { pretendeshPer2FA, setPretendeshPer2FA, hyriMeSukses } = useAuth();
  const [username, setUsername] = useState('');
  const [fjalekalimi, setFjalekalimi] = useState('');
  const [kodi2FA, setKodi2FA] = useState('');
  const [gabimi, setGabimi] = useState('');
  const [duke, setDuke] = useState(false);

  async function hyr() {
    setGabimi(''); setDuke(true);
    try {
      const r = await provoLogin(username, fjalekalimi);
      if (!r.ok) { setGabimi(r.gabim); return; }
      if (r.kerkohet2FA) { setPretendeshPer2FA(r.perdoruesi); return; }
      hyriMeSukses(r.perdoruesi);
    } finally { setDuke(false); }
  }

  async function konfirmo2FA() {
    setGabimi(''); setDuke(true);
    try {
      const eSakte = await provoKodin2FA(pretendeshPer2FA.id, kodi2FA);
      if (!eSakte) { setGabimi('Kodi është gabim ose ka skaduar.'); return; }
      hyriMeSukses(pretendeshPer2FA);
    } finally { setDuke(false); }
  }

  if (pretendeshPer2FA) {
    return (
      <div className="app-shell">
        <div className="krye" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 34px)', justifyContent: 'center' }}>
          <div className="krye-titull" style={{ textAlign: 'center' }}>
            <h1 style={{ whiteSpace: 'normal' }}>Vërtetim me 2 Faktorë</h1>
            <small>Shkruaj kodin nga aplikacioni yt i autentifikimit</small>
          </div>
        </div>
        <div className="permbajtja" style={{ marginTop: 10 }}>
          <div className="fusha">
            <label>Kodi 6-shifror</label>
            <input
              autoFocus inputMode="numeric" maxLength={6} value={kodi2FA}
              onChange={e => setKodi2FA(e.target.value.replace(/\D/g, ''))}
              placeholder="000000" style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center' }}
              onKeyDown={e => e.key === 'Enter' && konfirmo2FA()}
            />
          </div>
          {gabimi && <div style={{ color: '#C92A2A', fontSize: 13.5, marginBottom: 14 }}>{gabimi}</div>}
          <button className="buton-plote" onClick={konfirmo2FA} disabled={duke || kodi2FA.length < 6}>
            {duke ? 'Duke kontrolluar…' : 'Konfirmo'}
          </button>
          <div style={{ marginTop: 14 }}>
            <button className="buton-sekondar" onClick={() => setPretendeshPer2FA(null)}>Kthehu</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="krye" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 34px)', justifyContent: 'center' }}>
        <div className="krye-titull" style={{ textAlign: 'center' }}>
          <h1 style={{ whiteSpace: 'normal' }}>Regjistri Digjital Shkollor</h1>
          <small>Hyr në llogarinë tënde</small>
        </div>
      </div>
      <div className="permbajtja" style={{ marginTop: 10 }}>
        <div className="fusha">
          <label>Username</label>
          <input autoFocus value={username} onChange={e => setUsername(e.target.value)} autoCapitalize="none" />
        </div>
        <div className="fusha">
          <label>Fjalëkalimi</label>
          <input type="password" value={fjalekalimi} onChange={e => setFjalekalimi(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && hyr()} />
        </div>
        {gabimi && <div style={{ color: '#C92A2A', fontSize: 13.5, marginBottom: 14 }}>{gabimi}</div>}
        <button className="buton-plote" onClick={hyr} disabled={duke || !username || !fjalekalimi}>
          {duke ? 'Duke kontrolluar…' : 'Hyr'}
        </button>
        <div style={{ marginTop: 20, fontSize: 12.5, color: 'var(--tekst-zbehte)', textAlign: 'center' }}>
          Herën e parë? Username: <b>admin</b> · Fjalëkalimi: <b>admin123</b><br />
          (ndryshoje menjëherë te "Përdoruesit" pasi të hysh)
        </div>
      </div>
    </div>
  );
}
