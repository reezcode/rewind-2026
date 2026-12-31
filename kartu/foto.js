/* Foto album di halaman Kenangan: cetakan kertas yang dijepit di tali dan disandarkan di papan lukis.
   Panggungnya sendiri (tiang, tali, papan) dilukis di scenes.js. Di sini fotonya: ditempel, bergoyang, dan berputar saat berganti. */
import * as THREE from 'three';
const halus = u => u * u * (3 - 2 * u), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/* tempat foto: potongan panggungnya (z, x), titik gantung dalam piksel gambarnya, dan kotak terbesarnya. Urutannya urutan pengisian. */
const gantung = (z, W, ys, l) => x => [W / 2 + x * 1000, ys + l * Math.sin((x * 1000 + W / 2 - 90) / (W - 180) * Math.PI) + 4];
export const TALI = { atas: { z: -.95, W: 2560, H: 2300, y: 130, l: 110 }, bawah: { z: -.5, W: 2360, H: 1440, y: 96, l: 84 } };
const A = TALI.atas, B = TALI.bawah, pa = gantung(A.z, A.W, A.y, A.l), pb = gantung(B.z, B.W, B.y, B.l);
export const TEMPAT = [
  ...[0, -.72, .72].map((x, i) => ({ z: B.z, x: 0, p: pb(x), k: [.68, .66], r: [.02, -.035, .03][i] })),
  ...[-.66, .66].map((x, i) => ({ z: .16, x, p: [380, 392], k: [.6, .5], r: 0, sandar: 1, m: i ? 1 : -1 })),
  ...[-.32, .32, -.94, .94].map((x, i) => ({ z: A.z, x: 0, p: pa(x), k: [.58, .6], r: [.03, -.025, -.04, .035][i] })),
];

const RES = 420, kanvas = (w, h) => { const e = document.createElement('canvas'); e.width = Math.round(w); e.height = Math.round(h); return e; };
const jadiTekstur = e => { const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 6; return t; };
function kertas(x, w, h, kayu) { // dasar cetakan: kertas krem, atau bingkai kayu untuk yang berdiri
  const g = x.createLinearGradient(0, 0, w * .5, h); g.addColorStop(0, kayu ? '#c98f58' : '#fffdf6'); g.addColorStop(1, kayu ? '#8f5a34' : '#efe4cd'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = kayu ? '#ffffff40' : '#ffffffcc'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3);
}
function cetak(m, f, kotak, kayu) { // satu foto: bingkainya mengikuti bentuk fotonya, tidak ada yang terpotong
  const tepi = .05, bawah = f.k && !kayu ? .11 : tepi, r = (f.l || 4) / (f.h || 3); let w = kotak[0], fw = w - tepi * 2, fh = fw / r, h = fh + tepi + bawah; if (h > kotak[1]) { h = kotak[1]; fh = h - tepi - bawah; fw = fh * r; w = fw + tepi * 2; }
  const s = RES / Math.max(w, h), e = kanvas(w * s, h * s), x = e.getContext('2d'); kertas(x, e.width, e.height, kayu); x.imageSmoothingQuality = 'high'; x.drawImage(m, tepi * s, tepi * s, fw * s, fh * s); x.strokeStyle = '#2a182033'; x.lineWidth = 1.5; x.strokeRect(tepi * s, tepi * s, fw * s, fh * s);
  if (f.k && !kayu) { let u = 34, t = f.k; x.fillStyle = '#5a3f4a'; x.textAlign = 'center'; x.textBaseline = 'middle'; const H = () => x.font = `700 ${u}px "Plus Jakarta Sans", sans-serif`; H(); while (x.measureText(t).width > fw * s && u > 24) { u -= 2; H(); } while (x.measureText(t).width > fw * s && t.length > 4) t = t.slice(0, -2).trimEnd() + '…'; x.fillText(t, e.width / 2, (h - bawah / 2 - .006) * s); }
  return { t: jadiTekstur(e), w, h };
}
function balik(kotak, kayu, n) { // punggung foto: yang terlihat selama albumnya terkunci
  const w = kotak[0] * (n % 3 == 1 ? .8 : .94), h = kotak[1] * (n % 3 == 1 ? .96 : .8), s = RES / Math.max(w, h), e = kanvas(w * s, h * s), x = e.getContext('2d'), W = e.width, H = e.height; kertas(x, W, H, kayu); const q = ['#e9b98a', '#a9c4c9', '#e3a79c', '#c9b8dc'][n % 4], t = kayu ? 24 : 16; x.fillStyle = q; x.fillRect(t, t, W - t * 2, H - t * 2);
  x.save(); x.beginPath(); x.rect(t, t, W - t * 2, H - t * 2); x.clip(); x.strokeStyle = '#ffffff3a'; x.lineWidth = 13; for (let i = -H; i < W + H; i += 44) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + H, H); x.stroke(); } x.restore();
  x.translate(W / 2, H / 2 + 8); x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(0, -8, 74, 0, 7); x.fill(); x.strokeStyle = '#6a4a54'; x.lineWidth = 13; x.beginPath(); x.arc(0, -22, 23, Math.PI, 0); x.lineTo(23, -4); x.moveTo(-23, -22); x.lineTo(-23, -4); x.stroke(); x.fillStyle = '#6a4a54'; x.beginPath(); x.roundRect(-37, -8, 74, 54, 11); x.fill(); x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(0, 14, 8.5, 0, 7); x.fill(); x.fillRect(-3.5, 16, 7, 17);
  return { t: jadiTekstur(e), w, h };
}

