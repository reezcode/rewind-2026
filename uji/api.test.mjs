/* Menguji API langsung, tanpa Docker. Jalankan: npm test */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import vm from 'node:vm';
import { bukaBrankas, bukti } from '../api/turunan.mjs';

const SINI = import.meta.dirname, UTAMA = join(SINI, '../api/utama.mjs'), DATA = mkdtempSync(join(tmpdir(), 'rewind-')), PORT = 18081, KUNCI_P = 'kunci-uji-yang-panjang-sekali', KARTU = existsSync(join(SINI, '../kartu/kunci.js')) ? join(SINI, '../kartu/kunci.js') : join(SINI, '../../kunci.js');
const env = { ...process.env, DATA, PORT_API: String(PORT), BATAS_MB: '10' }, OPSI = JSON.parse(readFileSync(join(SINI, '../Dockerfile'), 'utf8').match(/^ENTRYPOINT (\["\/usr.*\])$/m)[1]).slice(1, -1).map(o => o.replace('=/app/', `=${join(SINI, '../api')}/`).replace('=/data/', `=${DATA}/`)), // opsi Node yang sama persis dengan di container, termasuk --permission
  perintah = (nama, masukan) => spawnSync(process.execPath, [...OPSI, UTAMA, nama], { env, input: masukan, encoding: 'utf8' });
let S, ipKe = 0; const ipBaru = () => `198.51.100.${++ipKe}`;
const minta = (cara, jalur, isi, kepala = {}) => new Promise((ya, tidak) => { // http biasa, supaya semua header bisa dipalsukan seperti penyerang
  const b = isi === undefined ? null : typeof isi == 'string' || Buffer.isBuffer(isi) ? isi : JSON.stringify(isi), q = request({ host: '127.0.0.1', port: PORT, method: cara, path: jalur, headers: { host: 'kartu.contoh', ...(b === null ? {} : { origin: 'https://kartu.contoh', 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) }), 'x-real-ip': '203.0.113.9', ...kepala } }, r => { let t = ''; r.on('data', d => t += d); r.on('end', () => { let d = {}; try { d = JSON.parse(t); } catch {} ya({ s: r.statusCode, d, h: r.headers, t }); }); }); q.on('error', tidak); if (b !== null) q.write(b); q.end(); });
const status = async () => (await minta('GET', '/api/status')).d;
async function masuk(k = KUNCI_P, ip = ipBaru()) { const a = await status(), r = await minta('POST', '/api/masuk', { bukti: bukti(k, a.garam, a.putaran) }, { 'x-real-ip': ip }); return { r, kuki: String(r.h['set-cookie'] || '').split(';')[0] }; }
const sidik = async t => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).toString('hex'), PESAN = join(DATA, 'isi/pesan.json'), versi = () => sidik(readFileSync(PESAN, 'utf8'));
const B = n => randomBytes(n).toString('base64'), foto = () => B(600), pesan = (ubah = {}) => JSON.stringify({ v: 1, garam: B(16), putaran: 600000, surat: [{ t: B(12), iv: B(12), ct: B(1040) }], brankas: { garam: B(16), iv: B(12), ct: B(1040) }, ...ubah });
const ambilKunci = () => { const x = vm.createContext({ crypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, Map, Set, JSON, Math, Promise }); vm.runInContext(readFileSync(KARTU, 'utf8') + ';this.KUNCI=KUNCI', x); return x.KUNCI; };

before(async () => {
  assert.equal(perintah('atur-kunci', 'pendek\n').status, 1); assert.equal(perintah('atur-kunci', 'aaaaaaaaaaaaaaaaaaaa\n').status, 1); assert.equal(perintah('atur-kunci', `${KUNCI_P}\nbeda-dari-yang-tadi\n`).status, 1);
  const r = perintah('atur-kunci', `${KUNCI_P}\n${KUNCI_P}\n`); assert.equal(r.status, 0, r.stderr); assert.ok(OPSI.includes('--permission')); S = spawn(process.execPath, [...OPSI, UTAMA], { env, stdio: ['ignore', 'pipe', 'inherit'] }); S.log = ''; await new Promise(ya => S.stdout.on('data', d => { S.log += d; if (/"siap"/.test(S.log)) ya(); }));
});
after(() => S.kill());

test('cek hidup dan perintah asing', () => { assert.equal(perintah('hidup').status, 0); assert.equal(perintah('ngawur').status, 1); });
test('kunci pemilik tidak tersimpan di server, dan berkasnya cuma bisa dibaca pemilik proses', () => {
  const f = join(DATA, 'rahasia/admin.json'); assert.ok(!readFileSync(f, 'utf8').includes(KUNCI_P)); assert.equal(statSync(f).mode & 0o777, 0o600); assert.equal(perintah('atur-kunci', `${KUNCI_P}\n${KUNCI_P}\n`).status, 1);
});
test('turunan kunci di server sama persis dengan yang di browser', async () => {
  const K = ambilKunci(), g = B(16); assert.equal(await K.bukti(KUNCI_P, g, 600000), bukti(KUNCI_P, g, 600000));
  const p = await K.susun({ surat: [{ id: 'a', nama: 'Uji', kode: 'kopi-senja-rinai-1234', pesan: 'Halo' }], grup: [], album: [], balas: { jenis: 'wa', ke: '' } }, KUNCI_P, null); const isi = bukaBrankas(p.brankas, p.putaran, KUNCI_P); assert.equal(isi.surat[0].nama, 'Uji'); assert.equal(bukaBrankas(p.brankas, p.putaran, bukti(KUNCI_P, p.brankas.garam)), null);
});
test('tanpa masuk tidak bisa menyimpan', async () => {
  const v = await versi(); for (const c of [{}, { cookie: '__Host-rewind=' + 'A'.repeat(43) }, { cookie: '__Host-rewind=../../x' }]) { const r = await minta('POST', '/api/simpan', { dasar: v, berkas: { 'pesan.json': pesan() } }, c); assert.equal(r.s, 401); } assert.equal(await versi(), v);
});
test('kuki sesi: HttpOnly, Secure, SameSite=Strict, awalan __Host-, dan tokennya selalu baru', async () => {
  const a = await masuk(), b = await masuk(); assert.equal(a.r.s, 200); const c = a.r.h['set-cookie'][0]; for (const x of ['__Host-rewind=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(c.includes(x), x); assert.ok(!/Domain=/i.test(c)); assert.notEqual(a.kuki, b.kuki); assert.equal(a.r.h['cache-control'], 'no-store');
});
test('permintaan dari situs lain ditolak (CSRF)', async () => {
  const { kuki: cookie } = await masuk(), v = await versi(), isi = { dasar: v, berkas: { 'pesan.json': pesan() } };
  for (const k of [{ origin: 'https://jahat.contoh' }, { origin: 'null' }, { origin: '' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' }]) assert.equal((await minta('POST', '/api/simpan', isi, { cookie, ...k })).s, 403, JSON.stringify(k));
  assert.equal((await minta('POST', '/api/simpan', isi, { cookie, 'content-type': 'text/plain' })).s, 415); assert.equal(await versi(), v);
});
test('jalur berkas tidak bisa keluar dari foldernya', async () => {
  const { kuki: cookie } = await masuk(), v = await versi();
  for (const p of ['../rahasia/admin.json', 'album/../../rahasia/admin.json', '/etc/passwd', 'album/..txt', 'album/abc.txt', 'album/abcdefgh.html', 'album/abcdefgh.txt\u0000.js', 'album\\abcdefgh.txt', 'album/abcdefgh.txt/', 'album/%2e%2e%2fabcdefgh.txt', 'index.html', '__proto__', '.sementara/abcdefgh.txt', 'album/abcdefgh.txt\n']) for (const t of [foto(), null]) { const r = await minta('POST', '/api/simpan', `{"dasar":"${v}","berkas":{${JSON.stringify(p)}:${JSON.stringify(t)}}}`, { cookie }); assert.equal(r.s, 400, JSON.stringify(p)); }
  assert.ok(existsSync(join(DATA, 'rahasia/admin.json'))); assert.equal(readdirSync(join(DATA, 'isi/album')).length, 0);
});
test('isi yang bentuknya salah ditolak, dan pesan.json tidak bisa dihapus', async () => {
  const { kuki: cookie } = await masuk(), v = await versi(), coba = async berkas => (await minta('POST', '/api/simpan', { dasar: v, berkas }, { cookie })).s;
  for (const x of [null, '', '{}', '[]', 'bukan json', pesan({ putaran: 1 }), pesan({ v: 2 }), pesan({ brankas: null }), pesan({ tambahan: '<script>' }), pesan({ garam: '<img src=x>' }), pesan({ surat: [{ t: B(12), iv: B(12), ct: '<script>alert(1)</script>' }] }), pesan({ surat: 'x' })]) assert.equal(await coba({ 'pesan.json': x }), 400, String(x).slice(0, 60));
  for (const x of ['<script>alert(1)</script>', 'AAAA', 5, {}, [], 'A'.repeat(41)]) assert.equal(await coba({ 'album/abcdefgh.txt': x }), 400); assert.equal(await coba({}), 400); assert.equal(await coba([]), 400); assert.equal((await minta('POST', '/api/simpan', '[1', { cookie })).s, 400); assert.equal(await versi(), v);
});
test('simpan, tabrakan versi, hapus, dan batas ruang', async () => {
  const { kuki: cookie } = await masuk(), v = await versi(), p = 'album/' + 'Abcd1234' + '.txt', kirim = (dasar, berkas) => minta('POST', '/api/simpan', { dasar, berkas }, { cookie });
  const a = await kirim(v, { [p]: foto(), 'pesan.json': pesan() }); assert.equal(a.s, 200); assert.equal(a.d.versi, await versi()); assert.ok(existsSync(join(DATA, 'isi', p))); assert.equal(statSync(join(DATA, 'isi', p)).mode & 0o777, 0o644);
  assert.equal((await kirim(v, { 'pesan.json': pesan() })).s, 409); assert.equal((await kirim('x', { [p]: null })).s, 400);
  const besar = B(5.9e6); assert.equal((await kirim(a.d.versi, { 'album/besar0001.txt': besar })).s, 200); const penuh = await kirim(a.d.versi, { 'album/besar0002.txt': besar }); assert.equal(penuh.s, 413); assert.equal(penuh.d.kode, 'penuh'); assert.ok(!existsSync(join(DATA, 'isi/album/besar0002.txt')));
  assert.equal((await kirim(a.d.versi, { [p]: null, 'album/besar0001.txt': null })).s, 200); assert.equal(readdirSync(join(DATA, 'isi/album')).length, 0); assert.equal(readdirSync(join(DATA, 'isi/.sementara')).length, 0);
});
test('foto dikirim satu per satu: baru jadi bagian kartu setelah disebut waktu menyimpan', async () => {
  const { kuki: cookie } = await masuk(), isi = randomBytes(5000), P = n => `album/titip${n}xyz.txt`, T = join(DATA, 'isi/.titipan'), A = join(DATA, 'isi/album'), titip = (berkas, b = isi, k = {}) => minta('POST', '/api/foto', b, { cookie, 'content-type': 'application/octet-stream', 'x-berkas': berkas, ...k }), simpan = async (titipan, berkas = { 'pesan.json': pesan() }) => minta('POST', '/api/simpan', { dasar: await versi(), berkas, titipan }, { cookie });
  assert.equal((await titip(P(1), isi, { cookie: '' })).s, 401); assert.equal((await titip(P(1), isi, { origin: 'https://jahat.contoh' })).s, 403); assert.equal((await titip(P(1), isi, { 'content-type': 'application/json' })).s, 415);
  for (const p of ['../pesan.json', 'album/../../x.txt', 'pesan.json', 'album/a.txt', '']) assert.equal((await titip(p)).s, 400, p); assert.equal((await titip(P(1), Buffer.alloc(10))).s, 400); assert.equal((await titip(P(1), Buffer.alloc(6 * 1024 * 1024 + 1))).s, 413); assert.equal(readdirSync(T).length, 0);
  for (const s of await Promise.all([1, 2, 3].map(n => titip(P(n))))) assert.equal(s.s, 200); assert.equal((await titip(P(1))).s, 200); assert.equal(readdirSync(T).length, 3); assert.equal(readdirSync(A).length, 0); assert.equal(statSync(T).mode & 0o777, 0o700);
  const v = await versi(); for (const t of [['../pesan.json'], 'album', null, [1]]) assert.equal((await simpan(t)).s, 400); const hilang = await simpan([P(1), P(9)]); assert.equal(hilang.s, 409); assert.equal(hilang.d.kode, 'titipan'); assert.equal(await versi(), v); assert.equal(readdirSync(A).length, 0);
  assert.equal((await simpan([P(1), P(2)])).s, 200); assert.equal(readFileSync(join(DATA, 'isi', P(1)), 'utf8'), isi.toString('base64')); assert.equal(statSync(join(DATA, 'isi', P(1))).mode & 0o777, 0o644); assert.deepEqual(readdirSync(T), ['titip3xyz.txt']); assert.equal((await simpan([P(1)])).s, 200); // disebut lagi: tidak apa-apa
  const tua = Date.now() / 1000 - 13 * 3600; utimesSync(join(T, 'titip3xyz.txt'), tua, tua); assert.equal((await simpan([P(3)])).s, 409); assert.equal(readdirSync(T).length, 0); // ditinggal lebih dari 12 jam: dibuang
  const besar = randomBytes(5.5e6); assert.equal((await titip(P(4), besar)).s, 200); const penuh = await titip(P(5), besar); assert.equal(penuh.s, 413); assert.equal(penuh.d.kode, 'penuh'); // yang belum disimpan ikut dihitung
  assert.equal((await simpan([P(4)], { 'pesan.json': pesan(), [P(1)]: null, [P(2)]: null })).s, 200); assert.deepEqual(readdirSync(A), ['titip4xyz.txt']); assert.equal((await simpan([], { [P(4)]: null })).s, 200); assert.equal(readdirSync(A).length, 0);
});
test('kiriman raksasa diputus', async () => { const { kuki: cookie } = await masuk(); const r = await minta('POST', '/api/simpan', Buffer.alloc(17 * 1024 * 1024, 65), { cookie }).catch(e => ({ s: e.code })); assert.ok([413, 'ECONNRESET', 'EPIPE'].includes(r.s), String(r.s)); assert.equal((await minta('POST', '/api/masuk', 'x'.repeat(5000))).s, 413); assert.equal((await minta('POST', '/api/simpan', Buffer.alloc(9e6, 65))).s, 401); });
test('menebak kunci: lima kali salah lalu harus menunggu, tanpa mengganggu orang lain', async () => {
  const ip = ipBaru(); for (let i = 0; i < 5; i++) assert.equal((await masuk('salah-terus-tapi-panjang', ip)).r.s, 401); const t = await masuk(KUNCI_P, ip); assert.equal(t.r.s, 429); assert.ok(+t.r.h['retry-after'] > 0); assert.equal((await masuk()).r.s, 200); assert.match(S.log, /"masuk_gagal"/); assert.ok(!S.log.includes(KUNCI_P));
});
test('alamat dan cara yang tidak dikenal tidak dijawab, dan galat tidak membocorkan rincian', async () => {
  for (const [c, j] of [['GET', '/'], ['GET', '/api/masuk'], ['PUT', '/api/simpan'], ['GET', '/api/simpan'], ['GET', '/api/status?x=1'], ['GET', '/api/../data/rahasia/admin.json'], ['DELETE', '/api/status']]) { const r = await minta(c, j); assert.equal(r.s, 404, c + j); assert.equal(r.t, '{"kode":"tidak_ada"}'); }
});
test('balasan surat: cuma pemegang passcode yang bisa mengirim, cuma pemilik yang bisa membaca dan menghapus', async () => {
  const K = ambilKunci(), kotak = await K.kotakBaru(), A = { id: 'orang-a', nama: 'Ayu', kode: 'kopi-senja-rinai-1234', pesan: 'Halo' }, brankas = { surat: [A, { id: 'orang-b', nama: 'Bima', kode: 'becak-sawah-lampu-5678', pesan: '' }], grup: [], album: [], balas: { jenis: 'kartu', ke: '' }, kotak };
  const { kuki: cookie } = await masuk(), simpan = async (isi, garam) => { const p = await K.susun(isi, KUNCI_P, garam); assert.equal((await minta('POST', '/api/simpan', { dasar: await versi(), berkas: { 'pesan.json': JSON.stringify(p) } }, { cookie })).s, 200); return JSON.parse(readFileSync(PESAN, 'utf8')); };
  const p = await simpan(brankas), surat = await K.surat(p, A.kode), bekal = await K.bekal(p, A.kode), kirim = async (ubah = {}, kepala) => minta('POST', '/api/balas', { ...bekal, ...await K.segel(surat.kotak, { dari: surat.id, nama: surat.nama, teks: 'Makasih, Reez! \u{1F31E}' }), ...ubah }, kepala), daftar = async (k = { cookie }) => minta('GET', '/api/balasan', undefined, k);
  assert.ok(!JSON.stringify(p).includes(bekal.bukti)); assert.ok(!JSON.stringify(surat).includes(kotak.rahasia)); assert.equal((await kirim()).s, 200);
  assert.equal((await kirim({ bukti: B(32) })).s, 401); assert.equal((await kirim({ t: B(12) })).s, 401); assert.equal((await kirim({ t: (await K.bekal(p, 'becak-sawah-lampu-5678')).t })).s, 401); assert.equal((await kirim({}, { origin: 'https://jahat.contoh' })).s, 403);
  for (const x of [{ ct: '<script>' }, { ct: B(30000 / 4 * 3) }, { iv: '' }, { p: 'x' }, { bukti: null }, { tambahan: 1 }]) assert.equal((await kirim(x)).s, 400, JSON.stringify(x).slice(0, 60)); assert.equal((await kirim({ ct: B(40000) })).s, 413);
  assert.equal((await daftar({})).s, 401); const D = (await daftar()).d.balasan; assert.equal(D.length, 1); assert.ok(!JSON.stringify(D).includes('Makasih')); assert.deepEqual({ ...await K.bukaSegel(kotak, D[0]) }, { dari: 'orang-a', nama: 'Ayu', teks: 'Makasih, Reez! \u{1F31E}' }); await assert.rejects(K.bukaSegel(await K.kotakBaru(), D[0]));
  assert.equal((await minta('POST', '/api/balasan-hapus', { id: D[0].id })).s, 401); for (const id of ['../pesan', '', null, D[0].id + '/..', '../../rahasia/admin']) assert.equal((await minta('POST', '/api/balasan-hapus', { id }, { cookie })).s, 400); assert.equal((await daftar()).d.balasan.length, 1);
  for (let i = 1; i < 20; i++) assert.equal((await kirim()).s, 200); const penuh = await kirim(); assert.equal(penuh.s, 413); assert.equal(penuh.d.kode, 'penuh'); for (const b of (await daftar()).d.balasan) assert.equal((await minta('POST', '/api/balasan-hapus', { id: b.id }, { cookie })).s, 200); assert.equal((await daftar()).d.balasan.length, 0); assert.equal((await kirim()).s, 200);
  await simpan({ ...brankas, surat: brankas.surat.slice(1) }, p.garam); assert.equal((await kirim()).s, 401); await simpan({ ...brankas, balas: { jenis: 'wa', ke: '' } }, p.garam); assert.equal((await kirim()).s, 401); // orangnya dihapus, atau balasannya dialihkan
});
test('keluar menghapus sesi, dan ganti kunci menggugurkan semua sesi', async () => {
  const a = await masuk(), st = async cookie => (await minta('GET', '/api/status', undefined, { cookie })).d.masuk; assert.equal(await st(a.kuki), true); await minta('POST', '/api/keluar', {}, { cookie: a.kuki }); assert.equal(await st(a.kuki), false);
  const K = ambilKunci(), p = await K.susun({ surat: [{ id: 'a', nama: 'Uji', kode: 'kopi-senja-rinai-1234', pesan: 'Halo' }], grup: [], album: [], balas: { jenis: 'wa', ke: '' } }, KUNCI_P, null), b = await masuk(); assert.equal((await minta('POST', '/api/simpan', { dasar: await versi(), berkas: { 'pesan.json': JSON.stringify(p) } }, { cookie: b.kuki })).s, 200);
  const baru = 'kunci-pengganti-yang-panjang'; assert.equal(perintah('ganti-kunci', `keliru-keliru-keliru\n${baru}\n${baru}\n`).status, 1); const g = perintah('ganti-kunci', `${KUNCI_P}\n${baru}\n${baru}\n`); assert.equal(g.status, 0, g.stderr); assert.equal(await st(b.kuki), false); assert.equal((await masuk()).r.s, 401); assert.equal((await masuk(baru)).r.s, 200);
  const q = JSON.parse(readFileSync(PESAN, 'utf8')); assert.equal((await K.brankas(q, baru)).surat[0].nama, 'Uji'); assert.equal(await K.brankas(q, KUNCI_P), null); assert.equal((await K.surat(q, 'kopi-senja-rinai-1234')).pesan, 'Halo');
});
