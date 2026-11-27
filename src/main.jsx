import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import './styles.css';

(async () => {
  try {
    // Ngjyra e statusbar-it (kokës) të Android-it — dështon pa problem jashtë Capacitor-it
    // (p.sh. kur testohet si faqe e zakonshme web në shfletues).
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setBackgroundColor({ color: '#1B1536' });
    await StatusBar.setStyle({ style: Style.Dark });
  } catch (e) { /* jo brenda Capacitor-it — injoro */ }
})();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>
);
