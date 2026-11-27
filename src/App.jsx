import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Classes from './pages/Classes';
import ClassSubjects from './pages/ClassSubjects';
import ClassPage from './pages/ClassPage';
import Importo from './pages/Importo';
import Eksporto from './pages/Eksporto';
import Rreth from './pages/Rreth';

export default function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/klasat" element={<Classes />} />
        <Route path="/klasat/:klaseId/lendet" element={<ClassSubjects />} />
        <Route path="/klasat/:klaseId/lendet/:lendeId" element={<ClassPage />} />
        <Route path="/importo" element={<Importo />} />
        <Route path="/eksporto" element={<Eksporto />} />
        <Route path="/rreth" element={<Rreth />} />
      </Routes>
    </div>
  );
}
