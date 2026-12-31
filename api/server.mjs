/* Server admin. Cuma sembilan alamat: status, masuk, keluar, foto, simpan, tiga untuk balasan surat, dan cek hidup. Tanpa paket npm sama sekali. */
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { bacaAdmin, BATAS_FOTO, daftarBalasan, hapusBalasan, simpan, simpanBalasan, siapkan, titip, Tolak } from './gudang.mjs';
import { cocok } from './turunan.mjs';

const PORT = Number(process.env.PORT_API) || 8081, ALAMAT = (process.env.ALAMAT || '').trim().replace(/\/+$/, '');
const KUKI = '__Host-rewind', UMUR = 8 * 3600e3, DIAM = 30 * 60e3, BATAS_KIRIM = 16 * 1024 * 1024;
if (ALAMAT && !/^https?:\/\/[^/\s]+$/.test(ALAMAT)) { console.error('ALAMAT harus berupa alamat lengkap tanpa garis miring di belakang, misalnya https://rewind.contoh.com'); process.exit(1); }

const catat = (kejadian, rinci = {}) => console.log(JSON.stringify({ waktu: new Date().toISOString(), kejadian, ...rinci }));
const ip = q => { const a = String(q.headers['x-real-ip'] || q.socket.remoteAddress || '').slice(0, 64); return /^[0-9a-fA-F:.]+$/.test(a) ? a : 'tidak-dikenal'; };
const kelompok = a => a.includes(':') && !a.includes('.') ? a.split(':').slice(0, 4).join(':') : a; // satu rumah IPv6 (/64) dihitung satu

/* ---- sesi: tokennya cuma ada di kuki, yang disimpan di memori sidiknya ---- */
const sesi = new Map(), sidikToken = t => createHash('sha256').update(t).digest('base64');
function tokenDari(q) { for (const k of String(q.headers.cookie || '').split(';')) { const [n, v] = k.trim().split('='); if (n == KUKI && /^[A-Za-z0-9_-]{43}$/.test(v || '')) return v; } return null; }
function sesiDari(q, admin) {
  const t = tokenDari(q); if (!t || !admin) return null; const k = sidikToken(t), s = sesi.get(k), kini = Date.now(); if (!s) return null;
  if (kini - s.dibuat > UMUR || kini - s.terakhir > DIAM || s.admin != admin.sidik) { sesi.delete(k); return null; } // kunci diganti: semua sesi lama gugur
  s.terakhir = kini; return k;
}
const kuki = (v, umur) => `${KUKI}=${v}; Path=/; Max-Age=${umur}; Secure; HttpOnly; SameSite=Strict`;

/* ---- pembatas percobaan: lima kali salah lalu menunggu, tiap salah lagi waktunya dilipatkan sampai 15 menit ---- */
const gagal = new Map(); let menunggu = 0, hitung = Promise.resolve();
const tunggu = a => { const g = gagal.get(a); return g ? Math.max(0, Math.ceil((g.sampai - Date.now()) / 1000)) : 0; };
function catatGagal(a) { const g = gagal.get(a) || { n: 0, sampai: 0 }; g.n++; g.kapan = Date.now(); if (g.n >= 5) g.sampai = Date.now() + Math.min(900, 30 * 2 ** (g.n - 5)) * 1000; gagal.delete(a); gagal.set(a, g); if (gagal.size > 5000) gagal.delete(gagal.keys().next().value); }
setInterval(() => { const kini = Date.now(); for (const [a, g] of gagal) if (kini - g.kapan > 3600e3) gagal.delete(a); for (const [k, s] of sesi) if (kini - s.dibuat > UMUR || kini - s.terakhir > DIAM) sesi.delete(k); }, 60e3).unref();

/* ---- permintaan ---- */
function asalBenar(q) { // penangkal CSRF: selain kuki SameSite, permintaan harus datang dari halaman kartu ini sendiri
  const s = q.headers['sec-fetch-site']; if (s && s != 'same-origin') return false; const o = q.headers.origin; if (!o) return false;
  if (ALAMAT) return o == ALAMAT; try { return new URL(o).host == q.headers.host; } catch { return false; }
}
function mentah(q, batas, jenis) {
  if (String(q.headers['content-type'] || '').split(';')[0].trim().toLowerCase() != jenis) throw new Tolak(415, 'jenis_isi'); if (Number(q.headers['content-length']) > batas) throw new Tolak(413, 'too_large');
  return new Promise((ya, tidak) => { const P = []; let n = 0; q.on('data', d => { n += d.length; if (n > batas) { P.length = 0; return tidak(new Tolak(413, 'too_large')); } P.push(d); }); q.on('end', () => ya(Buffer.concat(P))); q.on('error', tidak); q.on('aborted', () => tidak(new Tolak(400, 'terputus'))); });
}
async function baca(q, batas) { const b = await mentah(q, batas, 'application/json'); let d; try { d = JSON.parse(b.toString('utf8')); } catch {} if (!d || typeof d != 'object') throw new Tolak(400, 'invalid_content'); return d; }
// sisa kiriman dibaca sampai habis tanpa disimpan, baru dijawab. Kalau dijawab duluan, sambungannya putus di tengah dan nginx membalas 502, bukan alasan aslinya
const buang = q => q.complete || q.destroyed ? null : new Promise(ya => { const t = setTimeout(() => q.destroy(), 60e3); for (const k of ['end', 'close', 'error']) q.once(k, () => { clearTimeout(t); ya(); }); q.removeAllListeners('data'); q.resume(); });
function jawab(r, status, isi, kepala = {}) { const t = JSON.stringify(isi); r.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(t), 'cache-control': 'no-store', ...kepala }); r.end(t); }

