import React, { useState } from 'react';
import Krye from '../components/Krye';
import { eksportoNeJSON } from '../lib/idb';

export default function Eksporto() {
  const [gjendja, setGjendja] = useState('gati');
  const [mesazhi, setMesazhi] = useState('');

  async function eksporto() {
    setGjendja('duke');
    try {
      const tDhena = await eksportoNeJSON();
      const permbajtja = JSON.stringify(tDhena, null, 2);
      const emriSkedarit = `backup-regjistri-telefoni-${new Date().toISOString().slice(0, 10)}.json`;

      try {
        // Rruga "native" — e ruan te dosja e dokumenteve dhe hap panelin e ndarjes (share sheet),
        // që përdoruesi ta dërgojë ku të dojë (email, cloud, kompjuter me kabllo).
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');
        await Filesystem.writeFile({
          path: emriSkedarit, data: permbajtja, directory: Directory.Cache, encoding: Encoding.UTF8
        });
        const { uri } = await Filesystem.getUri({ path: emriSkedarit, directory: Directory.Cache });
        await Share.share({ title: 'Backup Regjistri', url: uri });
        setMesazhi('Skedari u krijua — zgjidh ku do ta dërgosh nga paneli i ndarjes.');
      } catch (eNative) {
        // Rënie mbrapa në shfletues të zakonshëm (jo brenda Capacitor-it): shkarkim i thjeshtë.
        const blob = new Blob([permbajtja], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = emriSkedarit; a.click();
        URL.revokeObjectURL(url);
        setMesazhi('Skedari u shkarkua.');
      }
      setGjendja('sukses');
    } catch (err) {
      setGjendja('gabim');
      setMesazhi(err.message || 'Gabim gjatë eksportimit.');
    }
  }

  return (
    <>
      <Krye titulli="Eksporto Backup" nentitulli="Nga ky telefon" />
      <div className="permbajtja">
        <div style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--tekst-zbehte)', marginBottom: 22 }}>
          Krijon një skedar <code>.json</code> me të gjitha të dhënat e ruajtura në këtë telefon (klasat, nxënësit, temat,
          regjistrin, notat). Ky skedar mund të importohet sërish në aplikacionin desktop (Cilësimet → Backup → Rikthe nga JSON),
          që ndryshimet e bëra në telefon të kthehen te kompjuteri.
        </div>
        <button className="buton-plote" onClick={eksporto} disabled={gjendja === 'duke'}>
          {gjendja === 'duke' ? 'Duke eksportuar…' : '📤 Eksporto Tani'}
        </button>
        {gjendja === 'sukses' && (
          <div style={{ marginTop: 18, background: '#EBFBEE', border: '1.5px solid #B2F2BB', borderRadius: 16, padding: '14px 16px', color: '#2B8A3E', fontSize: 14 }}>
            ✅ {mesazhi}
          </div>
        )}
        {gjendja === 'gabim' && (
          <div style={{ marginTop: 18, background: '#FFF5F5', border: '1.5px solid #FFC9C9', borderRadius: 16, padding: '14px 16px', color: '#C92A2A', fontSize: 14 }}>
            ❌ {mesazhi}
          </div>
        )}
      </div>
    </>
  );
}
