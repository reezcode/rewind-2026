/* Kunci dan hak akses. Berkas halaman bisa diunduh siapa saja yang punya tautannya, karena itu surat, nama, dan foto
   disimpan terkunci. Yang dijaga adalah kuncinya, bukan tampilannya. */
const KUNCI = (() => {
  const S = globalThis.crypto && crypto.subtle, enc = new TextEncoder(), dec = new TextDecoder(), PUTARAN = 600000;
  const b64 = u => { let s = ''; for (const v of u) s += String.fromCharCode(v); return btoa(s); }, dari64 = s => Uint8Array.from(atob(s), k => k.charCodeAt(0)), acak = n => crypto.getRandomValues(new Uint8Array(n));
  const rapi = k => k.normalize('NFKC').toLowerCase().trim().replace(/[\s_\-–—]+/g, '-'); // "Kopi Senja" sama dengan "kopi-senja"
  const simpan = new Map();
  function turun(kode, garam, putaran) { // passcode → kunci isi + tanda pencarian (tanda tidak membocorkan kunci)
    const id = garam + putaran + kode; if (simpan.has(id)) return simpan.get(id);
    const p = (async () => {
      const bit = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dari64(garam), iterations: putaran }, await S.importKey('raw', enc.encode(kode), 'PBKDF2', false, ['deriveBits']), 256);
      const h = await S.importKey('raw', bit, 'HKDF', false, ['deriveKey', 'deriveBits']), o = info => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode(info) });
      return { aes: await S.deriveKey(o('isi'), h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), tanda: b64(new Uint8Array(await S.deriveBits(o('tanda'), h, 96))), balas: b64(new Uint8Array(await S.deriveBits(o('balas'), h, 256))) };
    })(); simpan.set(id, p); p.catch(() => simpan.delete(id)); return p;
  }
  const kunci = async (k, isi) => { // panjangnya digenapkan ke 1 KB supaya ukuran tidak bercerita
    const t = enc.encode(JSON.stringify(isi)), u = new Uint8Array(Math.ceil((t.length + 1) / 1024) * 1024).fill(32); u.set(t); const iv = acak(12);
    return { iv: b64(iv), ct: b64(new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k.aes, u))) };
  };
  const buka = async (k, e) => JSON.parse(dec.decode(await S.decrypt({ name: 'AES-GCM', iv: dari64(e.iv) }, k.aes, dari64(e.ct))));
  /* berkas album: AES-GCM dengan kunci acak milik albumnya. Nama berkas ikut diikat, jadi isinya tidak bisa ditukar dengan berkas lain. */
  const sandi = k => S.importKey('raw', dari64(k), 'AES-GCM', false, ['encrypt', 'decrypt']), gabung = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const kunciMentah = async (k, jalur, isi) => { const iv = acak(12), ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(jalur) }, await sandi(k), isi)), u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12); return u; }, kunciBerkas = async (...a) => gabung(await kunciMentah(...a));
  const bukaBerkas = async (k, jalur, teks) => { const u = dari64(teks.trim()); return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc.encode(jalur) }, await sandi(k), u.subarray(12))); };
  /* balasan surat: dikunci dengan kunci umum pemilik, jadi yang menulis pun tidak bisa membukanya lagi. Kunci pembukanya cuma ada di brankas. */
  const KURVA = { name: 'ECDH', namedCurve: 'P-256' }, mentah = async k => b64(new Uint8Array(await S.exportKey('raw', k)));
  const kunciSegel = async (rahasia, lawan, p, umum) => { // kunci sekali pakai dari pasangan kunci pengirim dan pemilik
    const h = await S.importKey('raw', await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', dari64(lawan), KURVA, false, []) }, rahasia, 256), 'HKDF', false, ['deriveKey']);
    return { aes: await S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode(`balasan ${p} ${umum}`) }, h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
  };
  const id = (n = 9) => b64(acak(n)).replace(/[+/=]/g, x => ({ '+': 'a', '/': 'b' }[x] || '')); // nama acak untuk berkas, grup, dan orang
  return {
    bisa: !!S, id, kunciBaru: () => b64(acak(32)), kunciBerkas, kunciMentah, bukaBerkas, keTeks: gabung, dariTeks: dari64, enc: t => enc.encode(t), dec: u => dec.decode(u), rapi, garam: () => b64(acak(16)), PUTARAN,
    async bukti(kode, garam, putaran) { // tanda masuk ke server rumah: diturunkan dari kunci pemilik, tapi tidak bisa dipakai membuka brankas
      const bit = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: dari64(garam), iterations: putaran }, await S.importKey('raw', enc.encode(kode), 'PBKDF2', false, ['deriveBits']), 256);
      return b64(new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('masuk') }, await S.importKey('raw', bit, 'HKDF', false, ['deriveBits']), 256)));
    },
    async surat(berkas, kode) { const k = await turun(rapi(kode), berkas.garam, berkas.putaran), e = berkas.surat.find(x => x.t == k.tanda); return e ? buka(k, e) : null; },
    async bekal(berkas, kode) { const k = await turun(rapi(kode), berkas.garam, berkas.putaran); return { t: k.tanda, bukti: k.balas }; }, // tanda ke server bahwa yang membalas memang memegang passcode-nya
    async kotakBaru() { const k = await S.generateKey(KURVA, true, ['deriveBits']); return { umum: await mentah(k.publicKey), rahasia: b64(new Uint8Array(await S.exportKey('pkcs8', k.privateKey))) }; },
    async segel(umum, isi) { const k = await S.generateKey(KURVA, false, ['deriveBits']), p = await mentah(k.publicKey); return { p, ...await kunci(await kunciSegel(k.privateKey, umum, p, umum), isi) }; },
    async bukaSegel(kotak, e) { return buka(await kunciSegel(await S.importKey('pkcs8', dari64(kotak.rahasia), KURVA, false, ['deriveBits']), e.p, e.p, kotak.umum), e); },
    async brankas(berkas, kode) { const b = berkas.brankas; if (!b) return null; try { return await buka(await turun(kode, b.garam, berkas.putaran), b); } catch { return null; } },
    async susun(isi, kode, garamLama, maju) { // seluruh pesan.json dari isi brankas
      const garam = garamLama || b64(acak(16)), surat = [], kotak = isi.balas.jenis == 'kartu' && isi.kotak; for (const [i, s] of isi.surat.entries()) { maju && maju(i + 1, isi.surat.length); const k = await turun(rapi(s.kode), garam, PUTARAN); surat.push({ t: k.tanda, ...(kotak ? { b: b64(new Uint8Array(await S.digest('SHA-256', dari64(k.balas)))) } : {}), ...await kunci(k, { nama: s.nama, pesan: s.pesan, balas: isi.balas, album: HAK.untuk(isi, s.id), ...(kotak ? { id: s.id, kotak: kotak.umum } : {}) }) }); }
      surat.sort((a, b) => a.t < b.t ? -1 : 1); const g2 = b64(acak(16)); return { v: 1, garam, putaran: PUTARAN, surat, brankas: { garam: g2, ...await kunci(await turun(kode, g2, PUTARAN), isi) } };
    },
  };
})();