const ALUR = {
  'GET /api/hidup': async (q, r) => jawab(r, 200, { hidup: true }),
  'GET /api/status': async (q, r) => { const a = await bacaAdmin(); jawab(r, 200, a ? { masuk: !!sesiDari(q, a), garam: a.garam, putaran: a.putaran } : { masuk: false }); },
  'POST /api/masuk': async (q, r) => {
    const siapa = ip(q), a = kelompok(siapa), t = tunggu(a); if (t) return jawab(r, 429, { kode: 'tunggu', tunggu: t }, { 'retry-after': t });
    const d = await baca(q, 1024), admin = await bacaAdmin(); if (!admin) return jawab(r, 503, { kode: 'belum_diatur' }); if (typeof d.bukti != 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(d.bukti)) throw new Tolak(400, 'invalid_content');
    if (menunggu >= 4) return jawab(r, 429, { kode: 'tunggu', tunggu: 5 }, { 'retry-after': 5 }); menunggu++; let ok; try { const giliran = hitung.then(() => cocok(admin, d.bukti)); hitung = giliran.catch(() => {}); ok = await giliran; } finally { menunggu--; } // satu per satu, supaya memorinya tidak bisa dihabiskan
    if (!ok) { catatGagal(a); catat('masuk_gagal', { ip: siapa, ke: gagal.get(a).n }); return jawab(r, 401, { kode: 'salah' }); }
    gagal.delete(a); const lama = tokenDari(q); if (lama) sesi.delete(sidikToken(lama)); while (sesi.size >= 5) sesi.delete(sesi.keys().next().value);
    const token = randomBytes(32).toString('base64url'), kini = Date.now(); sesi.set(sidikToken(token), { dibuat: kini, terakhir: kini, admin: admin.sidik }); catat('masuk', { ip: siapa }); jawab(r, 200, { masuk: true }, { 'set-cookie': kuki(token, UMUR / 1000) });
  },
  'POST /api/keluar': async (q, r) => { const t = tokenDari(q); if (t && sesi.delete(sidikToken(t))) catat('keluar', { ip: ip(q) }); jawab(r, 200, { masuk: false }, { 'set-cookie': kuki('', 0) }); },
  'POST /api/foto': async (q, r) => { // satu foto terkunci per permintaan, isinya mentah
    if (!sesiDari(q, await bacaAdmin())) throw new Tolak(401, 'sesi'); await titip(q.headers['x-berkas'], await mentah(q, BATAS_FOTO, 'application/octet-stream')); jawab(r, 200, { diterima: true });
  },
  'POST /api/simpan': async (q, r) => {
    if (!sesiDari(q, await bacaAdmin())) throw new Tolak(401, 'sesi'); // diperiksa sebelum isinya dibaca
    const d = await baca(q, BATAS_KIRIM), h = await simpan(d.dasar, d.berkas, d.titipan); catat('simpan', { ip: ip(q), ditulis: h.ditulis, dihapus: h.dihapus }); jawab(r, 200, { versi: h.versi });
  },
  'POST /api/balas': async (q, r) => { // satu-satunya yang boleh dipakai pengunjung: harus membawa bukti dari passcode yang masih berlaku
    const d = await baca(q, 32 * 1024); try { await simpanBalasan(d); } catch (e) { if (e instanceof Tolak) catat('balasan_ditolak', { ip: ip(q), kode: e.kode }); throw e; } catat('balasan', { ip: ip(q) }); jawab(r, 200, { terkirim: true });
  },
  'GET /api/balasan': async (q, r) => { if (!sesiDari(q, await bacaAdmin())) throw new Tolak(401, 'sesi'); jawab(r, 200, { balasan: await daftarBalasan() }); },
  'POST /api/balasan-hapus': async (q, r) => { if (!sesiDari(q, await bacaAdmin())) throw new Tolak(401, 'sesi'); const d = await baca(q, 1024); await hapusBalasan(d.id); catat('balasan_dihapus', { ip: ip(q) }); jawab(r, 200, { dihapus: true }); },
};

export async function jalankan() {
  await siapkan(); if (!await bacaAdmin()) catat('belum_diatur', { catatan: 'Kunci pemilik belum dibuat. Kartu bisa dibuka, tapi panel admin belum bisa dipakai. Jalankan: docker compose run --rm rewind-api atur-kunci' });
  const s = createServer({ maxHeaderSize: 8192, headersTimeout: 10e3, requestTimeout: 120e3, keepAliveTimeout: 5e3, connectionsCheckingInterval: 5e3 }, async (q, r) => {
    try {
      const alur = ALUR[`${q.method} ${q.url}`]; if (!alur) throw new Tolak(404, 'tidak_ada');
      if (q.method == 'POST' && !asalBenar(q)) { catat('asal_ditolak', { ip: ip(q), alamat: q.url }); throw new Tolak(403, 'asal'); }
      await alur(q, r);
    } catch (e) {
      const t = e instanceof Tolak; if (!t) catat('galat', { alamat: String(q.url).slice(0, 80), pesan: String(e && e.message).slice(0, 200) }); // rinciannya cuma ke log
      await buang(q); if (!r.headersSent && !r.destroyed) jawab(r, t ? e.status : 500, { kode: t ? e.kode : 'galat' }, { connection: 'close' });
    }
  });
  s.maxConnections = 200; s.maxHeadersCount = 60; s.on('clientError', (e, k) => { if (k.writable) k.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); });
  s.listen(PORT, '0.0.0.0', () => catat('siap', { port: PORT, alamat: ALAMAT || 'mengikuti alamat yang dibuka' }));
  for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => { catat('berhenti'); s.close(() => process.exit(0)); s.closeIdleConnections(); setTimeout(() => process.exit(0), 8000).unref(); });
  return s;
}
