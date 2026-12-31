/* Penyimpanan untuk kartu yang dipasang di server sendiri. Panel admin (kelola.js) memakai ini sebagai ganti Claude.
   Kunci pemilik tidak pernah dikirim: yang sampai ke server cuma bukti turunannya, dan bukti itu tidak bisa membuka isi kartu. */
window.RUMAH = (() => {
  let versi = null, bukti = '';
  const kirim = async (jalur, isi) => {
    const r = await fetch('/api/' + jalur, { method: isi === undefined ? 'GET' : 'POST', headers: isi === undefined ? {} : { 'content-type': 'application/json' }, body: isi === undefined ? undefined : JSON.stringify(isi), credentials: 'same-origin', cache: 'no-store', redirect: 'error' });
    let d = {}; try { d = await r.json(); } catch {}
    return { ok: r.ok, status: r.status, d };
  };
  const sidik = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const login = async () => {
    const r = await kirim('masuk', { bukti }); if (r.ok) return '';
    if (r.status == 429) return `Terlalu banyak percobaan. Coba lagi ${r.d.tunggu > 90 ? `${Math.ceil(r.d.tunggu / 60)} menit` : `${r.d.tunggu || 60} detik`} lagi.`;
    if (r.d.kode == 'belum_diatur') return 'Kunci pemilik belum dibuat di server. Jalankan perintah atur-kunci dulu, lalu coba lagi.';
    return r.status == 401 ? 'Kuncinya belum cocok.' : r.status == 403 ? 'Alamat halaman ini tidak cocok dengan pengaturan ALAMAT di server.' : 'Servernya belum bisa dihubungi. Coba sebentar lagi.';
  };
  let ulang = null; const masukLagi = () => ulang ||= login().finally(() => ulang = null); // beberapa kiriman yang ditolak bersamaan cukup masuk sekali
  const bersesi = async f => { let r = await f(); if (r.status == 401 && bukti && !await masukLagi()) r = await f(); return r; }; // sesinya habis: masuk lagi diam-diam, lalu diulang sekali
  const kodeGagal = r => r.d.kode || { 401: 'sesi', 409: 'conflict', 413: 'too_large' }[r.status] || 'upstream_error';
  /* foto dikirim satu per satu, tiga sekaligus. Yang tersendat diulang sendiri, jadi satu foto yang gagal tidak mengulang semuanya */
  const antrean = []; let jalan = 0; const lanjut = () => { while (jalan < 3 && antrean.length) { jalan++; antrean.shift()().finally(() => { jalan--; lanjut(); }); } };
  const kirimFoto = async (jalur, isi) => {
    for (let n = 0; ; n++) {
      let r = null; try { r = await bersesi(async () => { const r = await fetch('/api/foto', { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-berkas': jalur }, body: isi, credentials: 'same-origin', cache: 'no-store', redirect: 'error' }); let d = {}; try { d = await r.json(); } catch {} return { ok: r.ok, status: r.status, d }; }); } catch {}
      if (r && r.ok) return; if (n == 3 || (r && r.status < 500 && r.status != 429)) throw { code: r ? kodeGagal(r) : 'upstream_error' }; await new Promise(ya => setTimeout(ya, 1000 * 2 ** n));
    }
  };
  return {
    async pemilik() { try { return !!(await kirim('status')).d.masuk; } catch { return false; } },
    async masuk(kunci) { // '' kalau berhasil, selain itu alasannya
      try {
        const s = await kirim('status'); if (!s.ok) return 'Servernya belum bisa dihubungi. Coba sebentar lagi.'; if (!s.d.garam) return 'Kunci pemilik belum dibuat di server. Jalankan perintah atur-kunci dulu, lalu coba lagi.';
        bukti = await KUNCI.bukti(kunci, s.d.garam, s.d.putaran); const g = await login(); if (g) bukti = ''; return g;
      } catch { return 'Servernya belum bisa dihubungi. Coba sebentar lagi.'; }
    },
    titip: (jalur, buat) => new Promise((ya, tidak) => { antrean.push(async () => { try { const isi = await buat(); if (isi) await kirimFoto(jalur, isi); ya(); } catch (e) { tidak(e); } }); lanjut(); }), // buat() dipanggil begitu gilirannya tiba; null berarti fotonya batal
    async publish(berkas, titipan) { // sama bentuknya dengan penyimpanan di Claude: { jalur: isi, atau null untuk dihapus }. titipan = foto yang sudah dikirim lewat titip()
      const coba = async () => kirim('simpan', { dasar: versi || await sidik(SURAT.teks), berkas, titipan }); let r;
      try { r = await bersesi(coba); } catch { throw { code: 'upstream_error' }; }
      if (!r.ok) throw { code: kodeGagal(r) };
      versi = r.d.versi; return { version: versi };
    },
    async balas(isi) { // balasan dari pengunjung, sudah terkunci; '' kalau terkirim, selain itu alasannya
      let r; try { r = await kirim('balas', isi); } catch { return 'Belum terkirim. Cek koneksimu, lalu coba lagi.'; } if (r.ok) return '';
      if (r.status == 401) return 'Belum terkirim karena suratnya sudah diperbarui. Muat ulang kartunya, masuk lagi, lalu kirim.';
      if (r.status == 429) return 'Barusan sudah kirim beberapa kali. Tunggu semenit, lalu coba lagi.';
      return r.d.kode == 'penuh' ? 'Kotak balasannya sudah penuh. Kabari Reez langsung, ya.' : r.status == 413 ? 'Balasannya kepanjangan. Coba dipendekkan sedikit.' : 'Belum terkirim. Coba sebentar lagi.';
    },
    async balasan() { const r = await bersesi(() => kirim('balasan')); if (!r.ok) throw r; return r.d.balasan; }, // semua balasan yang masuk, masih terkunci
    async hapusBalasan(id) { try { return (await bersesi(() => kirim('balasan-hapus', { id }))).ok; } catch { return false; } },
    async keluar() { bukti = ''; try { await kirim('keluar', {}); } catch {} },
  };
})();
