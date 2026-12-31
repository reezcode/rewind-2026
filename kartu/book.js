import * as THREE from 'three';
import { kitab, pilihan, bidik, rebah, elevasi } from './pembuka.js';
import { hidupkan, bahanTaman } from './hidup.js';
import { hidupkanOren, CATATAN } from './rahasia.js';
import { pasangFoto } from './foto.js';
/* Kartu pop-up. Urutan tiap pindah bulan: potongan lama melipat, lembar berbalik, lalu panggung baru berdiri dari belakang ke depan. */
const $ = i => document.getElementById(i), reduce = matchMedia('(prefers-reduced-motion:reduce)').matches, PHONE = matchMedia('(max-width:820px)'), SMALL = Math.min(screen.width, screen.height) < 700;
const AKHIR = PAGES.length - 1, SIGN = 'Reez'; // 0 sampul, 1..12 bulan, 13 kenangan, 14 penutup, 15 halaman rahasia
const ALBUMKE = PAGES.findIndex(p => p.album);
const adaAlbum = () => ALBUM.st != 'kunci'; // halaman Kenangan cuma ada buat yang passcode-nya membawa album; yang lain dari Desember langsung ke penutup
const sebelah = d => { const n = page + d; return n == ALBUMKE && !adaAlbum() ? n + d : n; };
let LAST = CATATAN.lengkap ? AKHIR : AKHIR - 1; // halaman rahasia baru terbuka setelah dua belas Oyen ketemu
const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), smooth = t => t * t * (3 - 2 * t), inOut = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
const OUT = 'cubic-bezier(.16,1,.3,1)';
let to = '';
const readName = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch {} to = h != 'kelola' && /^[a-z0-9-]{1,30}$/i.test(h) ? h.split('-').filter(Boolean).map(s => s[0].toUpperCase() + s.slice(1)).join(' ') : ''; };
readName();
const el = (t, s, k) => { const e = document.createElement(t); if (s) e.textContent = s; if (k) e.className = k; return e; };
const getar = ms => { try { navigator.vibrate && !reduce && navigator.vibrate(ms); } catch {} };

/* ================= antarmuka ================= */
let page = 0, semua = false, notes = true, open = false, engine = null;
const months = PAGES.slice(1, 13).map(p => p.m), short = months.map(m => m == 'Agustus' ? 'Agu' : m.slice(0, 3));
{ const b = el('button', 'Semua bulan', 'semua'); b.type = 'button'; b.onclick = () => { menu(false); go(0); }; $('menu').append(b); }
for (const box of [$('seg'), $('menu')]) months.forEach((m, i) => {
  const b = el('button', box.id == 'seg' ? short[i] : m); b.type = 'button'; b.setAttribute('aria-label', m);
  b.onclick = () => { menu(false); go(i + 1); }; box.append(b);
});
for (const box of [$('seg'), $('menu')]) { const b = el('button', box.id == 'seg' ? 'Foto' : 'Kenangan', 'album'); b.type = 'button'; b.hidden = true; b.setAttribute('aria-label', 'Kenangan, album foto'); b.onclick = () => { menu(false); go(ALBUMKE); }; box.append(b); }
const menu = v => {
  if (v == !$('menu').hidden) return; $('menu').hidden = !v; $('pick').setAttribute('aria-expanded', v); if (v) SND.fx('tik');
  if (v) ($('menu').querySelector('[aria-current]') || $('menu').querySelector('button:not(.semua)')).focus({ preventScroll: true });
};
$('pick').onclick = () => menu($('menu').hidden);
addEventListener('pointerdown', e => { if (!$('menu').hidden && !e.target.closest('#menu,#pick')) menu(false); });
const sheet = v => {
  if (v != open) SND.fx('tik'); open = v; SND.baca(v); $('ui').classList.toggle('open', v); $('more').setAttribute('aria-expanded', v); $('more').querySelector('span').textContent = v ? 'Tutup' : 'Selengkapnya';
  if (!v) $('body').scrollTop = 0; setTimeout(frameUI, 20);
};
const side = v => { notes = v; SND.fx('tik'); $('ui').classList.toggle('bare', !v); $('notes').setAttribute('aria-pressed', v); $('notes').setAttribute('aria-label', v ? 'Sembunyikan catatan' : 'Tampilkan catatan'); frameUI(); };
$('more').onclick = () => sheet(!open); $('hide').onclick = () => { side(false); $('notes').focus(); }; $('notes').onclick = () => side(!notes);
$('snd').onclick = () => { const baru = SND.mulai(page); if (!baru || SND.mute) SND.bisu(!SND.mute); suaraUI(); if (!SND.mute) SND.fx('tik'); };
const suaraUI = () => { $('snd').setAttribute('aria-pressed', !SND.mute); $('snd').setAttribute('aria-label', SND.mute ? 'Nyalakan suara' : SND.ctx ? 'Matikan suara' : 'Putar musik'); };
suaraUI();
{ // lembar catatan di HP mengikuti jari
  let y0 = null, h0 = 0, y1 = 0; const g = $('head'), b = $('body');
  g.addEventListener('pointerdown', e => { if (PHONE.matches && !e.target.closest('button')) { y0 = y1 = e.clientY; h0 = b.offsetHeight; g.setPointerCapture(e.pointerId); b.style.transition = 'none'; } });
  g.addEventListener('pointermove', e => { if (y0 == null) return; y1 = e.clientY; const h = h0 + y0 - y1, m = innerHeight * .56; b.style.height = Math.max(40, h > m ? m + (h - m) * .2 : h) + 'px'; });
  const end = () => { if (y0 == null) return; const d = y1 - y0; y0 = null; b.style.transition = ''; b.style.height = ''; if (Math.abs(d) < 6) sheet(!open); else if (d < -28) sheet(true); else if (d > 28) sheet(false); };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
}
const geserTanda = () => { const a = $('seg').querySelector('[aria-current]'), t = $('tanda'); if (!a || !a.offsetWidth) { t.style.opacity = 0; return; } t.style.opacity = 1; t.style.width = a.offsetWidth + 'px'; t.style.transform = `translateX(${a.offsetLeft}px)`; };
const pamit = P => { // panel keluar pelan waktu kembali ke lingkaran, bukan hilang begitu saja
  const r = P.getBoundingClientRect(), k = P.cloneNode(true), q = { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto', margin: 0, 'max-height': 'none', 'pointer-events': 'none', display: 'flex' }; for (const a in q) k.style.setProperty(a, q[a], 'important'); k.setAttribute('aria-hidden', 'true'); k.inert = true; P.after(k); k.querySelector('#body').scrollTop = $('body').scrollTop;
  k.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: PHONE.matches ? 'translateY(72px)' : 'translateX(36px)' }], { duration: 420, easing: 'cubic-bezier(.4,0,.7,.2)', fill: 'forwards' }).onfinish = () => k.remove();
};
function panel() {
  const p = PAGES[page], b = $('body'), P = $('panel'), h0 = P.offsetHeight, was = document.body.dataset.s, selam = was == 'semua' && page > 0; if (!reduce && !page && /buka|akhir/.test(was) && h0 && !$('ui').classList.contains('bare')) pamit(P);
  b.textContent = ''; b.scrollTop = 0; document.body.dataset.s = !page ? semua ? 'semua' : 'tutup' : p.end || p.rahasia ? 'akhir' : p.album ? 'album' : 'buka'; const bulan = page > 0 && page < 13;
  $('eye').textContent = p.rahasia ? 'Halaman rahasia' : p.end ? 'Halaman terakhir' : p.album ? 'Kenangan 2026' : page ? `${p.m} 2026` : ''; $('num').textContent = bulan ? `${page}/12` : p.album && ALBUM.kini ? `${ALBUM.kini.foto.length} foto` : ''; $('title').textContent = p.end ? 'Selamat tahun baru 2027' : p.album && ALBUM.kini ? ALBUM.kini.judul : p.t || '';
  if (p.end) {
    if (to) b.append(el('p', `Untuk ${to},`, 'say'));
    b.append(el('p', 'Capek juga ya tahun ini. Banyak yang bikin sedih, banyak juga yang bikin geleng-geleng kepala.', 'say'), el('p', 'Makasih sudah jadi teman sepanjang 2026. Tahun depan kita ngobrolin kabar yang lebih enak, ya.', 'say'), el('p', SIGN, 'sig'),
      el('p', SND.kredit, 'fine'));
    if (SURAT.isi) { const k = el('div', '', 'kartu-surat'), t = el('button', 'Buka surat dari ' + SIGN, 'btn pri'); t.type = 'button'; t.onclick = () => SURAT.tampil(); k.append(t); b.querySelector('.sig').after(k); }
    const d = el('details'), r = el('summary', 'Sumber dan cek fakta'); r.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.9999 10.8284L7.0502 15.7782L5.63599 14.364L11.9999 8L18.3639 14.364L16.9497 15.7782L11.9999 10.8284Z"/></svg>');
    d.append(r, el('p', `Diperiksa ${DIPERIKSA}. Status tersangka belum berarti bersalah.`, 'src'));
    for (let m = 1; m < 13; m++) { const lihat = new Set(), isi = SUMBER[m].flat().filter(x => { const u = x.q || x[1]; return !lihat.has(u) && lihat.add(u); }).sort((x, y) => !!x.q - !!y.q); d.append(el('h3', PAGES[m].m), sumber(isi, '')); }
    d.ontoggle = () => frameUI(); b.append(d);
  } else if (p.rahasia) {
    for (const t of ['Halo, kak. Ini rumahku. Dari kardus, tapi hangat.', 'Makasih buat kakak-kakak yang pernah berhenti sebentar dan kasih aku makan di jalan. Yang taruh air minum di depan pagar. Yang bawa motornya pelan waktu aku lagi nyebrang. Aku mungkin tidak hafal nama kalian, tapi aku ingat suaranya.', 'Aku cuma punya satu harapan. Semoga tidak ada lagi hewan yang dijahati, bukan cuma kucing jalanan kayak aku. Badak di Ujung Kulon juga. Rumah mereka di sana, semoga tidak ada yang dipindah diam-diam.']) b.append(el('p', t, 'say'));
    b.append(el('p', 'Oyen', 'sig')); const h = el('div', '', 'hi rumah'), sb = SUMBER[14]; h.append(el('h3', p.hi[0]), el('p', p.hi[1]), sumber(sb[0])); const ol = el('ol'); p.f.forEach(([a, t], i) => { const li = el('li'); li.append(el('h3', a), el('p', t), sumber(sb[i + 1])); ol.append(li); }); b.append(h, ol);
  } else if (p.album) ALBUM.panel(b);
  else if (page) {
    const h = el('div', '', 'hi' + (page == 6 ? ' api' : '')), sb = SUMBER[page]; h.append(el('h3', p.hi[0]), el('p', p.hi[1]), sumber(sb[0]));
    const ol = el('ol'); p.f.forEach(([a, t], i) => { const li = el('li'); li.append(el('h3', a), el('p', t), sumber(sb[i + 1])); ol.append(li); }); b.append(h, ol);
    if (/tersangka/.test(JSON.stringify([p.hi, p.f]))) b.append(el('p', 'Status tersangka belum berarti bersalah.', 'fine'));
  }
  // isi masuk bergiliran, tinggi panel ikut menyesuaikan
  if (!reduce) { [$('eyew'), $('title'), ...b.querySelectorAll('.hi,li,.say,.sig,.fine,details,.kartu-surat,.pilih-album,.kisi')].forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 90 + i * 45 + (selam ? 640 : 0), easing: OUT, fill: 'backwards' })); if (selam) P.animate([{ opacity: 0, transform: PHONE.matches ? 'translateY(72px)' : 'translateX(36px)' }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 420, easing: OUT, fill: 'backwards' }); if (!PHONE.matches && was != 'tutup' && h0) { const h1 = P.offsetHeight; if (Math.abs(h1 - h0) > 2) P.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 420, easing: OUT }); } }
  const nx = $('next').querySelector('span'), last = page == LAST;
  nx.textContent = !page ? semua ? engine && engine.fokus && engine.fokus() ? 'Masuk ' + months[engine.fokus() - 1] : 'Mulai dari Januari' : 'Buka kartu' : last ? 'Dari awal' : p.end ? 'Rumah Oyen' : p.album ? 'Penutup' : page == 12 ? adaAlbum() ? 'Kenangan' : 'Penutup' : months[page]; $('next').classList.toggle('re', last);
  $('next').setAttribute('aria-label', last ? 'Ulangi dari awal' : !page ? nx.textContent : 'Halaman berikutnya: ' + nx.textContent);
  $('prev').setAttribute('aria-label', !page ? 'Tutup kartu' : page == 1 ? 'Kembali ke semua bulan' : p.rahasia ? 'Kembali ke penutup' : 'Kembali ke ' + PAGES[sebelah(-1)].m);
  $('pick').querySelector('span').textContent = p.end ? 'Penutup' : p.m || 'Pilih bulan'; $('pick').querySelector('b').textContent = bulan ? `${page}/12` : '';
  for (const box of [$('seg'), $('menu')]) box.querySelectorAll('button:not(.semua)').forEach((x, i) => { i + 1 == page ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); x.classList.toggle('ada', CATATAN.punya(i + 1)); }); geserTanda();
  $('gl').setAttribute('aria-label', !page && semua ? 'Buku terbuka jadi setengah lingkaran berisi dua belas bulan, Januari di kiri sampai Desember di kanan' : !page ? 'Buku pop-up tertutup: Rewind 2026 by Reez' + (to ? ', untuk ' + to : '') : p.album ? ALBUM.kini ? `Foto-foto album ${ALBUM.kini.judul} dijepit di tali` : 'Foto-foto yang masih tertutup, dijepit di tali' : `Panggung kertas ${p.m}: ${p.t}`);
  if (open) sheet(false); setTimeout(frameUI, 20);
}
// sumber berita: nama medianya jadi tautan, yang belum punya tautan langsung dibuka lewat pencarian
const taut = (t, u) => { const a = el('a', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
const sumber = (d, awal = 'Sumber: ') => { const p = el('p', awal, 'src'); d.forEach((x, i) => { if (i) p.append(', '); p.append(x.cari ? taut('cari berita ' + x.cari, 'https://www.google.com/search?q=' + encodeURIComponent(x.q)) : taut(...x)); }); return p; };
let hinted = false; const hint = (v, t) => { if (t) $('hint').textContent = t; $('hint').classList.toggle('on', v); };

/* ================= Oyen ================= */
const cacah = baru => { // penghitung di pojok; muncul setelah kucing pertama ketemu
  const b = $('oren'), n = CATATAN.n; b.hidden = !n; b.querySelector('span').textContent = CATATAN.lengkap ? 'Rumah Oyen' : n + '/12'; b.classList.toggle('penuh', CATATAN.lengkap); b.setAttribute('aria-label', CATATAN.lengkap ? 'Buka rumah Oyen' : `Oyen ketemu ${n} dari 12`);
  if (baru && !reduce) b.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.18)', offset: .5 }, { transform: 'scale(1)' }], { duration: 620, easing: OUT });
};
const belumKetemu = () => short.filter((_, i) => !CATATAN.punya(i + 1));
$('oren').onclick = () => { if (CATATAN.lengkap) return go(AKHIR); const B = belumKetemu(); SND.fx('tik'); hint(true, B.length > 6 ? `Oyen ngumpet di tiap bulan. Tinggal ${B.length} lagi` : 'Belum ketemu di ' + (B.length > 1 ? B.slice(0, -1).join(', ') + ' dan ' + B[B.length - 1] : B[0])); clearTimeout(cacah.t); cacah.t = setTimeout(() => hint(false), 4200); };
const ketemu = n => { if (!CATATAN.catat(n)) return; cacah(true); $('seg').children[n].classList.add('ada'); $('menu').querySelectorAll('button:not(.semua)')[n - 1].classList.add('ada'); clearTimeout(cacah.t);
  if (CATATAN.lengkap) { LAST = AKHIR; engine.siapkan && engine.siapkan(AKHIR); setTimeout(() => { SND.fx('gong'); getar(20); const t = $('temu'); t.hidden = false; t.querySelector('.pri').focus({ preventScroll: true }); }, 2300); }
  else if (CATATAN.n == 1) cacah.t = setTimeout(() => { hint(true, 'Oyen ketemu. Dia ada juga di sebelas bulan lain'); cacah.t = setTimeout(() => hint(false), 5000); }, 1500); };
for (const [i, f] of [['temub', () => go(AKHIR)], ['temun', () => 0]]) $(i).onclick = () => { $('temu').hidden = true; f(); };
const ucap = { k: null, t: 0 }, kata = (t, k) => { const e = $('kata'); e.textContent = t; ucap.k = k; ucap.t = 1.6 + t.length * .055; if (!reduce) e.animate([{ opacity: 0, scale: .7 }, { opacity: 1, scale: 1 }], { duration: 320, easing: OUT }); };

/* ================= navigasi ================= */
let pos = 0, vel = 0, nav = null;
function go(n, geser) {
  if (n == ALBUMKE && !adaAlbum()) n += page > n ? -1 : 1; n = clamp(n, page || !semua ? 0 : -1, LAST); ucap.t = 0; if (n == page) return engine && engine.batal && engine.batal(); if (!page && !SURAT.masuk) return SURAT.colek(); if (!page) SURAT.tutupGerbang();
  if (engine && engine.ke && (!page || !n || engine.sibuk())) return engine.ke(n); // lewat buku pembuka
  if (!page) SND.dariSampul = 1; const baru = SND.mulai(n), jauh = Math.abs(n - pos);
  const rapat = jauh == 2 && !adaAlbum() && Math.min(page, n) == ALBUMKE - 1; // melewati lembar Kenangan: dua lembar dibalik menempel, jadi terasa satu balikan
  nav = { b: n, hold: reduce || (page == 0 && !nav) ? 0 : .26, sp: rapat ? 1.84 : Math.max(.92, jauh / 1.75), rapat }; page = n; if (!geser) getar(8); panel(); hint(false); if (baru) suaraUI(); else SND.halaman(n); engine && engine.scene(n); if (reduce) { pos = n; }
}
$('next').onclick = () => go(page == LAST ? 0 : !page && semua && engine.fokus && engine.fokus() || sebelah(1)); $('semua').onclick = () => { menu(false); go(0); }; $('prev').onclick = () => go(sebelah(-1));
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('dialog,input,textarea,select')) return;
  if (e.key == 'Escape') { if (!$('menu').hidden) { menu(false); $('pick').focus(); } else if (open) sheet(false); }
  if (e.target.closest && e.target.closest('#menu')) return; if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key == 'ArrowRight') go(sebelah(1)); if (e.key == 'ArrowLeft') go(sebelah(-1)); if (e.key == 'm' || e.key == 'M') $('snd').click();
});

