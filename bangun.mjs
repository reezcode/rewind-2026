/* Menyusun folder publik: kartu + three.js + huruf, semuanya dari folder sendiri. Kode kartunya disalin apa adanya, tidak diminify. */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

const DARI = process.argv[2] || 'kartu', KE = process.argv[3] || 'dist', M = 'node_modules/';
const JS = ['sound', 'kit', 'scenes', 'lukis', 'taman', 'oren', 'sumber', 'kunci', 'album', 'surat', 'kelola', 'pelukis', 'book', 'pembuka', 'hidup', 'rahasia', 'foto'];
const baca = f => readFile(f, 'utf8'), ganti = (s, a, b) => { if (s.split(a).length != 2) throw new Error('Tidak ketemu tepat satu: ' + String(a).slice(0, 80)); return s.replace(a, () => b); };
await rm(KE, { recursive: true, force: true }); await mkdir(KE + '/huruf', { recursive: true }); await mkdir(KE + '/pustaka', { recursive: true });

/* three.js: hanya bagian yang dipakai kartu ini yang ikut */
const versi = JSON.parse(await baca(M + 'three/package.json')).version, isi = {}; for (const f of JS) isi[f] = await baca(`${DARI}/${f}.js`);
const nama = [...new Set(Object.values(isi).flatMap(s => [...s.matchAll(/\bTHREE\.([A-Za-z0-9_]+)/g)].map(m => m[1])))].sort();
const r = await build({ stdin: { contents: `export { ${nama.filter(n => n != 'PCFSoftShadowMap').join(', ')} } from 'three';`, resolveDir: '.' }, bundle: true, minify: true, format: 'esm', target: 'es2022', legalComments: 'none', write: false, banner: { js: `/* three.js ${versi}, lisensi MIT, https://threejs.org/license */` } });
const tiga = `three-${versi}.js`; await writeFile(`${KE}/pustaka/${tiga}`, r.outputFiles[0].contents);
isi.rumah = await baca('web/rumah.js'); isi.jaga = await baca('web/jaga.js');
/* tiap berkas dipanggil dengan ?v=sidik: boleh disimpan browser dan Cloudflare setahun, dan otomatis berganti begitu isinya berubah.
   Pelukis di latar memanggil alamat yang sama, jadi tidak mengunduh ulang. */
const V = createHash('sha256').update(Object.values(isi).join('\0') + await baca(DARI + '/index.html') + await baca('bangun.mjs')).update(r.outputFiles[0].contents).digest('hex').slice(0, 10), v = n => `${n}?v=${V}`;
isi.lukis = ganti(isi.lukis, "new Worker('pelukis.js')", `new Worker('${v('pelukis.js')}')`); isi.pelukis = ganti(isi.pelukis, /importScripts\([^)]*\)/, isi.pelukis.match(/importScripts\([^)]*\)/)[0].replace(/'([a-z]+\.js)'/g, (_, n) => `'${v(n)}'`));
for (const [f, s] of Object.entries(isi)) await writeFile(`${KE}/${f}.js`, s.replace(/^import \* as THREE from 'three';/m, `import * as THREE from './pustaka/${v(tiga)}';`).replace(/^(import .* from '\.\/)([a-z]+\.js)';/gm, (_, a, n) => `${a}${v(n)}';`));
await cp('web/ikon.svg', KE + '/ikon.svg'); await cp(DARI + '/snd', KE + '/snd', { recursive: true });

/* huruf */
const H = [['Inter', 'inter', [400, 500, 600]], ['Plus Jakarta Sans', 'plus-jakarta-sans', [500, 600, 700, 800]], ['Geist Mono', 'geist-mono', [400, 500]], ['Instrument Serif', 'instrument-serif', [400], 'italic']]; let css = '/* Inter, Plus Jakarta Sans, Geist Mono, Instrument Serif: lisensi SIL OFL 1.1 */\n';
const JANGKAUAN = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' };
for (const [keluarga, p, B, gaya = 'normal'] of H) for (const b of B) for (const s of ['latin-ext', 'latin']) { const f = `${p}-${s}-${b}-${gaya}.woff2`; await cp(`${M}@fontsource/${p}/files/${f}`, `${KE}/huruf/${f}`); css += `@font-face{font-family:'${keluarga}';font-style:${gaya};font-weight:${b};font-display:swap;src:url(huruf/${f}) format('woff2');unicode-range:${JANGKAUAN[s]}}\n`; }
await writeFile(KE + '/huruf.css', css);

/* halaman: gaya dipindah ke berkas sendiri dan tidak ada skrip di dalam HTML, supaya CSP-nya bisa ketat tanpa pengecualian */
let h = await baca(DARI + '/index.html'); const gaya = h.match(/<style>([\s\S]*?)<\/style>/)[1]; await writeFile(KE + '/gaya.css', gaya.trim() + '\n');
h = ganti(h, /<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="gaya.css">'); h = ganti(h, /<script type="importmap">[\s\S]*?<\/script>\n?/, ''); h = ganti(h, /<link rel="modulepreload" href="https:\/\/cdn[^>]*>/, `<link rel="modulepreload" href="pustaka/${tiga}">`);
const dulu = ['inter-latin-400-normal', 'inter-latin-500-normal', ...[500, 600, 700, 800].map(b => `plus-jakarta-sans-latin-${b}-normal`), 'instrument-serif-latin-400-italic']; // huruf untuk layar pertama diunduh sejak awal, tidak menunggu CSS-nya dibaca
h = ganti(h, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">.*\n/, ''); h = ganti(h, /<link rel="stylesheet" crossorigin href="https:\/\/fonts\.googleapis[^>]*>/, '<link rel="stylesheet" href="huruf.css">' + dulu.map(f => `<link rel="preload" as="font" type="font/woff2" crossorigin href="huruf/${f}.woff2">`).join(''));
h = ganti(h, /<meta name="claude:search"[^>]*>/, '<meta name="description" content="Kartu pop-up 3D tentang Indonesia sepanjang 2026, dari Reez."><meta name="robots" content="noindex,nofollow"><link rel="icon" type="image/svg+xml" href="ikon.svg">');
h = ganti(h, '<script src="kunci.js"></script>', '<script src="kunci.js"></script><script src="rumah.js"></script>'); h = ganti(h, '<link rel="stylesheet" href="gaya.css">', '<script async src="jaga.js"></script><link rel="stylesheet" href="gaya.css">');
h = h.replace(/((?:src|href)=")((?:pustaka\/)?[\w.-]+\.(?:js|css))"/g, (_, a, n) => `${a}${v(n)}"`); await writeFile(KE + '/index.html', h);
if (/<script(?![^>]*\bsrc=)/.test(h) || /\sstyle=|\son[a-z]+=/.test(h) || /(?:src|href)="https?:/.test(h)) throw new Error('Masih ada skrip, gaya, atau alamat luar di dalam index.html');

/* versi terkompres disiapkan sekarang, jadi nginx tidak perlu memampatkan tiap permintaan */
let jml = 0; for (const f of await readdir(KE, { recursive: true })) if (/\.(js|css|html|svg)$/.test(f)) { const b = await readFile(`${KE}/${f}`); await writeFile(`${KE}/${f}.gz`, gzipSync(b, { level: 9 })); jml++; }
console.log(`Selesai: three.js ${versi} (${nama.length} bagian, ${Math.round(r.outputFiles[0].contents.length / 1024)} KB, ${Math.round(gzipSync(r.outputFiles[0].contents, { level: 9 }).length / 1024)} KB terkompres), ${jml} berkas teks, versi ${V}`);
