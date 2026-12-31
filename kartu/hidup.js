/* Menghidupkan taman: ratusan potongan kertas kecil dijadikan satu bidang, titik-titiknya digerakkan tiap bingkai.
   Semuanya muncul merambat keluar dari buku saat halaman terbuka (p dari 0 ke 1) dan rebah lagi dengan urutan terbalik. */
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), halus = v => v * v * (3 - 2 * v), backOut = v => 1 + 2.15 * (v - 1) ** 3 + 1.15 * (v - 1) ** 2, sisa = v => v - Math.floor(v), SEBAR = .9;
export const bahanTaman = (lam, t, nyala) => { // potongan yang dibalik arahnya tetap terang: sisi belakang memakai arah cahaya yang sama
  const m = lam({ map: t, side: THREE.DoubleSide, alphaTest: .5, alphaToCoverage: true }); if (nyala) { m.emissive.set('#fff'); m.emissiveMap = t; m.emissiveIntensity = nyala; }
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; m.customProgramCacheKey = () => 'taman'; return m;
};
const lintasan = P => { // titik di sepanjang jalur dengan kecepatan rata; belokannya dihaluskan
  const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = d[d.length - 1], cr = (a, b, c, e, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t);
  return { L, di(u, o) { const s = u * L; let i = 1; while (i < P.length - 1 && d[i] < s) i++; const t = (s - d[i - 1]) / (d[i] - d[i - 1]), g = k => P[clamp(k, 0, P.length - 1)]; o.x = cr(g(i - 2)[0], g(i - 1)[0], g(i)[0], g(i + 1)[0], t); o.z = cr(g(i - 2)[1], g(i - 1)[1], g(i)[1], g(i + 1)[1], t); o.arah = P[i][0] < P[i - 1][0] ? -1 : 1; } };
};
export function hidupkan({ isi, atlas, peta, tex, texLantai, LANTAI, lam, glowTex, nyala, reduce, tembus }) {
  const g = new THREE.Group(), junk = [], T = isi.t.filter(q => atlas.o[q.n]).map((q, i) => ({ ...q, i, ph: (i * 2.399) % 6.283, hop: 0, hv: 0, L: q.jl && lintasan(q.jl) })), quad = q => q.j == 'burung' ? q.sendi ? 4 : 3 : q.j == 'kupu' ? 2 : 1;
  let N = 0; for (const q of T) { q.q = N; N += quad(q); const x = q.jl ? 2.5 : q.x, z = q.jl ? 0 : q.z; q.o = clamp((Math.hypot(x, z * 1.2) - 1.6) / 4.2 + (q.i * .618 % 1) * .16); }
  const P = new Float32Array(N * 12), U = new Float32Array(N * 8), M = new Float32Array(N * 12), I = new Uint32Array(N * 6), punya = new Array(N); const uv = (k, id, f0 = 0, f1 = 1) => { const r = atlas.o[id], a = (r.x + .5 + (r.w - 1) * f0) / atlas.W, b = (r.x + .5 + (r.w - 1) * f1) / atlas.W, c = 1 - (r.y + .5) / atlas.H, d = 1 - (r.y + r.h - .5) / atlas.H; U.set([a, c, b, c, a, d, b, d], k * 8); };
  for (const q of T) for (let k = 0; k < quad(q); k++) { punya[q.q + k] = q; q.sendi && (k == 0 || k == 3) ? uv(q.q + k, q.n, k ? 0 : q.sendi, k ? q.sendi : 1) : uv(q.q + k, q.j == 'burung' && k ? q.sayap : q.n); } for (let k = 0; k < N; k++) { I.set([0, 2, 1, 2, 3, 1].map(v => v + k * 4), k * 6); for (let v = 0; v < 4; v++) M.set([0, .3, .954], (k * 4 + v) * 3); }
  const geo = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3); pa.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', pa); geo.setAttribute('normal', new THREE.BufferAttribute(M, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setIndex(new THREE.BufferAttribute(I, 1));
  const mat = bahanTaman(lam, tex, nyala), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); junk.push(geo, mat, tex);
  // lukisan lantai
  let alas = null; if (texLantai) { const q = new THREE.PlaneGeometry(LANTAI[1] - LANTAI[0], LANTAI[3] - LANTAI[2]).rotateX(-Math.PI / 2).translate((LANTAI[0] + LANTAI[1]) / 2, 0, (LANTAI[2] + LANTAI[3]) / 2), m = lam({ map: texLantai, transparent: true, depthWrite: false }); alas = new THREE.Mesh(q, m); alas.position.y = -.002; alas.receiveShadow = true; alas.renderOrder = -5; g.add(alas); junk.push(q, m, texLantai); }
  // titik cahaya: lampu, api, kunang-kunang
  const C = isi.c || [], CP = new Float32Array(C.length * 12), CC = new Float32Array(C.length * 12); let sinar = null, ca, cc; if (C.length) { const q = new THREE.BufferGeometry(), u = new Float32Array(C.length * 8), id = []; C.forEach((_, i) => { u.set([0, 1, 1, 1, 0, 0, 1, 0], i * 8); id.push(...[0, 2, 1, 2, 3, 1].map(v => v + i * 4)); }); q.setAttribute('position', ca = new THREE.BufferAttribute(CP, 3)); q.setAttribute('color', cc = new THREE.BufferAttribute(CC, 3)); q.setAttribute('uv', new THREE.BufferAttribute(u, 2)); q.setIndex(id); const m = new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); sinar = new THREE.Mesh(q, m); sinar.frustumCulled = false; g.add(sinar); junk.push(q, m); C.forEach((k, i) => { k.w3 = new THREE.Color(k.q); k.ph = i * 1.7; }); }

  const titik = (k, v, x, y, z) => { const i = (k * 4 + v) * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; };
  const kosong = k => { for (let v = 0; v < 4; v++) titik(k, v, 0, -9, 0); };
  const tegak = (k, r, x, y, z, s, f, rot, rebah, sx = 1, sy = 1, poros = 0) => { // satu potongan berdiri; poros 0 = berputar di pangkalnya, .5 = di tengahnya
    const w = r.lw * s * sx * f / 2, h = r.lh * s * sy, c = Math.cos(rot), d = Math.sin(rot), cl = Math.cos(rebah), sl = Math.sin(rebah), b = -h * poros, t = h + b; for (let v = 0; v < 4; v++) { const lx = v & 1 ? w : -w, ly = v < 2 ? t : b, u = lx * d + ly * c; titik(k, v, x + lx * c - ly * d, y + u * cl, z - u * sl); }
  };
  const o = { x: 0, z: 0, arah: 1 }, R = id => atlas.o[id]; let p = 0, hidup = false;
  const atur = (q, a, t) => {
    const r = R(q.n), k = q.q, s = q.s, f = r.teks ? 1 : q.f || 1, ph = q.ph, A = q.a || 0, w = q.w || 1, reb = (1 - a) * 1.5, sy = clamp(a * 5), hp = q.hop * .22, y0 = (q.y || 0) + hp; if (a < .004) { for (let i = 0; i < quad(q); i++) kosong(k + i); return; }
    switch (q.j) {
      case undefined: tegak(k, r, q.x, y0, q.z, s, f, A * Math.sin(t * w + ph) + q.hop * .2, reb, 1, sy); break;
      case 'apung': tegak(k, r, q.x, y0 + (q.b || 0) * Math.sin(t * w * 1.3 + ph), q.z, s, f, A * Math.sin(t * w + ph), reb, 1, sy); break;
      case 'alun': tegak(k, r, q.x + .1 * Math.sin(t * w + ph), y0 - .02 + .02 * Math.sin(t * w * 1.6 + ph), q.z, s, f, .02 * Math.sin(t * w + ph), reb, 1, sy); break;
      case 'lompat': { const l = Math.max(0, Math.sin(t * w + ph)) * (A || 1); tegak(k, r, q.x, y0 + l * .05, q.z, s, f, .03 * Math.sin(t * w * .5 + ph), reb, 1, sy); break; }
      case 'patuk': { const l = Math.max(0, Math.sin(t * .9 + ph)) ** 6 * (A || 1); tegak(k, r, q.x, y0, q.z, s, f, -f * l * .42 * (.7 + .3 * Math.sin(t * 9)), reb, 1, sy); break; }
      case 'gelinding': { const d = q.r * Math.sin(t * .5 + ph); tegak(k, r, q.x + d, y0 + r.lh * s * .5, q.z, s, 1, -d / (r.lh * s * .5), reb, 1, sy, .5); break; }
      case 'api': tegak(k, r, q.x, y0, q.z, s, f, .04 * Math.sin(t * 5 + ph), reb, 1, sy * (1 + .1 * Math.sin(t * 8.3 + ph) + .06 * Math.sin(t * 13 + ph * 2))); break;
      case 'layang': tegak(k, r, q.x + .2 * Math.sin(t * .55 + ph), q.y * (.4 + .6 * a) + .1 * Math.sin(t * .8 + ph) + hp, q.z, s * a, 1, .2 * Math.sin(t * .7 + ph + (q.u || 0)), 0, 1, 1, .6); break;
      case 'lintas': case 'jalan': case 'lompatmaju': {
        const u = sisa((q.u || 0) + t * q.v / q.L.L), e = halus(clamp(Math.min(u, 1 - u) * q.L.L / .8)) * a; q.L.di(u, o); let y = y0, rot = A * Math.sin(t * 1.2 + ph); if (q.j == 'jalan') { y += .02 * s * Math.abs(Math.sin(t * 5 + ph)); rot = .035 * Math.sin(t * 5 + ph); } else if (q.j == 'lompatmaju') { const l = Math.abs(Math.sin(t * 3.4 + ph)); y += .2 * s * l; rot = -.06 * Math.cos(t * 3.4 + ph) * o.arah; } else y += (q.b || 0) * Math.sin(t * 1.7 + ph);
        q.y ? tegak(k, r, o.x, y, o.z, s * e, o.arah, rot, 0) : tegak(k, r, o.x, y, o.z, s, o.arah, rot, (1 - e) * 1.5, 1, clamp(e * 5)); break; }
      case 'naik': { const u = sisa(q.u + t * q.v / Math.abs(q.y1 - q.y0)), G = q.goyang || 0; tegak(k, r, q.x + (.1 + .22 * G) * Math.sin(t * .7 + ph), q.y0 + (q.y1 - q.y0) * u + hp, q.z + .08 * Math.cos(t * .6 + ph), s * a * halus(clamp(Math.min(u, 1 - u) * 7)), f, (.07 + .6 * G) * Math.sin(t * (.8 + G * .7) + ph), .5 * G * Math.sin(t * 1.1 + ph), 1, 1, .5); break; }
      case 'asap': { const u = sisa(q.u + t * q.v); tegak(k, r, q.x + .08 * Math.sin(u * 5 + q.u * 9) + u * q.h * .22, y0 + u * q.h, q.z, s * (.4 + u * .8) * Math.sin(Math.PI * u) ** .6 * a, q.i % 2 ? 1 : -1, .2 * Math.sin(u * 3 + ph), 0, 1, 1, .5); break; }
      case 'camar': { const u = sisa((q.u || 0) + t * q.v / q.L.L); q.L.di(clamp(u), o); const e = halus(clamp(Math.min(u, 1 - u) * q.L.L / .8)), m = Math.sin(t * .37 + ph) > -.2 ? 1 : .15; tegak(k, r, o.x, q.y + .06 * Math.sin(t * .9 + ph) + hp, o.z + (q.dz || 0), s * e * a, o.arah, .05 * Math.sin(t + ph), 0, 1, .3 + .7 * m * Math.sin(t * w + ph) + (1 - m) * .5, .5); break; }
      case 'burung': { // badan dari samping, dua sayap berengsel di punggungnya
        const u = sisa((q.u || 0) + t * q.v / q.L.L); q.L.di(u, o); const e = s * a * halus(clamp(Math.min(u, 1 - u) * q.L.L / .8)), y = q.y + .09 * Math.sin(t * 1.3 + ph) + hp, F = o.arah, rot = .06 * Math.cos(t * 1.3 + ph) * F, sw = R(q.sayap), ww = sw.lw * e / 2, hw = sw.lh * e; if (!q.sendi) tegak(k, r, o.x, y, o.z, e, F, rot, 0, 1, 1, .5);
        const kepak = .3 + .85 * Math.sin(t * 6.2 + ph), cy = Math.sin(kepak) * hw, cz = Math.cos(kepak) * hw, bx = o.x + F * .02 * e, by = y + .012 * e; for (const [m, d] of [[1, 1], [2, -1]]) { const zz = o.z + d * .012 * e; titik(k + m, 0, bx - F * ww - F * .05 * e, by + cy, zz + d * cz); titik(k + m, 1, bx + F * ww - F * .05 * e, by + cy, zz + d * cz); titik(k + m, 2, bx - F * ww, by, zz); titik(k + m, 3, bx + F * ww, by, zz); }
        if (q.sendi) { // badan dan ekor berbagi sisi yang sama di sendinya; ujung ekornya terlambat mengikuti
          const W = r.lw * e, H = r.lh * e / 2, c0 = Math.cos(rot), s0 = Math.sin(rot), X = (lx, ly) => o.x + lx * c0 - ly * s0, Y = (lx, ly) => y + lx * s0 + ly * c0, xs = F * (q.sendi - q.pusat) * W, x1 = F * (1 - q.pusat) * W, x0 = -F * q.sendi * W, ay = F * (.06 + .17 * Math.sin(t * 2.3 + ph - .8)), ca = Math.cos(ay), sa = Math.sin(ay);
          for (let v = 0; v < 4; v++) { const ly = v < 2 ? H : -H, kn = v & 1; titik(k, v, X(kn ? x1 : xs, ly), Y(kn ? x1 : xs, ly), o.z); const lx = kn ? xs : xs + x0 * ca - ly * sa, my = kn ? ly : x0 * sa + ly * ca; titik(k + 3, v, X(lx, my), Y(lx, my), o.z); }
        } break; }
      case 'kupu': { // dua sayap berengsel di badan, melayang berputar di sekitar rumpunnya
        const v = q.v, X = q.x + q.r * Math.sin(v * t + ph) + .08 * Math.sin(v * 2.7 * t), Zz = q.z + q.r * .6 * Math.cos(v * .8 * t + ph), Y = q.y * a + .1 * Math.sin(v * 2.1 * t + ph * 2) + hp, dx = Math.cos(v * t + ph), dz = -.6 * Math.sin(v * .8 * t + ph), m = Math.hypot(dx, dz) || 1, hx = dx / m * .5, hz = dz / m * .5, hy = .866, sx = -dz / m, sz = dx / m, nx = -hy * sz, ny = hz * sx * -1 + hx * sz, nz = hy * sx, fl = .25 + 1.05 * Math.abs(Math.sin(t * w * .5 + ph)), cf = Math.cos(fl), sf = Math.sin(fl), W = r.lw * s * a * .8, H = r.lh * s * a * .4;
        for (const [i, d] of [[0, 1], [1, -1]]) { const ex = (sx * d * cf + nx * sf) * W, ey = ny * sf * W, ez = (sz * d * cf + nz * sf) * W; titik(k + i, 0, X + hx * H, Y + hy * H, Zz + hz * H); titik(k + i, 1, X + hx * H + ex, Y + hy * H + ey, Zz + hz * H + ez); titik(k + i, 2, X - hx * H, Y - hy * H, Zz - hz * H); titik(k + i, 3, X - hx * H + ex, Y - hy * H + ey, Zz - hz * H + ez); } break; }
    }
  };
  return {
    g, get p() { return p; }, get hidup() { return hidup; },
    tick(dt, t, tuju, tutup = 1, depan = 1) {
      p = reduce ? +(tuju > .5) : clamp(p + clamp(tuju - p, -dt / .6, dt / 2)); hidup = p > .001; g.visible = hidup; if (!hidup) return; const T0 = reduce ? 3 : t;
      for (const q of T) { if (q.hv || q.hop) { q.hv += (-q.hop * 170 - q.hv * 6) * dt; q.hop += q.hv * dt; if (Math.abs(q.hv) + Math.abs(q.hop) < .003) q.hv = q.hop = 0; } const u = clamp(p * (1 + SEBAR) - q.o * SEBAR) * (q.tutup ? tutup : 1) * (q.depan ? depan : 1); atur(q, reduce ? u : u > 0 && u < 1 ? backOut(u) : u, T0); } pa.needsUpdate = true;
      if (alas) alas.material.opacity = halus(clamp(p * 1.8));
      if (sinar) { C.forEach((k, i) => { let x = k.x, y = k.y, z = k.z, l = 1; if (k.w) { x += k.w * Math.sin(T0 * .5 * k.k + k.ph); y += k.w * .5 * Math.sin(T0 * .7 * k.k + k.ph * 2); z += k.w * .6 * Math.cos(T0 * .4 * k.k + k.ph); l = Math.max(0, Math.sin(T0 * 1.3 * k.k + k.ph)) ** 1.6; if (k.naik) { const u = sisa(k.ph + T0 * k.naik * .3); y = u * 2.2; l *= Math.sin(Math.PI * u); } } else l = k.k ? .72 + .2 * Math.sin(T0 * k.k * 2.1 + k.ph) + .1 * Math.sin(T0 * k.k * 3.7) : .82 + .04 * Math.sin(T0 * 1.4 + k.ph); l *= halus(clamp(p * 1.6 - .5)) * (k.w ? .95 : .5); const h = k.r / 2; for (let v = 0; v < 4; v++) { const j = (i * 4 + v) * 3; CP[j] = x + (v & 1 ? h : -h); CP[j + 1] = y + (v < 2 ? h : -h); CP[j + 2] = z; CC[j] = k.w3.r * l; CC[j + 1] = k.w3.g * l; CC[j + 2] = k.w3.b * l; } }); ca.needsUpdate = cc.needsUpdate = true; }
    },
    kena(ray) { if (p < .9) return null; for (const h of ray.intersectObject(mesh)) if (!peta || tembus(peta, h.uv)) return { t: punya[h.faceIndex >> 1], p: h.point }; return null; },
    buang() { for (const j of junk) j.dispose(); },
  };
}
