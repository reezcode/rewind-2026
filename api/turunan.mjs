/* Turunan kunci. Rumusnya harus sama persis dengan kartu/kunci.js di browser. */
import { createCipheriv, createDecipheriv, hkdfSync, pbkdf2Sync, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export const PUTARAN = 600_000; // PBKDF2-HMAC-SHA256, angka anjuran OWASP
const SCRYPT = { N: 2 ** 16, r: 8, p: 2, maxmem: 160 * 1024 * 1024 }; // 64 MB per percobaan, anjuran OWASP

const pokok = (kunci, garam, putaran) => pbkdf2Sync(kunci, Buffer.from(garam, 'base64'), putaran, 32, 'sha256');
const cabang = (bit, info) => Buffer.from(hkdfSync('sha256', bit, Buffer.alloc(0), info, 32));

export const bukti = (kunci, garam, putaran = PUTARAN) => cabang(pokok(kunci, garam, putaran), 'masuk').toString('base64');

const saring = (teks, garam) => new Promise((ya, tidak) => scrypt(teks, Buffer.from(garam, 'base64'), 32, SCRYPT, (e, h) => e ? tidak(e) : ya(h)));
export async function catatan(kunci) { // isi admin.json: tidak ada kunci pemilik di dalamnya
  const garam = randomBytes(16).toString('base64'), garamHash = randomBytes(16).toString('base64');
  return { v: 1, garam, putaran: PUTARAN, garamHash, hash: (await saring(bukti(kunci, garam), garamHash)).toString('base64') };
}
export async function cocok(admin, kiriman) {
  const h = await saring(kiriman, admin.garamHash), benar = Buffer.from(admin.hash, 'base64');
  return h.length == benar.length && timingSafeEqual(h, benar);
}

/* brankas: daftar orang, grup, dan album, terkunci dengan kunci pemilik */
export function bukaBrankas(b, putaran, kunci) {
  try {
    const u = Buffer.from(b.ct, 'base64'), d = createDecipheriv('aes-256-gcm', cabang(pokok(kunci, b.garam, putaran), 'isi'), Buffer.from(b.iv, 'base64'), { authTagLength: 16 });
    d.setAuthTag(u.subarray(-16)); return JSON.parse(Buffer.concat([d.update(u.subarray(0, -16)), d.final()]).toString('utf8'));
  } catch { return null; }
}
export function kunciBrankas(isi, putaran, kunci) {
  const t = Buffer.from(JSON.stringify(isi)), u = Buffer.alloc(Math.ceil((t.length + 1) / 1024) * 1024, 32), garam = randomBytes(16).toString('base64'), iv = randomBytes(12); t.copy(u);
  const c = createCipheriv('aes-256-gcm', cabang(pokok(kunci, garam, putaran), 'isi'), iv, { authTagLength: 16 });
  return { garam, iv: iv.toString('base64'), ct: Buffer.concat([c.update(u), c.final(), c.getAuthTag()]).toString('base64') };
}