/* ruang bebas untuk panggung = layar dikurangi panel */
let free = { w: 1, h: 1 };
function frameUI() {
  const w = innerWidth, h = innerHeight;
  if (!page && SURAT.g && h <= 560 && w > h) free = { w: 1 - ($('gate').offsetWidth + 24) / w, h: 1 - 24 / h }; // HP mendatar: gerbang di samping buku
  else if (PHONE.matches) { const s = page || semua ? $('ui').getBoundingClientRect().height : SURAT.g ? $('gate').offsetHeight : 132; free = { w: 1, h: Math.max(.34, 1 - Math.min(s, h * (page ? .52 : .6)) / h) }; }
  else { const r = page && notes ? $('panel').offsetWidth + 24 : 0; free = { w: 1 - r / w, h: 1 - (page || semua ? 76 : SURAT.g ? $('gate').offsetHeight + 44 : 118) / h }; }
  geserTanda(); engine && engine.fit();
}
addEventListener('resize', frameUI); new ResizeObserver(() => PHONE.matches && frameUI()).observe($('ui'));

/* ================= panggung 3D ================= */
function mulai(renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 1.75 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.shadowMap.type = +THREE.REVISION < 182 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; renderer.localClippingEnabled = true;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 110), diam = new THREE.PerspectiveCamera(30, 1, .1, 110); S.fog = new THREE.Fog('#fff', 5.5, 19);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1.7), sun = new THREE.DirectionalLight('#fff', 2.3); sun.position.set(-2.6, 4.6, 4.2); sun.target.position.set(0, .2, -.3); sun.castShadow = true; sun.shadow.mapSize.setScalar(SMALL ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -3.9, right: 3.9, top: 3.6, bottom: -2.5, near: .5, far: 13 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .012; sun.shadow.radius = 5; S.add(hemi, sun, sun.target);
  // langit
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, d: { value: new THREE.Color() }, st: { value: 0 }, t: { value: 0 }, f: { value: 0 } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 a,b,d;uniform float st,t,f;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  void main(){float y=v.y;vec3 k=mix(d,b,smoothstep(.01,.26,y));k=mix(k,a,smoothstep(.16,.62,y));vec2 g=vec2(atan(v.x,-v.z),y)*46.;vec2 i=floor(g),q=fract(g)-.5;float r=h(i);vec2 o=vec2(h(i+3.),h(i+7.))-.5;float s=step(.8,r)*smoothstep(.09*(.4+r*.6),.0,length(q-o*.7))*(.55+.45*sin(t*2.+r*60.));k+=s*st*smoothstep(.05,.3,y);k=mix(k,vec3(1.,.95,.82),f*.55);gl_FragColor=vec4(k,1.);
  #include <colorspace_fragment>
  }` }); const dome = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), sky); dome.renderOrder = 10; // langit dan lantai digambar paling akhir, jadi yang tertutup potongan tidak ikut dihitung
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id); // dari yang paling depan
  S.add(dome);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: '#888' })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.004; ground.receiveShadow = true; ground.renderOrder = 11; ground.material.depthWrite = false; S.add(ground);
  const floor = [new THREE.Plane(new THREE.Vector3(0, 1, 0), .004)];
  { // alas polos seperti kertas berserat; corak tiap bulan ada di lukisan lantainya (taman.js)
    const e = cvs(1024, 1024, 1), x = e.getContext('2d'), r = rnd(12); x.fillStyle = '#f6f6f6'; x.fillRect(0, 0, 1024, 1024); x.lineCap = 'round';
    for (let i = 0; i < 5200; i++) { const u = r() * 1024, v = r() * 1024, a = r() * 6.3, l = 3 + r() * 13, q = r() < .5 ? '255,255,255' : '96,96,96'; x.strokeStyle = `rgba(${q},${.05 + r() * .09})`; x.lineWidth = 1 + r() * 1.6; for (const X of [u, u - 1024]) for (const Y of [v, v - 1024]) { if (X < -20 && u < 1000 || Y < -20 && v < 1000) continue; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l * .5 + 2, Y + Math.sin(a) * l * .5 - 2, X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); } }
    const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 26); t.anisotropy = 8; ground.material.map = t; }
  let bytes = 0;
  const tex = (g, mir) => { // g = piksel dari pelukis, atau kanvas dari halaman ini; begitu masuk ke kartu grafis, salinannya dilepas dari memori
    if (mir) { const n = 6, W = g.w, H = g.h; if (g.data) { const d = new Uint32Array(g.data.buffer || g.data, g.data.byteOffset || 0, W * H); for (let y = 0; y < H; y++) { const r = y * W; d.fill(d[r + n], r, r + n); d.fill(d[r + W - 1 - n], r + W - n, r + W); } } else { const x = g.kanvas.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(g.kanvas, n, 0, 1, H, 0, 0, n, H); x.drawImage(g.kanvas, W - 1 - n, 0, 1, H, W - n, 0, n, H); } } // sambungan latar lebar: tepi yang setengah tembus ditutup
    let t; if (g.data) { t = new THREE.DataTexture(new Uint8Array(g.data), g.w, g.h); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; } else t = new THREE.CanvasTexture(g.kanvas);
    if (mir) t.wrapS = THREE.MirroredRepeatWrapping; const b = g.w * g.h * 5.33; t.addEventListener('dispose', () => bytes -= b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 6; renderer.initTexture(t); bytes += b;
    if (g.data) t.image.data = g.data = null; else kosongkan(g.kanvas); return t;
  };
  const bidang = (q, sk, sx = 1, sy = 1) => { const [u0, u1, v0, v1] = q.a.u, w = q.w * sk * (q.wide ? 2 : 1), h = q.h * sk; return new THREE.PlaneGeometry((u1 - u0) * w, (v1 - v0) * h, sx, sy).translate(((u0 + u1) / 2 - .5) * w, (.5 - (v0 + v1) / 2) * h, 0); }; // bidang seukuran bagian yang ada gambarnya
  const lapis = o => { // dua siluet kertas di belakang potongan, dijadikan satu supaya sekali gambar
    const n = o.attributes.position.count, q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const A = o.attributes[k], z = A.itemSize, d = new Float32Array(n * 2 * z); d.set(A.array); d.set(A.array, n * z); if (z == 3 && k == 'position') for (let i = 0; i < n * 2; i++) d[i * 3 + 2] -= i < n ? .004 : .008; q.setAttribute(k, new THREE.BufferAttribute(d, z)); } const I = o.index.array; q.setIndex([...I, ...Array.from(I, i => i + n)]); return q;
  };
  const glowTex = (() => { const e = cvs(128, 128, 1), x = e.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(e); })();
  const beamTex = (() => { const e = cvs(256, 512, 1), x = e.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.filter = 'blur(10px)'; x.beginPath(); x.moveTo(112, 0); x.lineTo(144, 0); x.lineTo(236, 512); x.lineTo(20, 512); x.fill(); return new THREE.CanvasTexture(e); })();

  /* ---- kalender: terbuka rata, punggung di z = 0; tiap lembar punya bidang sendiri supaya bisa melengkung ---- */
  const BW = 2.6, BD = 1.3, TH = .0075, N = AKHIR, SEG = 12, book = new THREE.Group(), leaves = []; S.add(book);
  const lam = o => new THREE.MeshLambertMaterial(o), paper = lam({ color: '#f6ecd8' }), red = lam({ color: '#12525a' });
  for (let k = 0; k <= N; k++) {
    const g = new THREE.Group(), hard = k == 0 || k == N, bw = BW + (hard ? .07 : 0), bd = BD + (hard ? .035 : 0);
    const bG = new THREE.BoxGeometry(bw, bd, TH - (hard ? 0 : .0012), 1, SEG, 1).translate(0, bd / 2, 0), fG = new THREE.PlaneGeometry(k ? BW - .03 : bw, k ? BD - .015 : bd, 1, SEG).translate(0, BD / 2, TH / 2 + .0006), rG = new THREE.PlaneGeometry(BW - .03, BD - .015, 1, SEG).rotateX(Math.PI).translate(0, BD / 2, -TH / 2 - .0006);
    const b = new THREE.Mesh(bG, hard ? red : paper), f = new THREE.Mesh(fG, paper), r = new THREE.Mesh(rG, paper); b.castShadow = b.receiveShadow = f.receiveShadow = r.receiveShadow = true; g.add(b, f, r); book.add(g);
    leaves.push({ g, b, f, r, hard, B: 0, f0: 0, geo: [bG, fG, rG].map(q => ({ q, p: q.attributes.position.array.slice(), n: q.attributes.normal.array.slice() })) });
  }
  const tekuk = (l, B) => { // B = lengkung total dari punggung ke ujung lembar
    if (Math.abs(B) < .002) B = 0; if (B == l.B) return; l.B = B;
    for (const { q, p, n } of l.geo) { const P = q.attributes.position.array, M = q.attributes.normal.array; for (let i = 0; i < P.length; i += 3) { const s = p[i + 1], t = clamp(s / BD, 0, 1.03), a = B * t * t, y = s * (1 - a * a * .1), z = B * s * t * t / 3 * (1 - a * a * .07); P[i + 1] = y - Math.sin(a) * p[i + 2]; P[i + 2] = z + Math.cos(a) * p[i + 2]; M[i + 1] = n[i + 1] * Math.cos(a) - n[i + 2] * Math.sin(a); M[i + 2] = n[i + 1] * Math.sin(a) + n[i + 2] * Math.cos(a); } q.attributes.position.needsUpdate = q.attributes.normal.needsUpdate = true; }
  };
  const PK = SMALL ? .4 : .58;
  const cover = () => K.sampul(to);
  gantiSampul = () => { cover(); panel(); }; addEventListener('hashchange', () => { if (SURAT.isi) return; readName(); gantiSampul(); });

  /* ---- buku pembuka ---- */
  const SEMUA = { ...PAGES[0], sun: ['#fff9ec', 2.2], hemi: ['#ffffff', '#6f9a8c', 1.8] }; // cahaya lebih netral supaya warna tiap bulan apa adanya
  const suara = { jatuh: () => { SND.fx('jatuh'); getar(12); }, muncul: (x, r) => SND.muncul(x, r) };
  const K = kitab({ S, lam, tex, bidang, floor, kecil: SMALL, reduce, suara }); let antre = null, pernahDekat = false; const TEGAK = () => cam.aspect < .8;
  K.saatFokus = k => { if (page) return; SND.fx('tik'); getar(4); const x = $('next').querySelector('span'); x.textContent = 'Masuk ' + months[k - 1]; $('next').setAttribute('aria-label', x.textContent); };
  book.visible = false;
  function ke(n) { // semua perpindahan yang melewati buku pembuka: buka, tutup, masuk ke satu bulan, kembali ke semua bulan
    if (K.jalan) { antre = n; return; } antre = null; hint(false); const baru = SND.mulai(page); if (baru) suaraUI();
    if (!page && !semua) { semua = true; SND.dariSampul = 1; SND.fx('balik', 3); pernahDekat = false; K.bukaBuku(); panel(); return; }
    if (!page && n < 0) { semua = false; SND.fx('balik', 3); K.tutupBuku(); panel(); return; }
    if (!page) { page = n; getar(8); panel(); SND.halaman(n); SND.fx('lipat'); pos = n; vel = 0; nav = null; K.sorot = 0; K.pilih(n); scene(n); zt = 1; yt = 0; return; }
    const m = page, asal = cur, c0 = pilihan(PAGES[m]); page = 0; SND.halaman(0); SND.fx('lipat'); nav = null; vel = 0; pos = m; zt = 1; yt = 0; tungguSelam = 0;
    K.naik(m, () => { K.ganti = false; book.visible = false; asal.mode = 'tutup'; asal.g.visible = false; asal.on = 0; asal.items.forEach(y => y.a = 0); if (antre != null) ke(antre); }); panel();
    if (asal.mode != 'tutup') { asal.mode = 'sisakan'; asal.clock = 0; for (const y of asal.items) { y.inti = m < 13 && c0.includes(y.i); y.from = y.a; y.wait = (1 - y.rank) * .2; y.dur = y.it.g ? .9 : .5; } } // potongan yang ada di petak tetap berdiri
    cur = make(0); for (const s of scenes.values()) if (s != cur && s != asal) tutup(s); cur.mode = 'lanskap'; for (const y of cur.items) { y.from = 1; y.muat = y.mt; y.tepi = hias(y.it); } // pemandangannya naik lagi sambil panggungnya mengecil
  }

  /* ---- adegan ---- */
  const scenes = new Map(), queue = []; let cur = null;
  function make(n) { // daftar kerja, dilukis satu per satu supaya layar tidak tersendat
    if (scenes.has(n)) { const s = scenes.get(n); scenes.delete(n); scenes.set(n, s); return s; }
    const P0 = PAGES[n], g = new THREE.Group(), s = { n, g, items: [], mode: 'tutup', clock: 0, on: 0, junk: [], art: null, ready: false, sisa: 0, kurang: 0 }; g.visible = false; S.add(g); scenes.set(n, s);
    const tugas = (j, a, f) => { s.sisa++; const t = KANTOR.kerja(j, a, r => { f(r); if (!--s.sisa) selesaikan(s); }); t.s = s; queue.push(t); }, inti = n ? pilihan(P0) : [];
    if (n) tugas('halaman', { n, PK }, r => { s.art = [lam({ map: tex(r.a) }), lam({ map: tex(r.ed) })]; s.junk.push(...s.art, ...s.art.map(m => m.map)); pasang(s); });
    s.kurang = inti.length; P0.p.map((it, i) => [it, i, inti.includes(i)]).sort((a, b) => b[2] - a[2] || b[0].z - a[0].z).forEach(([it, i, x]) => tugas('potong', { n, i, max: it.g && it.w > 5000 ? (SMALL ? 1400 : 2048) : (SMALL ? 1100 : 1900), QK: KANTOR.QK }, r => { potong(s, it, i, r); if (x) s.kurang--; })); taman(s); return s; // yang tampil di lingkaran didahulukan, supaya bisa langsung masuk
  }
  function taman(s) { // benda kecil dan lukisan lantai di sekeliling buku; menyusul setelah panggungnya, jadi tidak menahan halaman
    const n = s.n, K1 = SMALL ? .3 : .44, atlas = susunAtlas(n, K1), k = SMALL ? .075 : .125, titip = (j, a, f) => { const t = KANTOR.kerja(j, a, f); t.s = s; queue.push(t); }; let lt = null, at = null;
    const jadi = () => { if (!lt || !at) return; s.taman = hidupkan({ isi: TAMAN[n], atlas, peta: at.cv, tex: at.t, texLantai: lt, LANTAI, lam, glowTex, nyala: PAGES[n].star ? .2 : 0, reduce, tembus: KANTOR.tembus }); s.junk.push({ dispose: s.taman.buang }); s.g.add(s.taman.g); };
    if (OREN[n]) { const KO = SMALL ? .46 : .62; titip('oren', { n, K: KO }, r => { s.orenBahan = { t: tex(r.a), L: susunLembar(OREN[n], KO) }; pasangOren(s); }); }
    titip('lantai', { n, k }, r => { lt = tex(r.a); jadi(); }); titip('atlas', { n, K: K1 }, r => { at = { t: tex(r.a), cv: r.cv }; jadi(); });
  }
  const pasangOren = s => { if (!s.ready || !s.orenBahan || s.oren) return; const { t, L } = s.orenBahan; s.oren = hidupkanOren({ n: s.n, s, L, tex: t, lam, glowTex, nyala: PAGES[s.n].star ? .2 : 0, reduce, alat }); s.junk.push({ dispose: s.oren.buang }); };
  const PO = new THREE.Vector3(), alat = { meong: (jenis, v, r) => SND.meong(jenis, v, r), bunyi: (n, v, r) => SND.bunyi(n, v, r), kata, serpih: (k, m = 1) => { k.getWorldPosition(PO); PO.y += .25; for (let i = 0; i < m; i++) serpih(PO, ['#ffd45e', '#ffffff', '#ff7a5f', '#7fd0be']); }, petunjuk: t => { hint(!!t, t || undefined); clearTimeout(cacah.t); if (t) cacah.t = setTimeout(() => hint(false), 2600); }, guncang: v => { guncang = Math.max(guncang, v); getar(v > .6 ? [40, 30, 90] : 14); }, kilat: v => { fl = Math.max(fl, v); }, lengkap: () => CATATAN.lengkap, kurang: () => `Masih ada ${12 - CATATAN.n} Oyen yang belum ketemu`, masuk: () => PAGES[page].end && go(AKHIR) }; let guncang = 0;
  const selesaikan = s => { const P0 = PAGES[s.n]; if (P0.beam) sorot(s, P0.beam); s.items.sort((a, b) => a.it.z - b.it.z).forEach((y, i, A) => y.rank = A.length > 1 ? i / (A.length - 1) : 0); s.ready = true; ukurMuat(s); pasangOren(s); if (P0.album) { s.foto = pasangFoto({ s, lam, reduce, kecil: ALBUM.kecil, alat }); s.junk.push({ dispose: s.foto.buang }); s.foto.isi(ALBUM.kini, ALBUM.st != 'ada'); } };
  const segarkan = () => { for (const s of scenes.values()) if (s.foto) s.foto.isi(ALBUM.kini, ALBUM.st != 'ada'); }; // album yang dibuka berganti
  let siaga = 0; // halaman yang dilukis duluan karena sebentar lagi dibuka
  const buang = () => { // hapus adegan yang lembarnya sudah tertimbun
    if (scenes.size > (SMALL ? 3 : 4)) for (const [k, o] of scenes) { if (scenes.size <= (SMALL ? 3 : 4)) break; if (!k || k == siaga || o == cur || o.mode != 'tutup' || (page ? Math.abs(k - page) < 2 || Math.abs(k - pos) < 2 : k < 2 || (K.e > 0 && k == K.n))) continue; S.remove(o.g); o.junk.forEach(j => j.dispose()); for (let q = queue.length; q--;) if (queue[q].s == o) { KANTOR.batal(queue[q]); queue.splice(q, 1); } if (o.art) for (const l of leaves) { if (l.f.material == o.art[0]) l.f.material = paper; if (l.r.material == o.art[1]) l.r.material = paper; } scenes.delete(k); }
  };
  const pasang = s => { if (!s.n || !s.art) return; leaves[s.n - 1].r.material = s.art[1]; leaves[s.n].f.material = s.art[0]; };
  function potong(s, it, i, q) {
    const t = tex(q.a, q.wide), hinge = new THREE.Group(), piv = new THREE.Group(), sk = it.sk || 1, geo = bidang(q, sk, it.g ? (q.wide ? 44 : 12) : 1), cy = it.pv ? 0 : q.h * sk / 2;
    if (it.g) { const P3 = geo.attributes.position, U3 = geo.attributes.uv; for (let v = 0; v < P3.count; v++) { const X = P3.getX(v) + it.x; P3.setZ(v, .03 * X * X); if (q.wide) U3.setX(v, U3.getX(v) * 2 - .5); } } q.w *= sk; q.h *= sk; // latar melengkung memeluk panggung
    const m = lam({ map: t, side: THREE.DoubleSide, transparent: !!it.op, opacity: it.op || 1, depthWrite: !it.op, alphaTest: it.op ? .02 : .5, alphaToCoverage: !it.op }), a = new THREE.Mesh(geo, m); a.position.y = cy; a.castShadow = !it.nos && !(it.g && it.z < -1.6); a.receiveShadow = !it.op && it.z > -2; if (it.op) m.fog = false; if (it.g) m.clippingPlanes = floor; piv.add(a); s.junk.push(t, m, geo);
    if (it.a && /lit|kilat/.test(it.a[0])) { m.emissive.set('#fff'); m.emissiveMap = t; m.emissiveIntensity = .22; }
    if (q.ed) { const te = tex(q.ed), me = lam({ clippingPlanes: it.g ? floor : null, map: te, color: '#d8c6a6', alphaTest: .5, side: THREE.DoubleSide }); const gb = lapis(geo), b = new THREE.Mesh(gb, me); b.position.y = cy; piv.add(b); s.junk.push(te, me, gb); }
    const gl = (it.gl || []).map(([x, y, r, col, o]) => { // cahaya menempel sejajar potongannya
      const sm = new THREE.MeshBasicMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }), R = r / 500 * sk, gg = new THREE.PlaneGeometry(R, R, it.g ? 14 : 1, 1), gx = (x - it.w / 2) / 1000 * sk, gp = gg.attributes.position; if (it.g) for (let v = 0; v < gp.count; v++) gp.setZ(v, .03 * (gp.getX(v) + gx + it.x) ** 2);
      const sp = new THREE.Mesh(gg, sm); sp.position.set(gx, it.pv ? 0 : (it.h - y) / 1000 * sk, .03); piv.add(sp); s.junk.push(sm, gg); return { sm, o };
    });
    hinge.position.set(it.x, 0, it.z); hinge.visible = false; piv.position.set(0, it.y / 1000 + (it.pv ? q.h / 2 : 0), 0); hinge.add(piv); s.g.add(hinge);
    const y = { it, i, hinge, piv, y0: piv.position.y, a: 0, from: 0, wait: 0, dur: .8, hop: 0, hv: 0, hov: 0, muat: 1, mt: 1, rank: 0, tepi: 1, gl, m, w: q.w, h: q.h + it.y / 1000, cv: q.cv }; s.items.push(y); a.userData = { y, s };
  }
  function sorot(s, col) { for (const [x, r] of [[-1.5, .42], [1.5, -.42], [0, 0]]) { const m = new THREE.MeshBasicMaterial({ map: beamTex, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }), g = new THREE.PlaneGeometry(1.8, 3.8); g.translate(0, -1.9, 0); const b = new THREE.Mesh(g, m); b.position.set(x, 3.5, -.95); b.rotation.z = r; s.g.add(b); (s.beams = s.beams || []).push({ b, m, r }); s.junk.push(m, g); } }
  // rombongan orang di samping: tampil utuh atau tidak sama sekali
  const V = new THREE.Vector3();
  function ukurMuat(s) { const tepi = PHONE.matches ? 9 : 2 * free.w - 1; for (const y of s.items) { if (!y.it.or) continue; const [l, r] = [-1, 1].map(k => { const x = y.it.x + k * y.w * .47; V.set(x, .25, y.it.z + .03 * x * x).project(diam); return V.x; }); y.mt = l > -.97 && r < .97 && !(l < tepi && r > tepi - .01) ? 1 : 0; } } // tidak terpotong tepi layar maupun panel

  /* ---- partikel suasana ---- */
  const NP = SMALL ? 130 : 240, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pr = []; for (let i = 0; i < NP; i++) { pp.set([(Math.random() - .5) * 6, Math.random() * 3.2, Math.random() * 3.6 - 2.2], i * 3); pr.push(Math.random()); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); const pm = new THREE.PointsMaterial({ size: .02, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }), pts = new THREE.Points(pg, pm); pts.frustumCulled = false; S.add(pts);
  const rg = new THREE.BufferGeometry(), rp = new Float32Array(NP * 6); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rm = new THREE.LineBasicMaterial({ color: '#eaf4ff', transparent: true, opacity: 0, fog: false }), rain = new THREE.LineSegments(rg, rm); rain.frustumCulled = false; S.add(rain);
  const FX = { conf: [.28, .032, ['#ffd45e', '#ffffff', '#ff5a4f', '#4fb3ff', '#7fe0a2']], abu: [.1, .018, ['#f0d0a8', '#6a4a3a', '#ff9a4a']], bara: [-.42, .022, ['#ffb03a', '#ff7a2c', '#ffe08a']], glow: [-.06, .02, ['#ffe2a0', '#fff6dc']], kertas: [.16, .03, ['#ffffff', '#fff4d8', '#d8f0e4']] }; let fx = '';
  // serpihan kertas saat potongan diketuk
  const NB = 42, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.034, .022), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), NB), bd = [], O = new THREE.Object3D(); bits.frustumCulled = false; bits.count = 0; S.add(bits);
  const serpih = (p, cols) => { if (reduce) return; for (let i = 0; i < 14; i++) { if (bd.length >= NB) bd.shift(); const a = Math.random() * TAU; bd.push({ p: p.clone(), v: new THREE.Vector3(Math.cos(a) * (.3 + Math.random() * .5), .9 + Math.random() * .8, .25 + Math.random() * .5), r: Math.random() * 6, w: (Math.random() - .5) * 14, t: 0, c: cols[i % cols.length] }); } };

  /* ---- kamera dan sentuhan ---- */
  let vw = 0, vh = 0, yaw = 0, yt = 0, px = 0, py = 0, drag = null, zoom = 1, zt = 1, off = { x: 0, y: 0 }, ofs = null, pose = { o: 6, sampul: null, semua: null }, bid = null;
  const letak = (cm, yw, D, eL, ty = .8, tz = -.15) => { cm.position.set(Math.sin(yw) * Math.cos(eL) * D, ty + Math.sin(eL) * D, tz + Math.cos(yw) * Math.cos(eL) * D); cm.lookAt(0, ty, tz); };
  const fit = () => {
    const ubah = vw != innerWidth || vh != innerHeight; if (ubah) { vw = innerWidth; vh = innerHeight; renderer.setSize(vw, vh, false); }
    cam.aspect = diam.aspect = vw / vh; const t = Math.tan(cam.fov * Math.PI / 360), P = cam.aspect < 1, d = (w, h) => Math.max(h / 2 / t / free.h, w / 2 / t / cam.aspect / free.w);
    const lama = !ubah && page && pose.sampul ? pose : 0; pose = { o: d(P ? 2.95 : 4.75, P ? 2.9 : 3.85) + .15, sampul: !ubah && (page || semua) && pose.sampul ? pose.sampul : bidik('sampul', elevasi.sampul, t, cam.aspect, free), semua: lama ? lama.semua : bidik('semua', elevasi.semua, t, cam.aspect, free), dekat: lama ? lama.dekat : bidik('dekat', elevasi.dekat, t, cam.aspect, free) }; cam.updateProjectionMatrix(); { const o = [(1 - free.w) / 2 * vw, (1 - free.h) / 2 * vh]; if (!ofs || ubah) ofs = { sampul: o, semua: o, page: o }; ofs[page ? 'page' : semua ? 'semua' : 'sampul'] = o; }
    diam.setViewOffset(vw, vh, (1 - free.w) / 2 * vw, (1 - free.h) / 2 * vh, vw, vh); letak(diam, 0, pose.o, .262); diam.updateMatrixWorld(); diam.updateProjectionMatrix(); for (const s of scenes.values()) if (s.ready) ukurMuat(s);
  };
  const G = $('gl'), ray = new THREE.Raycaster(), ptn = new THREE.Vector2(), jari = new Map(); let cubit = 0, ingin = null;
  const kecilDi = () => { const q = cur && cur.taman && cur.taman.kena(ray); return q && { y: { hv: 0, hop: 0, it: { x: q.t.x || 0, z: -9 }, i: q.t.i }, kecil: q.t, p: q.p }; }; // benda kecil di sekeliling buku
  const kena = (x, y) => { // potongan yang benar-benar terlihat di titik itu
    if (!cur || !page) return null; ptn.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ptn, cam);
    for (const h of ray.intersectObject(cur.g, true)) { const u = h.object.userData; if (!u.y || !h.uv || !u.y.hinge.visible) continue; if (u.y.it.g && u.y.it.w > 5000) return null; if (KANTOR.tembus(u.y.cv, h.uv)) return { y: u.y, p: h.point }; } return kecilDi();
  };
  const orenDi = (x, y) => { const o = cur && page && cur.oren; if (!o) return null; for (let i = -1; i < 8; i++) { const r = i < 0 ? 0 : 10; ptn.set((x + Math.cos(i * TAU / 8) * r) / vw * 2 - 1, 1 - (y + Math.sin(i * TAU / 8) * r) / vh * 2); ray.setFromCamera(ptn, cam); const p = o.kena(ray); if (p) return p; } return null; }; // Oyen didahulukan, dengan sedikit kelonggaran
  const fotoDi = (x, y) => { const f = cur && page && cur.foto; if (!f) return null; ptn.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ptn, cam); return f.kena(ray); };
  const bukaFoto = r => { cur.foto.colek(r.o); getar(6); if (r.o.no >= 0) { SND.fx('tik'); return ALBUM.lihat(r.o.no); } SND.bunyi('kayu', .4); const t = { muat: 'Fotonya masih dimuat', kosong: 'Fotonya menyusul', gagal: 'Albumnya gagal dimuat' }[ALBUM.st]; if (t) alat.petunjuk(t); };
  const petakDi = (x, y) => { ptn.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ptn, cam); return K.kena(ray); };
  G.onpointerdown = e => { if (!page && semua && !K.jalan) { const n = petakDi(e.clientX, e.clientY); K.sorot = n; if (n) make(n); } jari.set(e.pointerId, e); if (jari.size == 2) { const [a, b] = [...jari.values()]; cubit = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) * zt; drag = null; return; } drag = { x: e.clientX, y0: e.clientY, x1: e.clientX, y: yt, m: 0, t: e.timeStamp }; try { G.setPointerCapture(e.pointerId); } catch {} };
  G.onpointermove = e => {
    if (jari.has(e.pointerId)) jari.set(e.pointerId, e); if (e.pointerType == 'mouse') { px = e.clientX / vw - .5; py = e.clientY / vh - .5; ingin = drag ? null : [e.clientX, e.clientY]; }
    if (jari.size == 2) { const [a, b] = [...jari.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); const z = cubit / Math.max(40, d); if (!page && semua && TEGAK()) { const v = z > 1.18 ? 0 : z < .85 ? 1 : K.dekatT; if (v != K.dekatT) { K.dekatT = v; panel(); } return; } zt = clamp(z, .56, 1); return; }
    if (drag) { const k = e.clientX - drag.x; drag.x1 = e.clientX; if (Math.abs(k) > 6) { drag.m = 1; hint(false); } if (!page && K.dekatT) { const x0 = drag.px ?? drag.x; K.tahan(true); K.putar((e.clientX - x0) / vw * 1.42, (e.timeStamp - (drag.pt ?? drag.t)) / 1000); drag.px = e.clientX; drag.pt = e.timeStamp; } else if (page || semua) { const v = drag.y - k / (vw * (page ? .9 : 2.4)); yt = Math.abs(v) > .5 ? Math.sign(v) * (.5 + (Math.abs(v) - .5) * .25) : v; } }
  };
  G.onpointerup = e => {
    jari.delete(e.pointerId); const d = drag; drag = null; if (d && d.px != null) K.tahan(false); if (!d) return; const dx = e.clientX - d.x, ms = e.timeStamp - d.t;
    if (d.m) { if (page && e.pointerType != 'mouse' && ms < 380 && Math.abs(dx) > 46 && Math.abs(dx) > 1.6 * Math.abs(e.clientY - d.y0)) { yt = 0; go(sebelah(dx < 0 ? 1 : -1), 1); } return; }
    if (!page) { if (!semua) return go(1); let n = K.jalan ? 0 : petakDi(e.clientX, e.clientY); for (let i = 0; !n && !K.jalan && i < 8; i++) n = petakDi(e.clientX + Math.cos(i * TAU / 8) * 11, e.clientY + Math.sin(i * TAU / 8) * 11); if (n) return go(n); /* celah tipis di antara potongan tetap dihitung kena */ petakDi(e.clientX, e.clientY); if (K.jalan) return; const q = kecilDi(); if (q) colek(q); return; } hint(false); const po = orenDi(e.clientX, e.clientY); if (po) { if (cur.oren.ketuk()) { serpih(po, ['#ffb84d', '#fff3df', '#ffffff', '#f09a45']); getar(8); ketemu(page); } return; } const pf = fotoDi(e.clientX, e.clientY); if (pf) return bukaFoto(pf); const h = kena(e.clientX, e.clientY); if (!h) return; if (page == 9 && cur.oren && cur.oren.gunung && h.y.it.w && /^-1\.(08|35)$/.test(h.y.it.z) && h.y.it.x == 0) { cur.oren.gunung(h.p); serpih(h.p, ['#ff7a2c', '#5a4650', '#ffd45e']); return; } if (h.kecil) return colek(h); h.y.hv = 5; serpih(h.p, [...PAGES[page].sky, '#ffffff', '#ffd45e']); SND.ketuk(h.y.it.x, h.y.i); getar(5);
  };
  const colek = h => { h.kecil.hv = 5.5; serpih(h.p, [...(page ? PAGES[page] : SEMUA).sky, '#ffffff', '#ffd45e']); SND.ketuk(h.p.x, h.kecil.i); getar(5); };
  G.onpointercancel = e => { jari.delete(e.pointerId); if (drag && drag.px != null) K.tahan(false); drag = null; }; G.onpointerleave = () => { ingin = null; K.sorot = 0; px = py = 0; };
  G.addEventListener('wheel', e => { e.preventDefault(); if (page || semua) zt = clamp(zt * Math.exp(e.deltaY * .0012), .56, 1); }, { passive: false }); G.addEventListener('dblclick', () => { zt = zt < .9 ? 1 : .68; });

  for (const j of ['pointerover', 'focusin']) $('seg').addEventListener(j, e => { const i = [...$('seg').querySelectorAll('button')].indexOf(e.target); if (!page && semua) { K.sorot = i < 12 ? i + 1 : 0; if (i >= 0) make(i + 1); } }); for (const j of ['pointerleave', 'focusout']) $('seg').addEventListener(j, () => K.sorot = 0);

  /* ---- jalan ---- */
  const C1 = new THREE.Color(), Q = Math.PI / 2, fogC = new THREE.Color(); let T0 = 0, fl = 0, mood = 0, moodL = 0, moodJ = 9, angkat = 0, intip = 0, tungguSelam = 0, petunjuk = 0, awal = reduce ? 0 : 1, sela2 = 0;
  const lerpC = (o, h, k) => o.lerp(C1.set(h), k), backOut = t => 1 + 2.15 * (t - 1) ** 3 + 1.15 * (t - 1) ** 2, naikHalus = t => 1 - (1 - t * t * (3 - 2 * t)) ** 1.7; // latar: berangkat pelan, sampai pelan
  const hias = it => semua && it.z > -2 ? 0 : 1; // hiasan di sekitar buku rebah saat kipasnya membentang; gunung dan mataharinya tetap di belakang
  const buka = (s, mundur) => { s.mode = 'buka'; s.clock = 0; let k = 0; const nanti = nav ? Math.max(0, Math.abs(nav.b - pos) - .42) / nav.sp : 0; for (const y of s.items) { y.from = y.a; if (y.a < .01) { y.muat = y.mt; y.tepi = hias(y.it); } y.wait = y.it.g && y.it.z < -1.6 ? y.rank * .4 : nanti + (mundur && !y.it.g ? 1 - y.rank : y.rank) * .62; y.dur = y.it.g ? 1.1 : .82; y.bunyi = !y.it.g && !y.it.nos && k++ % 2 == 0; } s.lama = Math.max(...s.items.map(y => y.wait + y.dur)) + .05; };
  const tutup = s => { if (s.mode == 'tutup') return; s.clock = 0; for (const y of s.items) { y.from = y.a; y.wait = (1 - y.rank) * .14 + (y.it.g ? .1 : 0); y.dur = y.it.g ? 1 : .42; } s.mode = !s.n && K.jalan ? 'lanskap' : 'lipat'; }; // pemandangan pembuka turun mengikuti selaman, bukan jam sendiri
  function scene(n) { if (n == siaga) siaga = 0; const old = cur; cur = make(n); if (n && !K.dalam) tungguSelam = 1e-4; for (const s of scenes.values()) if (s != cur) tutup(s); if (cur.mode == 'lipat') cur.clock = 9; if (old && old != cur && n && old.n) SND.fx('lipat'); zt = 1; if (reduce) { drain(cur); for (const s of scenes.values()) for (const y of s.items) y.a = 0; } pasang(cur); }
  function tick(dt) {
    T0 += dt; const t = T0;
    // lembar berjalan dengan kecepatan tetap yang dipercepat halus, jadi aman kalau tujuan diganti di tengah jalan
    if (nav) {
      if (nav.hold > 0) nav.hold -= dt; else if (!cur.n || cur.art) { const d = nav.b - pos, vt = Math.sign(d) * nav.sp; if (!nav.bunyi) { nav.bunyi = 1; SND.fx('balik', nav.rapat ? 1 : Math.abs(d)); } vel += clamp(vt - vel, -11 * dt, 11 * dt); pos += vel * dt; if ((nav.b - pos) * Math.sign(d) <= 0 && vel * d >= 0) { pos = nav.b; vel = 0; nav = null; SND.fx('jatuh'); getar(12); } }
    }
    // menyelam langsung mulai dengan miniaturnya; begitu panggung aslinya selesai dilukis, keduanya ditukar di tempat yang sama
    if (tungguSelam) { if (cur.art && !cur.kurang) { tungguSelam = 0; const inti = pilihan(PAGES[cur.n]); cur.mode = 'tahan'; cur.clock = 0; for (const y of cur.items) { y.muat = y.mt; y.a = inti.includes(y.i) ? 1 : 0; } book.visible = true; K.ganti = true; SND.fx('balik', 1); K.selam(() => { SND.fx('jatuh'); getar(12); if (antre != null) { const q = antre; antre = null; go(q); } }); } }
    K.tumpukan = [(N - pos + 1) * TH, pos * TH]; K.tick(dt, t); if (!page) K.kerjakan(semua || !K.kosong ? 7 : 0); const eK = K.e; if (cur.mode == 'tahan' && K.z > .36 && cur.ready) { buka(cur); for (const y of cur.items) if (y.a > .5) y.bunyi = 0; } if (page || K.z > 0) { K.tempat(book, 1); const s = cur.n ? cur : scenes.get(K.n); if (s) K.tempat(s.g); }
    if (!page && antre != null && !K.jalan) { const n = antre; antre = null; ke(n); } if (!page && semua && K.terbuka && !K.jalan && K.siapPutar) {
      if (!pernahDekat && TEGAK()) { pernahDekat = true; K.fokusKe(K.n > 0 && K.n < 13 ? K.n : 1); K.dekatT = 1; panel(); } if (K.dekatT && !TEGAK()) { K.dekatT = 0; panel(); } // di layar tegak: setengah lingkarannya terlihat utuh dulu, lalu mendekat dan bisa diputar
      if (!petunjuk) { petunjuk = 1; setTimeout(() => !page && semua && hint(true, TEGAK() ? 'Putar lingkarannya, ketuk bulannya' : 'Ketuk bulan yang mau dibuka'), 900); setTimeout(() => !page && hint(false), 7000); } }
    const dekat = !tungguSelam && !(cur.n && !K.dalam) && !nav || (nav && nav.hold <= 0 && Math.abs(nav.b - pos) < (nav.rapat ? 1.68 : .84)); if (cur.mode == 'tutup' && cur.ready && dekat) buka(cur, nav && nav.b < pos); // adegan baru ikut naik selagi lembarnya masih membalik
    if (cur.mode == 'buka' && cur.clock > cur.lama) { cur.mode = 'terbuka'; if (page && !hinted) { hinted = true; setTimeout(() => page && hint(true, 'Geser buat lihat sekeliling, ketuk kertasnya'), 900); setTimeout(() => hint(false), 8000); } }
    // mengintip: sampul sedikit terangkat saat tombol disorot
    intip += ((!page && !semua && ['next', 'tamu', 'nanti', 'gb'].some(i => $(i).matches(':hover,:focus-visible')) ? 1 : 0) - intip) * Math.min(1, dt * 7); K.intip = reduce ? 0 : intip;
    leaves.forEach((l, k) => {
      { const d = Math.abs(k - pos), dalam = d > 2.2; l.f.visible = l.r.visible = !dalam; l.b.renderOrder = l.f.renderOrder = l.r.renderOrder = Math.round(d) - 20; } // lembar yang tertimbun: gambarnya tidak perlu, dan tumpukan digambar dari yang paling atas
      const tempel = (k == ALBUMKE - 1 || k == ALBUMKE) && !adaAlbum(), f = inOut(clamp(tempel ? (pos - ALBUMKE + 1) / 2 : pos - k)), yb = (N - k + .5) * TH, yf = (k + .5) * TH; l.g.rotation.x = -Q + Math.PI * f; l.g.position.set(0, yb + (yf - yb) * f + Math.sin(f * Math.PI) * .02, 0);
      const w = dt > 0 ? (f - l.f0) / dt : 0; l.f0 = f; const B = reduce ? 0 : clamp(-w * (l.hard ? .05 : .42), -.85, .85) * Math.sin(f * Math.PI); l.bl = (l.bl || 0) + (B - (l.bl || 0)) * Math.min(1, dt * 16); tekuk(l, l.bl);
    });
    const back = (N - pos) * TH, front = pos * TH;
    if (ingin && !page) { if (++sela2 % 4 == 0) { const n = semua && !K.jalan ? petakDi(...ingin) : 0; if (semua) K.sorot = n; G.style.cursor = n || !semua ? 'pointer' : 'grab'; } } else if (ingin && ++sela2 % 4 == 0 && !nav) { const o = orenDi(ingin[0], ingin[1]), pf = o ? null : fotoDi(ingin[0], ingin[1]), h = o || pf ? null : kena(ingin[0], ingin[1]); if (cur.foto) for (const q of cur.foto.slot) q.sorot = pf && pf.o == q ? 1 : 0; cur.sorot = h && h.y.it.z > -2 ? h.y : null; G.style.cursor = o || pf || cur.sorot || !page ? 'pointer' : 'grab'; } else if (!ingin) { cur.sorot = null; if (cur.foto) for (const q of cur.foto.slot) q.sorot = 0; }
    // adegan
    for (const s of scenes.values()) {
      if (s.mode == 'tutup') { if (s.g.visible) { s.g.visible = false; } continue; } s.g.visible = true; s.clock += dt; let sisa = 0; const diam2 = s == cur && !nav && (!s.n || K.dalam) ? 1 : 0; s.on += (diam2 - s.on) * Math.min(1, dt * 2.6);
      for (const y of s.items) {
        const it = y.it, u = clamp((s.clock - y.wait) / y.dur);
        if (s.mode == 'buka') { y.a = y.from + (1 - y.from) * (reduce ? 1 : it.g ? naikHalus(u) : backOut(u)); if (y.bunyi && u > .12) { y.bunyi = 0; SND.muncul(it.x, y.rank); } } else if (s.mode == 'lipat') y.a = y.from * (reduce ? 0 : 1 - u * u * (3 - 2 * u)); else if (s.mode == 'sisakan') y.a = y.inti ? y.from + (1 - y.from) * Math.min(1, u) : y.from * (1 - u * u * (3 - 2 * u)); else if (s.mode == 'lanskap') y.a = y.from * (1 - smooth(clamp((K.z - .06 - (1 - y.rank) * .22) / .56))); else if (s.mode != 'tahan') y.a = 1;
        y.muat += ((/lipat|sisakan/.test(s.mode) ? Math.min(y.mt, y.muat) : y.mt) - y.muat) * Math.min(1, dt * 8); /* yang tersembunyi tidak ikut muncul saat adegannya melipat */ if (!s.n) y.tepi = reduce ? hias(it) : clamp(y.tepi + (hias(it) ? 1 : -1) * dt / .8); const a = y.a * (it.or ? y.muat : 1) * (s.n ? 1 : smooth(y.tepi)); y.hinge.visible = a > .004; if (y.hinge.visible) sisa++; else continue; const h = y.hinge, g = y.piv, base = it.g ? 0 : it.z < 0 ? back : front;
        if (it.g) { h.position.y = -(1 - Math.min(a, 1)) * (y.h + .1); h.position.z = it.z - (s.mode == 'lipat' ? .03 * smooth(clamp(s.clock * 3)) : 0); h.rotation.x = 0; } else { h.position.y = base + .002; h.rotation.x = (it.z < -.35 ? 1 : -1) * (1 - a) * Q * .97; h.scale.set(1, clamp(a * 5), 1); if (s.n && s.n == K.n && !K.dalam && s.n < 13) { const q = 1 - smooth(eK), mn = K.mini(it), k = 1 + (mn.s - 1) * q; h.rotation.order = 'YXZ'; h.position.set(it.x + (mn.x - it.x) * q, base * K.tebal + .002 * (1 - q), it.z + (mn.z - it.z) * q); h.scale.set(k, k * clamp(a * 5), k); h.rotation.y = 0; h.rotation.x -= rebah * q; } else { h.position.x = it.x; h.position.z = it.z; h.rotation.y = 0; } } // rebah ke arah punggung buku, lalu masuk ke sela halaman
        y.hov += ((cur.sorot == y ? 1 : 0) - y.hov) * Math.min(1, dt * 10); y.hv += (-y.hop * 190 - y.hv * 7) * dt; y.hop += y.hv * dt; g.rotation.z = y.hop * .35; const hz = 1 + y.hov * .025;
        if (y.gx) h.position.x += y.gx; if (y.redup) h.scale.y *= 1 - y.redup;
        const n = it.a, act = reduce ? 0 : s.on, v = n ? Math.sin(t * n[2] + y.i * 1.7) : 0; g.position.y = y.y0; g.position.x = 0; g.scale.set(hz, hz * (1 + y.hop * .25), 1); let gk = .92 + .08 * Math.sin(t * 2 + y.i);
        if (n) switch (n[0]) { case 'sway': g.rotation.z += v * n[1] * act; break; case 'getar': g.rotation.z += v * n[1] * act * (Math.sin(t * 1.4) > .2 ? 1 : 0); break; case 'rock': g.rotation.z += v * n[1] * act; g.position.y += (1 + Math.cos(t * n[2] * 1.3)) * .012 * act; break; case 'bob': g.position.y += v * n[1] / 1000 * act; break; case 'heli': g.position.y += v * n[1] / 1000 * act; g.position.x = Math.sin(t * .5) * .16 * act; g.rotation.z += .03 * Math.cos(t * .5) * act; break; case 'drift': g.position.x = v * n[1] / 1000 * act; break; case 'pulse': g.scale.multiplyScalar(1 + v * n[1] * act); break; case 'bounce': g.position.y += Math.abs(v) * n[1] / 1000 * act; break; case 'hop': g.position.y += Math.max(0, v) * n[1] / 1000 * act; break; case 'lit': gk = .8 + .2 * Math.sin(t * n[2] * 2.3 + y.i) * Math.sin(t * n[2] * 3.7 + 1); y.m.emissiveIntensity = .16 + .16 * gk; g.scale.y *= 1 + (gk - .8) * .04 * act; break; case 'kilat': { const z = Math.sin(t * .9 * n[2] + y.i) * Math.sin(t * 5.3), k = z > .72 ? 1 : 0; y.m.emissiveIntensity = k ? 1.4 : .1; gk = k ? 1 : .06; if (k && s == cur && s.on > .7) { if (fl < .1) SND.fx('guntur'); fl = Math.max(fl, .55); } y.piv.visible = reduce || z > .45; break; } }
        const cg = s.n && s.n == K.n && !K.dalam ? smooth(clamp((eK - .45) / .5)) : 1; for (const q of y.gl) q.sm.opacity = q.o * clamp(a) ** 3 * gk * cg * (1 + (y.terang || 0)); // cahayanya menyala setelah panggungnya cukup besar
      }
      const naikT = s.mode == 'lanskap' ? 1 - clamp(K.z / .5) : s == cur && /buka|terbuka/.test(s.mode) && (!s.n || K.z > .62 || K.dalam) ? 1 : 0; if (s.taman) s.taman.tick(dt, t, naikT, 1 - smooth(clamp(K.f * 2.6)), 1 - smooth(clamp(K.dekat)));
      if (s.foto) s.foto.tick(dt, t, naikT, s == cur && !nav && !drag); if (s.oren) { s.po = reduce ? naikT : clamp((s.po || 0) + clamp(naikT - (s.po || 0), -dt / .5, dt / 1.5)); s.oren.tick(dt, t, s.po, front); }
      if (s.beams) for (const [i, b] of s.beams.entries()) { b.m.opacity = .3 * s.on; b.b.rotation.z = b.r + Math.sin(t * .5 + i * 2) * .12 * (reduce ? 0 : 1); }
      if (!s.n) { s.g.position.z = 1.5 * eK; s.g.scale.setScalar(1 + .16 * eK); if (s.mode == 'lanskap' && !K.jalan) { if (K.dalam) sisa = 0, s.mode = 'lipat'; else s.mode = 'terbuka'; } } // pemandangan ikut mendekat ke kamera
      if (s.mode == 'lipat' && !sisa) { s.mode = 'tutup'; s.g.visible = false; s.on = 0; for (const y of s.items) y.a = 0; }
    }
    // suasana berganti di tengah lembar
    if (K.jalan || !page) mood = (K.tuju ? K.z > .05 : K.z > .92) ? K.n : 0; else if (!nav || (nav.hold <= 0 && Math.abs(nav.b - pos) < .9)) mood = page; if (mood != moodL) { moodL = mood; moodJ = 0; } moodJ += dt; const M = !mood && semua ? SEMUA : PAGES[mood], k = reduce || T0 < .1 ? 1 : 1 - Math.exp(-dt * (K.jalan ? 2.9 : 3.6) * smooth(clamp(moodJ / .6))), /* warnanya berangkat pelan */ U = sky.uniforms;
    lerpC(U.a.value, M.sky[0], k); lerpC(U.b.value, M.sky[1], k); lerpC(U.d.value, M.sky[2], k); lerpC(fogC, M.sky[2], k); S.fog.color.copy(fogC).lerp(C1.setRGB(1, .95, .82), reduce ? 0 : fl * .55); lerpC(ground.material.color, M.ground, k); lerpC(sun.color, M.sun[0], k); { const q = 1 - eK; sun.position.set(-2.6 + .4 * q, 4.6 + .8 * q, 4.2 - .3 * q); } sun.intensity += (M.sun[1] - sun.intensity) * k; lerpC(hemi.color, M.hemi[0], k); lerpC(hemi.groundColor, M.hemi[1], k); hemi.intensity += (M.hemi[2] - hemi.intensity) * k; U.st.value += ((M.star || 0) - U.st.value) * k; U.t.value = reduce ? 0 : t; fl *= Math.exp(-dt * 7); U.f.value = reduce ? 0 : fl;
    const want = nav || (cur.n && !K.dalam) ? '' : M.fx, isR = want == 'rain'; rm.opacity += ((isR ? .5 : 0) - rm.opacity) * Math.min(1, dt * 4); if (want && !isR && want != fx && pm.opacity < .06) { fx = want; pm.size = FX[fx][1]; for (let i = 0; i < NP; i++) { C1.set(FX[fx][2][i % FX[fx][2].length]); pc.set([C1.r, C1.g, C1.b], i * 3); } pg.attributes.color.needsUpdate = true; } pm.opacity += ((want == fx && fx ? .95 : 0) - pm.opacity) * Math.min(1, dt * 5); pts.visible = !reduce && pm.opacity > .02; rain.visible = !reduce && rm.opacity > .02;
    if (pts.visible && fx) { const f = FX[fx]; for (let i = 0; i < NP; i++) { let y = pp[i * 3 + 1] - f[0] * (.5 + pr[i]) * dt; if (y < .02) y = 3.2; if (y > 3.2) y = .02; pp[i * 3 + 1] = y; pp[i * 3] += Math.sin(t * (.6 + pr[i]) + i) * .0016; } pg.attributes.position.needsUpdate = true; }
    if (rain.visible) { for (let i = 0; i < NP; i++) { const L = (i * .618) % 1, x = (L - .5) * 7 + (i % 7) * .1, z = ((i * .377) % 1) * 4 - 2.4, y = 3.4 - ((t * (3.4 + pr[i]) + i * .37) % 3.4); rp.set([x, y, z, x - .025, y + .17, z], i * 6); } rg.attributes.position.needsUpdate = true; }
    if (bd.length || bits.count) { for (let i = bd.length; i--;) { const b = bd[i]; b.t += dt; b.v.y -= 2.6 * dt; b.v.multiplyScalar(1 - 1.4 * dt); b.p.addScaledVector(b.v, dt); if (b.t > 1.5 || b.p.y < .02) bd.splice(i, 1); } bits.count = bd.length; bd.forEach((b, i) => { O.position.copy(b.p); O.rotation.set(b.r + b.w * b.t, b.r * 2 + b.w * b.t * .7, 0); O.scale.setScalar(clamp((1.5 - b.t) * 3)); O.updateMatrix(); bits.setMatrixAt(i, O.matrix); bits.setColorAt(i, C1.set(b.c)); }); bits.instanceMatrix.needsUpdate = true; if (bits.instanceColor) bits.instanceColor.needsUpdate = true; }
    // kamera
    if (!drag) yt *= Math.pow(.16, dt); yaw += (yt + (reduce ? 0 : px * -.14 + Math.sin(t * .22) * .02) - yaw) * Math.min(1, dt * 6); zoom += (zt - zoom) * Math.min(1, dt * 7); awal *= Math.exp(-dt * 2.4);
    angkat += ((nav && nav.hold <= 0 ? 1 : 0) - angkat) * Math.min(1, dt * 3.4); 
    { // tiga bidikan: sampul, semua bulan, satu bulan; dicampur mengikuti buku dan selaman
      const q = smooth(clamp(K.f / .7)), L = (a, b, k) => a + (b - a) * k, A = pose.sampul, dk1 = smooth(clamp(K.dekat)), B = { D: L(pose.semua.D, pose.dekat.D, dk1), el: L(pose.semua.el, pose.dekat.el, dk1), ty: L(pose.semua.ty, pose.dekat.ty, dk1), tz: A.tz }, w = eK, el0 = L(A.el, B.el, q), D1 = L(L(A.D, B.D, q), pose.o, w), eL = L(el0, .262, w) + angkat * .1 + awal * .12 - (reduce ? 0 : py * .05), D0 = (D1 + angkat * .45 + awal * 1.6) * zoom; S.fog.near = Math.max(D0 - 1.8, D0 * .8); S.fog.far = D0 + 12; letak(cam, yaw * L(.7, 1, w), D0, eL, L(L(A.ty, B.ty, q), .8, w), L(A.tz, -.15, w)); }
    const e2 = T0 < .1 ? 1 : 1 - Math.exp(-dt * 6), qf = smooth(clamp(K.f / .7)), geser = k => (ofs.sampul[k] + (ofs.semua[k] - ofs.sampul[k]) * qf) * (1 - eK) + ofs.page[k] * eK, ox = geser(0), oy = geser(1); /* bingkai bergeser seirama dengan geraknya */ off.x += (ox - off.x) * e2; off.y += (oy - off.y) * e2; guncang *= Math.exp(-dt * 1.9); const gc = reduce || guncang < .01 ? 0 : guncang * Math.min(vw, vh) * .012; cam.setViewOffset(vw, vh, off.x + gc * Math.sin(t * 47), off.y + gc * Math.sin(t * 39 + 1), vw, vh);
    if (ucap.t > 0 || !$('kata').hidden) { ucap.t -= dt; const e = $('kata'), ada = ucap.t > 0 && ucap.k && cur.oren && cur.oren.kucing == ucap.k; if (ada) { cam.updateMatrixWorld(); ucap.k.getWorldPosition(V); V.y += .36 * ucap.k.scale.y; V.project(cam); e.hidden = false; const w = e.offsetWidth / 2 + 10, L = clamp((V.x + 1) / 2 * vw, w, vw - w), T = Math.max(e.offsetHeight + 12, (1 - V.y) / 2 * vh - 4); e.style.transform = `translate(${L}px,${T}px) translate(-50%,-100%)`; e.style.opacity = clamp(ucap.t * 4); } else { e.hidden = true; ucap.k = null; } } SND.pandang(yaw, 1 - zoom);
    // antrean lukis: bulan ini didahulukan, tetangganya dicicil saat buku diam
    if (renderer.info.programs && renderer.info.programs.length != nProg) { awetkan(); nProg = renderer.info.programs.length; }
    if (!hangat && K.kosong && !K.jalan) hangatkan(); KANTOR.ambilAlih(9000); KANTOR.kirim(berikut); const mine = queue.some(j => j.s == cur);
    if (mine) { if (!(nav && nav.hold > 0) || !cur.art) pasangJadi(j => j.s == cur, 5); } else if (queue.length) { if (!nav && !K.jalan && cur.mode != 'buka' && ++sela3 % 3 == 0) pasangJadi(() => true, 0); }
    else if (!nav && cur.mode != 'buka' && cur.ready && (page || K.kosong) && !K.jalan) { for (const n of page ? [sebelah(1), sebelah(-1)] : K.sibuk ? [] : [K.dekatT ? K.fokus : 1]) if (n >= 0 && n <= LAST && !scenes.has(n)) { make(n); break; } } buang();
    // bayangan hanya dihitung ulang tiap bingkai saat ada yang bergerak; waktu diam cukup tiap tiga bingkai
    const sibuk = nav || drag || tungguSelam || K.sibuk || mine || bd.length || [...scenes.values()].some(s => !/^(terbuka|tutup)$/.test(s.mode)) || (cur.oren && cur.oren.p > 0) && cur.oren.kucing.hv != 0 || cur.items.some(y => Math.abs(y.hv) > .01 || (y.hov > .01 && y.hov < .99)); sepi = sibuk ? 0 : sepi + dt; renderer.shadowMap.needsUpdate = sepi < 1 || ++sela4 % 3 == 0;
  }
  const awetkan = () => { for (const p of renderer.info.programs) if (!p.awet) { p.awet = true; p.usedTimes++; } }; // shader yang sudah dirakit disimpan, tidak dirakit ulang saat ganti bulan
  let hangat = false; const hangatkan = () => { // rakit semua ragam shader selagi menunggu di sampul, supaya bulan pertama tidak tersendat
    hangat = true; const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1), t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const D = THREE.DoubleSide, tambah = m => { const e = new THREE.Mesh(geo, m); e.castShadow = e.receiveShadow = true; g.add(e); };
    for (const clippingPlanes of [null, floor]) { for (const nyala of [0, 1]) for (const f of [0, 1]) { const m = lam({ map: t, side: D, alphaTest: .5, alphaToCoverage: true, clippingPlanes }); if (nyala) { m.emissive.set('#fff'); m.emissiveMap = t; } if (f) { m.transparent = true; m.alphaToCoverage = m.depthWrite = false; m.alphaTest = .02; m.fog = false; } tambah(m); } tambah(lam({ map: t, side: D, alphaTest: .5, clippingPlanes })); } tambah(lam({ map: t })); for (const n of [0, .2]) tambah(bahanTaman(lam, t, n));
    for (const vertexColors of [false, true]) tambah(new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, vertexColors })); renderer.compile(g, cam, S); renderer.compile(S, cam); awetkan(); for (const e of g.children) e.material.dispose(); geo.dispose(); t.dispose();
  };
  let sela3 = 0, sela4 = 0, sepi = 0, nProg = 0; const jadi = j => j.st == 2 || (!j.st && (j.utama || !KANTOR.hidup)), belum = j => !j.st && !j.utama, berikut = () => queue.find(j => j.s == cur && belum(j)) || K.tugas.find(belum) || queue.find(belum); // urutan: bulan ini, buku pembuka, lalu bulan tetangga
  const pasangJadi = (syarat, ms) => { const t0 = performance.now(); do { const i = queue.findIndex(j => jadi(j) && syarat(j)); if (i < 0) return; const j = queue.splice(i, 1)[0]; j.f(j.r || KANTOR.sendiri(j)); } while (performance.now() - t0 < ms); };
  const drain = s => { for (let i = 0; i < queue.length;) { const j = queue[i]; if (j.s != s) { i++; continue; } queue.splice(i, 1); KANTOR.batal(j); j.f(j.r || KANTOR.sendiri(j)); } };
  cacah(); cover(); engine = { fit, scene, ke, segarkan, siapkan: n => { siaga = n; make(n); }, sibuk: () => K.jalan, fokus: () => K.dekatT ? K.fokus : 0, batal: () => { antre = null; } }; frameUI(); scene(0);
  G.addEventListener('webglcontextlost', e => e.preventDefault()); G.addEventListener('webglcontextrestored', () => location.reload());
  const mulaiJalan = () => { // tampil setelah sampul dan pemandangannya lengkap
    KANTOR.ambilAlih(9000); KANTOR.kirim(berikut); pasangJadi(j => j.s == cur, 12); K.kerjakan(12); if (!cur.ready || !K.adaSampul) return setTimeout(mulaiJalan, 8); tick(.001); renderer.render(S, cam); document.body.classList.add('siap'); setTimeout(() => $('wait').remove(), 700); frameUI(); last = performance.now(); requestAnimationFrame(loop); siapUji();
  };
  let jedaKelola = 0, last = performance.now(); const loop = now => { requestAnimationFrame(loop); if (document.hidden) { last = now; return; } if ($('kelola').open && ++jedaKelola % 10) { last = now; return; } /* tertutup pengaturan: panggungnya cukup sesekali digambar, tenaganya untuk mengolah foto */ if (now - last < 9.5 && sepi > 1) return; /* layar 120 Hz: waktu diam cukup 60 kali per detik */ const dt = Math.min(.034, (now - last) / 1000); last = now; tick(dt); renderer.render(S, cam); };
  const siapUji = () => window.__book = { queue, renderer, K, set: (n, s = 3.2, smua = false) => { nav = null; vel = 0; antre = null; SURAT.tutupGerbang(); page = n; semua = n > 0 || smua; pos = Math.max(1, n); K.habiskan(); K.loncat(semua ? 1 : 0, n ? 1 : 0, n); K.ganti = !!n; book.visible = !!n; panel(); scene(n); tungguSelam = 0; drain(cur); for (const q of scenes.values()) if (q != cur) { q.mode = 'tutup'; q.items.forEach(y => y.a = 0); } frameUI(); for (let i = 0; i < s * 30; i++) tick(.033); (renderer.shadowMap.needsUpdate = true, renderer.render(S, cam)); }, step: s => { for (let i = 0; i < s * 30; i++) tick(.033); (renderer.shadowMap.needsUpdate = true, renderer.render(S, cam)); }, go, sheet, yaw: v => { yt = yaw = v; drag = { x: 0, y: v, m: 1 }; }, zoom: v => zt = zoom = v, kena, orenDi, ketemu, scenes, cam, tick, info: () => [renderer.info.render.calls, renderer.info.memory.textures, scenes.size, queue.length, Math.round(bytes / 1e6) + 'MB', cur.mode, +pos.toFixed(2)], jejak: () => [...scenes.values()].filter(s => s != cur && s.items.some(y => y.hinge.visible && s.g.visible)).map(s => s.n + s.mode) }; mulaiJalan();
}
function datar() { // tanpa WebGL: panggung digambar datar
  const e = $('gl'); document.body.classList.add('siap'); $('wait').remove(); e.width = 1600; e.height = 1000; e.style.objectFit = 'cover'; const x = e.getContext('2d');
  engine = { fit() {}, scene(n) { const p = PAGES[n], g = x.createLinearGradient(0, 0, 0, 800); p.sky.forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, 1600, 1000); x.fillStyle = p.ground; x.fillRect(0, 700, 1600, 300); for (const it of [...p.p].sort((a, b) => a.z - b.z)) { if (it.op) continue; const q = lukis(it, 1200, KANTOR.QK), s = 330 * 5.4 / (5.4 - it.z); x.drawImage(q.a, 800 + it.x * s - q.w * s / 2, 790 + it.z * 60 - (it.y / 1000 + q.h) * s, q.w * s, q.h * s); } if (!n) { const q = cvs(2600, 1300, .4); c = q.getContext('2d'); kk = .4; c.scale(.4, .4); sampul(to); x.drawImage(q, 400, 480, 800, 400); } } }; engine.scene(0);
}
let gantiSampul = () => {};
let albumTadi = false;
ALBUM.saatBerubah = () => {
  const ada = adaAlbum(), ganti = ada != albumTadi; albumTadi = ada; if (ganti) { for (const b of document.querySelectorAll('#seg .album,#menu .album')) b.hidden = !ada; frameUI(); }
  engine && engine.segarkan && engine.segarkan(); if (!ada && page == ALBUMKE) return go(ALBUMKE + 1); if (PAGES[page].album || (ganti && page >= ALBUMKE - 1)) panel();
};
const keAlbum = () => { if (page || !engine.ke) return go(ALBUMKE); if (!semua) go(1); go(ALBUMKE); }; // dari sampul: bukunya dibuka dulu, lalu langsung ke halaman Kenangan
SURAT.mulai({ album: keAlbum, nama: () => to, ukur: () => frameUI(), kenal: n => { to = n; gantiSampul(); }, buka: () => go(1), bunyi: () => { SND.mulai(page); suaraUI(); SND.fx('balik', 1); getar(12); }, surat: v => { SND.baca(v); if (v) SND.fx('tik'); } });
KELOLA.mulai({ ukur: () => frameUI(), album: () => { SURAT.tutupGerbang(); keAlbum(); } });
panel(); let R = null; try { R = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch {}
const fonts = Promise.all(['800 20px "Plus Jakarta Sans"', '700 20px "Plus Jakarta Sans"', '500 20px "Plus Jakarta Sans"', '600 20px "Plus Jakarta Sans"', 'italic 20px "Instrument Serif"'].map(f => document.fonts.load(f))).catch(() => {}); let telat = false; fonts.then(() => telat && gantiSampul()); // hurufnya datang belakangan: judul di sampul dilukis ulang
Promise.race([fonts, new Promise(r => setTimeout(() => { telat = true; r(); }, 3500))]).then(() => setTimeout(() => R ? mulai(R) : datar(), 30));
