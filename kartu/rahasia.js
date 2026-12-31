/* Oyen si kucing: satu cerita kecil di tiap bulan. Gambarnya di oren.js, di sini letak, gerak, dan apa yang terjadi saat ia diketuk.
   Sebagian menempel di potongan panggung (ikut goyang kapal, tiang, tangan), sebagian berdiri sendiri di atas halaman. */
import * as THREE from 'three';
import { bahanTaman } from './hidup.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = v => v * v * (3 - 2 * v), lewat = v => 1 + 2.15 * (v - 1) ** 3 + 1.15 * (v - 1) ** 2, L1 = (a, b, k) => a + (b - a) * k, ruas = (u, a, b) => halus(clamp((u - a) / (b - a)));
const lenting = u => u < 0 ? 0 : 1 - Math.exp(-4.2 * u) * Math.cos(11 * u); // memantul lalu diam di 1

/* ---- letusan September: lava yang mengalir di lereng dan pijar yang terlontar dari kawah ---- */
const kanvas = (w, h, f) => { const e = document.createElement('canvas'); e.width = w; e.height = h; f(e.getContext('2d')); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t; };
let KULIT_LAVA = null, TETES = null, JEJAK = null;
function pitaLava({ p, w, u: mulai }, A, induk) { // pita mengikuti jalur di lereng: memanjang dari kawah, permukaannya mengalir, lalu mendingin dan menipis
  KULIT_LAVA ||= kanvas(128, 512, x => { const g = x.createLinearGradient(0, 0, 128, 0); [[0, '#4a1a26'], [.1, '#6e1f22'], [.13, '#d43a1c'], [.26, '#ee5a20'], [.3, '#ff842c'], [.4, '#ffa53a'], [.44, '#ffd968'], [.5, '#fff0b4'], [.56, '#ffd968'], [.6, '#ffa53a'], [.7, '#ff842c'], [.74, '#ee5a20'], [.87, '#d43a1c'], [.9, '#6e1f22'], [1, '#4a1a26']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 128, 512); for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1, X = 64 + k * (26 + (i * 37) % 30), Y = (i * 73) % 512; for (const d of [-512, 0, 512]) { x.fillStyle = i % 3 ? '#6e1f22' : '#8a2a22'; x.beginPath(); x.ellipse(X, Y + d, 7 + (i * 13) % 9, 12 + (i * 29) % 22, k * .25, 0, 7); x.fill(); } } for (let i = 0; i < 12; i++) { const Y = (i * 149) % 512; for (const d of [-512, 0, 512]) { x.fillStyle = '#fff6cc'; x.beginPath(); x.ellipse(64 + Math.sin(i * 2.4) * 9, Y + d, 5, 18 + (i * 7) % 16, 0, 0, 7); x.fill(); } } });
  const N = 44, q = urat(p, N), G = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * 6), V = new Float32Array((N + 1) * 4), I = []; let jarak = 0; const D = q.map(([x, y], i) => jarak += i ? Math.hypot(x - q[i - 1][0], y - q[i - 1][1]) : 0);
  for (let i = 0; i < N; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); G.setIndex(I); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(V, 2));
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: KULIT_LAVA, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; m.position.z = -.022; induk.add(m); A.sampah(G, m.material);
  return { jalan(E, t) {
    const maju = E < 10 ? 1.08 * (1 - (1 - clamp((E - .25 - mulai) / 3.4)) ** 1.7) : 0, dingin = ruas(E, 6.4, 9.6), tebal = (1 - dingin) * A.a; m.visible = maju > .01 && tebal > .01; if (!m.visible) return; m.material.color.setRGB(1 - .5 * dingin, 1 - .72 * dingin, 1 - .7 * dingin);
    for (let i = 0; i <= N; i++) { const s = D[i] / jarak, [x, y, a, b] = q[i], k = (w[0] + (w[1] - w[0]) * s) * .82 * (1 + .1 * Math.sin(s * 17 - t * 3.1 + mulai * 9) + .05 * Math.sin(s * 41 - t * 5)) * Math.sqrt(clamp((maju - s) / .07)) * tebal, X = (x - 1415) / 1000, Y = (96 - y) / 1000, h = k / 1000; P.set([X - a * h, Y + b * h, 0, X + a * h, Y - b * h, 0], i * 6); const v = -D[i] / 420 + t * .55; V.set([0, v, 1, v], i * 4); }
    G.attributes.position.needsUpdate = G.attributes.uv.needsUpdate = true;
  } };
}
function semburanLava(N, A, induk) { // air mancur pijar: tiap lemparan meninggalkan jejak lengkung, terang di kepala dan menipis di ekor
  JEJAK ||= kanvas(64, 4, x => { const g = x.createLinearGradient(0, 0, 64, 0); [[0, '#e8a080'], [.2, '#ffc8a0'], [.3, '#ffffff'], [.7, '#ffffff'], [.8, '#ffc8a0'], [1, '#e8a080']].forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.fillRect(0, 0, 64, 4); });
  const M = 12, g = 2.2, G = new THREE.BufferGeometry(), P = new Float32Array(N * (M + 1) * 6), K = new Float32Array(N * (M + 1) * 6), V = new Float32Array(N * (M + 1) * 4), I = [], S = Array.from({ length: N }, () => ({ u: 9, l: 1 })), W = ['#fff8dc', '#ffe07a', '#ffb52e', '#ff8a24', '#ff6420', '#d23c1c'].map(q => new THREE.Color(q)), k = new THREE.Color(), R = Math.random; let j = 0;
  for (let n = 0; n < N; n++) for (let i = 0; i <= M; i++) { const a = (n * (M + 1) + i) * 2; if (i < M) I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); V.set([0, .5, 1, .5], a * 2); } G.setIndex(I); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(K, 3)); G.setAttribute('uv', new THREE.BufferAttribute(V, 2));
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: JEJAK, vertexColors: true, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; induk.add(m); A.sampah(G, m.material);
  return {
    lepas(kuat) { const s = S[j++ % N]; if (s.u < s.l) return; const q = (R() + R() + R() - 1.5) / 1.5, vy = (.95 + R() * .85) * kuat * (1 - .3 * q * q), vx = q * (.5 + .62 * R()) * (.6 + .4 * kuat), T = (vy + Math.sqrt(vy * vy + 2 * g * (.04 + Math.max(0, Math.abs(vx) - .16) * (.7 + R() * .6)))) / g; Object.assign(s, { u: 0, vx, vy, T, d: .16 + R() * .2, w: .005 + R() * R() * .0085, x: (R() - .5) * .16 + vx * .1, z: .016 + R() * .07, p: .75 + R() * .5 }); s.l = T + s.d; s.balik = Math.abs(s.x + vx * T) < .27; }, padam() { for (const s of S) s.u = 9; m.visible = false; },
    jalan(dt) { let ada = 0; S.forEach((s, n) => { s.u += dt; const o = n * (M + 1); if (s.u >= s.l || A.a < .5) { P.fill(0, o * 6, (o + M + 1) * 6); return; } ada = 1; const kepala = Math.min(s.T, s.u), ekor = Math.max(0, s.u - s.d);
      for (let i = 0; i <= M; i++) { const q = i / M, t = ekor + (kepala - ekor) * q, vy = s.vy - g * t, l = Math.hypot(s.vx, vy) || 1, w = s.w * (s.balik ? 1 - ruas(t / s.T, .55, .92) : 1) * (q < .82 ? .06 + .94 * (q / .82) ** 1.3 : Math.sqrt(Math.max(0, 1 - ((q - .82) / .18) ** 2))), x = s.x + s.vx * t, y = s.vy * t - g * t * t / 2, a = -vy / l * w, b = s.vx / l * w;
        P.set([x - a, y - b, s.z, x + a, y + b, s.z], (o + i) * 6); const e = Math.min(4.999, (t / s.T * 4 + (1 - q) * 1.1) * s.p), c = e | 0; k.copy(W[c]).lerp(W[c + 1], e - c); K.set([k.r, k.g, k.b, k.r, k.g, k.b], (o + i) * 6); } }); m.visible = !!ada; if (ada) G.attributes.position.needsUpdate = G.attributes.color.needsUpdate = true; },
  };
}
function percikan(N, A, induk) { // pijar: tetes memanjang searah geraknya, mendingin dari putih ke merah tua, jatuh ke lereng
  TETES ||= kanvas(48, 64, x => { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(24, 2); x.bezierCurveTo(28, 18, 44, 26, 44, 42); x.bezierCurveTo(44, 68, 4, 68, 4, 42); x.bezierCurveTo(4, 26, 20, 18, 24, 2); x.fill(); });
  const G = new THREE.BufferGeometry(), P = new Float32Array(N * 12), K = new Float32Array(N * 12), U = new Float32Array(N * 8), I = [], S = Array.from({ length: N }, () => ({ u: 9, l: 1 })), W = ['#fff6cc', '#ffd34f', '#ff8a2a', '#e2461f', '#6e1f22'].map(q => new THREE.Color(q)), k = new THREE.Color(), R = Math.random; let j = 0;
  for (let i = 0; i < N; i++) { U.set([0, 1, 1, 1, 0, 0, 1, 0], i * 8); I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); } G.setIndex(I); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(K, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: TETES, vertexColors: true, transparent: true, alphaTest: .3, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; induk.add(m); A.sampah(G, m.material);
  const tepiLereng = x => { const a = Math.abs(x); return a < .24 ? .02 : a < .5 ? -.02 - (a - .24) * 1.2 : a < .9 ? -.33 - (a - .5) * 1.4 : -.89 - (a - .9) * .4; };
  return {
    lontar(kuat) { const s = S[j++ % N], a = (R() + R() + R() - 1.5) * .56, v = (1.15 + R() * R() * 1.15) * kuat; Object.assign(s, { u: 0, l: 1.3 + R() * .9, x: (R() + R() - 1) * .15, y: 0, vx: Math.sin(a) * v * .95, vy: Math.cos(a) * v, z: .012 + R() * .07, w: .006 + R() ** 2 * .011, diam: 0, turun: R() * .34 }); }, padam() { for (const s of S) s.u = 9; m.visible = false; },
    jalan(dt) { let ada = 0; S.forEach((s, i) => { s.u += dt; const q = s.u / s.l; if (q >= 1 || A.a < .5) { P.fill(0, i * 12, i * 12 + 12); return; } ada = 1; if (!s.diam) { s.vy -= 2.35 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.vy < 0 && s.y < tepiLereng(s.x) - (Math.abs(s.x) > .24 ? s.turun : 0)) { s.diam = 1; if (Math.abs(s.x) < .24) s.u = s.l; else { s.u = Math.max(s.u, s.l * .62); s.z = .004; } } }
      const v = Math.hypot(s.vx, s.vy) || 1, dx = s.diam ? 0 : s.vx / v, dy = s.diam ? 1 : s.vy / v, l = s.w * (s.diam ? 1.1 : 1.3 + v * .9), b = s.w * (s.diam ? 1.15 : 1) * Math.min(1, (1 - q) * 5, s.u * 14 + .2), n = l * Math.min(1, (1 - q) * 5); // ekor tetes di belakang arah gerak
      P.set([s.x - dx * n - dy * b, s.y - dy * n + dx * b, s.z, s.x - dx * n + dy * b, s.y - dy * n - dx * b, s.z, s.x + dx * b - dy * b, s.y + dy * b + dx * b, s.z, s.x + dx * b + dy * b, s.y + dy * b - dx * b, s.z], i * 12);
      const e = Math.min(3.999, q * 4.6), c0 = e | 0; k.copy(W[c0]).lerp(W[c0 + 1], e - c0); for (let a = 0; a < 4; a++) K.set([k.r, k.g, k.b], i * 12 + a * 3); }); m.visible = !!ada; if (ada) G.attributes.position.needsUpdate = G.attributes.color.needsUpdate = true; },
  };
}

