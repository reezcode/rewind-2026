/* Gudang: satu-satunya bagian yang menyentuh berkas. Isinya sudah terkunci dari browser, jadi di sini cuma diperiksa bentuknya. */
import { createHash, randomBytes } from 'node:crypto';
import { constants as C } from 'node:fs';
import { mkdir, open, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const DATA = process.env.DATA || '/data';
export const ISI = join(DATA, 'isi'), RAHASIA = join(DATA, 'rahasia'), ADMIN = join(RAHASIA, 'admin.json'), PESAN = join(ISI, 'pesan.json');
const ALBUM = join(ISI, 'album'), SEMENTARA = join(ISI, '.sementara');
const BATAS_TOTAL = Math.max(10, Number(process.env.BATAS_MB) || 2048) * 1024 * 1024, BATAS_BERKAS = 5000, BATAS_SATU = 8 * 1024 * 1024;

export class Tolak extends Error { constructor(status, kode) { super(kode); this.status = status; this.kode = kode; } }
const salah = () => { throw new Tolak(400, 'invalid_content'); };

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const b64 = (s, min, maks) => typeof s == 'string' && s.length >= min && s.length <= maks && s.length % 4 == 0 && B64.test(s) ? s : salah();
const persis = (o, kunci) => o && typeof o == 'object' && !Array.isArray(o) && Object.keys(o).length == kunci.length && kunci.every(k => Object.hasOwn(o, k)) ? o : salah();
export const jalurAlbum = p => /^album\/[A-Za-z0-9]{8,32}\.txt$/.test(p);

export function periksaPesan(teks) { // disusun ulang dari bagian yang dikenal, jadi tidak ada titipan lain yang ikut tersimpan
  if (typeof teks != 'string' || teks.length > 6e6) salah(); let d; try { d = JSON.parse(teks); } catch { salah(); }
  persis(d, ['v', 'garam', 'putaran', 'surat', 'brankas']); persis(d.brankas, ['garam', 'iv', 'ct']);
  if (d.v !== 1 || !Number.isInteger(d.putaran) || d.putaran < 600_000 || d.putaran > 5_000_000 || !Array.isArray(d.surat) || d.surat.length > 2000) salah();
  return JSON.stringify({ v: 1, garam: b64(d.garam, 24, 24), putaran: d.putaran, surat: d.surat.map(s => (persis(s, ['t', 'iv', 'ct']), { t: b64(s.t, 16, 16), iv: b64(s.iv, 16, 16), ct: b64(s.ct, 24, 4e5) })), brankas: { garam: b64(d.brankas.garam, 24, 24), iv: b64(d.brankas.iv, 16, 16), ct: b64(d.brankas.ct, 24, 4e6) } });
}

export const sidik = t => createHash('sha256').update(t).digest('hex');
export async function tulis(tujuan, teks, mode = 0o644, lewat = SEMENTARA) { // ditulis ke berkas sementara dulu, lalu ditukar sekaligus: tidak ada berkas setengah jadi
  const s = join(lewat, randomBytes(12).toString('hex')), f = await open(s, C.O_WRONLY | C.O_CREAT | C.O_EXCL | C.O_SYNC, mode); // O_SYNC: langsung sampai ke disk. fsync() dilarang Node saat --permission aktif
  try { await f.writeFile(teks); } finally { await f.close(); } await rename(s, tujuan);
}

export async function siapkan() {
  await mkdir(RAHASIA, { recursive: true, mode: 0o700 }); await mkdir(ALBUM, { recursive: true }); await rm(SEMENTARA, { recursive: true, force: true }); await mkdir(SEMENTARA, { recursive: true, mode: 0o700 });
  try { await stat(PESAN); } catch { await tulis(PESAN, JSON.stringify({ v: 1, garam: randomBytes(16).toString('base64'), putaran: 600_000, surat: [], brankas: null })); }
}
export const bacaPesan = () => readFile(PESAN, 'utf8');
export const bacaAdmin = async () => { try { const t = await readFile(ADMIN, 'utf8'); return { ...JSON.parse(t), sidik: sidik(t) }; } catch (e) { if (e.code == 'ENOENT') return null; throw e; } };

async function isiAlbum() { const m = new Map(); for (const n of await readdir(ALBUM)) m.set('album/' + n, (await stat(join(ALBUM, n))).size); return m; }

let antrean = Promise.resolve(); // penyimpanan selalu satu per satu
export const simpan = (dasar, berkas) => { const p = antrean.then(() => kerjakan(dasar, berkas)); antrean = p.catch(() => {}); return p; };
async function kerjakan(dasar, berkas) {
  if (!berkas || typeof berkas != 'object' || Array.isArray(berkas) || typeof dasar != 'string' || !/^[0-9a-f]{64}$/.test(dasar)) salah();
  const D = Object.entries(berkas); if (!D.length || D.length > 6000) salah(); let pesan = null; const baru = [], buang = [];
  for (const [p, t] of D) { // semuanya diperiksa dulu, baru ada yang ditulis
    if (p == 'pesan.json') pesan = periksaPesan(t); else if (!jalurAlbum(p)) salah(); else if (t === null) buang.push(p); else baru.push([p, b64(t, 40, BATAS_SATU)]);
  }
  if (dasar != sidik(await bacaPesan())) throw new Tolak(409, 'conflict');
  if (baru.length) {
    const ada = await isiAlbum(); for (const [p, t] of baru) ada.set(p, t.length); for (const p of buang) ada.delete(p);
    let jml = 0; for (const n of ada.values()) jml += n; if (ada.size > BATAS_BERKAS || jml > BATAS_TOTAL) throw new Tolak(413, 'penuh');
  }
  for (const [p, t] of baru) await tulis(join(ISI, p), t); // foto dulu, lalu daftarnya, terakhir berkas lama dibuang
  if (pesan) await tulis(PESAN, pesan);
  for (const p of buang) await rm(join(ISI, p), { force: true });
  return { versi: pesan ? sidik(pesan) : dasar, ditulis: baru.length + (pesan ? 1 : 0), dihapus: buang.length };
}
