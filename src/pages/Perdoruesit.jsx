import React, { useEffect, useState } from 'react';
import Krye from '../components/Krye';
import Fletushke from '../components/Fletushke';
import { useAuth } from '../lib/AuthContext';
import * as biometri from '../lib/biometri';
import {
  listoPerdoruesit, shtoPerdorues, perditesoUsernamin, perditesoFjalekalimin,
  fshiPerdoruesin, gjeneroSekretinERiPer2FA, aktivizo2FA, caktivizo2FA
} from '../lib/auth';

export default function Perdoruesit() {
  const { perdoruesi: perdoruesiAktual, dil } = useAuth();
  const [lista, setLista] = useState(null);
  const [perEdit, setPerEdit] = useState(null); // perdoruesi që po editohet
  const [dukeShto, setDukeShto] = useState(false);

  async function ringarko() { setLista(await listoPerdoruesit()); }
  useEffect(() => { ringarko(); }, []);

  return (
    <>
      <Krye titulli="Përdoruesit" nentitulli="Llogaritë e aplikacionit" />
      <div className="permbajtja">
        {lista === null && <div className="bosh-info">Duke u ngarkuar…</div>}
        {lista && lista.map(p => (
          <button key={p.id} className="rreshti-perdorues" onClick={() => setPerEdit(p)}>
            <div>
              <div style={{ fontWeight: 700 }}>{p.username}{p.id === perdoruesiAktual?.id ? ' (ti)' : ''}</div>
              <div style={{ fontSize: 12, color: 'var(--tekst-zbehte)' }}>
                {p.roli === 'admin' ? 'Administrator' : 'Mësues'} · 2FA {p.totpAktiv ? '✅ aktive' : '➖ joaktive'}
              </div>
            </div>
            <span style={{ color: 'var(--tekst-zbehte)' }}>›</span>
          </button>
        ))}

        <button className="buton-plote" style={{ marginTop: 18 }} onClick={() => setDukeShto(true)}>
          + Shto Përdorues të Ri
        </button>
      </div>

      {dukeShto && (
        <ShtoPerdoruesFletushke onMbyll={() => setDukeShto(false)} onUShtua={() => { setDukeShto(false); ringarko(); }} />
      )}
      {perEdit && (
        <EditoPerdoruesinFletushke
          perdoruesi={perEdit}
          eUneja={perEdit.id === perdoruesiAktual?.id}
          onMbyll={() => setPerEdit(null)}
          onNdryshuar={() => { setPerEdit(null); ringarko(); }}
          onFshive={() => { setPerEdit(null); ringarko(); }}
          onDeshAteDalurit={dil}
        />
      )}
    </>
  );
}

function ShtoPerdoruesFletushke({ onMbyll, onUShtua }) {
  const [username, setUsername] = useState('');
  const [fjalekalimi, setFjalekalimi] = useState('');
  const [gabimi, setGabimi] = useState('');

  async function ruaj() {
    setGabimi('');
    if (!username.trim() || fjalekalimi.length < 4) { setGabimi('Username dhe një fjalëkalim (min. 4 shkronja).'); return; }
    try {
      await shtoPerdorues({ username, fjalekalimi });
      onUShtua();
    } catch (e) { setGabimi(e.message); }
  }

  return (
    <Fletushke titulli="Përdorues i Ri" onMbyll={onMbyll}>
      <div className="fusha"><label>Username</label><input autoFocus value={username} onChange={e => setUsername(e.target.value)} /></div>
      <div className="fusha"><label>Fjalëkalimi</label><input type="password" value={fjalekalimi} onChange={e => setFjalekalimi(e.target.value)} /></div>
      {gabimi && <div style={{ color: '#C92A2A', fontSize: 13.5, marginBottom: 14 }}>{gabimi}</div>}
      <button className="buton-plote" onClick={ruaj}>Shto</button>
    </Fletushke>
  );
}

