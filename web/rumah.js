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
  return {
    async pemilik() { try { return !!(await kirim('status')).d.masuk; } catch { return false; } },
    async masuk(kunci) { // '' kalau berhasil, selain itu alasannya
      try {
        const s = await kirim('status'); if (!s.ok) return 'Servernya belum bisa dihubungi. Coba sebentar lagi.'; if (!s.d.garam) return 'Kunci pemilik belum dibuat di server. Jalankan perintah atur-kunci dulu, lalu coba lagi.';
        bukti = await KUNCI.bukti(kunci, s.d.garam, s.d.putaran); const g = await login(); if (g) bukti = ''; return g;
      } catch { return 'Servernya belum bisa dihubungi. Coba sebentar lagi.'; }
    },
    async publish(berkas) { // sama bentuknya dengan penyimpanan di Claude: { jalur: isi, atau null untuk dihapus }
      const coba = async () => kirim('simpan', { dasar: versi || await sidik(SURAT.teks), berkas }); let r;
      try { r = await coba(); if (r.status == 401 && bukti && !await login()) r = await coba(); } catch { throw { code: 'upstream_error' }; }
      if (!r.ok) throw { code: r.d.kode || { 401: 'sesi', 409: 'conflict', 413: 'too_large' }[r.status] || 'upstream_error' };
      versi = r.d.versi; return { version: versi };
    },
    async keluar() { bukti = ''; try { await kirim('keluar', {}); } catch {} },
  };
})();