/* tiap cerita: terima alat A, kembalikan { jalan(dt, t), ketuk(), ulang(), gunung() } */
const CERITA = {
  1(A) { // hampir hanyut; kapal rescue menjemput
    const k = A.kucing([.95, .13, .2], 1.36), h = A.spr('hanyut'), o = A.spr('selamat'), B = A.cari(.08, -.12), kursi = A.tempel(B, 1056, 470, -.016), tetes = Array.from({ length: 6 }, () => A.spr('tetes', { di: A.g })), terjun = A.tempel(A.cari(-1.12, .1), 1420, 690, .006), jatuh = Array.from({ length: 7 }, () => A.spr('jatuh', { di: terjun, tengah: 1, bayang: 0 })), v1 = new THREE.Vector3(), awal = new THREE.Vector3(); k.isi.add(h, o); let st = 0, u = 0;
    const air = [['air1', 0, .113, -.03, 1.9], ['air2', .05, .106, .285, 1.94], ['air1', -.04, .05, .465, 1.9]].map(([id, x, y, z, s], i) => { const a = A.spr(id, { di: A.g, bayang: 0 }); a.rotation.x = -Math.PI / 2; a.scale.set(s, 1.25, 1); a.userData = { x, y, z, i }; return a; }); // permukaan air di sela ombak
    return {
      ulang() { st = 0; u = 0; if (B) B.gx = 0; A.g.add(k); k.rotation.z = 0; }, sibuk: () => st == 1,
      ketuk() { if (st == 2) { k.hv = 5; A.meong('kicau'); A.kata('Makasih ya, sudah ditolong', k); return; } if (st) return; st = 1; u = 0; A.meong('panggil', .66, 1.05); A.bunyi('cebur', .5); A.kata('Tolong, aku hanyut!', k); },
      jalan(dt, t) {
        for (const a of air) { const { x, y, z, i } = a.userData; a.position.set(x + .035 * Math.sin(t * .8 + i * 2), y * A.p + .004 * Math.sin(t * 1.4 + i), z + .02 * Math.sin(t * .6 + i)); a.scale.y = 1.25 * A.a; a.visible = A.a > .02; }
        h.visible = st == 0 || (st == 1 && u < 2.3); o.visible = !h.visible; if (st == 1) u += dt;
        if (st < 2) { const g = st ? 1 - ruas(u, 1.6, 2) : 1; awal.set(.95 + .04 * Math.sin(t * .7) * g, .13 + .022 * Math.sin(t * 1.7) * g, .2); if (!st || u < 2) { k.position.copy(awal); k.rotation.z = .1 * Math.sin(t * 1.15) * g; k.isi.scale.x = 1; } }
        if (st == 1) { B.gx = .5 * (ruas(u, .2, 2) - ruas(u, 3.1, 5.2)); if (u >= 2 && u < 2.8) { kursi.getWorldPosition(v1); A.g.worldToLocal(v1); const q = (u - 2) / .8; k.position.set(L1(awal.x, v1.x, halus(q)), L1(awal.y, v1.y, q) + .42 * 4 * q * (1 - q) * .8, L1(awal.z, v1.z, q)); k.rotation.z = Math.PI * 2 * halus(q); if (!this.l1) { this.l1 = 1; A.bunyi('cebur', .4); A.serpih(k); } } if (u >= 2.8 && k.parent != kursi) { kursi.add(k); k.position.set(0, 0, 0); k.rotation.z = 0; k.hv = -4; B.hv = 2.4; A.bunyi('kayu', .4); A.meong('kicau'); A.kata('Fiuh. Makasih, kak!', k); } if (u > 5.2) { st = 2; B.gx = 0; this.l1 = 0; } }
        if (st == 2 || (st == 1 && u >= 2.8)) k.rotation.z = .04 * Math.sin(t * 1.3);
        jatuh.forEach((d, i) => { const q = (t * .85 + i / 7) % 1, e = q * (.55 + .45 * q); d.position.set((((i * 3) % 7) - 3) * .0095 * (1 + e * .25), -.02 - .29 * e, 0); d.scale.set(1, .55 + .7 * q, 1).multiplyScalar(Math.max(.001, Math.min(1, q * 6, (1 - q) * 6))); }); // air terjunnya mengalir
        tetes.forEach((d, i) => { const q = (t * 1.25 + i / 6) % 1, a = i * 1.05 + Math.floor(t * 1.25 + i / 6) * 2.4, s = h.visible ? A.a : 0; d.position.set(awal.x + Math.cos(a) * .19 * q, awal.y + .1 + .26 * Math.sin(q * Math.PI) - .08 * q, .2); d.scale.setScalar(Math.max(.001, .7 * s * Math.sin(q * Math.PI))); });
      },
    };
  },
  2(A) { // lari keliling lapangan pakai ikat kepala, sekalian menendang bola
    const k = A.kucing([-1, 0, .66], 1.05), a = A.spr('lari1'), b = A.spr('lari2'), bola = A.cari(.1, .42); k.isi.add(a, b); let q = .1, lo = 9, arah = 1;
    return {
      ketuk() { lo = 0; A.meong('panggil'); A.bunyi('kayu', .4); A.kata('Ayo, Garuda!', k); if (bola) setTimeout(() => { bola.hv = 7; }, 260); }, ulang() { q = .1; lo = 9; },
      jalan(dt, t) { q += dt * .4 * A.a; lo += dt; const f = (q / Math.PI) % 2, x = -Math.cos(q), v = Math.sin(q); k.position.x = x * 1.12; k.position.z = .69 + .07 * v; const d = v >= 0 ? 1 : -1; arah += (d - arah) * Math.min(1, dt * 9); k.scale.x = 1.05 * (Math.abs(arah) < .06 ? .06 : arah); const l = lo < .7 ? Math.sin(lo / .7 * Math.PI) : 0; k.dy = .34 * l + .028 * Math.abs(Math.sin(t * 9)); k.rotation.z = arah * (.05 * Math.sin(t * 9) + (lo < .7 ? .35 * Math.cos(lo / .7 * Math.PI) : 0)); a.visible = lo < .7 ? false : Math.sin(t * 18) > 0; b.visible = !a.visible; },
    };
  },
  3(A) { // tidur di dekat lilin
    const k = A.kucing([-.86, 0, .68], 1.12), a = A.spr('tidur'), b = A.spr('bangun'), L = [[-1.12, .64, .95], [-.6, .72, .78], [-.52, .6, 1.05]].map(([x, z, s]) => { const l = A.spr('lilin', { di: A.g }); l.position.set(x, 0, z); l.s = s; return l; }), sinar = A.sinar('#ffb35c', .85, .5); let u = 9; k.isi.add(a, b); sinar.position.set(-.86, .16, .74);
    return { ketuk() { u = 0; A.meong('gumam', .34); A.bunyi('dengkur', .3, .96); A.kata('Aku temani di sini, ya', k); }, jalan(dt, t) { u += dt; b.visible = u < 3.4; a.visible = !b.visible; k.isi.scale.y = 1 + .035 * Math.sin(t * 1.5); L.forEach((l, i) => { l.position.y = A.alas; l.scale.set(l.s, l.s * A.a * (1 + .012 * Math.sin(t * 9 + i * 2)), 1); l.visible = A.a > .02; }); sinar.material.opacity = (.42 + .06 * Math.sin(t * 6.1) + .2 * Math.exp(-u)) * A.a; } };
  },
  4(A) { // menyelidiki dengan kaca pembesar
    const k = A.kucing([-.98, 0, .7], 1.12), a = A.spr('periksa'), l = A.spr('kaca', { px: 142, py: 184 }); let u = 9; k.isi.add(a, l); l.position.set((209 - 145) / 1000, (300 - 172) / 1000, .012);
    return { ketuk() { u = 0; A.meong('tanya'); A.kata('Aku cari tahu dulu, ya', k); }, jalan(dt, t) { u += dt; const q = Math.exp(-Math.max(0, u - 1.2) * 2) * ruas(u, 0, .35), g = Math.sin(t * .8), h = Math.sign(g) * Math.abs(g) ** .4; l.rotation.z = -.62 - .3 * h - q * .3; l.scale.setScalar(1 + .28 * q); k.isi.rotation.z = -.05 - .05 * h - .08 * q; } };
  },
  5(A) { // menarik garis kurs supaya turun; garisnya selalu naik lagi
    const P = A.cari(-1.12, -.1), poros = A.tempel(P, 1454, 806, .012), g = A.spr('garis', { px: 50, py: 330 }), k = A.kucing([0, 0, 0], 1), a = A.spr('gantung', { px: 115, py: 26 }), b = A.spr('lemas', { px: 115, py: 26 }); poros.add(g); poros.add(k); k.isi.add(a, b); let u = 99, st = 0, w = 0, wv = 0; const R = Math.hypot(.6, .25), a0 = Math.atan2(.25, .6);
    return {
      ketuk() { if (u < 2.2) return; u = 0; A.meong('panggil', .55, .97); A.bunyi('dawai', .3, .8); A.kata('Turun dong, turun!', k); st = 1; }, ulang() { u = 99; st = 0; },
      jalan(dt, t) { u += dt; const tarik = Math.max(0, Math.sin(t * 1.1)) ** 3 * .09 + .012 * Math.sin(t * 7) * Math.max(0, Math.sin(t * 1.1)); let r = -tarik; if (u < 1.5) r = -.52 * ruas(u, 0, .7) + .02 * Math.sin(t * 26) * ruas(u, .6, .8); else if (u < 4) r = -.52 * (1 - lenting((u - 1.5) * 1.25)); if (st == 1 && u > 1.55) { st = 2; A.bunyi('dawai', .5, 1.6); A.meong('gumam', .55); A.kata('Yah, naik lagi. Aku kan cuma kucing', k); if (P) P.hv = 1.6; }
        r *= A.a; g.rotation.z = r - (1 - A.a) * .5; g.scale.set(clamp(A.a * 1.2), clamp(A.a * 1.2), 1); const x = Math.cos(a0 + r) * R, y = Math.sin(a0 + r) * R; k.position.set(x, y, .012); wv += (-w * 40 - wv * 2.6 - (r - (this.r0 || 0)) / Math.max(dt, .001) * .5) * dt; w += wv * dt; this.r0 = r; k.rotation.z = clamp(w, -.7, .7) + .05 * Math.sin(t * 2.1); b.visible = u > 1.6 && u < 5.5; a.visible = !b.visible; },
    };
  },
  6(A) { // ikut memadamkan
    const k = A.kucing([.46, 0, .74], 1.3), a = A.spr('siram'), N = 18, D = Array.from({ length: N }, () => A.spr('air', { di: A.g, tengah: 1, bayang: 0 })), api = A.cari(.4, -.5); let u = 9; k.isi.add(a); k.scale.x = -1.3;
    return { ketuk() { u = 0; A.meong('panggil', .6, 1.03); A.bunyi('semprot', .5); A.kata('Ayo, bantu siram!', k); }, ulang() { if (api) api.redup = 0; }, jalan(dt, t) { u += dt; const kuat = ruas(u, 0, .3) * (1 - ruas(u, 2.4, 3)); if (api) api.redup = .72 * ruas(u, .3, 1) * (1 - ruas(u, 3, 5.5)); k.isi.rotation.z = -.03 - .06 * kuat + .012 * Math.sin(t * 22) * (.3 + kuat); k.position.x = .46 + .02 * kuat;
      D.forEach((d, i) => { const q = (t * (1.15 + .35 * kuat) + i / N) % 1, j = Math.sin(i * 7.3), x = .3 - q * (.5 + .34 * kuat + .05 * j), y = .315 + q * (.62 + .2 * kuat) - q * q * (.86 + .22 * kuat) + .02 * j; d.position.set(x, y * (.3 + .7 * A.a), .72 - q * .26 + .012 * j); d.scale.setScalar(Math.max(.001, A.a * (.42 + .3 * q + .24 * kuat) * (.8 + .4 * Math.abs(j)) * Math.min(1, (1 - q) * 6))); }); } };
  },
  7(A) { // lulus S3, topinya dilempar
    const k = A.kucing([.02, 0, .74], 1.14), a = A.spr('wisuda'), topi = A.spr('topi', { px: 80, py: 88 }), kepala = new THREE.Vector3((138 - 150) / 1000, (330 - 132) / 1000, .006); let u = 9; k.isi.add(a, topi);
    return { ketuk() { if (u < 1.7) return; u = 0; k.hv = 5; A.meong('manja', .64, 1.04); A.serpih(k, 2); A.kata('Akhirnya lulus S3!', k); }, jalan(dt, t) { u += dt; const T = 1.6, q = clamp(u / T); topi.position.set(kepala.x, kepala.y + (u < T ? 1.5 * 4 * q * (1 - q) * .42 : 0), kepala.z + (u < T ? .03 : 0)); topi.rotation.z = u < T ? Math.PI * 4 * halus(q) : .05 * Math.sin(t * 1.6); k.isi.rotation.z = .035 * Math.sin(t * 1.6); if (u >= T && !this.k) { this.k = 1; if (u < T + .3) { k.hv = -3; A.bunyi('kayu', .3); } } if (u < T) this.k = 0; } };
  },
  8(A) { // di puncak pinang, mencakar hadiah
    const T = A.cari(-.5, .06), puncak = A.tempel(T, 640, 300, .02), gantung = A.tempel(T, 846, 318, .016), k = A.kucing([0, 0, 0], 1.02), a = A.spr('cakar1'), b = A.spr('cakar2'), h = A.spr('hadiah', { px: 75, py: 2 }); k.isi.add(a, b); puncak.add(k); gantung.add(h); let u = 99, w = 0, wv = 0, fase = 0;
    return { ketuk() { if (u < 5) { k.hv = 4; return A.meong('kicau'); } u = 0; A.meong('tanya'); A.bunyi('buka1', .5); }, ulang() { u = 99; h.position.y = 0; }, jalan(dt, t) {
      u += dt; const f = Math.floor(t * 1.5 % 4) == 1 || Math.floor(t * 1.5 % 4) == 3 || u < .4 ? 1 : 0; if (f && !fase && u > 4) wv += 2.6; fase = f; b.visible = !!f; a.visible = !f; wv += (-w * 46 - wv * 1.9) * dt; w += wv * dt; h.rotation.z = w * .5;
      const H = 1.66; if (u < 3.2) { const g = Math.max(0, u - .2), y1 = Math.sqrt(2 * H / 4.4); let y = g < y1 ? 2.2 * g * g : 0; if (g >= y1) { const m = g - y1, d = .5; y = H - (m < d ? .3 * 4 * (m / d) * (1 - m / d) : 0); if (!this.j) { this.j = 1; A.bunyi('jatuh', .5); A.kata('Dapat satu!', k); } } h.position.y = -Math.min(H, y); h.position.z = .016 + .92 * clamp(g / y1); h.rotation.z = g < y1 ? g * 5 : Math.PI * 0; h.scale.setScalar(1); } else { this.j = 0; const q = lewat(clamp((u - 3.6) / .7)); h.position.set(0, 0, 0); h.scale.setScalar(u < 3.6 ? .001 : Math.max(.001, q)); } if (u > 3.2 && u < 3.6) { h.position.y = -H; h.position.z = .936; h.scale.setScalar(Math.max(.001, 1 - (u - 3.2) / .4)); } } };
  },
  9(A) { // nakhoda kapal pencari; gunungnya bisa meletus
    const K = A.cari(-.25, .02), G = A.cari(-1.08, 0), M = A.cari(-1.35, 0), dek = A.tempel(K, 1168, 700, -.016), k = A.kucing([0, 0, 0], 1.12), a = A.spr('nakhoda'), roda = A.spr('kemudi', { tengah: 1 }); k.isi.add(a); dek.add(k); k.add(roda); roda.position.set(.105, .16, .008); roda.scale.setScalar(.92);
    const kawah = A.tempel(G, 1415, 96, .03), asap = Array.from({ length: 34 }, () => ({ m: A.spr('asap', { di: kawah, tengah: 1, bayang: 0 }), u: 9, l: 1 })), lava = LAVA.map(l => pitaLava(l, A, kawah)), pijar = percikan(70, A, kawah), mancur = semburanLava(110, A, kawah), bara = A.sinar('#ff7a2c', 3.2, 0); kawah.add(bara); bara.position.set(0, .3, .05);
    let u = 9, tekan = 0, w = 0, wv = 0, lepas = 0, E = 99, sisa = 0, pancar = 0, tahap = 0; const R = Math.random, muntah = (kuat = 1) => { const s = asap.find(s => s.u >= s.l); if (s) Object.assign(s, { u: 0, l: 2.2 + R() * 1.6, x: (R() - .5) * .24, vx: (R() - .5) * .7 * kuat, vy: (.55 + R() * .5) * kuat, s: (.7 + R() * .6) * kuat, r: (R() - .5) * 2, f: R() < .5 ? -1 : 1 }); };
    return {
      ketuk() { u = 0; wv += 22; A.meong('manja', .42, .96); A.bunyi('gong', .25, .6); A.kata('Kami masih cari, kak', k); if (K) K.terang = 1.6; }, ulang() { E = 99; tekan = 0; for (const s of asap) s.u = 99; pijar.padam(); mancur.padam(); if (G) G.terang = 0; },
      gunung(p) { if (E < 9) return A.guncang(.25); tekan++; if (G) G.hv = 1.4 * tekan; if (M) M.hv = 1.6 * tekan; A.guncang(.22 * tekan); A.bunyi('letus', .16 * tekan, 1.25 - tekan * .1); for (let i = 0; i < tekan * 2; i++) muntah(.7); if (tekan == 1) A.petunjuk('Gunungnya bergetar'); if (tekan == 2) A.petunjuk('Sekali lagi, bisa meletus'); if (tekan >= 3) { E = 0; tekan = 0; tahap = 0; A.petunjuk(''); A.bunyi('letus', .8); A.guncang(1); A.kilat(.8); } },
      jalan(dt, t) {
        u += dt; E += dt; wv += (-w * 3 - wv * 1.4) * dt; w += wv * dt; roda.rotation.z = w + .3 * Math.sin(t * .7); k.isi.rotation.z = .03 * Math.sin(t * 1.1 + 1); if (K) K.terang = Math.max(0, (K.terang || 0) - dt * .7);
        if (E < 6.5) { lepas += dt * (E < 4.6 ? 15 : 7); while (lepas > 1) { lepas--; muntah(E < 4 ? 1.35 : 1); } sisa += dt * (E < .8 ? 44 : E < 1.8 ? 14 : E < 2.6 ? 36 : E < 3.5 ? 12 : E < 4.3 ? 30 : E < 5.8 ? 7 : 0); while (sisa > 1) { sisa--; pijar.lontar(E < .7 ? 1 : E > 1.8 && E < 2.5 ? .92 : E > 3.5 && E < 4.2 ? .84 : .62); } if (E > 1.9 && tahap < 1) { tahap = 1; A.bunyi('letus', .5, .85); A.guncang(.7); A.kilat(.5); } if (E > 3.6 && tahap < 2) { tahap = 2; A.bunyi('letus', .4, 1.1); A.guncang(.5); A.kilat(.35); } }
        const n = E < 9 ? ruas(E, 0, .5) * (1 - ruas(E, 6.5, 9)) : 0; if (G) G.terang = 1.6 * n; bara.material.opacity = .44 * n * (.85 + .15 * Math.sin(t * 17)) * A.a;
        lava.forEach(l => l.jalan(E, t)); pijar.jalan(dt); if (E < 6) { pancar += dt * (E < .9 ? 105 : E < 1.8 ? 42 : E < 2.7 ? 92 : E < 3.5 ? 38 : E < 4.4 ? 80 : 20); while (pancar > 1) { pancar--; mancur.lepas(E < .9 ? 1 : E < 1.8 ? .7 : E < 2.7 ? .94 : E < 3.5 ? .64 : E < 4.4 ? .86 : .5); } } mancur.jalan(dt);
        for (const s of asap) { s.u += dt; const q = s.u / s.l; s.m.visible = q < 1 && A.a > .5; if (!s.m.visible) continue; s.m.position.set(s.x + s.vx * s.u * (1 + s.u * .3), .02 + s.vy * s.u * (1.35 - q * .5), -.02 - .05 * q); s.m.scale.set(s.f * s.s * (.5 + 1.9 * q) * Math.min(1, (1 - q) * 3.5), s.s * (.5 + 1.9 * q) * Math.min(1, (1 - q) * 3.5), 1); s.m.rotation.z = s.r * q; }
      },
    };
  },
  10(A) { // di ujung telunjuk
    const T = A.cari(-.38, 0), ujung = A.tempel(T, 656, 214, .012), k = A.kucing([0, 0, 0], .9), a = A.spr('tiga'); k.isi.add(a); ujung.add(k); let u = 9;
    return { ketuk() { u = 0; k.hv = 4; A.meong('panggil'); A.kata('Tiga cakar dari aku', k); }, jalan(dt, t) { u += dt; k.isi.rotation.z = .03 * Math.sin(t * 1.7) + .16 * Math.sin(u * 11) * Math.exp(-u * 1.4); } };
  },
  11(A) { // menempati kursi yang kosong
    const T = A.cari(-.38, 0, 1050), duduk = A.tempel(T, 470, 792, .02), k = A.kucing([0, 0, 0], 1.18), a = A.spr('kursi'), b = A.spr('kursi2'); k.isi.add(a, b); duduk.add(k); let u = 9;
    return { ketuk() { u = 0; k.hv = 4; A.meong('tanya', .55); A.kata('Kosong, kan? Aku duduk dulu', k); }, jalan(dt, t) { u += dt; b.visible = u < 3 || Math.sin(t * .9) > .86; a.visible = !b.visible; } };
  },
  12(A) { // menaruh bunga di dekat lilin, lalu menunduk sebentar
    const k = A.kucing([.92, 0, .7], 1.12), a = A.spr('bunga'), b = A.spr('doa'), kb = A.spr('kembang', { di: A.g }), L = [[.42, .72, .86], [.6, .62, 1.02]].map(([x, z, s]) => { const l = A.spr('lilin', { di: A.g }); l.position.set(x, 0, z); l.s = s; return l; }), nyala = A.sinar('#ffbf6a', .9, .4), titik = Array.from({ length: 6 }, () => A.sinar('#ffe2a0', .09, 0)); let u = 99, taruh = 0; k.isi.add(a, b); nyala.position.set(.52, .17, .76);
    return {
      ketuk() { if (u < 4.6) return; u = 0; A.meong('manja', .3, .94); A.kata(taruh ? 'Semoga semua lekas pulih' : 'Aku taruh bunga di sini, ya', k); if (!taruh) taruh = 1; else u = .9; }, ulang() { u = 99; taruh = 0; },
      jalan(dt, t) {
        u += dt; const q = taruh == 0 ? 0 : taruh == 2 ? 1 : clamp((u - .25) / .75); if (taruh == 1 && q >= 1) taruh = 2; b.visible = taruh > 0 && u > .25 && (u < 4.6 || taruh == 2); a.visible = !b.visible; k.isi.rotation.z = b.visible ? .045 + .012 * Math.sin(t * 1.3) : .018 * Math.sin(t * 1.4);
        kb.visible = taruh > 0 && q > 0 && A.a > .02; kb.position.set(L1(.82, .72, halus(q)), A.alas + (1 - halus(q)) * .07 + .05 * 4 * q * (1 - q), L1(.74, .8, q)); kb.rotation.z = (1 - q) * .8; kb.scale.setScalar(Math.max(.001, .82 * A.a * Math.min(1, .45 + q)));
        const terang = ruas(u, .8, 1.8) * (1 - ruas(u, 4.4, 6)); L.forEach((l, i) => { l.position.y = A.alas; l.scale.set(l.s, l.s * A.a * (1 + .012 * Math.sin(t * 9 + i * 2)), 1); l.visible = A.a > .02; }); nyala.material.opacity = (.36 + .05 * Math.sin(t * 6.1) + .3 * terang) * A.a;
        titik.forEach((m, i) => { const v = (t * .22 + i / 6) % 1; m.position.set(.52 + Math.sin(i * 2.6 + t * .5) * .13, A.alas + .2 + v * .75, .78); m.material.opacity = Math.sin(v * Math.PI) * terang * .9 * A.a; });
      },
    };
  },
  13(A) { // tukang foto: membidik, lampu kilat menyala, lalu minta sekali lagi
    const k = A.kucing([-1.06, 0, .74], 1.06), a = A.spr('foto'), b = A.spr('bidik'), n = A.sinar('#ffffff', 1.5, 0); k.isi.add(a, b); let u = 9, i = 0, jepret = 1; n.position.set(-1.03, .24, .8); const K = ['Cekrek! Jangan merem, ya', 'Sekali lagi, kak', 'Yang ini buat kenang-kenangan', 'Aku juga mau difoto'];
    return { ketuk() { if (u < 1.5) return; u = 0; jepret = 0; A.meong('kicau', .4); }, ulang() { u = 9; jepret = 1; }, jalan(dt, t) { u += dt; b.visible = u < 1.25; a.visible = !b.visible; if (!jepret && u > .55) { jepret = 1; A.bunyi('tik', .8, .8); A.kilat(.35); A.kata(K[i++ % K.length], k); } const q = jepret && u < 1.4 ? Math.exp(-(u - .55) * 7) : 0; n.material.opacity = q * A.a; k.isi.rotation.z = .025 * Math.sin(t * 1.2); } };
  },
  14(A) { // rumah kardus: terkunci sampai semua Oyen ketemu
    const k = A.kucing([-1.0, 0, .72], .92), a = A.spr('pintu'), b = A.spr('intip'), n = A.sinar('#ffcf7a', 1.3, 0); k.isi.add(a, b); n.position.set(-1, .2, .7);
    return { ketuk() { k.hv = 4; if (A.lengkap()) { A.meong('kicau', .66); A.kata('Masuk, kak!', k); setTimeout(() => A.masuk(), 650); } else { A.bunyi('kayu', .5); A.meong('tanya', .42); A.kata(A.kurang(), k); } }, jalan(dt, t) { const l = A.lengkap(); b.visible = l; a.visible = !l; n.material.opacity = l ? (.5 + .1 * Math.sin(t * 2)) * A.a : 0; if (l) k.isi.rotation.z = .02 * Math.sin(t * 5) * Math.max(0, Math.sin(t * .8)); } };
  },
  15(A) { // di rumahnya sendiri
    const k = A.kucing([.06, 0, .36], 1.2), a = A.spr('oren'), b = A.spr('orend'), H = Array.from({ length: 7 }, () => A.spr('hati', { di: A.g, tengah: 1 })); let u = 99, i0 = 0, t0 = 0, dk = -9; k.isi.add(a, b); const K = ['Makasih sudah mampir', 'Elus lagi, dong', 'Ikannya enak, kak', 'Jangan lupa pulang juga, ya'];
    return { ketuk() { k.hv = 5; A.meong(['kicau', 'manja', 'gumam', 'tanya'][i0 % 4], .5); if (t0 - dk > 3.6) { dk = t0; A.bunyi('dengkur', .6); } u = 0; A.kata(K[i0++ % K.length], k); }, jalan(dt, t) { u += dt; t0 += dt; b.visible = Math.sin(t * .7) > .3 && u > 2; a.visible = !b.visible; k.isi.rotation.z = .02 * Math.sin(t * 1.3); H.forEach((h, i) => { const q = clamp((u - i * .09) / 1.9); h.visible = q > 0 && q < 1; h.position.set(.06 + Math.sin(i * 2.4) * .26 * (.4 + q), A.alas + .34 + q * .62, .4 + .01 * i); h.scale.setScalar(Math.max(.001, .9 * Math.sin(q * Math.PI))); h.rotation.z = .3 * Math.sin(t * 3 + i); }); } };
  },
};

