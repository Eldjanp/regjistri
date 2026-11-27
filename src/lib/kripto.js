// Kriptografi e vetë-mjaftueshme (pa asnjë varësi npm shtesë) — përdor vetëm Web Crypto API,
// e disponueshme në çdo WebView Android modern. Përdoret për (1) hash-in e fjalëkalimeve
// (PBKDF2) dhe (2) kodet TOTP të vërtetimit me dy-faktorë (njësoj si Google Authenticator),
// por pa pasur nevojë të gjenerojmë/skanojmë ndonjë kod QR — sekreti shkruhet dorazi.

function teBajtePerShenim(str) {
  return new TextEncoder().encode(str);
}
function heksNgaBajtet(buf) {
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function bajteNgaHeksi(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  return arr;
}

// ---------- Fjalëkalimet: PBKDF2-SHA256 ----------
export async function hashoFjalekalimin(fjalekalimi) {
  const kripa = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(fjalekalimi, kripa);
  return `${heksNgaBajtet(kripa)}:${heksNgaBajtet(hash)}`;
}

export async function kontrolloFjalekalimin(fjalekalimi, hashIRuajtur) {
  const [kripaHex, hashHex] = (hashIRuajtur || '').split(':');
  if (!kripaHex || !hashHex) return false;
  const kripa = bajteNgaHeksi(kripaHex);
  const hash = await pbkdf2(fjalekalimi, kripa);
  return heksNgaBajtet(hash) === hashHex;
}

async function pbkdf2(fjalekalimi, kripa) {
  const kyci = await crypto.subtle.importKey('raw', teBajtePerShenim(fjalekalimi), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: kripa, iterations: 120000, hash: 'SHA-256' }, kyci, 256);
}

// ---------- Base32 (për sekretin TOTP) ----------
const ALFABETI_32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// E RËNDËSISHME: gjatësia (në bajte) duhet e tillë që numri i bitesh (bajte×8) të ndahet
// saktësisht me 5 (p.sh. 10, 15, 20 bajte), përndryshe kodimi base32 del me një gjatësi
// "të pavlefshme" (bllok i pjesshëm me vetëm 1 shenjë) që Google Authenticator e refuzon si
// "too short"/të keqformuar, edhe pse sekreti në vetvete është mjaft i gjatë. 20 bajte (160 bit)
// = saktësisht 32 shenja base32, pa asnjë bit të mbetur — standard (njësoj si shumica e
// aplikacioneve 2FA).
export function gjeneroSekretTOTP(gjatesiaBajte = 20) {
  const bajtet = crypto.getRandomValues(new Uint8Array(gjatesiaBajte));
  let biteshi = '';
  for (const b of bajtet) biteshi += b.toString(2).padStart(8, '0');
  let rezultati = '';
  for (let i = 0; i + 5 <= biteshi.length; i += 5) {
    rezultati += ALFABETI_32[parseInt(biteshi.substr(i, 5), 2)];
  }
  return rezultati;
}

function base32NeBajte(base32) {
  const i = base32.toUpperCase().replace(/=+$/, '');
  let biteshi = '';
  for (const ch of i) {
    const v = ALFABETI_32.indexOf(ch);
    if (v === -1) continue;
    biteshi += v.toString(2).padStart(5, '0');
  }
  const bajtet = [];
  for (let i2 = 0; i2 + 8 <= biteshi.length; i2 += 8) {
    bajtet.push(parseInt(biteshi.substr(i2, 8), 2));
  }
  return new Uint8Array(bajtet);
}

// ---------- TOTP (RFC 6238), hap 30 sekonda, 6 shifra, HMAC-SHA1 ----------
async function hotp(sekretBajte, numeratori) {
  const kyci = await crypto.subtle.importKey('raw', sekretBajte, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const numeratoriBuf = new ArrayBuffer(8);
  const dv = new DataView(numeratoriBuf);
  // 64-bit big-endian; numeratori mjafton deri më 2^32 kohë 30-sekondëshe (~4 mijëvjeçarë)
  dv.setUint32(4, numeratori >>> 0);
  dv.setUint32(0, Math.floor(numeratori / 2 ** 32));
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', kyci, numeratoriBuf));
  const zhvendosja = hmac[hmac.length - 1] & 0x0f;
  const kodi4Bajte =
    ((hmac[zhvendosja] & 0x7f) << 24) |
    ((hmac[zhvendosja + 1] & 0xff) << 16) |
    ((hmac[zhvendosja + 2] & 0xff) << 8) |
    (hmac[zhvendosja + 3] & 0xff);
  return String(kodi4Bajte % 1000000).padStart(6, '0');
}

export async function kodiTOTPAktual(sekretBase32, koha = Date.now()) {
  const numeratori = Math.floor(koha / 1000 / 30);
  return hotp(base32NeBajte(sekretBase32), numeratori);
}

// Pranon kodin nëse përputhet me dritaren aktuale ±1 hap (30s para/pas), për të toleruar
// një sinkronizim të lehtë të gabuar të orës mes telefonit dhe aplikacionit të autentifikimit.
export async function konfirmoKodinTOTP(sekretBase32, kodi, koha = Date.now()) {
  const numeratoriBaze = Math.floor(koha / 1000 / 30);
  const bajtetSekret = base32NeBajte(sekretBase32);
  for (let d = -1; d <= 1; d++) {
    const prites = await hotp(bajtetSekret, numeratoriBaze + d);
    if (prites === String(kodi).trim()) return true;
  }
  return false;
}
