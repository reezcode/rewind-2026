# Rewind 2026 by Reez, untuk server sendiri

Dua container: `rewind` (nginx, kartunya) dan `rewind-api` (Node, panel admin). Yang bisa dibuka dari luar cuma `rewind`.

## Jalankan

```sh
cp .env.example .env                                # isi ALAMAT dan CADDY_NET
docker compose build --pull
docker compose run --rm rewind-api atur-kunci       # sekali saja, kosongkan kalau mau dibuatkan kuncinya
docker compose up -d
```

- Caddy: `reverse_proxy rewind:8080` di jaringan `CADDY_NET`. Tidak ada port yang dibuka di host
- Panel admin: alamat kartumu ditambah `/#kelola`, masuk pakai kunci pemilik tadi

**Harus lewat HTTPS.** Passcode, album, dan panel admin memakai kripto bawaan browser, yang cuma aktif di HTTPS atau `localhost`. Di belakang Cloudflare Tunnel, tambahkan `header_up X-Forwarded-For {header.CF-Connecting-IP}` di dalam `reverse_proxy`, supaya pembatas percobaan menghitung per pengunjung, bukan semuanya sekaligus.

## Balasan surat

Balasan dari temanmu tersimpan di server ini dan dibaca di `/#kelola`, bagian Balasan. Isinya dikunci di browser pengirimnya, dan cuma bisa dibuka pakai kunci pemilik. Batasnya 20 balasan per orang dan 1000 semuanya; hapus yang lama kalau penuh. Tujuannya bisa diganti ke WhatsApp, Telegram, atau email di bagian Orang.

Kartu yang sudah dipasang sebelum fitur ini ada: buka `/#kelola`, lalu tekan Simpan sekali. Sebelum itu, suratnya masih memakai tombol WhatsApp yang lama.

## Foto album

Foto dikirim di belakang begitu dipilih, tiga sekaligus, jadi waktu Simpan ditekan tinggal menunggu sisanya. Sebelum disimpan, fotonya menunggu di `.titipan` dan belum jadi bagian kartu. Yang ditinggal lebih dari 12 jam dibuang sendiri.

## Yang sering dipakai

```sh
docker compose logs -f rewind-api                   # siapa masuk, gagal masuk, menyimpan, dan membalas
docker compose run --rm rewind-api ganti-kunci      # ganti kunci pemilik, passcode teman tetap

# cadangan (isinya sudah terkunci)
docker compose exec -T rewind tar cz -C /isi pesan.json album balasan > cadangan.tgz

# pulihkan
docker run --rm -i --user 10001:10001 -v rewind-2026_rewind-isi:/isi --entrypoint tar rewind-web:1.0.0 xz -C /isi < cadangan.tgz
```

Memulihkan di server baru: jalankan `docker compose up -d`, pulihkan cadangannya, lalu `atur-kunci` dengan kunci pemilik yang lama. Kunci pemilik tidak tersimpan di mana pun, jadi kalau hilang, daftar orang dan albumnya tidak bisa diatur lagi. `docker compose down -v` menghapus semua surat, foto, dan balasan.

## Versi, dicek 30 Desember 2026

| Komponen | Versi | Catatan |
|---|---|---|
| Node.js | 26.15.1 LTS, Alpine 3.25 | sudah memuat perbaikan 17 CVE dari rilis 9 Desember 2026 (26.15.0) |
| nginx | 1.30.9 stable, Alpine 3.24 slim | sudah memuat perbaikan 6 CVE dari rilis 9 Desember 2026 |
| three.js | 0.188.0 | `npm audit`: 0 temuan |
| esbuild, huruf Fontsource | lihat `package.json` | `npm audit`: 0 temuan, hanya dipakai waktu build |
| API panel admin | tanpa paket npm | hanya modul bawaan Node |

Memperbarui: naikkan versi di `Dockerfile` dan `package.json`, jalankan `npm install --package-lock-only`, `npm audit`, lalu `docker compose build --pull && docker compose up -d`. Pindai image hasilnya dengan pemindai yang kamu pakai, misalnya `docker scout cves rewind-web:1.0.0` dan `docker scout cves rewind-api:1.0.0`. Supaya build-nya benar-benar terkunci, tambahkan `@sha256:...` di tiap `FROM`; nilainya dari `docker buildx imagetools inspect node:26.15.1-alpine3.25`.

## Pengerasan, menurut OWASP Top 10:2025

| Risiko | Yang dipasang |
|---|---|
| A01 Broken Access Control | Menyimpan dan membaca balasan wajib sesi, membalas wajib passcode yang masih berlaku, asal permintaan dicek (CSRF), nama berkas dibatasi pola tetap |
| A02 Security Misconfiguration | Non-root, filesystem hanya-baca, semua capability dibuang, `no-new-privileges`, batas CPU, memori, dan proses. Image API tanpa shell dan tanpa jalan ke internet. CSP tanpa `unsafe-inline` |
| A03 Supply Chain | Versi dan sidik paket dikunci, skrip instalasi npm dimatikan, tidak ada CDN |
| A04 Cryptographic Failures | Surat dan foto dikunci AES-256-GCM di browser. Balasan dikunci dengan kunci umum pemilik (ECDH P-256). Kunci pemilik tidak pernah dikirim ke server |
| A05 Injection | `pesan.json` disusun ulang dari bagian yang dikenal, isi album wajib base64, halaman hanya memakai `textContent` untuk data |
| A06 Insecure Design | Akses dicabut berarti kunci album diganti dan fotonya dikunci ulang |
| A07 Authentication Failures | Kunci minimal 15 karakter, disimpan sebagai scrypt, 5 kali salah lalu menunggu, kuki `__Host-` HttpOnly Secure SameSite=Strict, sesi mati setelah 30 menit diam |
| A08 Integrity Failures | Tulis atomik, dan simpanan dari dua tab tidak saling menimpa |
| A09 Logging | Masuk, gagal masuk, simpan, dan asal yang ditolak tercatat tanpa rahasia |
| A10 Exceptional Conditions | Galat dijawab kode umum, rinciannya cuma di log |

Yang tetap perlu kamu tahu: passcode teman bisa ditebak secara offline oleh orang yang mengunduh `pesan.json`, jadi pakai passcode acak bawaan panel (empat kata dan empat angka), jangan yang pendek. Kalau panelnya cuma kamu buka dari jaringan sendiri, batasi `/api` lewat baris `allow` di `nginx/nginx.conf`, kecuali `/api/balas` yang dipakai teman-temanmu.

## Uji ulang

```sh
npm test                                            # 15 uji API, butuh Node 26
node uji/langsung.mjs https://alamat-kartumu        # 59 uji dari luar; setelahnya tunggu semenit sebelum masuk panel
```
