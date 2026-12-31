/* Semua pekerjaan melukis dikumpulkan di sini, dipakai dua pihak: halaman utama dan pelukis.js (jalur terpisah, supaya animasi tidak tersendat).
   LUKIS.x(argumen) menggambar satu hal ke kanvas. KANTOR membagi pekerjaan ke beberapa pelukis; kalau pelukis tidak tersedia, halaman utama melukis sendiri. */
const LAYAR = typeof document != 'undefined';
const cvs = (w, h, k) => { w = Math.max(2, Math.ceil(w * k)); h = Math.max(2, Math.ceil(h * k)); if (!LAYAR) return new OffscreenCanvas(w, h); const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
const kosongkan = (...a) => { for (const e of a) if (e) e.width = e.height = 1; }; // lepas memori kanvas yang sudah dipakai
function lukis(it, max, QK) { // satu potongan: gambar + siluet tepi kertas
  const wide = it.g && it.w > 5000, px = wide ? 0 : 14 + (it.pd || 0), pad = 14 + (it.pt || 0), w = it.w + px * 2, h = it.h + pad, k = Math.min(max / Math.max(w, h), QK), a = cvs(w, h, k), x = a.getContext('2d');
  c = x; kk = k; W = it.w; H = it.h; x.scale(k, k); x.translate(px, pad); x.save(); x.beginPath(); x.rect(-px, -pad, w, h); x.clip(); it.f(); x.restore(); W = it.w; H = it.h;
  if (it.cr) { const r = it.cr; x.save(); x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.moveTo(0, H + 9); x.lineTo(0, r * 1.25); x.bezierCurveTo(r * .1, r * .5, r * .5, r * .05, r, 0); x.lineTo(W - r, 0); x.bezierCurveTo(W - r * .5, r * .05, W - r * .1, r * .5, W, r * 1.25); x.lineTo(W, H + 9); x.fill(); x.restore(); }
  selesai(it); let ed = null;
  if (it.e !== 0) { ed = cvs(w, h, k * .6); const s = ed.getContext('2d'); s.scale(k * .6, k * .6); const tb = it.tb || 6; for (let i = 0; i < 10; i++) s.drawImage(a, Math.cos(i * TAU / 10) * tb, Math.sin(i * TAU / 10) * tb, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff6e4'; s.fillRect(0, 0, w, h); const m = cvs(w, h, k), y = m.getContext('2d'); y.drawImage(ed, 0, 0, m.width, m.height); y.drawImage(a, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, a.width, a.height); x.drawImage(m, 0, 0); kosongkan(m); }
  return { a, ed, wide, w: w / 1000, h: h / 1000 };
}
const JR = Math.PI / 12, arahJuring = n => n < 1 || n > 12 ? 0 : (n - 6.5) * JR; // kipas dua belas juring; 0 = tegak lurus, negatif = kiri
const LUKIS = {
  potong: ({ n, i, max, QK }) => lukis(PAGES[n].p[i], max, QK),
  halaman({ n, PK }) { // lembar kalender satu bulan, dibelah di punggungnya
    const e = cvs(2600, 2600, PK), x = e.getContext('2d'); c = x; kk = PK; x.scale(PK, PK); halaman(PAGES[n]); W = H = 2600; selesai({ ao: 0 }); const cut = y => { const q = cvs(2600, 1300, PK); q.getContext('2d').drawImage(e, 0, -y * PK); return q; }, a = cut(0), ed = cut(1300); kosongkan(e); return { a, ed, utuh: 1 };
  },
  sampul({ to, k, HS }) { // muka buku: gambar pemandangan, judul polos, nama kecil
    const a = cvs(1850, HS, k), x = a.getContext('2d'), X = 1000; c = x; kk = k; W = 1850; H = HS; x.scale(k, k); lanskap(1850, HS, 150);
    B(-20, 0, 152, HS, '#0b3a43', 0, { s: 26, e: .12 }); bx(130, 0, 6, HS, '#ffffff40'); c.strokeStyle = '#ffffff66'; c.lineWidth = 5; c.strokeRect(214, 78, 1558, HS - 156);
    const tulis = (t, y, px, w, sp, col = '#f8f6ea') => { c.font = huruf(px, w); c.letterSpacing = sp + 'px'; c.textAlign = 'center'; c.fillStyle = col; c.fillText(t, X + sp / 2, y); c.letterSpacing = '0px'; };
    tulis('Rewind', HS * .185, 268, 700, -8); tulis('2026', HS * .345, 520, 800, -20); tulis('by Reez', HS * .39, 62, 500, 1); if (to) tulis('untuk ' + to, HS * .425, 62, 700, 0, '#ffe9b0');
    selesai({ ao: 0 }); return { a, utuh: 1 };
  },
  kertas() { // kertas halaman di bawah kipas
    const a = cvs(1800, 3020, .3), x = a.getContext('2d'); c = x; kk = .3; W = 1800; H = 3020; x.scale(.3, .3); c.fillStyle = '#eff3e6'; c.fillRect(0, 0, W, H); kawung(0, 0, W, H, 100, '#dfe9d8'); c.strokeStyle = '#9dbfae'; c.lineWidth = 8; c.strokeRect(70, 70, W - 140, H - 140); selesai({ ao: 0 }); return { a, utuh: 1 };
  },
  kipas({ R, R0, PX }) { // permukaan kipas: satu gambar setengah lingkaran, dua belas juring
    const SW = (2 * R + .1) * 1000, SH = (R + .05) * 1000, a = cvs(SW, SH, PX), x = a.getContext('2d'), pakai = () => { c = x; kk = PX; W = SW; H = SH; }, juring = (a0, a1, r0, r1) => { const p = new Path2D(); p.arc(0, 0, r1, a0 - Math.PI / 2, a1 - Math.PI / 2); p.arc(0, 0, r0, a1 - Math.PI / 2, a0 - Math.PI / 2, true); p.closePath(); return p; };
    pakai(); x.scale(PX, PX); x.translate(SW / 2, SH);
    for (let n = 1; n < 13; n++) { const p = PAGES[n], a = arahJuring(n), jr = juring(a - JR / 2 - .002, a + JR / 2 + .002, R0 * 1000, R * 1000); c.save(); c.clip(jr); const q = c.createRadialGradient(0, 0, R0 * 1000, 0, 0, R * 1000); q.addColorStop(0, lt(p.base, .3)); q.addColorStop(.22, lt(p.sky[2], .12)); q.addColorStop(.62, p.sky[1]); q.addColorStop(1, p.sky[0]); c.fillStyle = q; c.fillRect(-SW, -SH, SW * 2, SH * 2);
      c.rotate(a); const w = 2 * R * 1000 * Math.tan(JR / 2) * 1.02, gl = c.createRadialGradient(0, -R * 700, 30, 0, -R * 700, 620); gl.addColorStop(0, 'rgba(255,250,228,.55)'); gl.addColorStop(1, 'rgba(255,250,228,0)'); c.fillStyle = gl; c.fillRect(-w / 2, -R * 1000, w, R * 1000); kawung(-w / 2, -R * 1000, w, R * 1000, 74, '#ffffff10'); c.restore(); }
    pakai(); const arc = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, Math.PI, TAU); c.stroke(); };
    for (let n = 0; n <= 12; n++) { const a = (n - 6) * JR; ln('#f7faf0', 9, [Math.sin(a) * R0 * 1000, -Math.cos(a) * R0 * 1000, Math.sin(a) * R * 1000, -Math.cos(a) * R * 1000]); }
    arc(R * 1000 - 30, 64, '#12525a'); arc(R * 1000 - 64, 7, '#f7faf0'); for (let i = 0; i < 100; i++) { const a = (i + .5) * Math.PI / 100 - Math.PI / 2; at(Math.sin(a) * (R * 1000 - 28), -Math.cos(a) * (R * 1000 - 28), 1, a, () => { for (const k of [-1, 1]) dot(k * 12, 0, 7, '#7fc4b4', 15, k * .6); }); }
    // poros: teluk kecil, langit pagi, gunung, dan laut
    c.save(); c.beginPath(); c.arc(0, 0, R0 * 1000 + 6, Math.PI, TAU); c.closePath(); c.clip(); { const q = c.createLinearGradient(0, -R0 * 1000, 0, 0); q.addColorStop(0, '#0f4a5a'); q.addColorStop(.6, '#2c8b94'); q.addColorStop(1, '#8fd0c6'); c.fillStyle = q; c.fillRect(-1300, -1300, 2600, 1300); }
    C(0, -300, 400, 400, '#bfe3cf', { s: 0, e: 0 }); C(0, -300, 300, 300, '#f3efc4', { s: 0, e: 0, d: .03 }); c.translate(-1200, -1200); W = 2400; H = 1200; strata(800, 170, 8, 12, ['#4d9fa6', '#3b8f97'], { step: 70 }); strata(960, 120, 9, 27, ['#2f8a72', '#256c57'], { step: 80 }); c.restore(); W = SW; H = SH; arc(R0 * 1000, 12, '#f7faf0');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; selesai({ ao: 0 }); return { a, utuh: 1 };
  },
  angka({ k }) { // angka 2026 di poros
    const a = cvs(1100, 420, k), x = a.getContext('2d'); c = x; kk = k; W = 1100; H = 420; x.scale(k, k); c.font = huruf(400); c.letterSpacing = '-16px'; c.textAlign = 'center'; c.fillStyle = '#0b3a43'; for (let q = 9; q > 0; q--) c.fillText('2026', 542 + q, 352 + q); c.fillStyle = '#fbfaf0'; c.fillText('2026', 542, 352); c.letterSpacing = '0px'; selesai({ ao: .06 }); return { a, utuh: 1 };
  },
  label({ n, k }) { // papan nama bulan
    const P = PAGES[n], a = cvs(440, 220, k), x = a.getContext('2d'); c = x; kk = k; W = 440; H = 220; x.scale(k, k); B(20, 20, 400, 176, '#fcfcf4', 88, { s: 12 }); c.font = huruf(112, 700); c.textAlign = 'center'; c.fillStyle = P.ink; c.fillText(P.m.slice(0, 3), 220, 148); selesai({ ao: 0 }); return { a, utuh: 1 };
  },
};

/* ================= hanya di halaman utama ================= */
const KANTOR = !LAYAR ? null : (() => {
  const KECIL = Math.min(screen.width, screen.height) < 700, QK = KECIL ? .44 : Math.max(.42, Math.min(.72, innerWidth / 1440 * .34 * Math.min(devicePixelRatio, 2))); // resolusi potongan mengikuti layar
  const orang = [], jalan = new Map(), awal = new Map(); let id = 0, cekTadi = 0, hidup = false, dekat = 0;
  const peta = a => { const e = cvs(Math.min(160, a.width), Math.min(160, a.width) * a.height / a.width, 1), x = e.getContext('2d', { willReadFrequently: true }); x.drawImage(a, 0, 0, e.width, e.height); const d = x.getImageData(0, 0, e.width, e.height), o = { width: d.width, height: d.height, data: new Uint8Array(d.width * d.height) }; for (let i = 0; i < o.data.length; i++) o.data[i] = d.data[i * 4 + 3]; return o; }; // peta kecil untuk sentuhan
  const sendiri = j => { const r = LUKIS[j.j](j.a), g = e => e && { kanvas: e, w: e.width, h: e.height, u: [0, 1, 0, 1] }; return { ...r, cv: r.utuh && !r.peta ? null : peta(r.a), a: g(r.a), ed: g(r.ed) }; };
  const bubar = () => { if (!hidup) return; hidup = false; for (const o of orang) o.w.terminate(); orang.length = 0; for (const j of jalan.values()) j.st = 0; jalan.clear(); }; // pelukis gagal: semua pekerjaannya kembali ke halaman utama
  const pecat = o => { o.w.terminate(); orang.splice(orang.indexOf(o), 1); for (const [k, j] of jalan) if (j.o == o) { jalan.delete(k); j.st = 0; j.utama = true; } if (!orang.length) hidup = false; }; // satu pelukis mati diam-diam: pekerjaannya diselesaikan halaman utama, sisanya dibagi ke pelukis lain
  const terima = (o, d) => { o.diam = 0; if (d.siap) { o.siap = true; return; } o.n--; const j = jalan.get(d.id); jalan.delete(d.id); if (!j) return; if (d.r) { j.r = d.r; j.st = 2; } else { j.st = 0; j.utama = true; } if (j.kabar) j.kabar(); };
  const aturan = () => { const o = []; try { for (const s of document.styleSheets) if (/fonts\.googleapis|\/huruf\.css/.test(s.href || '')) for (const r of s.cssRules) if (r.type == 5) { const g = k => r.style.getPropertyValue(k), u = g('unicode-range'); if (!u || /U\+0(000)?-/i.test(u)) o.push([g('font-family').replace(/["']/g, ''), (g('src').match(/url\(["']?([^"')]+)/) || [])[1], { weight: g('font-weight') || '400', style: g('font-style') || 'normal' }]); } } catch {} return o.filter(x => x[1] && /Jakarta|Serif/.test(x[0])); };
  try {
    if (typeof Worker == 'function' && typeof OffscreenCanvas == 'function') {
      const n = Math.max(1, Math.min(KECIL ? 2 : 3, (navigator.hardwareConcurrency || 2) - 1)); hidup = true;
      for (let i = 0; i < n; i++) { const o = { w: new Worker('pelukis.js'), n: 0, siap: false, diam: 0 }; o.w.onmessage = e => terima(o, e.data); o.w.onerror = e => { e.preventDefault && e.preventDefault(); bubar(); }; orang.push(o); }
      setTimeout(() => { if (!orang.every(o => o.siap)) bubar(); }, 8000);
      const kirimHuruf = () => { const a = aturan(); for (const o of orang) o.w.postMessage({ huruf: a }); }, l = document.querySelector('link[href*="fonts.googleapis"][rel=stylesheet],link[href^="huruf.css"]'); if (!l || l.sheet) kirimHuruf(); else { l.addEventListener('load', kirimHuruf); l.addEventListener('error', kirimHuruf); }
    }
  } catch { hidup = false; orang.length = 0; }
  const suruh = j => { const o = orang.reduce((a, b) => b.n < a.n ? b : a); o.n++; j.st = 1; j.o = o; j.id = ++id; jalan.set(j.id, j); o.w.postMessage({ id: j.id, j: j.j, a: j.a }); };
  const api = {
    KECIL, QK, sendiri, get hidup() { return hidup; }, get longgar() { return hidup && orang.some(o => o.n < 2); },
    // pekerjaan: { j: nama di LUKIS, a: argumen, f(hasil) }; st 0 = menunggu, 1 = sedang dilukis, 2 = jadi
    kerja(j, a, f) { const k = j + JSON.stringify(a), b = awal.get(k); if (b) { awal.delete(k); b.f = f; return b; } return { j, a, f, st: 0, r: null }; },
    kirim(daftar) { while (this.longgar) { const j = daftar(); if (!j) return; suruh(j); } },
    tembus: (q, uv) => q.data[Math.min(q.height - 1, (1 - uv.y) * q.height | 0) * q.width + Math.min(q.width - 1, uv.x * q.width | 0)] > 120, // apakah titik ini kena gambarnya
    batal(j) { if (j.id) jalan.delete(j.id); },
    ambilAlih(ms) { const t = performance.now(), d = Math.min(250, t - cekTadi); cekTadi = t; for (const o of [...orang]) if ((o.diam = o.n ? o.diam + d : 0) > ms) pecat(o); }, // pelukis yang punya pekerjaan tapi diam terlalu lama diberhentikan. Jedanya dibatasi, jadi waktu tab disembunyikan atau HP terkunci tidak ikut dihitung
    lebihAwal(j, a) { const b = { j, a, st: 0, r: null }; awal.set(j + JSON.stringify(a), b); if (hidup) suruh(b); },
  };
  // sampul dan pemandangannya mulai dilukis sekarang juga, sambil menunggu berkas 3D selesai diunduh
  PAGES[0].p.forEach((it, i) => api.lebihAwal('potong', { n: 0, i, max: it.g && it.w > 5000 ? (KECIL ? 1400 : 2048) : (KECIL ? 1100 : 1900), QK }));
  return api;
})();