/* Siapa boleh membuka album apa. Orang masuk grup, album dibuka untuk grup.
   Kunci album cuma ditaruh di surat terkunci milik orang yang berhak, jadi yang lain tidak punya apa pun untuk membukanya. */
const HAK = {
  lengkapi(isi) { // brankas lama belum punya grup dan album
    isi.surat ||= []; isi.grup ||= []; isi.album ||= []; isi.balas ||= { jenis: 'wa', ke: '' }; for (const s of isi.surat) s.id ||= KUNCI.id(6); return isi;
  },
  orang(isi, album) { const S = new Set(isi.grup.filter(g => album.grup.includes(g.id)).flatMap(g => g.anggota)); return isi.surat.filter(s => S.has(s.id)); }, // orang yang bisa membuka satu album
  untuk(isi, idOrang) { return (isi.album || []).filter(a => a.berkas && HAK.orang(isi, a).some(s => s.id == idOrang)).map(a => ({ b: a.berkas, k: a.kunci })); },
  kode: (isi, album) => HAK.orang(isi, album).map(s => KUNCI.rapi(s.kode)).sort(),
  dicabut(isi, album) { const kini = new Set(HAK.kode(isi, album)); return (album.pemegang || []).some(k => !kini.has(k)); }, // ada yang dulu memegang kunci dan sekarang tidak lagi berhak
  bersihkan(isi) { const O = new Set(isi.surat.map(s => s.id)), G = new Set(isi.grup.map(g => g.id)); for (const g of isi.grup) g.anggota = g.anggota.filter(x => O.has(x)); for (const a of isi.album) a.grup = a.grup.filter(x => G.has(x)); return isi; },
};