export function pasangFoto({ s, lam, reduce, kecil, alat }) {
  const junk = [], geo = new THREE.PlaneGeometry(1, 1), gJepit = new THREE.BoxGeometry(.026, .075, .022), mJepit = lam({ color: '#d9a25a' }), tepi = lam({ color: '#d8c6a6', side: THREE.DoubleSide }); junk.push(geo, gJepit, mJepit, tepi);
  const slot = TEMPAT.map((T, i) => {
    const y = s.items.find(y => y.it.z == T.z && Math.abs(y.it.x - T.x) < 1e-6 && y.it.tali); if (!y) return null;
    const q = new THREE.Group(), k = new THREE.Group(), m = lam({ side: THREE.DoubleSide, alphaTest: .5 }), a = new THREE.Mesh(geo, m), b = new THREE.Mesh(geo, tepi); q.position.set((T.p[0] - y.it.w / 2) / 1000, (y.it.h - T.p[1]) / 1000, (T.sandar ? .085 : .022) + i * .0006); a.castShadow = true; a.receiveShadow = true; b.position.z = -.005; k.add(a, b); q.add(k); if (!T.sandar) { const j = new THREE.Mesh(gJepit, mJepit); j.position.set(0, -.012, .012); j.castShadow = true; q.add(j); } y.piv.add(q); a.userData.foto = i; q.visible = false;
    return { i, T, q, k, a, b, m, kini: null, no: -1, nanti: null, u: 1, hv: 0, ayun: 0, muncul: 0, sorot: 0, punggung: null };
  }).filter(Boolean);
  let album = null, terkunci = true, jam = 0, giliran = 0, sesudah = 0, versi = 0;
  const pakai = (o, h) => { const lama = o.kini; o.kini = h; o.m.map = h.t; o.m.needsUpdate = !lama; o.a.scale.set(h.w, h.h, 1); o.b.scale.set(h.w + .006, h.h + .006, 1); const c = o.T.sandar ? h.h / 2 : -h.h / 2; o.a.position.y = o.b.position.y = c; if (lama && lama != o.punggung) lama.t.dispose(); };
  const ganti = (o, h, no, tunda = 0) => { if (o.nanti && o.nanti.h != o.punggung) o.nanti.h.t.dispose(); o.nanti = { h, no }; o.u = -tunda; if (!o.kini || reduce) { pakai(o, h); o.no = no; o.nanti = null; o.u = 1; } };
  const gambar = f => new Promise((ya, tidak) => { const m = new Image(); m.onload = () => ya(m); m.onerror = tidak; m.src = kecil(f); });
  async function isi(a, kunci) { // a = album yang sedang dibuka, atau null
    const v = ++versi; album = a; terkunci = kunci; jam = 0; sesudah = 0;
    if (!a) { for (const o of slot) { o.tampil = true; o.punggung ||= balik(o.T.k, o.T.sandar, o.i); if (o.no != -1 || !o.kini) ganti(o, o.punggung, -1, o.i * .05); } return; }
    const N = Math.min(slot.length, a.foto.length); sesudah = N; slot.forEach((o, i) => { if (i >= N) o.tampil = false; });
    for (let i = 0; i < N; i++) try { const m = await gambar(a.foto[i]); if (v != versi) return; slot[i].tampil = true; ganti(slot[i], cetak(m, a.foto[i], slot[i].T.k, slot[i].T.sandar), i, i * .06); } catch {}
  }
  async function putarSatu() { // kalau fotonya lebih banyak dari tempatnya, satu per satu berganti sambil dilihat
    const v = versi, o = slot[[0, 5, 3, 2, 7, 1, 6, 4, 8][giliran++ % 9] % slot.length], n = sesudah++ % album.foto.length; if (slot.some(x => x.no == n || (x.nanti && x.nanti.no == n))) return; try { const m = await gambar(album.foto[n]); if (v == versi) { ganti(o, cetak(m, album.foto[n], o.T.k, o.T.sandar), n); alat.bunyi('lipat', .16, 1.3); } } catch {}
  }
  return {
    isi, slot,
    tick(dt, t, tegak, diam) {
      if (album && album.foto.length > slot.length && diam && !reduce && (jam += dt) > 3.4) { jam = 0; putarSatu(); }
      for (const o of slot) {
        o.muncul = clamp(o.muncul + (o.tampil && o.kini ? 1 : -1) * dt / .4); o.q.visible = o.muncul > .01 && tegak > .02; if (!o.q.visible) continue;
        if (o.nanti) { const u0 = o.u; o.u += dt / .62; if (u0 < .5 && o.u >= .5) { pakai(o, o.nanti.h); o.no = o.nanti.no; } if (o.u >= 1) { o.u = 1; o.nanti = null; } } const u = clamp(o.u), put = u < .5 ? halus(u * 2) * Math.PI / 2 : (halus((u - .5) * 2) - 1) * Math.PI / 2; // separuh pertama foto lama menyamping, separuh kedua foto baru menghadap
        o.hv += (-o.ayun * 90 - o.hv * 4) * dt; o.ayun += o.hv * dt; o.dekat = (o.dekat || 0) + ((o.sorot ? 1 : 0) - (o.dekat || 0)) * Math.min(1, dt * 9); const angin = reduce || o.T.sandar ? 0 : .022 * Math.sin(t * 1.1 + o.i * 1.9) + .01 * Math.sin(t * 2.3 + o.i);
        o.k.rotation.set(o.T.sandar ? -.1 : .03 * Math.sin(t * .9 + o.i * 2.1) * (reduce ? 0 : 1), put, o.T.r + angin + o.ayun * .3); o.k.scale.setScalar(Math.max(.001, halus(o.muncul)) * (1 + .05 * o.dekat)); o.k.position.z = .03 * o.dekat;
      }
    },
    kena(ray) { let d = 1e9, r = null; for (const o of slot) { if (!o.q.visible || o.muncul < .5) continue; const h = ray.intersectObject(o.a, false)[0]; if (h && h.distance < d) { d = h.distance; r = { o, p: h.point }; } } return r; },
    colek(o) { o.hv = 3.2; }, get terkunci() { return terkunci; },
    buang() { versi++; for (const j of junk) j.dispose(); for (const o of slot) { o.m.dispose(); if (o.kini) o.kini.t.dispose(); if (o.nanti) o.nanti.h.t.dispose(); if (o.punggung) o.punggung.t.dispose(); o.q.removeFromParent(); } },
  };
}
