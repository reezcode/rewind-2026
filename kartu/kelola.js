/* Kelola kartu: hanya untuk pemilik. Orang dan suratnya, grup, dan album foto.
   Yang menjaga isinya kunci pemilik (lihat kunci.js); tombolnya sekadar disembunyikan dari pengunjung lain. */
const KELOLA = (() => {
  const $ = i => document.getElementById(i), pesanKosong = { v: 1, garam: '', putaran: KUNCI.PUTARAN, surat: [], brankas: null };
  const el = (t, s, k) => { const e = document.createElement(t); if (s) e.textContent = s; if (k) e.className = k; return e; };
  const ikon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, KIRI = 'M10.8284 12.0007L15.7782 16.9504L14.364 18.3646L8 12.0007L14.364 5.63672L15.7782 7.05093L10.8284 12.0007Z', KANAN = 'M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z', SILANG = 'M11.9997 10.5865L16.9495 5.63672L18.3637 7.05093L13.4139 12.0007L18.3637 16.9504L16.9495 18.3646L11.9997 13.4149L7.04996 18.3646L5.63574 16.9504L10.5855 12.0007L5.63574 7.05093L7.04996 5.63672L11.9997 10.5865Z';
  const KATA = 'kopi senja rinai angkot bakso layar petang rantau teduh gerimis pasar becak sawah lampu perahu kompas melati cendol kereta ombak pelita ranting serabi tenda ubi warung jambu kelana lentera mangga nanas pantai rebana sampan talas bukit cemara delima embun fajar gitar hujan ilalang jendela kabut langit mentari nada opor pelangi rindang sepeda terang ufuk wayang bintang cahaya dermaga elang garuda halaman irama jejak kunang lembah merpati nyiur padi rotan suling telaga undur wangi batik cakrawala dadar gula harum intan jernih kapas ladang musim nusa pinus rasi surya tugu utara'.split(' ');
  const acakKode = () => { const r = crypto.getRandomValues(new Uint32Array(5)), k = [0, 1, 2, 3].map(i => KATA[r[i] % KATA.length]); return k.join('-') + '-' + String(r[4] % 10000).padStart(4, '0'); };

  const rumah = window.RUMAH || null; // ada kalau kartunya dipasang di server sendiri (lihat folder rumah)
  let kait = {}, kerja = null, kunciP = '', belum = false, bagian = 'orang', sibuk = false, balasan = null, gagalMuat = false; // balasan: null = belum dimuat
  const BAGIAN = rumah ? ['orang', 'grup', 'album', 'balasan'] : ['orang', 'grup', 'album']; // balasan butuh server sendiri
  const isiAlbum = new Map(); // id album → { foto: [{ b, t, l, h, k, baru }], kotor }; dimuat saat albumnya dibuka
  const hapus = new Set();    // berkas lama yang ikut dibuang saat menyimpan
  const terbit = new Set();   // berkas yang memang sudah ada di kartunya
  const layar = v => { for (const x of ['kk', 'kd', 'kf', 'kg', 'ka']) $(x).hidden = x != v; $('kelola').scrollTop = 0; const k = { kd: 'kdasar', ka: 'adasar' }[v]; $(k || 'kelola').append($('kr')); };
  const kabar = (t, jenis = '') => { $('kr').textContent = t; $('kr').className = jenis; };
  const ubah = () => { belum = true; $('kbelum').hidden = false; };
  const yakin = (t, f) => { const asal = t.textContent; let siap = 0; t.onclick = () => { if (siap) return f(); siap = 1; t.textContent = 'Yakin hapus?'; t.classList.add('bahaya'); setTimeout(() => { siap = 0; t.textContent = asal; t.classList.remove('bahaya'); }, 6000); }; };
  const tombol = (s, f) => { const t = el('button', s); t.type = 'button'; if (f) t.onclick = f; return t; };
  const deret = (A, n = 4) => A.length > n ? `${A.slice(0, n).join(', ')}, dan ${A.length - n} lainnya` : A.length > 1 ? `${A.slice(0, -1).join(', ')} dan ${A[A.length - 1]}` : A[0] || '';
  const centang = (wadah, daftar, dipilih, f) => { wadah.textContent = ''; for (const x of daftar) { const l = el('label', '', 'pil'), i = el('input'); i.type = 'checkbox'; i.value = x.id; i.checked = dipilih.includes(x.id); i.onchange = () => f && f(); l.append(i, el('span', x.nama)); wadah.append(l); } };
  const tercentang = w => [...w.querySelectorAll('input:checked')].map(i => i.value);

  /* ---- masuk dengan kunci pemilik ---- */
  async function buka() {
    kabar(''); $('salinan').hidden = true; try { await SURAT.muat(); } catch { SURAT.berkas = null; } const lama = SURAT.berkas && SURAT.berkas.brankas; if (!$('kelola').open) $('kelola').showModal();
    if (kerja) return daftar(); layar('kk'); $('kt').textContent = lama || rumah ? 'Buka pengaturan kartu' : 'Buat kunci pemilik';
    $('kp').textContent = rumah ? 'Masukkan kunci pemilik yang kamu buat waktu memasang kartu ini di server.' : lama ? 'Masukkan kunci pemilik yang kamu buat waktu pertama kali.' : 'Kunci ini cuma buat kamu, untuk mengatur surat dan album lagi nanti. Simpan baik-baik. Kalau lupa, daftarnya tidak bisa dibuka lagi.';
    $('ko').textContent = lama || rumah ? 'Buka' : 'Buat kunci'; $('kuncip').value = ''; $('kuncip').focus();
  }
  $('kk').onsubmit = async e => {
    e.preventDefault(); const k = $('kuncip').value; if (k.length < 10) return kabar('Kuncinya minimal 10 karakter.', 'err'); if (rumah) { kabar('Dicek…'); $('ko').disabled = true; const g = await rumah.masuk(k); $('ko').disabled = false; if (g) return kabar(g, 'err'); } const b = SURAT.berkas, lama = b && b.brankas;
    if (rumah && !b) return kabar('Data kartunya gagal dimuat. Muat ulang halaman ini, lalu coba lagi.', 'err');
    if (lama) { kabar('Dibuka…'); const d = await KUNCI.brankas(b, k); if (!d) return kabar('Kuncinya belum cocok.', 'err'); kerja = HAK.lengkapi(d); } else kerja = HAK.lengkapi({});
    for (const a of kerja.album) for (const b of [a.berkas, ...(a.foto || [])]) if (b) terbit.add(b); kunciP = k; const pindah = rumah && !kerja.kotak; if (pindah) { kerja.kotak = await KUNCI.kotakBaru(); kerja.balas = { jenis: 'kartu', ke: '' }; } // kartu lama: balasannya dipindah dari WhatsApp ke sini
    kabar(''); daftar(); if (pindah && kerja.surat.length) { ubah(); kabar('Balasan surat sekarang bisa masuk ke sini. Tekan Simpan sekali supaya berlaku.'); } if (rumah) muatBalasan();
  };

  /* ---- daftar tiap bagian ---- */
  function daftar(v = bagian) {
    bagian = v; layar('kd'); $('kt').textContent = 'Kelola kartu'; for (const x of BAGIAN) { $('b-' + x).setAttribute('aria-selected', x == v); $('b-' + x).tabIndex = x == v ? 0 : -1; $('p-' + x).hidden = x != v; }
    $('kp').textContent = { balasan: gagalMuat ? 'Balasannya gagal dimuat. Cek koneksimu, lalu buka lagi bagian ini.' : !balasan ? 'Memuat balasan…' : (balasan.length ? `${balasan.length} balasan, yang terbaru di atas. Cuma bisa dibuka pakai kunci pemilik.` : 'Belum ada balasan.') + (kerja.balas.jenis == 'kartu' ? '' : ' Balasan baru sekarang tidak masuk ke sini. Ubah tujuannya di bagian Orang.'), orang: kerja.surat.length ? `${kerja.surat.length} orang. Tiap orang punya passcode sendiri, dan suratnya boleh kosong.` : 'Belum ada siapa-siapa. Tambah satu orang, nanti dia dapat passcode sendiri.', grup: 'Kumpulkan orang ke dalam grup, lalu tentukan grup mana yang boleh membuka album.', album: 'Foto dikunci di browser ini sebelum disimpan. Yang bisa membukanya cuma orang di grup yang kamu pilih. Buat yang lain, halaman Kenangan tidak muncul.' }[v];
    ({ orang: daftarOrang, grup: daftarGrup, album: daftarAlbum, balasan: daftarBalasan })[v](); $('kbelum').hidden = !belum;
  }
  for (const x of BAGIAN) $('b-' + x).onclick = () => { kabar(''); daftar(x); if (x == 'balasan') muatBalasan(); };
  $('ktab').addEventListener('keydown', e => { const A = BAGIAN, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = A[(A.indexOf(bagian) + d + A.length) % A.length]; $('b-' + n).click(); $('b-' + n).focus(); });
  const baris = (judul, sub, aksi) => { const li = el('li'), a = el('div', '', 'kiri'), b = el('div', '', 'aksi'); a.append(el('h3', judul), ...sub); b.append(...aksi); li.append(a, b); return li; };

  function daftarOrang() {
    $('jenis').value = kerja.balas.jenis; $('ke').value = kerja.balas.ke; labelKe(); const u = $('kl'); u.textContent = '';
    kerja.surat.forEach((s, i) => {
      const G = kerja.grup.filter(g => g.anggota.includes(s.id)).map(g => g.nama), kode = tombol(s.kode), h = tombol('Hapus'); kode.className = 'kode'; kode.title = 'Salin passcode'; kode.setAttribute('aria-label', `Salin passcode ${s.nama}: ${s.kode}`); SURAT.tombolSalin(kode, () => s.kode);
      yakin(h, () => { kerja.surat.splice(i, 1); HAK.bersihkan(kerja); ubah(); daftar(); kabar(`${s.nama} dihapus. Passcode-nya berhenti berlaku setelah kamu simpan.`); });
      u.append(baris(s.nama, [kode, el('p', [s.pesan ? '' : 'Tanpa surat', deret(G)].filter(Boolean).join(' · '), 'sub')], [...(s.pesan ? [tombol('Lihat', () => SURAT.tampil(false, { ...s, balas: rapikanKontak() || kerja.balas }))] : []), tombol('Ubah', () => suntingOrang(i)), h]));
    });
  }
  function daftarGrup() {
    const u = $('kgl'); u.textContent = ''; $('tgrup').disabled = !kerja.surat.length; $('kgk').hidden = !!kerja.surat.length;
    kerja.grup.forEach((g, i) => {
      const N = kerja.surat.filter(s => g.anggota.includes(s.id)).map(s => s.nama), A = kerja.album.filter(a => a.grup.includes(g.id)).map(a => a.judul), h = tombol('Hapus');
      yakin(h, () => { kerja.grup.splice(i, 1); HAK.bersihkan(kerja); ubah(); daftar(); kabar(`Grup ${g.nama} dihapus.`); });
      u.append(baris(g.nama, [el('p', N.length ? `${N.length} orang: ${deret(N)}` : 'Belum ada anggota', 'sub'), el('p', A.length ? `Bisa membuka ${deret(A)}` : 'Belum dapat album', 'sub')], [tombol('Ubah', () => suntingGrup(i)), h]));
    });
  }
  function daftarAlbum() {
    const u = $('kal'); u.textContent = '';
    kerja.album.forEach((a, i) => {
      const O = HAK.orang(kerja, a), h = tombol('Hapus'), n = jumlah(a), sub = el('p', O.length ? `Bisa dibuka ${O.length} orang: ${deret(O.map(o => o.nama))}` : 'Belum ada yang bisa membuka', 'sub' + (O.length ? '' : ' awas'));
      yakin(h, () => { for (const b of [a.berkas, ...(a.foto || [])]) if (b) hapus.add(b); kerja.album.splice(i, 1); isiAlbum.delete(a.id); ubah(); daftar(); kabar(`Album ${a.judul} dan fotonya dihapus setelah kamu simpan.`); });
      u.append(baris(a.judul, [el('p', `${n} foto`, 'sub'), sub], [tombol('Ubah', () => suntingAlbum(a)), ...(n ? [tombol('Lihat di kartu', () => lihatDiKartu(a))] : []), h]));
    });
  }
  /* balasan surat: dibuka di browser ini. Pengirimnya dikenali dari id rahasia di suratnya, bukan dari nama yang ia tulis */
  async function muatBalasan() {
    try { const R = await rumah.balasan(); balasan = (await Promise.all(R.map(async e => { let d = null; try { d = await KUNCI.bukaSegel(kerja.kotak, e); } catch {} return { id: e.id, w: e.w, d }; }))).sort((a, b) => a.w < b.w ? 1 : -1); gagalMuat = false; } catch { gagalMuat = true; }
    $('b-balasan').textContent = balasan && balasan.length ? `Balasan (${balasan.length})` : 'Balasan'; if (bagian == 'balasan' && !$('kd').hidden) daftar();
  }
  function daftarBalasan() {
    const u = $('kbl'); u.textContent = '';
    for (const x of balasan || []) {
      const o = x.d && kerja.surat.find(s => s.id == x.d.dari), nama = o ? o.nama : x.d ? `${x.d.nama || 'Tanpa nama'} (sudah tidak ada di daftar)` : 'Tidak bisa dibuka', h = tombol('Hapus');
      yakin(h, async () => { h.disabled = true; if (!await rumah.hapusBalasan(x.id)) { h.disabled = false; return kabar('Belum terhapus. Coba sebentar lagi.', 'err'); } balasan = balasan.filter(y => y != x); await muatBalasan(); kabar(`Balasan dari ${nama} dihapus.`); });
      u.append(baris(nama, [el('p', new Date(x.w).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }), 'sub'), el('p', x.d ? String(x.d.teks) : 'Dikunci dengan kunci yang lain.', 'isi-balasan')], [h]));
    }
  }
  const jumlah = a => { const d = isiAlbum.get(a.id); return d ? d.foto.length : (a.foto || []).length; };

  const labelKe = () => { const j = $('jenis').value, kotak = j == 'kartu'; $('ke').parentElement.hidden = kotak; $('kef').textContent = kotak ? 'Balasannya masuk ke bagian Balasan di sini, dan cuma bisa dibuka pakai kunci pemilik.' : 'Cuma terlihat oleh orang yang passcode-nya cocok. Kosongkan kalau tidak mau dibalas lewat kartu.'; if (kotak) return; $('kel').textContent = { wa: 'Nomor WhatsApp', tg: 'Username Telegram', email: 'Alamat email' }[j]; $('ke').placeholder = { wa: '08123456789', tg: 'username', email: 'nama@email.com' }[j]; $('ke').inputMode = { wa: 'tel', tg: 'text', email: 'email' }[j]; };
  const rapikanKontak = () => { const j = $('jenis').value; if (j == 'kartu') return { jenis: j, ke: '' }; let v = $('ke').value.trim(); if (!v) return { jenis: j, ke: '' }; if (j == 'wa') { v = v.replace(/\D/g, '').replace(/^0/, '62'); return /^\d{9,15}$/.test(v) ? { jenis: j, ke: v } : null; } if (j == 'tg') { v = v.replace(/^.*t\.me\//, '').replace(/^@/, ''); return /^\w{4,32}$/.test(v) ? { jenis: j, ke: v } : null; } return /^\S+@\S+\.\S+$/.test(v) ? { jenis: j, ke: v } : null; };
  $('jenis').onchange = () => { $('ke').value = ''; labelKe(); ubah(); }; $('ke').oninput = ubah;

  /* ---- orang ---- */
  let suntingan = null;
  function suntingOrang(i) {
    suntingan = i; const s = kerja.surat[i] || { nama: '', pesan: '', kode: acakKode() }; layar('kf'); kabar(''); $('kt').textContent = i == null ? 'Orang baru' : `Ubah ${s.nama}`; $('kp').textContent = ''; $('fn').value = s.nama; $('fp').value = s.pesan; $('fk').value = s.kode;
    $('fgw').hidden = !kerja.grup.length; centang($('fg'), kerja.grup, kerja.grup.filter(g => s.id && g.anggota.includes(s.id)).map(g => g.id)); $('fn').focus();
  }
  $('tambah').onclick = () => suntingOrang(null); $('acakk').onclick = () => $('fk').value = acakKode(); $('batal').onclick = () => { kabar(''); daftar('orang'); };
  $('kf').onsubmit = e => {
    e.preventDefault(); const lama = kerja.surat[suntingan], s = { id: lama ? lama.id : KUNCI.id(6), nama: $('fn').value.trim(), pesan: $('fp').value.trim(), kode: KUNCI.rapi($('fk').value) };
    if (!s.nama) { kabar('Namanya belum diisi.', 'err'); return $('fn').focus(); } if (s.kode.length < 10) return kabar('Passcode-nya minimal 10 karakter, supaya tidak gampang ditebak.', 'err'); if (kerja.surat.some((x, i) => i !== suntingan && x.kode == s.kode)) return kabar('Passcode itu sudah dipakai orang lain.', 'err');
    suntingan == null ? kerja.surat.push(s) : kerja.surat[suntingan] = s; const G = tercentang($('fg')); for (const g of kerja.grup) { g.anggota = g.anggota.filter(x => x != s.id); if (G.includes(g.id)) g.anggota.push(s.id); }
    ubah(); daftar('orang'); kabar(`${s.nama} masuk ke daftar.`);
  };

  /* ---- grup ---- */
  let grupKe = null, kembaliKe = null;
  function suntingGrup(i, dari) {
    grupKe = i; kembaliKe = dari || null; const g = kerja.grup[i] || { nama: '', anggota: [] }; layar('kg'); kabar(''); $('kt').textContent = i == null ? 'Grup baru' : `Ubah grup ${g.nama}`; $('kp').textContent = ''; $('gn').value = g.nama; centang($('go'), kerja.surat, g.anggota, hitungGrup); hitungGrup(); $('gn').focus();
  }
  const hitungGrup = () => { const n = tercentang($('go')).length; $('gc').textContent = `${n} dari ${kerja.surat.length} orang dipilih`; $('gsemua').textContent = n == kerja.surat.length ? 'Kosongkan' : 'Pilih semua'; };
  $('gsemua').onclick = () => { const I = [...$('go').querySelectorAll('input')], v = I.some(i => !i.checked); I.forEach(i => i.checked = v); hitungGrup(); };
  const selesaiGrup = () => kembaliKe ? suntingAlbum(kembaliKe) : daftar('grup');
  $('tgrup').onclick = () => suntingGrup(null); $('gbatal').onclick = () => { kabar(''); selesaiGrup(); };
  $('kg').onsubmit = e => {
    e.preventDefault(); const lama = kerja.grup[grupKe], g = { id: lama ? lama.id : KUNCI.id(6), nama: $('gn').value.trim(), anggota: tercentang($('go')) };
    if (!g.nama) { kabar('Nama grupnya belum diisi.', 'err'); return $('gn').focus(); } if (kerja.grup.some((x, i) => i !== grupKe && x.nama.toLowerCase() == g.nama.toLowerCase())) return kabar('Sudah ada grup dengan nama itu.', 'err');
    grupKe == null ? kerja.grup.push(g) : kerja.grup[grupKe] = g; if (kembaliKe && grupKe == null) kembaliKe.grup.push(g.id); ubah(); selesaiGrup(); kabar(`Grup ${g.nama} tersimpan di daftar.`);
  };

  /* ---- album ---- */
  let album = null;
  const muatIsi = async a => { let d = isiAlbum.get(a.id); if (d) return d; d = { foto: [], kotor: !a.berkas }; if (a.berkas) d.foto = (await ALBUM.bacaIsi(a.kunci, a.berkas)).foto; isiAlbum.set(a.id, d); return d; };
  async function suntingAlbum(a) {
    album = a; layar('ka'); kabar(''); $('kt').textContent = a.judul || 'Album baru'; $('kp').textContent = ''; $('aj').value = a.judul; $('ak').value = a.ket || ''; $('agk').hidden = !!kerja.grup.length; centang($('ag'), kerja.grup, a.grup, () => { a.grup = tercentang($('ag')); ubah(); hitungHak(); }); hitungHak(); $('afoto').textContent = ''; $('afn').textContent = '';
    try { if (!isiAlbum.has(a.id) && a.berkas) $('afn').textContent = 'Memuat foto…'; await muatIsi(a); } catch { if (album == a) { $('afn').textContent = ''; kabar('Isi album ini gagal dimuat. Cek koneksimu, lalu buka lagi.', 'err'); } return; }
    if (album == a) gambarFoto(); if (!a.judul) $('aj').focus();
  }
  const hitungHak = () => { const O = HAK.orang(kerja, album); $('ah').textContent = O.length ? `Bisa dibuka ${O.length} orang: ${O.map(o => o.nama).join(', ')}` : kerja.grup.length ? 'Belum ada yang bisa membuka. Pilih minimal satu grup.' : ''; $('ah').classList.toggle('awas', !O.length); };
  $('talbum').onclick = () => { const a = { id: KUNCI.id(6), judul: '', ket: '', grup: [], kunci: KUNCI.kunciBaru(), berkas: '', foto: [], pemegang: [] }; kerja.album.push(a); suntingAlbum(a); };
  $('agbaru').onclick = () => { if (!kerja.surat.length) return kabar('Tambah orangnya dulu di bagian Orang, baru bisa dibuat grup.', 'err'); suntingGrup(null, album); };
  $('aj').oninput = () => { album.judul = $('aj').value.trim(); $('kt').textContent = album.judul || 'Album baru'; isiKotor(); }; $('ak').oninput = () => { album.ket = $('ak').value.trim(); isiKotor(); };
  const isiKotor = () => { const d = isiAlbum.get(album.id); if (d) d.kotor = true; ubah(); };
  $('ka').onsubmit = e => {
    e.preventDefault(); if (sibuk) return kabar('Tunggu sebentar, fotonya masih disiapkan.', 'err'); const d = isiAlbum.get(album.id);
    if (!album.judul) { if (d && !d.foto.length && !album.berkas) { kerja.album = kerja.album.filter(x => x != album); isiAlbum.delete(album.id); kabar(''); return daftar('album'); } kabar('Judul albumnya belum diisi.', 'err'); return $('aj').focus(); }
    daftar('album'); kabar(belum ? 'Tekan Simpan supaya berlaku.' : '');
  };

  const jalurBaru = () => `album/${KUNCI.id(12)}.txt`;
  const SISI = 1600, MINI = 420;
  async function gambarDari(f) { // arah foto dari kamera ikut dibetulkan
    try { return await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch {}
    const u = URL.createObjectURL(f); try { const m = new Image(); m.src = u; await m.decode(); return m; } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); }
  }
  async function kecilkan(g, sisi, mutu) { // digambar ulang ke kanvas, jadi lokasi dan data kamera di berkas aslinya tidak ikut
    const w = g.width || g.naturalWidth, h = g.height || g.naturalHeight, k = Math.min(1, sisi / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', mutu)), o = { u: new Uint8Array(await b.arrayBuffer()), l: c.width, h: c.height }; c.width = c.height = 1; return o;
  }
  /* server sendiri: tiap foto dikirim di belakang begitu siap, jadi waktu Simpan ditekan tinggal sisanya. f.titip = { k: kunci album waktu dikunci, p: janji, ada: sudah sampai } */
  function titipkan(a, f) {
    if (f.titip && f.titip.k == a.kunci) return f.titip.p; const t = f.titip = { k: a.kunci, ada: false };
    t.p = rumah.titip(f.b, () => { const d = isiAlbum.get(a.id); return d && d.foto.includes(f) && f.titip == t ? KUNCI.kunciMentah(t.k, f.b, ALBUM.simpanan.get(f.b)) : null; }).then(() => { t.ada = true; }); t.p.catch(() => { if (f.titip == t) f.titip = null; }); return t.p; // gagal: dikirim lagi waktu Simpan ditekan
  }
  async function terima(berkas) {
    const F = [...berkas].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(f.name)).sort((a, b) => a.lastModified - b.lastModified), a = album; if (!F.length) return kabar('Pilih berkas foto, ya.', 'err'); if (sibuk) return;
    sibuk = true; const gagal = []; try { const d = await muatIsi(a);
      for (const [i, f] of F.entries()) {
        kabar(`Menyiapkan foto ${i + 1} dari ${F.length}…`);
        try { const g = await gambarDari(f), b = await kecilkan(g, SISI, .84), t = await kecilkan(g, MINI, .74), p = jalurBaru(); g.close && g.close(); ALBUM.simpanan.set(p, b.u); const o = { b: p, t: KUNCI.keTeks(t.u), l: b.l, h: b.h, k: '', baru: true }; d.foto.push(o); d.kotor = true; if (rumah) titipkan(a, o); ubah(); if (album == a && !$('ka').hidden) gambarFoto(true); } catch { gagal.push(f.name); }
      }
      const n = F.length - gagal.length; kabar(gagal.length ? `${n ? n + ' foto masuk. ' : ''}Yang ini tidak bisa dibaca browser: ${deret(gagal, 3)}. Coba simpan dulu sebagai JPG.` : `${n} foto masuk. Tekan Selesai, lalu Simpan.`, gagal.length ? 'err' : 'ok');
    } catch { kabar('Isi album ini gagal dimuat, jadi fotonya belum bisa ditambah.', 'err'); } finally { sibuk = false; }
  }
  $('apilih').onchange = e => { terima(e.target.files); e.target.value = ''; };
  { const z = $('azona'); for (const j of ['dragenter', 'dragover']) z.addEventListener(j, e => { e.preventDefault(); z.classList.add('seret'); }); for (const j of ['dragleave', 'drop']) z.addEventListener(j, e => { e.preventDefault(); z.classList.remove('seret'); }); z.addEventListener('drop', e => terima(e.dataTransfer.files)); for (const j of ['dragover', 'drop']) $('kelola').addEventListener(j, e => e.preventDefault()); }
  function gambarFoto(tambahSaja) { // yang sudah tampil tidak digambar ulang, jadi keterangan yang sedang diketik tidak hilang
    const d = isiAlbum.get(album.id), u = $('afoto'); $('afn').textContent = d.foto.length ? `${d.foto.length} foto` : 'Belum ada foto.'; if (!tambahSaja) u.textContent = '';
    d.foto.slice(u.children.length).forEach(f => {
      const li = el('li'), m = el('img'), i = el('input', '', 'in'), w = el('div', '', 'aksi'), t = (d1, nama, g) => { const b = el('button', '', 'ic'); b.type = 'button'; b.innerHTML = ikon(d1); b.setAttribute('aria-label', nama); b.title = nama; b.onclick = g; return b; }; m.src = ALBUM.kecil(f); m.alt = ''; i.type = 'text'; i.maxLength = 140; i.placeholder = 'Keterangan'; i.value = f.k; i.setAttribute('aria-label', 'Keterangan foto'); i.oninput = () => { f.k = i.value.trim(); isiKotor(); };
      const pindah = s => { const n = d.foto.indexOf(f), q = n + s; if (q < 0 || q >= d.foto.length) return; d.foto.splice(n, 1); d.foto.splice(q, 0, f); s < 0 ? li.previousElementSibling.before(li) : li.nextElementSibling.after(li); isiKotor(); };
      w.append(t(KIRI, 'Geser ke depan', () => pindah(-1)), t(KANAN, 'Geser ke belakang', () => pindah(1)), t(SILANG, 'Hapus foto', () => { d.foto.splice(d.foto.indexOf(f), 1); if (f.baru) ALBUM.simpanan.delete(f.b); else hapus.add(f.b); li.remove(); isiKotor(); $('afn').textContent = d.foto.length ? `${d.foto.length} foto` : 'Belum ada foto.'; })); li.append(m, i, w); u.append(li);
    });
  }
  async function lihatDiKartu(a) { try { const d = await muatIsi(a); ALBUM.pratinjau({ k: a.kunci, judul: a.judul, ket: a.ket || '', foto: d.foto }); } catch { return kabar('Isi album ini gagal dimuat.', 'err'); } $('kelola').close(); kait.album(); }

  /* ---- simpan: kunci semuanya di sini, lalu terbitkan berkasnya sekaligus ---- */
  async function rakit(lapor) { // hasil: berkas foto baru, dan berkas penutup yang membuat semuanya berlaku
    HAK.bersihkan(kerja); const foto = [], titip = [], akhir = {}; let n = 0; const T = [];
    for (const a of kerja.album) {
      const cabut = HAK.dicabut(kerja, a); if (cabut) { // ada yang aksesnya dicabut: kunci album diganti dan semua fotonya dikunci ulang, jadi kunci lama tidak berguna lagi
        const d = await muatIsi(a); let i = 0; for (const f of d.foto) { i++; if (f.titip) { const p = jalurBaru(); ALBUM.simpanan.set(p, ALBUM.simpanan.get(f.b)); ALBUM.simpanan.delete(f.b); f.b = p; f.titip = null; } if (f.baru) continue; lapor(`Mengunci ulang album ${a.judul}, foto ${i} dari ${d.foto.length}…`); const u = await ALBUM.ambil(a.kunci, f.b), p = jalurBaru(); hapus.add(f.b); ALBUM.simpanan.set(p, u); f.b = p; f.baru = true; } a.kunci = KUNCI.kunciBaru(); d.kotor = true;
      }
      a.pemegang = HAK.kode(kerja, a); const d = isiAlbum.get(a.id); if (d) T.push([a, d]);
    }
    const jml = T.reduce((s, [, d]) => s + d.foto.filter(f => f.baru).length, 0);
    for (const [a, d] of T) {
      for (const f of d.foto) if (f.baru) { if (rumah) { const p = titipkan(a, f); p.catch(() => {}); titip.push([f, p]); continue; } lapor(`Mengunci foto ${++n} dari ${jml}…`); foto.push([f.b, await KUNCI.kunciBerkas(a.kunci, f.b, ALBUM.simpanan.get(f.b)), f]); }
      if (d.kotor) { if (a.berkas) hapus.add(a.berkas); a.berkas = jalurBaru(); const isi = KUNCI.enc(JSON.stringify({ judul: a.judul, ket: a.ket || '', foto: d.foto.map(({ b, t, l, h, k }) => ({ b, t, l, h, k })) })); ALBUM.simpanan.set(a.berkas, isi); akhir[a.berkas] = await KUNCI.kunciBerkas(a.kunci, a.berkas, isi); }
      a.foto = d.foto.map(f => f.b);
    }
    const baru = await KUNCI.susun(kerja, kunciP, SURAT.berkas && SURAT.berkas.garam, (i, m) => lapor(`Mengunci surat ${i} dari ${m}…`));
    return { foto, titip, akhir, baru };
  }
  const BATAS = 9e6; // sekali kirim sekitar 9 MB; kalau ditolak karena terlalu besar, kirimannya dibelah dua
  async function kirim(a, D) { try { await a.publish(Object.fromEntries(D.map(([p, t]) => [p, t]))); for (const [p, , f] of D) { f.baru = false; terbit.add(p); } } catch (e) { if (e && e.code == 'too_large' && D.length > 1) { const m = D.length >> 1; await kirim(a, D.slice(0, m)); return kirim(a, D.slice(m)); } throw e; } }
  $('simpan').onclick = async () => {
    const b = rapikanKontak(); if (!b) { daftar('orang'); kabar('Kontak balasannya belum benar.', 'err'); return $('ke').focus(); } kerja.balas = b; const kunciTombol = v => { sibuk = v; $('simpan').disabled = v; for (const e of $('kd').querySelectorAll('ul button,#tambah,#talbum,#tgrup')) e.disabled = v || (e.id == 'tgrup' && !kerja.surat.length); };
    kunciTombol(true); $('salinan').hidden = true; let R, kode = '';
    try { R = await rakit(kabar); } catch { kunciTombol(false); return kabar('Belum tersimpan. Ada isi album yang gagal dimuat atau dikunci. Cek koneksimu, lalu tekan Simpan lagi.', 'err'); }
    const teks = JSON.stringify(R.baru), tutup = { ...R.akhir, 'pesan.json': teks }, buang = [...hapus].filter(p => terbit.has(p));
    try {
      const a = rumah ? rumah : window.claude && claude.use ? await Promise.race([claude.use('artifact'), new Promise(r => setTimeout(r, 9000, null))]) : null; if (!a) throw { code: 'capability_disabled' };
      let D = [], uk = 0, n = 0; const kloter = async () => { if (!D.length) return; kabar(`Menyimpan foto ${n + 1} sampai ${n + D.length} dari ${R.foto.length}…`); await kirim(a, D); n += D.length; D = []; uk = 0; };
      for (const f of R.foto) { if (D.length && uk + f[1].length > BATAS) await kloter(); D.push(f); uk += f[1].length; } await kloter();
      const m = R.titip.length, sampai = () => { const s = R.titip.filter(([f]) => f.titip && f.titip.ada).length; if (s < m) kabar(`Mengirim foto, ${s} dari ${m} sudah sampai…`); }; sampai(); await Promise.all(R.titip.map(([, p]) => p.then(sampai)));
      kabar('Menyimpan…'); await a.publish({ ...tutup, ...Object.fromEntries(buang.map(p => [p, null])) }, ...(rumah ? [R.titip.map(([f]) => f.b)] : [])); for (const [f] of R.titip) { f.titip = null; terbit.add(f.b); }
    } catch (e) { kode = e && e.code || 'upstream_error'; if (kode == 'titipan') for (const [f] of R.titip) f.titip = null; }
    kunciTombol(false);
    if (!kode) { SURAT.berkas = R.baru; for (const p of buang) terbit.delete(p); for (const p in R.akhir) terbit.add(p); hapus.clear(); for (const d of isiAlbum.values()) { d.kotor = false; for (const f of d.foto) f.baru = false; } belum = false; daftar(); return kabar('Tersimpan. Coba satu passcode dulu sebelum dikirim ke orangnya.', 'ok'); }
    if (kode == 'conflict') { SURAT.berkas = null; return kabar('Kartu ini baru saja diperbarui dari tempat lain. Muat ulang halamannya, lalu ulangi perubahanmu.', 'err'); }
    if (kode == 'too_large' || kode == 'invalid_content') return kabar('Fotonya melebihi batas yang bisa disimpan di kartu ini. Kurangi beberapa foto, lalu simpan lagi.', 'err');
    if (kode == 'sesi') return kabar('Belum tersimpan karena sesi masuknya habis. Tekan Simpan sekali lagi.', 'err');
    if (kode == 'penuh') return kabar('Ruang foto di server sudah penuh. Hapus beberapa foto, atau naikkan BATAS_MB di pengaturan server.', 'err');
    if (rumah || kode == 'rate_limited' || kode == 'upstream_error') return kabar('Belum tersimpan karena server sedang sibuk. Tunggu sebentar, lalu tekan Simpan lagi.', 'err');
    cadangan({ berkas: { ...Object.fromEntries(R.foto.map(([p, t]) => [p, t])), ...tutup }, hapus: buang }, teks, !!R.foto.length || Object.keys(R.akhir).length > 0 || buang.length > 0);
  };
  let paketUnduh = null; // halaman ini tidak bisa menyimpan sendiri: hasilnya dibawa keluar, sudah terkunci
  async function cadangan(paket, teks, adaAlbum) {
    $('salinan').hidden = false; $('paket').hidden = $('salinp').hidden = adaAlbum; $('unduhp').hidden = !adaAlbum; $('paket').value = adaAlbum ? '' : teks; paketUnduh = adaAlbum ? JSON.stringify(paket) : null;
    kabar('Belum tersimpan, karena kartu ini tidak bisa menyimpan sendiri di sini. Biasanya karena sedang dibagikan untuk umum: matikan dulu berbaginya, buka lagi halaman ini, lalu simpan. ' + (adaAlbum ? 'Atau unduh paketnya dan kirim ke Claude. Isinya sudah terkunci.' : 'Atau salin teks di bawah dan tempel ke Claude. Isinya sudah terkunci.'), 'err');
  }
  $('unduhp').onclick = async () => {
    if (!paketUnduh) return; const b = new Blob([paketUnduh], { type: 'application/json' }), nama = 'paket-rewind.json';
    try { const d = window.claude && claude.use ? await claude.use('downloads') : null; if (d) { await d.save({ filename: nama, data: b }); return; } if (window.claude) return kabar('Unduhan tidak tersedia di sini. Matikan dulu berbagi untuk umum, buka lagi halaman ini, lalu simpan.', 'err'); const a = el('a'); a.href = URL.createObjectURL(b); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } catch { kabar('Paketnya batal diunduh.', 'err'); }
  };
  SURAT.tombolSalin($('salinp'), () => $('paket').value);

  const tinggal = e => { if (sibuk) { e.preventDefault(); return; } if (!$('ka').hidden && !album.judul && !(isiAlbum.get(album.id) || { foto: [] }).foto.length) kerja.album = kerja.album.filter(x => x != album); if (belum) { e.preventDefault(); belum = false; if ($('kd').hidden) daftar(); $('kbelum').hidden = false; kabar('Perubahannya belum disimpan. Tutup sekali lagi kalau memang mau ditinggal.', 'err'); return; } $('kelola').close(); };
  $('ks').onclick = tinggal; $('kelola').addEventListener('cancel', tinggal); $('kelolab').onclick = buka;
  const tampilkan = () => { $('kelolab').hidden = false; kait.ukur && kait.ukur(); };
  if (rumah) { // server sendiri: ada tombol keluar, dan panelnya mengunci sendiri kalau lama didiamkan
    $('jenis').prepend(new Option('Kartu ini', 'kartu')); $('p-album').querySelector(':scope > .fine').remove(); const k = tombol('Keluar', async () => { if (belum && !k.siap) { k.siap = true; return kabar('Perubahannya belum disimpan. Tekan Keluar sekali lagi kalau memang mau ditinggal.', 'err'); } await rumah.keluar(); location.replace(location.pathname); });
    k.id = 'kkeluar'; k.className = 'btn gho'; $('simpan').after(k); let t = 0; const lagi = () => { clearTimeout(t); t = setTimeout(async () => { if (!kerja || sibuk) return lagi(); if (belum) return lagi(); await rumah.keluar(); location.replace(location.pathname); }, 15 * 60e3); }; for (const j of ['pointerdown', 'keydown']) addEventListener(j, lagi, { passive: true }); lagi();
    rumah.pemilik().then(v => v && tampilkan());
  } else { $('b-balasan').remove(); $('p-balasan').remove(); }
  (async () => { try { const u = window.claude && claude.use && await claude.use('user'); if (u && await u.isOwner()) tampilkan(); } catch {} })();
  return { mulai(k) { kait = k; if (location.hash == '#kelola') { tampilkan(); buka(); } } };
})();
