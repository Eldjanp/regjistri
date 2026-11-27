import React, { createContext, useContext, useEffect, useState } from 'react';
import { sigurohuQeKaAdmin } from './auth';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [gati, setGati] = useState(false);
  const [perdoruesi, setPerdoruesi] = useState(null); // { id, username, roli } | null
  const [pretendeshPer2FA, setPretendeshPer2FA] = useState(null); // perdoruesi gjatë hapit të 2FA-së

  useEffect(() => { sigurohuQeKaAdmin().finally(() => setGati(true)); }, []);

  function hyriMeSukses(p) {
    setPretendeshPer2FA(null);
    setPerdoruesi({ id: p.id, username: p.username, roli: p.roli });
  }

  function dil() {
    setPerdoruesi(null);
    setPretendeshPer2FA(null);
  }

  return (
    <AuthCtx.Provider value={{ gati, perdoruesi, pretendeshPer2FA, setPretendeshPer2FA, hyriMeSukses, dil }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  return useContext(AuthCtx);
}
