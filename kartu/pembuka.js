/* Pembuka: buku rebah di atas meja, terbuka ke dua sisi, lalu kipas setengah lingkaran membentang rata di atasnya.
   Dua belas juring = dua belas bulan, Januari di kiri sampai Desember di kanan. Di tiap juring, adegan bulan itu berdiri seperti buku pop-up; angka 2026 berdiri di porosnya.
   Kameranya dari depan dan rendah. Saat satu bulan dipilih semuanya satu gerakan: kipas menutup ke juring itu, juringnya melebar jadi halaman kalender, bukunya menyusut jadi kalendernya,
   dan adegannya tumbuh jadi panggung penuh. Kembalinya persis kebalikannya. */
import * as THREE from 'three';
const PW = 1.8, PD = 3.02, TB = .05, TC = .014, KT = TB + TC, NL = 3, NX = 14; // halaman, tebal blok & sampul, lembar lepas, ruas lembar
const R = 2.7, R0 = 1.2, ZH = PD / 2 - .2, JR = Math.PI / 12, IKUT = .22; // jari-jari kipas, poros, seberapa isi juring menghadap ke tengah
export const rebah = .09, elevasi = { sampul: .5, semua: .37, dekat: .37 }; // miniatur sedikit bersandar ke belakang; tinggi kamera: sampul agak tinggi supaya judulnya terbaca, sesudah itu turun
const ZP = 0, SELAM = 2.1, HL = 1.285; // lama menyelam; setengah sisi halaman kalender
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = v => v * v * (3 - 2 * v), inOut = v => v < .5 ? 4 * v * v * v : 1 - (2 - 2 * v) ** 3 / 2, backOut = v => 1 + 2.15 * (v - 1) ** 3 + 1.15 * (v - 1) ** 2, quint = v => 1 - (1 - v) ** 5, campur = (a, b, k) => a + (b - a) * k, lembut = v => v * v * v * (v * (v * 6 - 15) + 10);
const pegas = (x, v, t, T, dt) => { const w = 2 / T, d = w * dt, q = 1 / (1 + d + .48 * d * d + .235 * d * d * d), c = x - t, h = (v + w * c) * dt; return [t + (c + h) * q, (v - w * h) * q]; }; // mendekat ke tujuan tanpa sentakan di awal
const dasar = n => n < 1 || n > 12 ? 0 : (n - 6.5) * JR; // arah juring: 0 = lurus ke belakang, negatif = kiri
// potongan yang ikut jadi miniatur: yang berdiri di dalam buku, paling besar dulu
export const pilihan = p => p.p.map((it, i) => ({ it, i })).filter(({ it }) => !it.g && !it.op && !it.nos && !(it.a && it.a[0] == 'kilat') && Math.abs(it.x) * 1000 + it.w * (it.sk || 1) / 2 < 1500).sort((a, b) => b.it.w * b.it.h * (b.it.sk || 1) ** 2 - a.it.w * a.it.h * (a.it.sk || 1) ** 2).slice(0, 7).map(x => x.i);
// isi juring: adegan bulan itu dilihat dari depan, dirapatkan sedikit supaya padat
const letakIsi = (it, i, batas) => { const w = it.w * (it.sk || 1) / 1000, m = it.mi || {}, k = m.k || Math.min(1, 1.55 / w), lim = batas ? Math.max(0, .9 - w * k / 2) : 9; return { x: clamp(it.x * .66, -lim, lim), up: (m.up ?? -it.z * .42) + i * .004, k }; };
const bingkai = []; function isiJuring(n) {
  if (bingkai[n]) return bingkai[n]; const b = { L: new Map(), x0: 9, x1: -9, y0: 9, y1: -9, d0: 9, d1: -9 }, P = PAGES[n];
  for (const i of pilihan(P)) { const it = P.p[i], sk = it.sk || 1, w = it.w * sk / 1000, h = it.h * sk / 1000, l = letakIsi(it, i, 1), { x, k } = l, y = l.up * .45 + it.y / 1000 * k; b.L.set(it, l); b.d0 = Math.min(b.d0, l.up); b.d1 = Math.max(b.d1, l.up); b.x0 = Math.min(b.x0, x - w * k / 2); b.x1 = Math.max(b.x1, x + w * k / 2); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y + h * k); }
  return bingkai[n] = b;
}
// jarak dari poros, lebar, tinggi, dan geseran arah (positif = menjauhi tengah); dari pinggir (Januari, Desember) ke tengah (Juni, Juli). Berselang-seling supaya tidak saling menutupi
const SUSUN = [[2.3, .95, .66, 0], [1.72, .7, .44, 0], [2.52, .82, .9, .03], [1.95, .68, .58, .065], [2.5, .7, 1.02, -.04], [2.42, .62, 1.06, 0]];
const LABEL = { 3: [-.1, .2], 10: [.24, 0] }; // geseran samping dan ketinggian papan nama yang mudah tertutup tetangganya
function letakJuring(n, a, besar = 1) { // titik nol panggung bulan n di bidang kipas, beserta skalanya
  if (n < 1 || n > 12) return { a: 0, x: 0, up: 1.5, s: .2, luar: true };
  const b = isiJuring(n), [r0, lebar, tinggi, geser] = SUSUN[Math.min(n - 1, 12 - n)], [rt, lt, tt] = SUSUN[5], m = halus(clamp(1 - Math.abs(a - dasar(n)) / .5)), rc = campur(rt, r0, m), s = Math.min(campur(lt, lebar, m) / (b.x1 - b.x0), campur(tt, tinggi, m) / (b.y1 - b.y0)) * besar;
  const f = IKUT * a, A = a + (n < 7 ? -1 : 1) * geser * m, X = s * (b.x0 + b.x1) / 2, Y = s * (b.d0 + b.d1) / 2; return { a, A, x: rc * Math.sin(A) - X * Math.cos(f) - Y * Math.sin(f), up: rc * Math.cos(A) + X * Math.sin(f) - Y * Math.cos(f), s, luar: false, lx: (LABEL[n] || [0, 0])[0] * m, ly: (LABEL[n] || [0, 0])[1] * m, depan: s * (b.d0 + b.d1) / 2 - s * b.d0, rc };
}
const TITIK = {
  sampul: [-1, 1].flatMap(k => [[k * (PW / 2 + .2), KT, PD / 2 + .14], [k * (PW / 2 + .2), KT, -PD / 2 - .5]]),
  semua: [-1, 1].flatMap(k => [[k * (R + .5), KT, PD / 2 + .1], [k * 2.55, .7, ZH - .3], [k * 1.2, 1.12, ZH - 2.45], [k * PW, 0, -PD / 2 - .05]]),
  dekat: [-1, 1].flatMap(k => [[k * .66, 1.36, ZH - 2.5], [k * .6, KT, ZH - .2]]),
};
export function bidik(jenis, el, t, asp, free) { // jarak dan titik pandang supaya semua sudut masuk ke ruang bebas
  const s = Math.sin(el), k = Math.cos(el), q0 = TITIK[jenis]; let ty = .4, D = 5; for (let i = 0; i < 12; i++) { D = .1; let hi = -9, lo = 9; const q = q0.map(([x, y, z]) => ({ x: Math.abs(x), y: (y - ty) * k - (z - ZP) * s, d: -(y - ty) * s - (z - ZP) * k })); for (const p of q) D = Math.max(D, p.x / (t * asp * free.w * .96) - p.d, Math.abs(p.y) / (t * free.h * .96) - p.d); for (const p of q) { const r = p.y / (D + p.d); hi = Math.max(hi, r); lo = Math.min(lo, r); } const lebih = jenis == 'semua' ? Math.max(0, Math.min(.16, .5 - (hi - lo) / 4 / t / free.h)) * t * free.h : 0; ty += ((hi + lo) / 2 + lebih) * D / k * .8; } // kalau ruangnya lega, lingkarannya diturunkan sedikit supaya pemandangannya kelihatan
  return { D, el, ty, tz: ZP };
}

