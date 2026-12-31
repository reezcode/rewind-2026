/* Gerbang passcode dan surat pribadi. Kunci dan hak aksesnya ada di kunci.js, pengelolaannya di kelola.js. */
const SURAT = (() => {
  const $ = i => document.getElementById(i), pesanKosong = { v: 1, garam: '', putaran: KUNCI.PUTARAN, surat: [], brankas: null };
  let berkas = null, teks = '', isi = null, bekal = null, masuk = false, kait = {};
  const muat = async () => { if (berkas) return berkas; const r = await fetch('pesan.json', { cache: 'no-store' }); if (!r.ok) throw 0; teks = await r.text(); const b = JSON.parse(teks); return berkas = b && Array.isArray(b.surat) ? b : pesanKosong; };
  const draf = { get ada() { try { return sessionStorage.getItem('rewind-balasan') || ''; } catch { return ''; } }, set ada(v) { try { v ? sessionStorage.setItem('rewind-balasan', v) : sessionStorage.removeItem('rewind-balasan'); } catch {} } }; // balasan yang belum terkirim tidak hilang kalau kartunya dimuat ulang
  const ingat = v => { try { v ? sessionStorage.setItem('rewind-passcode', v) : sessionStorage.removeItem('rewind-passcode'); } catch {} }, diingat = () => { try { return sessionStorage.getItem('rewind-passcode'); } catch { return null; } };
  const salin = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; } };
  const tombolSalin = (b, ambil) => { const asal = b.textContent; b.onclick = async () => { const ok = await salin(ambil()); b.textContent = ok ? 'Tersalin' : 'Gagal disalin'; clearTimeout(b.w); b.w = setTimeout(() => b.textContent = asal, 1800); }; };

  /* ---- gerbang ---- */
  let g = ''; // '' lewat, 'tanya' minta passcode, 'sapa' passcode cocok
  const goyang = e => matchMedia('(prefers-reduced-motion:reduce)').matches || e.animate([0, -9, 8, -5, 3, 0].map(x => ({ translate: x + 'px 0' })), { duration: 380, easing: 'ease-out' });
  function gerbang(v) {
    g = v; document.body.dataset.g = v; const nama = isi ? isi.nama : kait.nama();
    $('gt').textContent = v == 'sapa' ? `Halo, ${nama}` : nama ? `Halo, ${nama}. Punya passcode?` : 'Punya passcode?';
    const surat = !!(isi && isi.pesan), album = !!(isi && (isi.album || []).length);
    $('gs').textContent = v != 'sapa' ? 'Surat dan album foto dari Reez cuma bisa dibuka pakai passcode.' : surat && album ? 'Ada surat dan album foto buat kamu dari Reez.' : album ? 'Ada album foto yang bisa kamu buka.' : surat ? 'Ada surat buat kamu dari Reez.' : 'Senang kamu mampir. Selamat lihat-lihat.';
    $('baca').textContent = surat ? 'Baca suratnya' : album ? 'Lihat albumnya' : 'Buka kartunya'; $('nanti').hidden = !surat && !album;
    $('gf').hidden = v == 'sapa'; $('tamu').hidden = v == 'sapa'; $('gh').hidden = v != 'sapa'; galat(''); $('amplop').hidden = !surat; document.body.classList.toggle('ada-surat', !!isi); kait.ukur();
  }
  const galat = t => { $('ge').textContent = t; $('kode').toggleAttribute('aria-invalid', !!t); kait.ukur && kait.ukur(); };
  const sibuk = v => { $('gb').disabled = v; $('gb').textContent = v ? 'Dicek…' : 'Buka'; };
  const SALAH = { alat: 'Browser ini belum bisa membuka surat. Coba lewat Chrome atau Safari versi baru.', koneksi: 'Suratnya gagal dimuat. Cek koneksimu, lalu coba lagi.', cocok: 'Passcode-nya belum cocok. Cek lagi ejaannya, atau masuk sebagai tamu.' };
  async function cocokkan(kode) { // '' kalau cocok, selain itu alasannya
    if (!KUNCI.bisa) return 'alat'; let b, s = null; try { b = await muat(); } catch { return 'koneksi'; }
    try { s = await KUNCI.surat(b, kode); } catch {} if (!s) { ingat(''); return 'cocok'; }
    ingat(kode); isi = s; bekal = await KUNCI.bekal(b, kode); masuk = true; kait.kenal(s.nama); ALBUM.atur(s.album); return '';
  }
  async function coba(kode, diam) {
    sibuk(true); const g0 = await cocokkan(kode); sibuk(false);
    if (g0) { if (!diam) { galat(SALAH[g0]); if (g0 == 'cocok') { goyang($('gate')); $('kode').select(); } } return; }
    gerbang('sapa'); if (!diam) { kait.bunyi(); $('baca').focus({ preventScroll: true }); }
  }
  $('gf').onsubmit = e => { e.preventDefault(); const k = $('kode').value; if (!k.trim()) { galat('Ketik dulu passcode-nya, atau masuk sebagai tamu.'); $('kode').focus(); return; } coba(k); };
  $('kode').oninput = () => $('ge').textContent && galat('');
  $('tamu').onclick = () => { masuk = true; gerbang(''); kait.buka(); };
  $('baca').onclick = () => { if (isi.pesan) return tampil(true); const album = (isi.album || []).length; gerbang(''); album ? kait.album() : kait.buka(); }; $('nanti').onclick = () => { gerbang(''); kait.buka(); }; $('punya').onclick = () => { gerbang('tanya'); $('kode').focus(); };
  $('amplop').onclick = () => tampil();

  /* ---- surat ---- */
  let lanjut = false;
  function tampil(terus, contoh) { // terus: setelah ditutup, kartunya langsung dibuka
    const s = contoh || isi; if (!s) return; lanjut = !!terus; const b = s.balas || {}, kotak = b.jenis == 'kartu', ada = kotak ? !!(contoh || (s.kotak && window.RUMAH)) : !!b.ke; // kartu = disimpan di server, dibaca Reez lewat panelnya
    $('sk').textContent = `Untuk ${s.nama},`; $('si').textContent = ''; for (const p of s.pesan.split(/\n{2,}/)) { const e = document.createElement('p'); e.textContent = p; $('si').append(e); }
    $('sb').hidden = !ada; $('st').querySelector('span').textContent = terus ? 'Lanjut buka kartu' : 'Tutup'; $('bi').textContent = { wa: 'WhatsApp akan terbuka dengan pesanmu. Tinggal tekan kirim.', tg: 'Telegram akan terbuka dengan pesanmu. Kalau kosong, tempel dari tombol Salin.', email: 'Gmail akan terbuka dengan pesanmu. Tinggal tekan kirim.', kartu: contoh ? 'Ini cuma contoh. Balasannya nanti muncul di bagian Balasan.' : 'Cuma Reez yang bisa membacanya.' }[b.jenis] || ''; $('bi').classList.remove('galat');
    $('bk').hidden = $('bs').hidden = kotak; $('bt').hidden = !kotak; $('bl').toggleAttribute('maxlength', false); if (kotak) $('bl').maxLength = 3000;
    $('bk').textContent = { wa: 'Kirim lewat WhatsApp', tg: 'Kirim lewat Telegram', email: 'Kirim lewat email' }[b.jenis] || 'Kirim'; $('bl').value = contoh ? '' : draf.ada; const segar = () => kotak ? $('bt').disabled = !!contoh || mengirim || !$('bl').value.trim() : tautan(b, s.nama); segar(); $('bl').oninput = () => { if (!contoh) draf.ada = $('bl').value; segar(); };
    $('surat').showModal(); $('surat').scrollTop = 0; $('st').focus({ preventScroll: true }); kait.surat(true); if (!contoh) $('amplop').classList.remove('baru');
  }
  function tautan(b, nama) {
    const t = $('bl').value.trim(), q = encodeURIComponent(t), a = $('bk'), u = { wa: `https://wa.me/${b.ke}?text=${q}`, tg: `https://t.me/${b.ke}?text=${q}`, email: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(b.ke || '')}&su=${encodeURIComponent('Balasan kartu Rewind 2026 dari ' + nama)}&body=${q}` }[b.jenis];
    if (t && u) { a.href = u; a.removeAttribute('aria-disabled'); } else { a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); } $('bs').disabled = !t;
  }
  let mengirim = false;
  $('bt').onclick = async () => { // balasannya dikunci dulu di sini, baru dikirim
    const t = $('bl').value.trim(), b = $('bt'), kabar = (s, salah) => { $('bi').textContent = s; $('bi').classList.toggle('galat', !!salah); }; if (!t || mengirim) return;
    mengirim = b.disabled = $('bl').readOnly = true; b.textContent = 'Mengirim…'; let g; try { g = await RUMAH.balas({ ...bekal, ...await KUNCI.segel(isi.kotak, { dari: isi.id, nama: isi.nama, teks: t }) }); } catch { g = 'Belum terkirim. Coba sebentar lagi.'; }
    mengirim = $('bl').readOnly = false; b.textContent = 'Kirim balasan'; if (g) { b.disabled = false; return kabar(g, true); } draf.ada = ''; $('bl').value = ''; kabar('Terkirim. Makasih sudah membalas.'); if ($('surat').open) $('st').focus({ preventScroll: true });
  };
  tombolSalin($('bs'), () => $('bl').value.trim()); $('st').onclick = () => $('surat').close();
  $('surat').addEventListener('close', () => { kait.surat(false); if (lanjut) { lanjut = false; gerbang(''); kait.buka(); } });
  $('surat').addEventListener('pointerdown', e => { if (e.target == $('surat')) $('surat').close(); });

  return {
    mulai(k) { kait = k; gerbang('tanya'); $('amplop').classList.add('baru'); const p = diingat(); if (p) coba(p, true); },
    get isi() { return isi; }, get masuk() { return masuk; }, get g() { return g; }, get berkas() { return berkas; }, set berkas(b) { berkas = b; }, get teks() { return teks; }, muat, tampil, tombolSalin,
    colek() { goyang($('gate')); if (g == 'tanya' && matchMedia('(hover:hover)').matches) $('kode').focus(); }, tutupGerbang() { masuk = true; if (g) gerbang(''); },
  };
})();
