import React, { useEffect, useRef, useState } from 'react';
import { provoLogin, provoKodin2FA, listoPerdoruesit } from '../lib/auth';
import * as biometri from '../lib/biometri';
import Fletushke from '../components/Fletushke';
import { useAuth } from '../lib/AuthContext';

export default function Login() {
  const { pretendeshPer2FA, setPretendeshPer2FA, hyriMeSukses } = useAuth();
  const [username, setUsername] = useState('');
  const [fjalekalimi, setFjalekalimi] = useState('');
  const [kodi2FA, setKodi2FA] = useState('');
  const [gabimi, setGabimi] = useState('');
  const [duke, setDuke] = useState(false);
  const [kaGjurme, setKaGjurme] = useState(false);   // gjurma është e aktivizuar për një llogari
  const [oferta, setOferta] = useState(null);        // përdoruesi për të cilin ofrohet aktivizimi
  const provuarAuto = useRef(false);

  async function hyrMeGjurme() {
    setGabimi('');
    const id = await biometri.hyrMeGjurme();
    if (id === null) return;
    const p = (await listoPerdoruesit()).find(u => u.id === id);
    if (!p) { biometri.caktivizo(); setKaGjurme(false); setGabimi('Llogaria e lidhur me gjurmën nuk ekziston më. Hyr me fjalëkalim.'); return; }
    hyriMeSukses(p);
  }

  useEffect(() => {
    (async () => {
      const gati = await biometri.eDisponueshme();
      const aktiv = gati && biometri.perdoruesiIAktivizuar() !== null;
      setKaGjurme(aktiv);
      if (aktiv && !provuarAuto.current) { provuarAuto.current = true; hyrMeGjurme(); }
    })();
  }, []);

  // Pas hyrjes së suksesshme me fjalëkalim: ofro aktivizimin e gjurmës nëse nuk është bërë ende.
  async function perfundoHyrjen(p) {
    if (await biometri.eDisponueshme() && biometri.perdoruesiIAktivizuar() !== p.id && !biometri.ofrimiIRefuzuar()) {
      setOferta(p);
      return;
    }
    hyriMeSukses(p);
  }

  async function hyr() {
    setGabimi(''); setDuke(true);
    try {
      const r = await provoLogin(username, fjalekalimi);
      if (!r.ok) { setGabimi(r.gabim); return; }
      if (r.kerkohet2FA) { setPretendeshPer2FA(r.perdoruesi); return; }
      await perfundoHyrjen(r.perdoruesi);
    } finally { setDuke(false); }
  }

  async function konfirmo2FA() {
    setGabimi(''); setDuke(true);
    try {
      const eSakte = await provoKodin2FA(pretendeshPer2FA.id, kodi2FA);
      if (!eSakte) { setGabimi('Kodi është gabim ose ka skaduar.'); return; }
      await perfundoHyrjen(pretendeshPer2FA);
    } finally { setDuke(false); }
  }

  function ofertaFletushke() {
    return (
      <Fletushke titulli="Hyrje me gjurmë gishti" onMbyll={() => { setOferta(null); hyriMeSukses(oferta); }}>
        <div style={{ fontSize: 14.5, lineHeight: 1.6, marginBottom: 16 }}>
          Dëshiron të hysh herën tjetër thjesht me gjurmën e gishtit, pa shkruar fjalëkalimin?
          (Gishti duhet të jetë i regjistruar më parë në cilësimet e telefonit.)
        </div>
        <button className="buton-plote" onClick={async () => {
          const r = await biometri.aktivizo(oferta.id);
          if (!r.ok) { setGabimi(r.gabim); }
          const p = oferta; setOferta(null); hyriMeSukses(p);
        }}>Aktivizo</button>
        <div style={{ marginTop: 12 }}>
          <button className="buton-sekondar" onClick={() => { biometri.refuzoOfrimin(); const p = oferta; setOferta(null); hyriMeSukses(p); }}>Jo, faleminderit</button>
        </div>
      </Fletushke>
    );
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
        {oferta && ofertaFletushke()}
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
        {kaGjurme && (
          <button className="buton-gjurme" onClick={hyrMeGjurme}>👆 Hyr me gjurmë gishti</button>
        )}
      </div>
      {oferta && ofertaFletushke()}
    </div>
  );
}
