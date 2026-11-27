// Përdoruesit, hyrja (login) dhe vërtetimi me dy-faktorë (2FA) — gjithçka lokale, brenda
// vetë telefonit (store 'perdoruesit', jo pjesë e backup-it të përbashkët me desktop-in).
import { merrNjenen, ruaj, fshi, idENre } from './idb';
import { hashoFjalekalimin, kontrolloFjalekalimin, gjeneroSekretTOTP, konfirmoKodinTOTP } from './kripto';

export async function listoPerdoruesit() {
  const t = await merrNjenen('perdoruesit');
  return t.sort((a, b) => a.username.localeCompare(b.username, 'sq'));
}

// Krijohet automatikisht në hapjen e parë të aplikacionit, nëse s'ka ende asnjë përdorues.
export async function sigurohuQeKaAdmin() {
  const t = await merrNjenen('perdoruesit');
  if (t.length > 0) return false;
  await ruaj('perdoruesit', {
    id: idENre(),
    username: 'admin',
    passwordHash: await hashoFjalekalimin('admin123'),
    roli: 'admin',
    totpAktiv: false,
    totpSekret: null
  });
  return true;
}

export async function gjejPerUsername(username) {
  const t = await merrNjenen('perdoruesit');
  return t.find(u => u.username.toLowerCase() === (username || '').trim().toLowerCase()) || null;
}

export async function provoLogin(username, fjalekalimi) {
  const perdoruesi = await gjejPerUsername(username);
  if (!perdoruesi) return { ok: false, gabim: 'Username i panjohur.' };
  const esaktaFjalekalimi = await kontrolloFjalekalimin(fjalekalimi, perdoruesi.passwordHash);
  if (!esaktaFjalekalimi) return { ok: false, gabim: 'Fjalëkalimi është gabim.' };
  return { ok: true, perdoruesi, kerkohet2FA: !!perdoruesi.totpAktiv };
}

export async function provoKodin2FA(perdoruesiId, kodi) {
  const t = await merrNjenen('perdoruesit');
  const perdoruesi = t.find(u => u.id === perdoruesiId);
  if (!perdoruesi || !perdoruesi.totpAktiv || !perdoruesi.totpSekret) return false;
  return konfirmoKodinTOTP(perdoruesi.totpSekret, kodi);
}

export async function shtoPerdorues({ username, fjalekalimi, roli = 'mesues' }) {
  const ekzistuesi = await gjejPerUsername(username);
  if (ekzistuesi) throw new Error('Ky username ekziston tashmë.');
  const rreshti = {
    id: idENre(), username: username.trim(), passwordHash: await hashoFjalekalimin(fjalekalimi),
    roli, totpAktiv: false, totpSekret: null
  };
  await ruaj('perdoruesit', rreshti);
  return rreshti;
}

export async function perditesoUsernamin(id, usernameIRi) {
  const t = await merrNjenen('perdoruesit');
  const p = t.find(u => u.id === id);
  if (!p) return;
  await ruaj('perdoruesit', { ...p, username: usernameIRi.trim() });
}

export async function perditesoFjalekalimin(id, fjalekalimiIRi) {
  const t = await merrNjenen('perdoruesit');
  const p = t.find(u => u.id === id);
  if (!p) return;
  await ruaj('perdoruesit', { ...p, passwordHash: await hashoFjalekalimin(fjalekalimiIRi) });
}

export async function fshiPerdoruesin(id) {
  await fshi('perdoruesit', id);
}

// Hap 1: gjeneron një sekret të ri (ende JO aktiv) që t'i shfaqet përdoruesit si tekst për ta
// shkruar dorazi te aplikacioni i autentifikimit (Google Authenticator etj.) — pa QR.
export function gjeneroSekretinERiPer2FA() {
  return gjeneroSekretTOTP();
}

// Hap 2: përdoruesi shkruan kodin 6-shifror aktual nga aplikacioni i tij i autentifikimit; vetëm
// nëse përputhet, 2FA aktivizohet realisht (kështu sigurohemi që e ka konfiguruar saktë).
export async function aktivizo2FA(id, sekretBase32, kodiKonfirmues) {
  const eSakte = await konfirmoKodinTOTP(sekretBase32, kodiKonfirmues);
  if (!eSakte) return false;
  const t = await merrNjenen('perdoruesit');
  const p = t.find(u => u.id === id);
  if (!p) return false;
  await ruaj('perdoruesit', { ...p, totpAktiv: true, totpSekret: sekretBase32 });
  return true;
}

export async function caktivizo2FA(id) {
  const t = await merrNjenen('perdoruesit');
  const p = t.find(u => u.id === id);
  if (!p) return;
  await ruaj('perdoruesit', { ...p, totpAktiv: false, totpSekret: null });
}
