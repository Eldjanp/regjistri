// Hyrja me gjurmë gishti (biometri). Aplikacioni është lokal (pa server), kështu që gjurma
// vetëm "zhbllokon" llogarinë që e ka aktivizuar në këtë telefon: ruhet vetëm ID-ja e
// përdoruesit (jo fjalëkalimi), dhe hyrja kërkon verifikim real biometrik nga sistemi Android.
import { Capacitor } from '@capacitor/core';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

const CELESI = 'biometri_perdorues_id';
const CELESI_REFUZUAR = 'biometri_ofrimi_refuzuar';

function lexo(k) { try { return localStorage.getItem(k); } catch { return null; } }
function shkruaj(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } }

export async function eDisponueshme() {
  if (!Capacitor.isNativePlatform()) return false;
  try { return (await BiometricAuth.checkBiometry()).isAvailable; } catch { return false; }
}

export function perdoruesiIAktivizuar() {
  const v = lexo(CELESI);
  return v === null ? null : Number(v);
}
export function ofrimiIRefuzuar() { return lexo(CELESI_REFUZUAR) === '1'; }
export function refuzoOfrimin() { shkruaj(CELESI_REFUZUAR, '1'); }

async function verifiko(arsyeja) {
  await BiometricAuth.authenticate({
    // Titulli i aplikacionit shfaqet tashmë nga sistemi; këtu vetëm një tekst, pa përsëritje.
    cancelTitle: 'Anulo',
    allowDeviceCredential: false,
    androidTitle: arsyeja,
  });
}

// Kthen {ok:true} ose {ok:false, gabim}
export async function aktivizo(perdoruesiId) {
  try {
    await verifiko('Vendos gishtin për të aktivizuar hyrjen');
    shkruaj(CELESI, String(perdoruesiId));
    shkruaj(CELESI_REFUZUAR, null);
    return { ok: true };
  } catch (e) {
    return { ok: false, gabim: 'Verifikimi me gjurmë gishti u anulua ose dështoi.' };
  }
}

export function caktivizo() { shkruaj(CELESI, null); }

// Kthen ID-në e përdoruesit nëse gjurma u njoh, përndryshe null.
export async function hyrMeGjurme() {
  const id = perdoruesiIAktivizuar();
  if (id === null) return null;
  try { await verifiko('Hyr me gjurmën e gishtit'); return id; } catch { return null; }
}
