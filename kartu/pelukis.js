/* Pelukis: melukis potongan di jalur terpisah, lalu mengirim pikselnya ke halaman utama siap pakai. */
importScripts('kit.js', 'scenes.js', 'lukis.js', 'taman.js', 'oren.js');
let siapHuruf = false, tahu; const huruf2 = new Promise(r => tahu = r), J = OffscreenCanvasRenderingContext2D.prototype;
for (const f of ['fillText', 'strokeText', 'measureText']) { const asli = J[f]; J[f] = function (t, ...a) { if (!siapHuruf || /[^\u0000-\u00ff]/.test(t)) throw 'huruf'; return asli.call(this, t, ...a); }; } // tanpa huruf yang benar, tulisannya dilukis di halaman utama
function kemas(e, r, potong) { // ambil piksel, buang tepi kosong, balik barisnya; potong = kotak dalam piksel gambar utama
  const w = e.width, h = e.height, d = new Uint32Array(e.getContext('2d').getImageData(0, 0, w, h).data.buffer); let [x0, x1, y0, y1] = potong || [0, w, 0, h];
  if (!potong && !r.utuh) { const isi = i => d[i] >>> 24 > 2, baris = y => { for (let x = 0, i = y * w; x < w; x++, i++) if (isi(i)) return true; return false; }; x0 = w; x1 = 0;
    while (y0 < h - 1 && !baris(y0)) y0++; while (y1 > y0 + 1 && !baris(y1 - 1)) y1--; for (let y = y0; y < y1; y++) { const i = y * w; let a = 0; while (a < x0 && !isi(i + a)) a++; x0 = Math.min(x0, a); let b = w; while (b > x1 && !isi(i + b - 1)) b--; x1 = Math.max(x1, b); }
    if (r.wide || x1 <= x0) { x0 = 0; x1 = w; } const T = 14; x0 = Math.max(0, Math.floor((x0 - T) / 5) * 5); y0 = Math.max(0, Math.floor((y0 - T) / 5) * 5); x1 = Math.ceil((x1 + T) / 5) * 5; y1 = Math.ceil((y1 + T) / 5) * 5; if (x1 > w - 5) x1 = w; if (y1 > h - 5) y1 = h; } // kelipatan 5 supaya siluetnya (skala 0,6) terpotong di piksel yang sama
  const W = x1 - x0, H = y1 - y0, o = new Uint32Array(W * H); for (let y = 0; y < H; y++) o.set(d.subarray((y1 - 1 - y) * w + x0, (y1 - 1 - y) * w + x1), y * W);
  return { data: o.buffer, w: W, h: H, u: [x0 / w, x1 / w, y0 / h, y1 / h], px: [x0, x1, y0, y1], penuh: [w, h] };
}
const peta = g => { const w = Math.min(160, g.w), h = Math.max(1, Math.round(w * g.h / g.w)), d = new Uint8Array(g.data), o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + x] = d[((g.h - 1 - Math.floor((y + .5) * g.h / h)) * g.w + Math.floor((x + .5) * g.w / w)) * 4 + 3]; return { width: w, height: h, data: o }; };
function kerjakan({ id, j, a }) {
  let r; try { r = LUKIS[j](a); } catch (e) { if (e == 'huruf' && !siapHuruf && !self.hurufGagal) return huruf2.then(() => kerjakan({ id, j, a })); return postMessage({ id }); }
  const A = kemas(r.a, r), E = r.ed && kemas(r.ed, r, r.utuh ? null : A.px.map((v, i) => { const m = A.penuh[i >> 1], e = i < 2 ? r.ed.width : r.ed.height; return v == m ? e : Math.min(e, Math.round(v * .6)); })); kosongkan(r.a, r.ed);
  postMessage({ id, r: { a: A, ed: E, wide: r.wide, w: r.w, h: r.h, cv: r.utuh && !r.peta ? null : peta(A) } }, [A.data, E && E.data].filter(Boolean));
}
onmessage = async ({ data: d }) => {
  if (!d.huruf) return kerjakan(d);
  const lepas = () => { self.hurufGagal = !siapHuruf; tahu(); }, batas = setTimeout(lepas, 3000); // huruf yang tersendat tidak boleh menahan kartu: tulisannya dilukis di halaman utama dulu, dan pelukis ini menyusul begitu hurufnya datang
  try { if (!d.huruf.length) throw 0; await Promise.all(d.huruf.map(async ([n, u, o]) => { const f = new FontFace(n, `url(${u})`, o); self.fonts.add(f); await f.load(); })); siapHuruf = true; } catch {} clearTimeout(batas); lepas();
};
postMessage({ siap: true });
