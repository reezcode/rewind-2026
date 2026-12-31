/* Suara kartu. Musik dan ambience direkam dulu (folder snd), lalu disilangkan halus tiap pindah bulan.
   Bunyi kecil (kertas, bilah, dawai) dimainkan langsung dan dinadakan ke tangga nada bulan itu. */
const SND = (() => {
  // panjang satu putaran (detik); berkas punya ancang-ancang 0,25 d di depan dan sambungan di belakang
  const PANJANG = [65.5768, 78.2766, 51.1662, 69.9839, 58.0717, 59.1832, 70.7412, 56.4882, 45.7143, 59.2139, 51.579, 55.6465, 73.892, 63.8033, 73.6616, 60.4275], AWAL = .25;
  const AMB = [['hutan', .5], ['hujan', .85], ['stadion', .8], ['malam', 1], ['malam', .7], ['pasar', 1], ['api', 1], ['massa', .28], ['pasar', .9], ['laut', 1], ['massa', .9], ['hujan', .9], ['hutan', 1], ['hutan', .7], ['pesta', 1], ['hutan', .9]];
  const NADA = [[62, 1], [62, 0], [67, 1], [63, 1], [69, 0], [67, 0], [64, 0], [60, 0], [70, 1], [59, 0], [64, 0], [66, 0], [67, 1], [67, 1], [62, 1], [65, 1]], SKALA = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9]];
  const ALAT = ['bilah', 'dawai', 'kayu', 'dawai', 'kayu', 'kayu', 'dawai', 'dawai', 'bilah', 'dawai', 'kayu', 'dawai', 'dawai', 'bilah', 'bilah', 'kayu'];
  const FX = ['balik0', 'balik1', 'balik2', 'buka0', 'buka1', 'buka2', 'jatuh', 'lipat', 'tik', 'bilah', 'kayu', 'dawai', 'gong', 'guntur', 'meong_panggil', 'meong_manja', 'meong_kicau', 'meong_gumam', 'meong_tanya', 'dengkur', 'cebur', 'semprot', 'letus'];
  const berkas = f => f + (/^(meong_|dengkur)/.test(f) ? '.mp3' : '.wav'); // rekaman kucing disimpan sebagai mp3
  const LAGU = n => 'm' + (n < 13 ? n : [15, 13, 14][n - 13]) + '.mp3'; // halaman 13 (Kenangan) memakai m15
  let X = null, induk, musik, saring, amb, ambPan, efek, n = 0, kini = null, kiniA = null, mute = false, tPandang = 0, dibaca = false; const buf = new Map(), muat = new Map();
  try { mute = localStorage.getItem('rewind-suara') === 'mati'; } catch {}
  const ambil = nama => { // muat sekali, simpan hasil dekode
    if (buf.has(nama)) { const b = buf.get(nama); buf.delete(nama); buf.set(nama, b); return Promise.resolve(b); }
    if (!muat.has(nama)) muat.set(nama, fetch('snd/' + nama).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ya, tidak) => X.decodeAudioData(a, ya, tidak))).then(b => { buf.set(nama, b); muat.delete(nama); const lagu = [...buf.keys()].filter(k => /^m\d/.test(k)); while (lagu.length > 3) { const k = lagu.shift(); if (k != 'm' + n + '.mp3') buf.delete(k); } return b; }).catch(() => { muat.delete(nama); return null; }));
    return muat.get(nama);
  };
  const gain = (v, ke) => { const g = X.createGain(); g.gain.value = v; g.connect(ke); return g; };
  const silang = (g, dari, ke, mulai, lama) => { const N = 32, k = new Float32Array(N); for (let i = 0; i < N; i++) { const u = i / (N - 1); k[i] = ke > dari ? dari + (ke - dari) * Math.sin(u * Math.PI / 2) : ke + (dari - ke) * Math.cos(u * Math.PI / 2); } g.gain.cancelScheduledValues(0); try { g.gain.setValueCurveAtTime(k, Math.max(mulai, X.currentTime), lama); } catch { g.gain.value = ke; } };
  const putar = (b, bus, vol, putaran, jeda) => { const s = X.createBufferSource(), g = gain(0, bus), t = X.currentTime + .03 + jeda; s.buffer = b; s.loop = true; s.loopStart = AWAL; s.loopEnd = AWAL + putaran; s.connect(g); s.start(t, AWAL); silang(g, 0, vol, t, 1.7); return { s, g, vol }; };
  const redam = p => { if (!p) return; silang(p.g, p.g.gain.value, 0, X.currentTime + .02, 1.3); p.s.stop(X.currentTime + 1.5); };
  function ganti(k, jeda = .5) { // musik lama mereda bersama lembar yang berbalik, musik baru masuk saat panggung berdiri
    n = k; if (!X) return; const lama = kini, lamaA = kiniA; kini = kiniA = null; redam(lama); const A = AMB[k], AL = AMB_nama(lamaA), sama = A && AL == A[0]; if (sama) { kiniA = lamaA; kiniA.g.gain.cancelScheduledValues(0); kiniA.g.gain.setTargetAtTime(A[1], X.currentTime, .6); } else redam(lamaA);
    ambil(LAGU(k)).then(b => { if (b && n == k && !kini) kini = putar(b, musik, 1, PANJANG[k], lama ? jeda : 0); const q = k + 1; if (q < PANJANG.length) setTimeout(() => n == k && ambil(LAGU(q)), 2500); });
    if (A && !sama) ambil(`a_${A[0]}.mp3`).then(b => { if (b && n == k && !kiniA) { kiniA = putar(b, ambPan, A[1], 16, jeda * .6); kiniA.nama = A[0]; } });
  }
  const AMB_nama = p => p && p.nama;
  const bunyi = (nama, vol = 1, rate = 1, pan = 0, tunda = 0) => { const b = X && buf.get(berkas(nama)); if (!b || mute) return; const s = X.createBufferSource(), g = gain(vol, efek); s.buffer = b; s.playbackRate.value = rate; if (X.createStereoPanner) { const p = X.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); s.connect(p); p.connect(g); } else s.connect(g); s.start(X.currentTime + tunda); };
  const nada = (d, o = 0) => { const [r, m] = NADA[n], q = SKALA[m]; return 2 ** ((r + 12 * (o + Math.floor(d / 5)) + q[(d % 5 + 5) % 5] - 72) / 12); }, acak = v => 1 + (Math.random() - .5) * v;
  const siap = () => {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; X = new C({ latencyHint: 'interactive' }); const komp = X.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 3; komp.attack.value = .006; komp.release.value = .22; komp.connect(X.destination);
    induk = gain(mute ? 0 : 1.2, komp); saring = X.createBiquadFilter(); saring.type = 'lowpass'; saring.frequency.value = 18000; saring.Q.value = .4; saring.connect(induk); musik = gain(.9, saring); amb = gain(.9, induk); ambPan = X.createStereoPanner ? X.createStereoPanner() : X.createGain(); ambPan.connect(amb); efek = gain(.9, induk);
    FX.forEach(f => ambil(berkas(f))); document.addEventListener('visibilitychange', () => document.hidden ? X.suspend() : X.resume()); return true;
  };
  return {
    get mute() { return mute; },
    kredit: 'Musiknya ditulis dan diaransemen khusus untuk kartu ini, dimainkan dari rekaman orkestra VSCO 2 Community Edition dan VCSL (lisensi CC0). Hujannya rekaman sungguhan dari koleksi Moodist (CC0/Pixabay). Suara Oyen rekaman kucing asli dari Pixabay, oleh DRAGON-STUDIO dan ScottishPerson.',
    mulai(k) { if (X) { if (X.state != 'running') X.resume(); return false; } if (!siap()) return false; X.resume(); ganti(k, 0); return true; }, // hanya boleh dari ketukan pengguna
    halaman(k) { n = k; if (X) ganti(k); },
    bisu(v) { mute = v; try { localStorage.setItem('rewind-suara', v ? 'mati' : 'nyala'); } catch {} if (X) induk.gain.setTargetAtTime(v ? 0 : 1.2, X.currentTime, .09); },
    baca(v) { if (!X || v == dibaca) return; dibaca = v; saring.frequency.setTargetAtTime(v ? 1500 : 18000, X.currentTime, .22); musik.gain.setTargetAtTime(v ? .62 : .9, X.currentTime, .25); }, // sedikit teredam saat membaca
    fx(j, d) {
      if (!X || mute) return;
      if (j == 'balik') { if (this.dariSampul) { this.dariSampul = 0; bunyi('gong', .5); } const N = Math.min(6, Math.max(1, Math.round(d || 1))); for (let i = 0; i < N; i++) bunyi('balik' + (Math.random() * 3 | 0), N > 1 ? .34 : .5, acak(.14) * (N > 1 ? 1.2 : 1), 0, i * Math.min(.28, 1.5 / N)); }
      else if (j == 'jatuh') bunyi('jatuh', .5, acak(.1)); else if (j == 'lipat') bunyi('lipat', .4, acak(.12)); else if (j == 'tik') bunyi('tik', .5); else if (j == 'guntur') bunyi('guntur', .34, acak(.2), Math.random() - .5);
    },
    muncul(x, r) { if (!X || mute) return; bunyi('buka' + (Math.random() * 3 | 0), .26, acak(.24), x * .5); bunyi(ALAT[n], .11, nada(Math.round(r * 7)), x * .5, .02); },
    ketuk(x, i) { if (!X || mute) return; bunyi('buka' + (i % 3), .4, acak(.2), x * .5); bunyi(ALAT[n], .34, nada((i * 3) % 8), x * .5); },
    meong(jenis = 'manja', v = .6, r = 1) { bunyi('meong_' + jenis, v, r * acak(.06)); }, bunyi(n, v, r) { bunyi(n, v, r); },
    pandang(yaw, zoom) { if (!X) return; const t = X.currentTime; if (t - tPandang < .12) return; tPandang = t; if (ambPan.pan) ambPan.pan.setTargetAtTime(Math.max(-.6, Math.min(.6, -yaw * 1.1)), t, .15); amb.gain.setTargetAtTime(.9 + zoom * 1.1, t, .2); },
    get keadaan() { return X ? { state: X.state, t: X.currentTime, n, musik: !!kini, amb: AMB_nama(kiniA), buf: [...buf.keys()].length, gagal: FX.filter(f => !buf.has(berkas(f))) } : null; }, get ctx() { return X; }, get keluar() { return induk; }
  };
})();
