/* Album kenangan: memuat album yang kuncinya dipegang pengunjung, isi panelnya, dan foto layar penuh.
   Tanpa kunci, halaman ini tidak tahu judul, jumlah, maupun isi albumnya. Panggung kertasnya ada di foto.js. */
const ALBUM = (() => {
  const $ = i => document.getElementById(i), el = (t, s, k) => { const e = document.createElement(t); if (s) e.textContent = s; if (k) e.className = k; return e; };
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const simpanan = new Map(); // jalur → isi asli yang baru dikunci di halaman ini; berkasnya sendiri baru ikut terbuka setelah halaman dimuat ulang
  let hak = [], daftar = [], aktif = 0, st = 'kunci', giliran = 0, kabar = () => {};

  const ambil = async (k, b) => {
    if (simpanan.has(b)) return simpanan.get(b);
    const r = await fetch(b); if (!r.ok) throw new Error('muat'); return KUNCI.bukaBerkas(k, b, await r.text());
  };
  const bacaIsi = async (k, b) => { const d = JSON.parse(KUNCI.dec(await ambil(k, b))); return { judul: String(d.judul || 'Album'), ket: String(d.ket || ''), foto: Array.isArray(d.foto) ? d.foto : [] }; };
  const kecil = f => 'data:image/jpeg;base64,' + f.t;

  async function atur(h) { // h = [{ b: berkas album, k: kuncinya }] dari surat yang terbuka
    hak = h || []; daftar = []; aktif = 0; const g = ++giliran; st = hak.length ? 'muat' : 'kunci'; kabar(); if (!hak.length) return;
    const R = await Promise.allSettled(hak.map(async a => ({ ...a, ...await bacaIsi(a.k, a.b) }))); if (g != giliran) return;
    const jadi = R.filter(r => r.status == 'fulfilled').map(r => r.value); daftar = jadi.filter(a => a.foto.length); st = daftar.length ? 'ada' : jadi.length ? 'kosong' : 'gagal'; kabar();
  }
  const pratinjau = a => { giliran++; daftar = [a]; aktif = 0; st = a.foto.length ? 'ada' : 'kosong'; kabar(); }; // admin melihat albumnya sebelum disimpan
  const pilih = i => { if (i == aktif || !daftar[i]) return; aktif = i; kabar(); };

  /* foto ukuran penuh dibuka satu per satu waktu dilihat, dan yang lama dilepas dari memori */
  const url = new Map();
  function penuh(a, f) {
    if (url.has(f.b)) { const p = url.get(f.b); url.delete(f.b); url.set(f.b, p); return p; }
    const p = ambil(a.k, f.b).then(u => URL.createObjectURL(new Blob([u], { type: 'image/jpeg' }))); url.set(f.b, p); p.catch(() => url.delete(f.b));
    if (url.size > 24) { const [b, q] = url.entries().next().value; url.delete(b); q.then(u => URL.revokeObjectURL(u), () => 0); } return p;
  }

  /* ---- isi panel ---- */
  function panel(b) { // halamannya cuma muncul kalau ada album yang bisa dibuka, jadi di sini tidak ada tampilan terkunci
    const a = daftar[aktif]; if (st == 'kunci') return;
    if (st == 'kosong') return b.append(el('p', 'Albumnya sudah ada, fotonya menyusul.', 'say'));
    if (st == 'muat') { const p = el('p', 'Membuka album…', 'say'), k = el('div', '', 'kisi'); p.setAttribute('role', 'status'); for (let i = 0; i < 6; i++) k.append(el('span', '', 'tunggu')); return b.append(p, k); }
    if (st == 'gagal') { const t = el('button', 'Coba lagi', 'btn out'), w = el('div', '', 'aksi'); t.type = 'button'; t.onclick = () => atur(hak); w.append(t); return b.append(el('p', 'Albumnya gagal dimuat. Cek koneksimu, lalu coba lagi.', 'say'), w); }
    if (daftar.length > 1) { const w = el('div', '', 'pilih-album'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', 'Pilih album'); daftar.forEach((x, i) => { const t = el('button', x.judul, 'pil'); t.type = 'button'; t.setAttribute('aria-pressed', i == aktif); t.onclick = () => pilih(i); w.append(t); }); b.append(w); }
    if (a.ket) b.append(el('p', a.ket, 'say'));
    const k = el('div', '', 'kisi'); a.foto.forEach((f, i) => { const t = el('button'), m = el('img'); t.type = 'button'; t.setAttribute('aria-label', f.k ? `Buka foto: ${f.k}` : `Buka foto ${i + 1} dari ${a.foto.length}`); m.src = kecil(f); m.alt = ''; m.loading = 'lazy'; m.decoding = 'async'; t.append(m); t.onclick = () => lihat(i); k.append(t); }); b.append(k);
  }

  /* ---- foto layar penuh: digeser, tombol, atau panah ---- */
  const D = $('foto'), rel = $('frel'); let A = null, kini = 0, asal = null, intai = null;
  function lihat(i) {
    A = daftar[aktif]; if (!A || !A.foto[i]) return; asal = document.activeElement; rel.textContent = ''; kini = -1;
    A.foto.forEach((f, n) => { const g = el('figure'), m = el('img'), c = f.k ? el('figcaption', f.k) : null, w = el('div', '', 'cetak'); m.alt = f.k || `Foto ${n + 1} dari ${A.foto.length}`; m.width = f.l || 4; m.height = f.h || 3; m.style.setProperty('--r', (f.l || 4) / (f.h || 3)); m.decoding = 'async'; w.append(m); if (c) w.append(c); g.append(w); g.dataset.i = n; rel.append(g); });
    if (!D.open) D.showModal(); intai && intai.disconnect(); intai = new IntersectionObserver(E => { for (const e of E) if (e.isIntersecting) ke(+e.target.dataset.i); }, { root: rel, threshold: .6 });
    rel.children[i].scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' }); ke(i); for (const g of rel.children) intai.observe(g); $('ftutup').focus({ preventScroll: true });
  }
  function ke(i) {
    if (i == kini) return; kini = i; const n = A.foto.length; $('fno').textContent = `${i + 1} dari ${n}`; $('fsblm').disabled = !i; $('fssdh').disabled = i == n - 1;
    for (const j of [i, i + 1, i - 1]) isiFoto(j);
  }
  async function isiFoto(j) {
    const g = rel.children[j], f = A && A.foto[j]; if (!g || !f || g.dataset.ada) return; g.dataset.ada = 1; const m = g.querySelector('img'), a = A; m.src = kecil(f); m.classList.add('buram');
    try { const u = await penuh(a, f), p = new Image(); p.src = u; await p.decode(); if (!g.isConnected) return; m.src = u; m.classList.remove('buram'); }
    catch { if (!g.isConnected) return; delete g.dataset.ada; m.classList.remove('buram'); if (!g.querySelector('.galat')) g.append(el('p', 'Ukuran penuhnya gagal dimuat. Geser balik untuk mencoba lagi.', 'galat')); }
  }
  const langkah = d => { const g = rel.children[kini + d]; if (g) g.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', inline: 'center', block: 'nearest' }); };
  $('fsblm').onclick = () => langkah(-1); $('fssdh').onclick = () => langkah(1); $('ftutup').onclick = () => D.close();
  D.addEventListener('keydown', e => { if (e.key == 'ArrowRight' || e.key == 'ArrowLeft') { e.preventDefault(); langkah(e.key == 'ArrowRight' ? 1 : -1); } });
  D.addEventListener('click', e => { if (e.target == D || e.target == rel || e.target.tagName == 'FIGURE') D.close(); });
  D.addEventListener('close', () => { intai && intai.disconnect(); rel.textContent = ''; A = null; if (asal && asal.isConnected) asal.focus({ preventScroll: true }); });

  return {
    atur, pratinjau, pilih, panel, lihat, ambil, bacaIsi, simpanan, kecil,
    get st() { return st; }, get kini() { return daftar[aktif] || null; }, get daftar() { return daftar; }, set saatBerubah(f) { kabar = f; },
  };
})();
