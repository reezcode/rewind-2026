/* Gudang: satu-satunya bagian yang menyentuh berkas. Isinya sudah terkunci dari browser, jadi di sini cuma diperiksa bentuknya. */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { constants as C } from 'node:fs';
import { mkdir, open, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

const DATA = process.env.DATA || '/data';
export const ISI = join(DATA, 'isi'), RAHASIA = join(DATA, 'rahasia'), ADMIN = join(RAHASIA, 'admin.json'), PESAN = join(ISI, 'pesan.json');
const ALBUM = join(ISI, 'album'), BALASAN = join(ISI, 'balasan'), SEMENTARA = join(ISI, '.sementara'), TITIPAN = join(ISI, '.titipan'); // titipan: foto yang sudah sampai tapi kartunya belum disimpan
const BATAS_TOTAL = Math.max(10, Number(process.env.BATAS_MB) || 2048) * 1024 * 1024, BATAS_BERKAS = 5000, BATAS_SATU = 8 * 1024 * 1024, BATAS_BALASAN = 1000, BATAS_PER_SURAT = 20, UMUR_TITIPAN = 12 * 3600e3;
export const BATAS_FOTO = BATAS_SATU / 4 * 3; // ukuran mentahnya, sebelum ditulis sebagai base64

export class Tolak extends Error { constructor(status, kode) { super(kode); this.status = status; this.kode = kode; } }
const salah = () => { throw new Tolak(400, 'invalid_content'); };

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const b64 = (s, min, maks) => typeof s == 'string' && s.length >= min && s.length <= maks && s.length % 4 == 0 && B64.test(s) ? s : salah();
const b32 = s => typeof s == 'string' && /^[A-Za-z0-9+/]{43}=$/.test(s) ? s : salah(); // tepat 32 byte
const persis = (o, kunci) => o && typeof o == 'object' && !Array.isArray(o) && Object.keys(o).length == kunci.length && kunci.every(k => Object.hasOwn(o, k)) ? o : salah();
export const jalurAlbum = p => /^album\/[A-Za-z0-9]{8,32}\.txt$/.test(p);

export function periksaPesan(teks) { // disusun ulang dari bagian yang dikenal, jadi tidak ada titipan lain yang ikut tersimpan
  if (typeof teks != 'string' || teks.length > 6e6) salah(); let d; try { d = JSON.parse(teks); } catch { salah(); }
  persis(d, ['v', 'garam', 'putaran', 'surat', 'brankas']); persis(d.brankas, ['garam', 'iv', 'ct']);
  if (d.v !== 1 || !Number.isInteger(d.putaran) || d.putaran < 600_000 || d.putaran > 5_000_000 || !Array.isArray(d.surat) || d.surat.length > 2000) salah();
  return JSON.stringify({ v: 1, garam: b64(d.garam, 24, 24), putaran: d.putaran, surat: d.surat.map(s => (persis(s, s?.b === undefined ? ['t', 'iv', 'ct'] : ['t', 'b', 'iv', 'ct']), { t: b64(s.t, 16, 16), ...(s.b === undefined ? {} : { b: b32(s.b) }), iv: b64(s.iv, 16, 16), ct: b64(s.ct, 24, 4e5) })), brankas: { garam: b64(d.brankas.garam, 24, 24), iv: b64(d.brankas.iv, 16, 16), ct: b64(d.brankas.ct, 24, 4e6) } });
}

export const sidik = t => createHash('sha256').update(t).digest('hex');
export async function tulis(tujuan, teks, mode = 0o644, lewat = SEMENTARA) { // ditulis ke berkas sementara dulu, lalu ditukar sekaligus: tidak ada berkas setengah jadi
  const s = join(lewat, randomBytes(12).toString('hex')), f = await open(s, C.O_WRONLY | C.O_CREAT | C.O_EXCL | C.O_SYNC, mode); // O_SYNC: langsung sampai ke disk. fsync() dilarang Node saat --permission aktif
  try { await f.writeFile(teks); } finally { await f.close(); } await rename(s, tujuan);
}

export async function siapkan() {
  await mkdir(RAHASIA, { recursive: true, mode: 0o700 }); await mkdir(ALBUM, { recursive: true }); await mkdir(BALASAN, { recursive: true }); await rm(SEMENTARA, { recursive: true, force: true }); await mkdir(SEMENTARA, { recursive: true, mode: 0o700 }); await mkdir(TITIPAN, { recursive: true, mode: 0o700 }); await isiTitipan();
  try { await stat(PESAN); } catch { await tulis(PESAN, JSON.stringify({ v: 1, garam: randomBytes(16).toString('base64'), putaran: 600_000, surat: [], brankas: null })); }
}
export const bacaPesan = () => readFile(PESAN, 'utf8');
export const bacaAdmin = async () => { try { const t = await readFile(ADMIN, 'utf8'); return { ...JSON.parse(t), sidik: sidik(t) }; } catch (e) { if (e.code == 'ENOENT') return null; throw e; } };

async function isiAlbum() { const m = new Map(); for (const n of await readdir(ALBUM)) m.set('album/' + n, (await stat(join(ALBUM, n))).size); return m; }

async function isiTitipan() { const m = new Map(); for (const n of await readdir(TITIPAN)) { const f = join(TITIPAN, n), s = await stat(f); if (Date.now() - s.mtimeMs > UMUR_TITIPAN) await rm(f, { force: true }); else m.set('album/' + n, s.size); } return m; } // yang ditinggal pemiliknya dibuang di sini
function periksaRuang(...M) { const ada = new Map(M.flatMap(m => [...m])); let jml = 0; for (const n of ada.values()) jml += n; if (ada.size > BATAS_BERKAS || jml > BATAS_TOTAL) throw new Tolak(413, 'penuh'); }

let antrean = Promise.resolve(); // penyimpanan selalu satu per satu
const antre = f => { const p = antrean.then(f); antrean = p.catch(() => {}); return p; };
export const simpan = (dasar, berkas, titipan) => antre(() => kerjakan(dasar, berkas, titipan));
export const titip = (jalur, isi) => antre(async () => { // satu foto, dikirim selagi pemiliknya masih menyunting. Baru jadi bagian kartu setelah disebut di simpan()
  if (typeof jalur != 'string' || !jalurAlbum(jalur) || isi.length < 29) salah(); const t = isi.toString('base64');
  periksaRuang(await isiAlbum(), await isiTitipan(), [[jalur, t.length]]); await tulis(join(TITIPAN, jalur.slice(6)), t);
});
async function kerjakan(dasar, berkas, titipan = []) {
  if (!berkas || typeof berkas != 'object' || Array.isArray(berkas) || typeof dasar != 'string' || !/^[0-9a-f]{64}$/.test(dasar)) salah();
  const D = Object.entries(berkas); if (!D.length || D.length > 6000) salah(); let pesan = null; const baru = [], buang = []; if (!Array.isArray(titipan) || titipan.length > BATAS_BERKAS || !titipan.every(p => typeof p == 'string' && jalurAlbum(p) && !Object.hasOwn(berkas, p))) salah();
  for (const [p, t] of D) { // semuanya diperiksa dulu, baru ada yang ditulis
    if (p == 'pesan.json') pesan = periksaPesan(t); else if (!jalurAlbum(p)) salah(); else if (t === null) buang.push(p); else baru.push([p, b64(t, 40, BATAS_SATU)]);
  }
  if (dasar != sidik(await bacaPesan())) throw new Tolak(409, 'conflict');
  const ada = await isiAlbum(), T = await isiTitipan(), pindah = [...new Set(titipan)].filter(p => T.has(p)); if (titipan.some(p => !T.has(p) && !ada.has(p))) throw new Tolak(409, 'titipan'); // ada yang belum sampai atau sudah kedaluwarsa: browser mengirimnya lagi
  if (baru.length) { for (const p of buang) ada.delete(p); periksaRuang(ada, T, baru.map(([p, t]) => [p, t.length])); }
  for (const p of pindah) await rename(join(TITIPAN, p.slice(6)), join(ISI, p));
  for (const [p, t] of baru) await tulis(join(ISI, p), t); // foto dulu, lalu daftarnya, terakhir berkas lama dibuang
  if (pesan) await tulis(PESAN, pesan);
  for (const p of buang) await rm(join(ISI, p), { force: true });
  return { versi: pesan ? sidik(pesan) : dasar, ditulis: pindah.length + baru.length + (pesan ? 1 : 0), dihapus: buang.length };
}

/* ---- balasan surat: satu balasan satu berkas, sudah terkunci dari browser pengirimnya. Yang bisa membukanya cuma pemegang kunci pemilik ---- */
const POLA_BALASAN = /^[0-9a-f]{24}-[0-9a-z]{8,10}-[0-9a-f]{12}$/; // tanda suratnya, waktu, lalu acak
export async function simpanBalasan(d) {
  persis(d, ['t', 'bukti', 'p', 'iv', 'ct']); const t = b64(d.t, 16, 16), bukti = Buffer.from(b32(d.bukti), 'base64'), isi = { p: b64(d.p, 88, 88), iv: b64(d.iv, 16, 16), ct: b64(d.ct, 24, 26000) };
  const s = JSON.parse(await bacaPesan()).surat.find(x => x.t == t && x.b); if (!s || !timingSafeEqual(createHash('sha256').update(bukti).digest(), Buffer.from(s.b, 'base64'))) throw new Tolak(401, 'salah'); // cuma yang passcode-nya berlaku yang bisa membalas
  return antre(async () => {
    const awal = Buffer.from(t, 'base64').toString('hex') + '-', ada = await readdir(BALASAN); if (ada.length >= BATAS_BALASAN || ada.filter(n => n.startsWith(awal)).length >= BATAS_PER_SURAT) throw new Tolak(413, 'penuh');
    await tulis(join(BALASAN, `${awal}${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.json`), JSON.stringify({ w: new Date().toISOString(), ...isi }));
  });
}
export async function daftarBalasan() {
  const o = []; for (const n of await readdir(BALASAN)) { const id = n.replace(/\.json$/, ''); if (!POLA_BALASAN.test(id)) continue; try { o.push({ id, ...JSON.parse(await readFile(join(BALASAN, n), 'utf8')) }); } catch (e) { if (e.code != 'ENOENT') throw e; } } return o;
}
export const hapusBalasan = id => antre(() => rm(join(BALASAN, (typeof id == 'string' && POLA_BALASAN.test(id) ? id : salah()) + '.json'), { force: true }));