export function kitab({ S, lam, tex, bidang, floor, kecil, reduce, suara }) {
  const g = new THREE.Group(), isi = new THREE.Group(), kiri = new THREE.Group(), kipas = new THREE.Group(), badan = new THREE.Group(); g.add(isi); isi.add(badan); S.add(g); kipas.position.set(0, KT + .012, ZH); isi.add(kipas);
  const bahan = o => lam({ clippingPlanes: floor, ...o }), keras = bahan({ color: '#0f4a52' }), krem = bahan({ color: '#eef0e2' }), polos = bahan({ color: '#fff' }), polosB = bahan({ color: '#fff', side: THREE.BackSide }), tepi = bahan({ color: '#c3cdb4' });
  const kotak = (w, h, d, x, y, m, ke) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, 0), m); b.castShadow = b.receiveShadow = true; ke.add(b); return b; }, rata = (m, y, ke) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD).rotateX(-Math.PI / 2).translate(PW / 2, y, 0), m); e.receiveShadow = true; ke.add(e); return e; };
  kotak(PW + .05, TC, PD + .08, (PW + .05) / 2, TC / 2, keras, badan); kotak(PW, TB, PD, PW / 2, TC + TB / 2, krem, badan); rata(polos, KT + .0008, badan);
  kotak(PW, TB, PD, PW / 2, TB / 2, krem, kiri); kotak(PW + .05, TC, PD + .08, (PW + .05) / 2, TB + TC / 2, keras, kiri); kiri.position.y = KT; badan.add(kiri);
  const muka = new THREE.Mesh(new THREE.PlaneGeometry(PW + .05, PD + .08).rotateX(-Math.PI / 2).translate((PW + .05) / 2, TB + TC + .0008, 0), bahan({ color: '#fff' })); muka.receiveShadow = true; kiri.add(muka);
  const punggung = kotak(.026, KT * 2, PD + .08, 0, 0, keras, badan);
  // lembar lepas yang ikut terbalik dan melengkung
  const lembar = Array.from({ length: NL }, () => {
    const P = new Float32Array((NX + 1) * 6), M = new Float32Array((NX + 1) * 6), u1 = [], u2 = [], id = []; for (let j = 0; j <= NX; j++) { const s = j / NX; u1.push(s, 1, s, 0); u2.push(1 - s, 1, 1 - s, 0); if (j < NX) { const a = j * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(M, 3), geo = u => { const q = new THREE.BufferGeometry(); q.setAttribute('position', pa); q.setAttribute('normal', na); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); q.setIndex(id); return q; }, a = new THREE.Mesh(geo(u1), polos), b = new THREE.Mesh(geo(u2), polosB);
    for (const m of [a, b]) { m.frustumCulled = false; m.receiveShadow = true; badan.add(m); } a.castShadow = true; return { P, M, pa, na, a, b, f: -1, B: 0, f0: 0 };
  });
  const lengkung = (l, i, F, B) => { // sudut di pangkal F, ujungnya tertinggal sebesar B
    let x = 0, y = KT + .002 + .002 * (F < Math.PI / 2 ? NL - i : i + 1); const ds = PW / NX; for (let j = 0; j <= NX; j++) { const s = j / NX, a = F - B * s * s, k = j * 6; if (j) { x += Math.cos(a) * ds; y += Math.sin(a) * ds; } l.P.set([x, y, -PD / 2, x, y, PD / 2], k); const nx = -Math.sin(a), ny = Math.cos(a); l.M.set([nx, ny, 0, nx, ny, 0], k); } l.pa.needsUpdate = l.na.needsUpdate = true;
  };
  // kipas: tiap juring berputar sendiri di porosnya
  const sektor = (r0, r1, a0, a1, y, m, n = 8) => { const P = [], U = [], N = [], I = []; for (let i = 0; i <= n; i++) { const a = campur(a0, a1, i / n); for (const r of [r1, r0]) { const x = r * Math.sin(a), z = -r * Math.cos(a); P.push(x, y, z); N.push(0, 1, 0); U.push(0, 0); } if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); const e = new THREE.Mesh(q, m); e.receiveShadow = true; return e; };
  const seni = bahan({ color: '#fff', side: THREE.DoubleSide }), poros = new THREE.Group(); kipas.add(poros);
  { const e = sektor(0, R0 + .008, -Math.PI / 2, Math.PI / 2, .021, seni, 40), P = e.geometry.attributes.position, U = e.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / (2 * R + .1) + .5, -P.getZ(i) / (R + .05)); poros.add(e); }
  const depan = poros.children[0].clone(); depan.rotation.y = Math.PI; depan.position.y = -.002; kipas.add(depan); // separuh depan poros, tumbuh saat lingkarannya bisa diputar

  // kipas saat bergerak: titik-titiknya dihitung ulang tiap bingkai, dari juring melengkung sampai jadi halaman persegi
  const anyam = (jml, na, rs, m) => { const nr = rs.length, N = jml * (na + 1) * nr, I = [], q = new THREE.BufferGeometry(), nm = new Float32Array(N * 3); for (let i = 1; i < N * 3; i += 3) nm[i] = 1; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); q.setAttribute('normal', new THREE.BufferAttribute(nm, 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); for (let b = 0; b < jml; b++) for (let i = 0; i < na; i++) for (let j = 0; j < nr - 1; j++) { const k = (b * (na + 1) + i) * nr + j; I.push(k, k + 1, k + nr, k + nr, k + 1, k + nr + 1); } q.setIndex(I); const e = new THREE.Mesh(q, m); e.frustumCulled = false; e.receiveShadow = true; e.visible = false; g.add(e); return { e, na, rs, P: q.attributes.position, U: q.attributes.uv }; };
  const warnai = (o, b, n) => { let k = b * (o.na + 1) * o.rs.length; for (let i = 0; i <= o.na; i++) for (const r of o.rs) { const a = dasar(n) + (i / o.na - .5) * JR; o.U.setXY(k++, r * Math.sin(a) / (2 * R + .1) + .5, r * Math.cos(a) / (R + .05)); } o.U.needsUpdate = true; };
  const tinta = lam({ color: '#fff', transparent: true }), gerakAtas = anyam(12, 6, [R, R0], seni), gerakTepi = anyam(12, 6, [R + .012, R0], tepi), helai = anyam(1, 8, [1, .74, .4, .16, .004, -.004, -.16, -.4, -.74, -1].map(u => R0 + (u + 1) / 2 * (R - R0)), tinta); gerakTepi.e.castShadow = true; for (let i = 0; i < 12; i++) warnai(gerakAtas, i, i + 1);

  /* ---- melukis, dicicil supaya gerbang tetap lancar ---- */
  const kerja = [], tugas = (j, a, f, depan) => { const t = KANTOR.kerja(j, a, f); kerja[depan ? 'unshift' : 'push'](t); return t; }, isiPeta = (r, ...m) => { const t = tex(r.a); for (const q of m) { if (q.map) q.map.dispose(); q.map = t; q.needsUpdate = true; } };
  let sampulKini = null, adaSampul = false; const sampul = to => { const t = tugas('sampul', { to, k: kecil ? .5 : .62, HS: Math.round((PD + .08) * 1000) }, r => { if (t != sampulKini) return; isiPeta(r, muka.material); adaSampul = true; }, 1); sampulKini = t; };
  tugas('kertas', {}, r => isiPeta(r, polos, polosB)); tugas('kipas', { R, R0, PX: kecil ? .4 : .52 }, r => isiPeta(r, seni, tinta));
  // angka 2026 berdiri di poros
  const angka = new THREE.Group(); angka.position.set(0, .03, -.2); poros.add(angka); tugas('angka', { k: kecil ? .6 : .9 }, r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.84, .703).translate(0, .33, 0), lam({ map: tex(r.a), side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true, clippingPlanes: floor })); m.castShadow = true; angka.add(m); });

  const jurings = []; for (let n = 1; n < 13; n++) {
    const q = new THREE.Group(), jr = new THREE.Group(), s = { n, q, jr, y: [], sisa: 0, jam: 0, hov: 0, bunyi: 0, a: 0, vis: 1 }, lt2 = sektor(R0, R, -JR / 2 - .001, JR / 2 + .001, .006 + n * .0011, seni), bawah = sektor(R0, R + .012, -JR / 2, JR / 2, n * .0006 - .006, tepi); { const P = lt2.geometry.attributes.position, U = lt2.geometry.attributes.uv, a = dasar(n); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Z = P.getZ(i), rr = Math.hypot(X, Z), aa = Math.atan2(X, -Z) + a; U.setXY(i, rr * Math.sin(aa) / (2 * R + .1) + .5, rr * Math.cos(aa) / (R + .05)); } }
    bawah.castShadow = true; jr.add(lt2, bawah); q.add(jr); kipas.add(q); jurings.push(s); s.alas = .008 + n * .0011;
    const P = PAGES[n], ids = pilihan(P); s.sisa = ids.length; const urut = [...ids].sort((a, b) => P.p[a].z - P.p[b].z);
    for (const i of ids) { const it = P.p[i]; tugas('potong', { n, i, max: kecil ? 360 : 560, QK: KANTOR.QK }, r => {
      const sk = it.sk || 1, h = r.h * sk, engsel = new THREE.Group(), pv = new THREE.Group(), t = tex(r.a), m = lam({ map: t, side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true, clippingPlanes: floor }), e = new THREE.Mesh(bidang(r, sk), m); kosongkan(r.ed && r.ed.kanvas);
      if (it.a && it.a[0] == 'lit') { m.emissive.set('#fff'); m.emissiveMap = t; m.emissiveIntensity = .22; } e.position.y = it.pv ? 0 : h / 2; e.castShadow = e.receiveShadow = true; e.userData = { s, cv: r.cv }; pv.position.y = it.y / 1000 + (it.pv ? h / 2 : 0); pv.add(e); engsel.rotation.order = 'YXZ'; engsel.add(pv); q.add(engsel); s.y.push({ it, engsel, pv, r: urut.length > 1 ? urut.indexOf(i) / (urut.length - 1) : 0, f: i * 1.7 }); s.sisa--;
    }); }
    tugas('label', { n, k: kecil ? .5 : .6 }, r => { // papan nama bulan di pangkal juring
      const t = tex(r.a), m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), lam({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .22, side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true, clippingPlanes: floor })), h = new THREE.Group(); h.rotation.order = 'YXZ'; m.position.y = .075; m.castShadow = true; m.userData = { s, cv: null }; h.add(m); q.add(h); s.papan = h;
    });
  }

  /* ---- keadaan ---- */
  let f = 0, ft = 0, jamPop = 0, n = 1, z = 0, zt = 0, siap = false, laju = 1, ganti = false, sorot = 0, intip = 0, saatTiba = null, jatuh = 0, reb0 = 0, sg = 0, sgT = 0, vs = 0, lj = 0, pegang = false, dekat = 0, dekatT = 0, vd = 0, fokus = 1, saatFokus = null, bentang = 0, hadap = 0, tebalB = .1, tebalD = .01;
  const lama = 2.3, arah = k => dasar(k) * bentang + sg, p1 = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0), r1 = new THREE.Ray(), M3 = new THREE.Matrix4(), TB0 = KT + .026, dalamKipas = k => k > 0 && k < 13;
  const kini = () => { // letak panggung bulan n: dari juringnya (e = 0) ke tengah meja (e = 1)
    const e = lembut(z), w = 1 - e, j = letakJuring(n, dalamKipas(n) ? arah(n) : 0, besar(jurings[n - 1])), F = IKUT * j.a, th = -F * w; return { e, w, j, cf: Math.cos(F), sf: Math.sin(F), th, ct: Math.cos(th), st: Math.sin(th), k: Math.exp(w * Math.log(j.s)), x: j.x * w, y: (TB0 + .008 * halus(clamp(z / .1))) * w, z: (ZH - j.up) * w, m: halus(clamp(e / .8)), tebal: halus(clamp((e - .8) / .2)) };
  };
  const melar = (m, a, r) => { // satu titik kipas (arah, jarak dari poros) dibawa ke dunia; makin dekat, juring makin jadi halaman
    const dx = (r * Math.sin(a) - m.j.x) / m.j.s, du = (r * Math.cos(a) - m.j.up) / m.j.s, X = campur(dx * m.cf - du * m.sf, (a - m.j.a) / JR * 2 * HL, m.m), U = campur(dx * m.sf + du * m.cf, ((r - R0) / (R - R0) * 2 - 1) * HL, m.m); p1.set(m.x + m.k * (X * m.ct - U * m.st), 0, m.z - m.k * (X * m.st + U * m.ct)); return U;
  };
  const besar = s => s ? 1 + s.hov * (.16 + .08 * dekat) : 1;
  const api = {
    g, muka, sampul, get buka() { return ft; }, get f() { return f; }, get e() { return lembut(z); }, get z() { return z; }, get tuju() { return zt; }, get tebal() { return halus(clamp((lembut(z) - .8) / .2)); }, set tumpukan([b, d]) { tebalB = b; tebalD = d; }, get n() { return n; }, get jalan() { return zt != z || ft != f; }, get terbuka() { return f > .999; }, get dalam() { return z > .999; }, get sorot() { return sorot; }, set sorot(v) { sorot = v; }, set intip(v) { intip = v; }, set ganti(v) { ganti = v; }, get kosong() { return !kerja.length; }, tugas: kerja, get adaSampul() { return adaSampul; }, get sibuk() { return zt != z || ft != f || (ft && jamPop < 2.6) || pegang || Math.abs(sgT - sg) > .0005 || Math.abs(dekatT - dekat) > .002 || jurings.some(s => s.hov > .01 && s.hov < .99) || (!!kerja.length && ft > 0); },
    get dekat() { return dekat; }, set dekatT(v) { dekatT = v; if (!v) sgT = 0; }, get dekatT() { return dekatT; }, get fokus() { return fokus; }, set saatFokus(v) { saatFokus = v; }, get siapPutar() { return jamPop > 1.75; },
    fokusKe(k, langsung) { fokus = clamp(k, 1, 12); sgT = -dasar(fokus); if (langsung) { sg = sgT; vs = 0; } }, tahan(v) { pegang = v; if (!v) { vs = clamp(lj, -4, 4); const k = clamp(Math.round(6.5 - (sg + lj * .16) / JR), 1, 12); sgT = -dasar(k); } }, putar(da, dt) { const lim = 5.5 * JR, luar = Math.abs(sg + da) > lim; sg += luar ? da * .3 : da; sgT = sg; lj = campur(lj, da / Math.max(.008, dt), .4); }, 
    bukaBuku() { ft = 1; n = 1; jatuh = 0; dekat = dekatT = vd = 0; sg = sgT = vs = 0; if (reduce) { f = 1; jamPop = 9; } }, tutupBuku() { ft = 0; dekatT = 0; sgT = 0; if (reduce) { f = 0; jamPop = 0; } },
    pilih(k) { n = k; siap = ganti = false; laju = 1; zt = 1; warnai(helai, 0, dalamKipas(k) ? k : 12); if (dekatT) this.fokusKe(k); }, // langsung bergerak; panggung aslinya menyusul begitu selesai dilukis
    selam(tiba) { siap = ganti = true; saatTiba = tiba; if (reduce) z = .9999; }, naik(k, tiba) { n = k; zt = 0; laju = 1; saatTiba = tiba; warnai(helai, 0, dalamKipas(k) ? k : 12); if (dekatT && k < 13) this.fokusKe(k, true); if (reduce) z = .0001; },
    loncat(kF, kZ, k) { siap = true; laju = 1; ft = f = kF; zt = z = kZ; n = k || 1; reb0 = kF ? 0 : 1; jamPop = kF ? 9 : 0; bentang = kF; saatTiba = null; for (const s of jurings) s.jam = kF ? 9 : 0; }, kerjakan(ms) { const t0 = performance.now(); do { const i = kerja.findIndex(j => j.st == 2 || (!j.st && (j.utama || !KANTOR.hidup))); if (i < 0) return; const j = kerja.splice(i, 1)[0]; j.f(j.r || KANTOR.sendiri(j)); } while (performance.now() - t0 < ms); }, habiskan() { while (kerja.length) { const j = kerja.shift(); KANTOR.batal(j); j.f(j.r || KANTOR.sendiri(j)); } },
    kena(ray) { // bulan yang ditunjuk: potongannya dulu, lalu juringnya
      if (f < .999 || z > 0) return 0; for (const h of ray.intersectObjects(jurings.map(s => s.q), true)) { const u = h.object.userData; if (u.s && u.s.vis > .5 && (!u.cv || KANTOR.tembus(u.cv, h.uv))) return u.s.n; }
      const p = r1.copy(ray.ray).applyMatrix4(M3.copy(g.matrixWorld).invert()).intersectPlane(new THREE.Plane(ATAS, -KT - .02), p1); if (!p) return 0; const x = p.x, d = ZH - p.z, r = Math.hypot(x, d), k = Math.floor((Math.atan2(x, d) - sg) / JR + 7); return r > R0 && r < R + .15 && k > 0 && k < 13 ? k : 0;
    },
    mini(it) { const m = isiJuring(n).L.get(it) || letakIsi(it, 0); return { x: m.x, z: -m.up, s: m.k }; }, // letak miniatur dalam ukuran panggung asli
    tempat(o, alas) { // letak panggung asli selama menyelam; alas = kalendernya, yang menebal tepat di bawah juring yang sudah jadi halaman
      if (z > .999) { o.visible = true; o.position.set(0, 0, 0); o.scale.setScalar(1); o.quaternion.identity(); return; }
      const m = kini(), k = m.j.luar ? Math.max(.001, m.k * halus(clamp(m.e / .3))) : m.k; o.position.set(m.x, m.y, m.z); o.quaternion.setFromAxisAngle(ATAS, m.th); if (alas) { o.visible = m.tebal > 0; o.scale.set(m.k * (.985 + .015 * m.tebal), m.k * Math.max(.02, m.tebal), m.k * (.985 + .015 * m.tebal)); } else o.scale.setScalar(k);
    },
    tick(dt, t) {
      // miniatur berdiri berurutan dari Januari; saat ditutup semuanya rebah dulu, kipas melipat, baru bukunya mengatup
      reb0 = clamp(reb0 + (ft ? -dt / .32 : dt / .8)); if (f != ft && (ft || reb0 > .8 || !jamPop)) { f = clamp(f + Math.sign(ft - f) * dt / lama); if (ft && f > .9 && !jatuh) { jatuh = 1; suara.jatuh(); } if (!ft && f == 0) suara.jatuh(); }
      if (ft && f > .84) jamPop += dt; else if (f < .84 && jamPop) { jamPop = 0; for (const s of jurings) s.jam = s.bunyi = 0; }
      if (z != zt && !(reduce && zt && !siap)) { laju += ((zt && !siap ? clamp((.46 - z) / .2) : 1) - laju) * Math.min(1, dt * 7); z = clamp(z + Math.sign(zt - z) * laju * dt / SELAM); if (z == zt && saatTiba) { const q = saatTiba; saatTiba = null; q(); } } // kalau lukisannya belum jadi, geraknya melambat halus, tidak berhenti mendadak
      if (reduce) { dekat = dekatT; if (!pegang) sg = sgT; } else { [dekat, vd] = pegas(dekat, vd, dekatT, .55, dt); if (!pegang) [sg, vs] = pegas(sg, vs, sgT, .26, dt); } if (pegang) lj *= Math.exp(-dt * 8); if (dekatT) { const k = clamp(Math.round(6.5 - sg / JR), 1, 12); if (k != fokus) { fokus = k; saatFokus && saatFokus(k); } }
      const T1 = Math.PI * inOut(clamp((f - .02) / .46)) + intip * .16 * (1 - f), buka = T1 / Math.PI; bentang = lembut(clamp((f - .4) / .6));
      kiri.rotation.z = T1; isi.position.set(-PW / 2 * (1 - buka), Math.sin(buka * Math.PI) * .06, 0); punggung.position.set(-.012 * (1 - buka), KT + (.007 - KT) * buka, 0); punggung.rotation.z = T1 / 2; hadap = .14 * (1 - halus(buka)); // tertutup: serong sedikit supaya tebalnya kelihatan
      lembar.forEach((l, i) => { const F = Math.PI * inOut(clamp((f - .07 - i * .055) / .44)); if (F == l.f && Math.abs(l.B) < .001) return; const w = dt > 0 ? (F - l.f0) / dt : 0; l.f0 = F; l.B += (clamp(w * .3, -1, 1) * Math.sin(F) - l.B) * Math.min(1, dt * 14); if (reduce || (Math.abs(l.B) < .002 && (F == 0 || F == Math.PI))) l.B = 0; l.f = F; lengkung(l, i, Math.min(F, T1), l.B); l.a.visible = l.b.visible = f > 0; });
      g.rotation.y = hadap; g.visible = z < .999; if (!g.visible) return;
      const m = kini(), e = m.e, gerak = z > 0, pilih = gerak || zt > 0, tegak = 1 - halus(clamp(reb0 * 1.9)), tk = halus(clamp((z - .1) / .5)), naik = .008 * halus(clamp(z / .1)); badan.scale.set(1 - .282 * e, 1 - .97 * e, 1 - .142 * e);
      const ku = lembut(clamp((f - .4) / .24)); kipas.visible = ku > .001; const pz = 1 - halus(clamp((z - .05) / .36)); { const v = lembut(clamp((f - .52) / .4)) * pz; poros.visible = v > .004; poros.scale.setScalar(Math.max(.004, v)); } { const d = halus(clamp(dekat)) * tegak * pz; depan.visible = d > .01; depan.scale.set(pz || 1, 1, Math.max(.01, d)); }
      { const a = backOut(clamp((f - .8) / .2)) * tegak * (1 - halus(clamp(z / (zt ? .2 : .3)))); angka.visible = a > .004; angka.rotation.x = -(1 - a) * 1.5 - .1 * clamp(a); const p = 1 - .4 * halus(clamp(dekat)); angka.scale.set(p, p * clamp(a * 5), p); }
      gerakAtas.e.visible = gerakTepi.e.visible = gerak && tk < 1; const pudar = 1 - halus(clamp((z - .66) / .28)); helai.e.visible = gerak && pudar > .004; tinta.opacity = pudar;
      const Dm = 11, tengah = dalamKipas(n) ? n : 6.5, lip = k => pilih ? halus(clamp(zt ? (z - k * .008) / .17 : (z - (Dm - k) * .013) / .22)) : 0; // yang dekat rebah duluan, lalu merambat keluar; kembalinya juga merambat dari bulan itu
      const isiGerak = (o, b, aT, y) => { let k = b * (o.na + 1) * o.rs.length; for (let i = 0; i <= o.na; i++) for (const r of o.rs) { const U = melar(m, aT + (i / o.na - .5) * (JR + .002), r); o.P.setXYZ(k++, p1.x, typeof y == 'number' ? y : y(U), p1.z); } o.P.needsUpdate = true; };
      for (const s of jurings) {
        const ar = arah(s.n), ini = pilih && s.n == n; s.a = campur(ar, m.j.a, tk); s.jr.rotation.y = -s.a; s.jr.visible = !gerak; s.q.scale.setScalar(Math.max(.001, ku)); s.vis += ((Math.abs(ar) < 1.85 ? 1 : 0) - s.vis) * Math.min(1, dt * 10); if (jamPop > (s.n - 1) * .085) { if (!s.bunyi && !s.sisa) { s.bunyi = 1; if (jamPop < 3) suara.muncul(Math.sin(ar), (s.n - 1) / 11); } if (!s.sisa) s.jam += dt; }
        if (gerakAtas.e.visible) { isiGerak(gerakAtas, s.n - 1, s.a, m.y - (.008 - .0011 * s.n + naik) * (1 - .9 * e)); isiGerak(gerakTepi, s.n - 1, s.a, m.y - (.02 - .0006 * s.n + naik) * (1 - e)); }
        const tn = 1 - halus(clamp(reb0 * 1.9 - (12 - s.n) / 11 * .9)), li = lip(Math.abs(s.n - tengah)), v = (ini ? 1 : 1 - li) * tn * (dekatT || dekat > .01 ? s.vis : 1); s.hov += ((ini ? zt : sorot == s.n || (dekatT && !pilih && fokus == s.n && dekat > .6) ? 1 : 0) - s.hov) * Math.min(1, dt * 9);
        const J = letakJuring(s.n, ar, besar(s)), L = isiJuring(s.n).L, f = IKUT * ar, cf = Math.cos(f), sf = Math.sin(f), hadapN = -campur(f, IKUT * m.j.a, tk) * m.w, kk = m.k / m.j.s;
        const taruh = (o, x, u) => { if (!gerak) { o.position.set(x, .014, -u); return; } melar(m, Math.atan2(x, u) + s.a - ar, Math.hypot(x, u)); o.position.set(p1.x, m.y - naik - KT - .012, p1.z - ZH); }; // ikut juringnya
        for (const y of s.y) {
          const a = s.jam > 0 ? (reduce ? 1 : backOut(clamp((s.jam - y.r * .24) / .6))) * v : 0; y.engsel.visible = a > .004 && !(ini && ganti); if (!y.engsel.visible) continue; const l = L.get(y.it), h = halus(e); let k = J.s * l.k;
          if (ini && gerak) { const X = campur(l.x, y.it.x, h), U = campur(l.up, -y.it.z, h); k = m.k * campur(l.k, 1, h); y.engsel.position.set(m.x + m.k * (X * m.ct - U * m.st), m.y - KT - .012 + m.k * .002 * h, m.z - m.k * (X * m.st + U * m.ct) - ZH); } else { taruh(y.engsel, J.x + J.s * (l.x * cf + l.up * sf), J.up + J.s * (l.up * cf - l.x * sf)); if (gerak) k *= kk; }
          y.engsel.scale.set(k, k * clamp(a * 5), k); y.engsel.rotation.set((y.r < .5 ? 1 : -1) * (1 - a) * 1.52 - rebah * a * (ini ? 1 - h : 1), gerak ? hadapN : -f, 0); y.pv.rotation.z = reduce ? 0 : Math.sin(t * 1.1 + y.f) * .008 * (1 + s.hov * 2) * m.w;
        }
        if (s.papan) { const a = s.jam > 0 ? (reduce ? 1 : backOut(clamp((s.jam - .1) / .5))) * tn * (1 - li) * s.vis : 0; s.papan.visible = a > .004; const l = J.depan + .17; taruh(s.papan, J.rc * Math.sin(J.A) + J.lx * cf - l * sf, J.rc * Math.cos(J.A) - J.lx * sf - l * cf); s.papan.position.y += J.ly * clamp(a); s.papan.rotation.set(-(1 - a) * 1.5 - .12 * clamp(a), gerak ? hadapN : -f, 0); s.papan.scale.setScalar((1 + s.hov * .22) * (gerak ? kk : 1)); s.papan.scale.y *= clamp(a * 5); }
      }
      if (helai.e.visible) { const y0 = KT + .018 + .0011 * (dalamKipas(n) ? n : 12), g1 = halus(clamp(z / .1)), h1 = halus(clamp(e / .8)); isiGerak(helai, 0, dalamKipas(n) ? m.j.a : jurings[11].a, U => campur(y0 + .0004, m.y - .0012 * m.w + m.k * ((U > 0 ? tebalB : tebalD) * m.tebal + .003 * h1), g1)); }
    },
  }; return api;
}
