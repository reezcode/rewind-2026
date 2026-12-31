/* Pintu masuk container: tanpa perintah = server, atau atur-kunci, ganti-kunci, hidup. */
import { randomInt } from 'node:crypto';
import { createInterface } from 'node:readline';
import { ADMIN, bacaAdmin, bacaPesan, PESAN, RAHASIA, siapkan, tulis } from './gudang.mjs';
import { bukaBrankas, catatan, kunciBrankas } from './turunan.mjs';

const MIN = 15, perintah = process.argv[2] || 'server', gagal = t => { console.error('\n' + t); process.exit(1); };

let baris = null; // masukan lewat pipa (tanpa terminal) dibaca per baris
async function tanya(teks) { // yang diketik tidak ditampilkan
  if (!process.stdin.isTTY) { baris ||= createInterface({ input: process.stdin })[Symbol.asyncIterator](); const { value } = await baris.next(); return String(value ?? '').normalize('NFC'); }
  process.stdout.write(teks); process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding('utf8');
  return new Promise(ya => { let s = ''; const f = d => { for (const c of d) { if (c == '\r' || c == '\n') { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', f); process.stdout.write('\n'); return ya(s.normalize('NFC')); } if (c == '\u0003') { process.stdin.setRawMode(false); gagal('Dibatalkan.'); } if (c == '\u007f' || c == '\b') s = [...s].slice(0, -1).join(''); else if (c >= ' ') s += c; } }; process.stdin.on('data', f); });
}
const HURUF = 'abcdefghjkmnpqrstuvwxyz23456789', buatkan = () => Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => HURUF[randomInt(HURUF.length)]).join('')).join('-'); // sekitar 123 bit
async function kunciBaru() {
  const k = await tanya(`Kunci pemilik baru, minimal ${MIN} karakter (kosongkan supaya dibuatkan): `);
  if (!k) { const b = buatkan(); console.log(`\nKunci pemilikmu:\n\n    ${b}\n\nSimpan sekarang di pengelola kata sandi. Kunci ini tidak disimpan di server dan tidak bisa dilihat lagi.`); return b; }
  if (k.length < MIN) gagal(`Terlalu pendek. Minimal ${MIN} karakter.`); if (new Set(k).size < 6) gagal('Terlalu gampang ditebak. Pakai karakter yang lebih beragam.'); if (await tanya('Ulangi sekali lagi: ') != k) gagal('Keduanya tidak sama. Belum ada yang diubah.'); return k;
}
const simpanAdmin = async k => tulis(ADMIN, JSON.stringify(await catatan(k)), 0o600, RAHASIA);

if (perintah == 'server') { const { jalankan } = await import('./server.mjs'); await jalankan(); }
else if (perintah == 'hidup') { try { const r = await fetch(`http://127.0.0.1:${Number(process.env.PORT_API) || 8081}/api/hidup`, { signal: AbortSignal.timeout(3000) }); process.exit(r.ok ? 0 : 1); } catch { process.exit(1); } }
else if (perintah == 'atur-kunci') {
  await siapkan(); if (await bacaAdmin()) gagal('Kunci pemilik sudah ada. Kalau mau menggantinya, pakai perintah ganti-kunci.');
  const p = JSON.parse(await bacaPesan()), k = await kunciBaru(); if (p.brankas && !bukaBrankas(p.brankas, p.putaran, k)) gagal('Kartu ini sudah punya daftar orang dan album yang dikunci dengan kunci lain. Masukkan kunci yang lama itu.');
  await simpanAdmin(k); console.log('\nSelesai. Buka alamat kartumu dengan tambahan /#kelola, lalu masuk pakai kunci ini.'); process.exit(0);
} else if (perintah == 'ganti-kunci') { // hanya brankas yang dikunci ulang; passcode teman-teman tidak berubah
  await siapkan(); if (!await bacaAdmin()) gagal('Kunci pemilik belum pernah dibuat. Pakai perintah atur-kunci.');
  const p = JSON.parse(await bacaPesan()); let isi = null; if (p.brankas) { isi = bukaBrankas(p.brankas, p.putaran, await tanya('Kunci pemilik yang sekarang: ')); if (!isi) gagal('Kuncinya belum cocok. Belum ada yang diubah.'); }
  const k = await kunciBaru(); if (isi) await tulis(PESAN, JSON.stringify({ ...p, brankas: kunciBrankas(isi, p.putaran, k) })); await simpanAdmin(k); console.log('\nKunci pemilik sudah diganti, dan semua sesi lama otomatis keluar.'); process.exit(0);
} else gagal(`Perintah "${perintah}" tidak dikenal. Yang ada: atur-kunci, ganti-kunci.`);
