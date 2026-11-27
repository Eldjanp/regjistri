import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';
import Classes from './pages/Classes';
import ClassSubjects from './pages/ClassSubjects';
import ClassPage from './pages/ClassPage';
import Importo from './pages/Importo';
import Eksporto from './pages/Eksporto';
import Rreth from './pages/Rreth';
import VitiShkollor from './pages/VitiShkollor';
import Nxenesit from './pages/Nxenesit';
import Lendet from './pages/Lendet';
import Perdoruesit from './pages/Perdoruesit';
import NotaVjetoreGrid, { NotaVjetoreKlasat, NotaVjetoreLendet } from './pages/NotaVjetore';

function Permbajtja() {
  const { gati, perdoruesi } = useAuth();
  if (!gati) return <div className="app-shell"><div className="bosh-info">Duke u ngarkuar…</div></div>;
  if (!perdoruesi) return <Login />;

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/klasat" element={<Classes />} />
        <Route path="/klasat/:klaseId/lendet" element={<ClassSubjects />} />
        <Route path="/klasat/:klaseId/lendet/:lendeId" element={<ClassPage />} />
        <Route path="/viti-shkollor" element={<VitiShkollor />} />
        <Route path="/nxenesit" element={<Nxenesit />} />
        <Route path="/lendet" element={<Lendet />} />
        <Route path="/nota-vjetore" element={<NotaVjetoreKlasat />} />
        <Route path="/nota-vjetore/:klaseId/lendet" element={<NotaVjetoreLendet />} />
        <Route path="/nota-vjetore/:klaseId/lendet/:lendeId" element={<NotaVjetoreGrid />} />
        <Route path="/perdoruesit" element={<Perdoruesit />} />
        <Route path="/importo" element={<Importo />} />
        <Route path="/eksporto" element={<Eksporto />} />
        <Route path="/rreth" element={<Rreth />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Permbajtja />
    </AuthProvider>
  );
}