export function hidupkanOren({ n, s, L, tex, lam, glowTex, nyala, reduce, alat }) {
  const g = new THREE.Group(), junk = [tex], mat = bahanTaman(lam, tex, nyala), terang = bahanTaman(lam, tex, .85), semua = [], potong = new Map(); junk.push(mat, terang); s.g.add(g);
  const bentuk = (id, px, py) => { const k = id + px + '_' + py; if (potong.has(k)) return potong.get(k); const r = L.o[id], B = OREN[n][id], w = B[0], h = B[1], G = new THREE.PlaneGeometry(1, 1), P = G.attributes.position, U = G.attributes.uv, M = G.attributes.normal, X = [(-14 - px) / 1000, (w + 14 - px) / 1000], Y = [(py - h) / 1000, (py + 14) / 1000], u = [(r.x + .5) / L.W, (r.x + r.w - .5) / L.W], v = [1 - (r.y + r.h - .5) / L.H, 1 - (r.y + .5) / L.H]; for (let i = 0; i < 4; i++) { const a = i & 1, b = i < 2 ? 1 : 0; P.setXYZ(i, X[a], Y[b], 0); U.setXY(i, u[a], v[b]); M.setXYZ(i, 0, .3, .954); } potong.set(k, G); junk.push(G); return G; };
  const spr = (id, { px, py, tengah, di, bayang = 1, nyala: ny } = {}) => { const [w, h] = OREN[n][id], m = new THREE.Mesh(bentuk(id, px ?? w / 2, py ?? (tengah ? h / 2 : h)), ny ? terang : mat); m.castShadow = !!bayang; m.receiveShadow = true; m.userData.oren = 1; if (di) di.add(m); return m; };
  const tempel = (y, px, py, z) => { const q = new THREE.Group(); if (y) { const k = (y.it.sk || 1) / 1000; q.position.set((px - y.it.w / 2) * k, (y.it.h - py) * k, z); y.piv.add(q); semua.push(q); } else g.add(q); return q; };
  const sinar = (q, r, o) => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color: q, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false }), G = new THREE.PlaneGeometry(r, r), e = new THREE.Mesh(G, m); junk.push(m, G); g.add(e); return e; };
  const kucing = ([x, y, z], sk) => { const k = new THREE.Group(); k.isi = new THREE.Group(); k.add(k.isi); k.position.set(x, y, z); k.scale.setScalar(sk); k.hop = k.hv = k.dy = 0; k.y0 = y; g.add(k); A.utama = k; return k; };
  const A = { g, a: 0, p: 0, alas: .01, sampah: (...x) => junk.push(...x), spr, tempel, sinar, kucing, utama: null, cari: (z, x, w) => s.items.find(y => y.it.z == z && y.it.x == x && (!w || y.it.w == w)), ...alat };
  const C = CERITA[n](A), k = A.utama, berdiri = k.parent == g && n != 1; let lama = 0;
  return {
    kucing: k, get p() { return A.p; }, gunung: C.gunung && (p => C.gunung(p)),
    ketuk() { if (A.p < .8) return false; C.ketuk(); if (!k.hv) k.hv = 3.6; return true; },
    tick(dt, t, p, alas) {
      A.p = p; A.alas = alas + .002; const u = clamp((p - .3) / .6); A.a = reduce ? +(p > .3) : u > 0 && u < 1 ? lewat(u) : u; const ada = p > .001; g.visible = ada; for (const q of semua) q.visible = ada; if (!ada) { if (lama) { lama = 0; C.ulang && C.ulang(); } return; } if (!lama) { lama = 1; C.ulang && C.ulang(); }
      k.hv += (-k.hop * 170 - k.hv * 6.5) * dt; k.hop += k.hv * dt; if (Math.abs(k.hv) + Math.abs(k.hop) < .002) k.hv = k.hop = 0; k.isi.scale.set(1, 1, 1); if (berdiri) k.position.y = k.y0 + A.alas; C.jalan(dt, reduce ? 2 : t);
      const nafas = reduce ? 1 : 1 + .012 * Math.sin(t * 2.6); k.isi.position.y = Math.max(-.02, k.hop * .22) + (k.dy || 0); k.isi.scale.y *= nafas * (1 + k.hop * .28) * Math.max(.001, A.a); k.isi.scale.x *= (1 - k.hop * .14) * Math.max(.001, Math.min(1, A.a * 1.5)); k.visible = A.a > .01;
    },
    kena: ray => { if (A.p < .85) return null; for (const h of ray.intersectObject(k, true)) if (h.object.visible && h.object.parent.visible && h.uv) return h.point; return null; },
    buang() { for (const j of junk) j.dispose(); for (const q of semua) q.removeFromParent(); },
  };
}

/* ---- yang sudah ditemukan, disimpan di peramban ini saja ---- */
export const CATATAN = (() => { let S = new Set(), ada = true; try { S = new Set(JSON.parse(localStorage.getItem('rewind-oren') || '[]').filter(n => n > 0 && n < 13)); } catch {} return { get n() { return S.size; }, get lengkap() { return S.size >= 12; }, punya: n => S.has(n), catat(n) { if (n < 1 || n > 12 || S.has(n)) return false; S.add(n); try { localStorage.setItem('rewind-oren', JSON.stringify([...S])); } catch {} return true; } }; })();
