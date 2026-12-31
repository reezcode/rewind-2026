/* Penjaga layar muat: memberi kabar kalau lama, mencoba lagi sendiri kalau ada berkas yang gagal, dan menyediakan tombol kalau tetap macet. */
(() => {
  const beres = () => document.body && document.body.classList.contains('siap'), layar = () => document.getElementById('wait'), K = 'rewind-ulang';
  const kabar = t => { const e = layar(); if (e && !beres()) { while (e.lastChild && e.lastChild.nodeName != 'I') e.lastChild.remove(); e.append(t); } };
  const ulangi = () => { try { sessionStorage.setItem(K, Date.now()); } catch {} location.reload(); };
  addEventListener('error', e => { // berkas kode atau gaya gagal diunduh: muat ulang sekali, tidak berkali-kali
    if (beres() || !/^(SCRIPT|LINK)$/.test(e.target && e.target.nodeName)) return; let tadi = Date.now(); try { tadi = +sessionStorage.getItem(K) || 0; } catch {} if (Date.now() - tadi > 60e3) setTimeout(ulangi, 800); else tombol();
  }, true);
  const tombol = () => { if (beres() || !layar() || layar().querySelector('button')) return; kabar('Lama juga, ya. Coba dimuat ulang.'); const b = document.createElement('button'); b.className = 'btn pri'; b.type = 'button'; b.textContent = 'Muat ulang'; b.onclick = ulangi; layar().append(b); };
  setTimeout(() => { if (!beres() && !(layar() && layar().querySelector('button'))) kabar('Sebentar lagi, koneksinya agak lambat'); }, 7000); setTimeout(tombol, 20000);
})();
