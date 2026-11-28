import React, { useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import Krye from '../components/Krye';

export default function Rreth() {
  // Lexo versionin e VËRTETË të APK-së së instaluar (versionName/versionCode nga
  // android/app/build.gradle), jo një numër të shkruar me dorë që harrohet të përditësohet.
  const [versioni, setVersioni] = useState(null);
  useEffect(() => {
    CapacitorApp.getInfo().then(info => setVersioni(info)).catch(() => setVersioni(false));
  }, []);

  return (
    <>
      <Krye titulli="Rreth Aplikacionit" />
      <div className="permbajtja">
        <div style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--tekst)' }}>
          <p>
            <b>Regjistri Digjital Shkollor — Android</b><br />
            {versioni === null && 'Duke lexuar versionin…'}
            {versioni === false && 'Versioni: i panjohur'}
            {versioni && `Versioni ${versioni.version} (build ${versioni.build})`}
          </p>
          <p>
            Ky aplikacion punon plotësisht <b>pa internet</b>, me të dhënat e ruajtura vetëm brenda këtij telefoni/tableti.
          </p>
          <p>
            Të dhënat futen duke importuar një skedar backup (<code>.json</code>) të eksportuar nga aplikacioni desktop
            "Regjistri Digjital Shkollor". Ndryshimet që bëni këtu (tema, nota, shënime) mund t'i ktheni te kompjuteri
            duke eksportuar sërish një backup nga ky telefon dhe duke e importuar atë te desktopi.
          </p>
        </div>
      </div>
    </>
  );
}
