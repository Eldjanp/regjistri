import React from 'react';
import Krye from '../components/Krye';

export default function Rreth() {
  return (
    <>
      <Krye titulli="Rreth Aplikacionit" />
      <div className="permbajtja">
        <div style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--tekst)' }}>
          <p><b>Regjistri Digjital Shkollor — Android</b><br />Versioni 1.0.0</p>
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