function EditoPerdoruesinFletushke({ perdoruesi, eUneja, onMbyll, onNdryshuar, onFshive, onDeshAteDalurit }) {
  const [username, setUsername] = useState(perdoruesi.username);
  const [fjalekalimiIRi, setFjalekalimiIRi] = useState('');
  const [duke2FA, setDuke2FA] = useState(false);
  const [sekreti, setSekreti] = useState(null);
  const [kodiKonfirmues, setKodiKonfirmues] = useState('');
  const [gabimi, setGabimi] = useState('');
  const [bioGati, setBioGati] = useState(false);
  const [bioAktiv, setBioAktiv] = useState(biometri.perdoruesiIAktivizuar() === perdoruesi.id);
  useEffect(() => { biometri.eDisponueshme().then(setBioGati); }, []);
  async function ndryshoBio() {
    if (bioAktiv) { biometri.caktivizo(); setBioAktiv(false); return; }
    const r = await biometri.aktivizo(perdoruesi.id);
    if (r.ok) setBioAktiv(true); else setGabimi(r.gabim);
  }

  async function ruajUsernamin() {
    await perditesoUsernamin(perdoruesi.id, username);
    onNdryshuar();
  }
  async function ruajFjalekalimin() {
    if (fjalekalimiIRi.length < 4) { setGabimi('Minimumi 4 shkronja.'); return; }
    await perditesoFjalekalimin(perdoruesi.id, fjalekalimiIRi);
    onNdryshuar();
  }
  function fillo2FA() {
    setSekreti(gjeneroSekretinERiPer2FA());
    setDuke2FA(true);
  }
  async function konfirmo2FA() {
    setGabimi('');
    const ok = await aktivizo2FA(perdoruesi.id, sekreti, kodiKonfirmues);
    if (!ok) { setGabimi('Kodi nuk përputhet. Sigurohu që e ke shtuar saktë sekretin te aplikacioni i autentifikimit.'); return; }
    onNdryshuar();
  }
  async function fikRin2FA() {
    await caktivizo2FA(perdoruesi.id);
    onNdryshuar();
  }
  async function fshi() {
    if (!confirm(`Fshi përdoruesin "${perdoruesi.username}"?`)) return;
    await fshiPerdoruesin(perdoruesi.id);
    onFshive();
    if (eUneja) onDeshAteDalurit();
  }

  return (
    <Fletushke titulli={perdoruesi.username} onMbyll={onMbyll}>
      <div className="fusha">
        <label>Username</label>
        <input value={username} onChange={e => setUsername(e.target.value)} />
      </div>
      <button className="buton-sekondar" style={{ marginBottom: 18 }} onClick={ruajUsernamin}>Ruaj Username-in</button>

      <div className="fusha">
        <label>Fjalëkalim i Ri (lëre bosh nëse s'do ndryshim)</label>
        <input type="password" value={fjalekalimiIRi} onChange={e => setFjalekalimiIRi(e.target.value)} />
      </div>
      {fjalekalimiIRi && <button className="buton-sekondar" style={{ marginBottom: 18 }} onClick={ruajFjalekalimin}>Ruaj Fjalëkalimin</button>}

      {eUneja && bioGati && (
        <div style={{ borderTop: '1.5px solid var(--kufi)', paddingTop: 16, marginTop: 4, marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--tekst-zbehte)', marginBottom: 10 }}>
            Hyrja me gjurmë gishti {bioAktiv ? '✅ aktive' : '➖ joaktive'}
          </label>
          <button className={bioAktiv ? 'buton-sekondar' : 'buton-plote'} onClick={ndryshoBio}>
            {bioAktiv ? 'Çaktivizo gjurmën e gishtit' : '👆 Aktivizo gjurmën e gishtit'}
          </button>
        </div>
      )}

      <div style={{ borderTop: '1.5px solid var(--kufi)', paddingTop: 16, marginTop: 4 }}>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--tekst-zbehte)', marginBottom: 10 }}>
          Vërtetimi me 2 Faktorë (2FA)
        </label>

        {!duke2FA && !perdoruesi.totpAktiv && (
          <button className="buton-plote" onClick={fillo2FA}>Aktivizo 2FA</button>
        )}
        {!duke2FA && perdoruesi.totpAktiv && (
          <button className="buton-sekondar" onClick={fikRin2FA}>Çaktivizo 2FA</button>
        )}

        {duke2FA && (
          <div>
            <div style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 10 }}>
              Hap aplikacionin tënd të autentifikimit (p.sh. Google Authenticator) → <b>Shto llogari → Shkruaj kodin dorazi
              (Enter a setup key)</b> → shkruaj këtë kod:
            </div>
            <div style={{
              fontFamily: 'monospace', fontSize: 20, letterSpacing: 3, textAlign: 'center',
              background: '#EFEBFB', borderRadius: 12, padding: '14px 10px', marginBottom: 16, wordBreak: 'break-all'
            }}>
              {sekreti}
            </div>
            <div className="fusha">
              <label>Kodi 6-shifror aktual (për konfirmim)</label>
              <input inputMode="numeric" maxLength={6} value={kodiKonfirmues}
                onChange={e => setKodiKonfirmues(e.target.value.replace(/\D/g, ''))}
                style={{ fontSize: 22, letterSpacing: 6, textAlign: 'center' }} />
            </div>
            {gabimi && <div style={{ color: '#C92A2A', fontSize: 13.5, marginBottom: 12 }}>{gabimi}</div>}
            <button className="buton-plote" onClick={konfirmo2FA} disabled={kodiKonfirmues.length < 6}>Konfirmo dhe Aktivizo</button>
          </div>
        )}
      </div>

      <button className="buton-sekondar" style={{ marginTop: 22, color: '#C92A2A', borderColor: '#FFC9C9' }} onClick={fshi}>
        Fshi Përdoruesin
      </button>
    </Fletushke>
  );
}
