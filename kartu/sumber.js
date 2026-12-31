/* Sumber tiap fakta. Urutannya sama dengan isi halaman: sorotan bulan itu dulu, lalu daftar di bawahnya.
   Satu fakta = daftar [nama media, tautan]. */
const DIPERIKSA = '24 Desember 2026';
const SUMBER = {
  1: [
    [['Suara Surabaya', 'https://www.suarasurabaya.net/kelanakota/2026/korban-pesawat-atr-total-10-ditemukan/'], ['B3A', 'https://www.baaa-acro.com/city/mt-bulusaraung'], ['detik', 'https://www.detik.com/jabar/berita/d-8355907/operasi-sar-longsor-cisarua-berakhir-20-korban-masih-hilang/amp'], ['Polri', 'https://inp.polri.go.id/artikel/80-bodies-of-cisarua-landslide-victims-successfully-identified']],
    [['Kumparan', 'https://kumparan.com/kumparannews/kuhp-dan-kuhap-baru-mulai-berlaku-hari-ini-26Y9poTrspn'], ['Hukumonline', 'https://www.hukumonline.com/berita/a/kpk-lakukan-kajian-sesuaikan-kuhp-dan-kuhap-baru-lt695e4e2c0ae32']],
    [['detik', 'https://www.detik.com/sulsel/berita/d-8295352/dini-hari-mencekam-saat-banjir-bandang-di-sitaro-tewaskan-16-orang'], ['Kontan', 'https://nasional.kontan.co.id/news/banjir-bandang-terjang-sitaro-16-tewas-dan-ratusan-rumah-rusak']],
    [['Antara', 'https://jogja.antaranews.com/berita/794265/kpk-umumkan-yaqut-cholil-dan-gus-alex-jadi-tersangka-kasus-kuota-haji'], ['Bisnis', 'https://kabar24.bisnis.com/read/20260109/16/1943021/eks-menag-yaqut-cholil-qoumas-jadi-tersangka-kasus-kuota-haji']],
    [['BMKG', 'https://kalbar.bmkg.go.id/siaran-pers/31-waspada-karhutla.php'], ['Suara Kalbar', 'https://www.suarakalbar.co.id/2026/01/cuaca-kering-bertahan-bmkg-peringatkan-risiko-karhutla-di-kalbar/'], ['Metro TV', 'https://www.metrotvnews.com/read/bD2CwmVn-status-siaga-darurat-bencana-asap-di-kalbar-hingga-november-2026']],
    [['Okezone', 'https://economy.okezone.com/read/2026/12/23/320/3261561/kaleidoskop-2026-dari-gejolak-bei-ojk-perry-warjiyo-mundur-hingga-purbaya-kena-reshuffle'], ['Republika', 'https://ekonomi.republika.co.id/berita/t9lms6423/pengumuman-msci-picu-panic-selling-ihsg-ditutup-anjlok']],
  ],
  2: [
    [['RRI', 'https://rri.co.id/sepak-bola/2167902/adu-penalti-antarkan-iran-kembali-juara-futsal-asia'], ['Tirto', 'https://tirto.id/indonesia-gagal-lewati-raja-terakhir-afc-futsal-di-final-2026-hqFC'], ['Metro TV', 'https://www.metrotvnews.com/read/kewCjOjg-hector-souto-belum-maafkan-diri-usai-indonesia-gagal-juara-asia']],
    [['Setkab', 'https://setkab.go.id/g0lq'], ['Jakarta Post', 'https://www.thejakartapost.com/world/2026/02/06/australia-indonesia-sign-new-security-treaty']],
    [['Setkab', 'https://setkab.go.id/04of'], ['Metro TV', 'https://www.metrotvnews.com/read/NOlC9a83-prabowo-trump-teken-kesepakatan-dagang-tarif-resiprokal-19'], ['Bisnis', 'https://ekonomi.bisnis.com/read/20260221/620/1954639/tarif-trump-dibatalkan-ma-bakal-picu-babak-baru-perang-tarif']],
  ],
  3: [
    [['Tirto', 'https://tirto.id/penyanyi-vidi-aldiano-meninggal-dunia-pada-usia-35-tahun-hseb'], ['Antara', 'https://jogja.antaranews.com/berita/811343/penyanyi-dan-penulis-lagu-vidi-aldiano-meninggal-dunia'], ['RRI', 'https://rri.co.id/voice-of-indonesia/national/2228562/indonesias-former-vice-president-try-sutrisno-dies-at-90']],
    [['NU Online', 'https://nu.or.id/nasional/13-korban-longsor-sampah-tpst-bantargebang-bekasi-ditemukan-operasi-sar-ditutup-NZaU2'], ['Mongabay', 'https://mongabay.co.id/2026/03/25/petaka-sampah-longsor-di-bantargebang/']],
    [['Kompas', 'https://nasional.kompas.com/read/2026/06/12/08183151/apa-respons-tni-terkait-vonis-penyiram-air-keras-andrie-yunus'], ['Antara', 'https://jogja.antaranews.com/berita/834275/empat-personel-tni-divonis-15-3-tahun-penjara-di-kasus-andrie-yunus'], ['Bisnis', 'https://kabar24.bisnis.com/read/20260611/16/1980136/akhir-sidang-militer-kasus-andrie-yunus-vonis-4-prajurit-paling-berat-capai-3-tahun'], ['Okezone', 'https://www.rctiplus.com/news/detail/nasional/5466283/hakim-banding-ringankan-vonis--2-tni-penyiram-air-keras-andrie-yunus-batal-dipecat']],
    [['CNN Indonesia', 'https://www.cnnindonesia.com/teknologi/20261218105521-185-1440374/9-bulan-berlaku-kenapa-pp-tunas-penting-demi-lindungi-anak-di-medsos'], ['Antara', 'https://www.antaranews.com/berita/5457563/pemerintah-batasi-akses-anak-di-bawah-16-tahun-ke-platform-digital']],
  ],
  4: [
    [['Katadata', 'https://katadata.co.id/berita/nasional/6abb557d48c65/laporan-knkt-ungkap-masalah-sinyal-hingga-komunikasi-di-balik-tabrakan-ka-bekasi'], ['CNA Indonesia', 'https://www.cna.id/indonesia/tabrakan-argo-bromo-anggrek-krl-bekasi-timur-knkt-51326'], ['Metro TV', 'https://www.metrotvnews.com/read/bmRCYQwq-stasiun-bekasi-timur-dan-krl-lintas-cikarang-kembali-beroperasi-normal']],
    [['Katadata', 'https://katadata.co.id/berita/nasional/69e0984ca7c3a/kejagung-tetapkan-ketua-ombudsman-tersangka-kasus-nikel'], ['Kontan', 'https://nasional.kontan.co.id/news/kejagung-tahan-ketua-ombudsman-hery-susanto-tersangka-kasus-korupsi-tata-kelola-nikel']],
    [['Republika', 'https://news.republika.co.id/berita/td86qt409/aji-sk-menteri-komdigi-1272026-pasal-karet-bungkam-pers-magdalene-jadi-korban'], ['Bisnis', 'https://teknologi.bisnis.com/read/20261113/84/2021169/remotivi-safenet-sebut-74-konten-kritis-kena-takedown-komdigi-buka-suara']],
  ],
  5: [
    [['Kontan 12/5', 'https://investasi.kontan.co.id/news/rupiah-anjlok-ke-rp-17508-di-hari-ini-125-rekor-terlemah-sepanjang-sejarah'], ['Kontan 29/5', 'https://investasi.kontan.co.id/news/rupiah-pecah-rekor-terlemah-ditutup-di-level-rp-17881-per-dolar-as-hari-ini-295'], ['Bisnis', 'https://ekonomi.bisnis.com/read/20260513/9/1973370/dolar-perkasa-dan-rupiah-melemah-ini-penyebab-dan-dampaknya']],
    [['RRI', 'https://rri.co.id/indepth/10834/may-day-2026-buruh-menagih-presiden-menjawab']],
    [['Bank Indonesia', 'https://www.bi.go.id/id/publikasi/ruang-media/news-release/Pages/sp_2810726.aspx'], ['Bisnis', 'https://ekonomi.bisnis.com/read/20260521/9/1975443/bank-indonesia-naikkan-bi-rate-50-bps-apa-dampaknya-ke-perekonomian']],
    [['Gemadika', 'https://gemadika.com/2026/05/tagar-kami-dari-27-bulan-mei-kembali-viral-netizen-sambut-idul-adha-2026-dengan-meme-kocak/']],
  ],
  6: [
    [['Mongabay', 'https://mongabay.co.id/2026/08/06/ketika-kebakaran-hutan-dan-lahan-menggila-di-kalimantan/'], ['Katadata', 'https://katadata.co.id/ekonomi-hijau/investasi-hijau/6a75c87a98671/baru-enam-bulan-luas-karhutla-kalimantan-barat-lampaui-tahun-lalu'], ['RRI', 'https://rri.co.id/palangkaraya/info-pemda/2599814/bpbd-palangka-raya-catat-90-kejadian-karhutla'], ['Katadata Green', 'https://green.katadata.co.id/berita/6a951ce53f3c8/karhutla-2026-meluas-pakar-soroti-lemahnya-upaya-pencegahan'], ['Kompas', 'https://lestari.kompas.com/read/2026/11/04/155200886/karhutla-2026-lebih-parah-dari-2019-puncaknya-bulan-september-di-kalbar'], ['detik', 'https://news.detik.com/berita/d-8813055/kaleidoskop-2026-karhutla-bikin-jutaan-hektare-lahan-hangus-hingga-langit-menguning']],
    [['detik', 'https://finance.detik.com/energi/d-8526257/bbm-lpg-subsidi-tidak-naik-bahlil-perintah-presiden'], ['RRI', 'https://rri.co.id/indepth/10888/di-balik-kenaikan-harga-bbm-nonsubsidi-dan-taruhan-ketahanan-energi-nasional']],
    [['Katadata', 'https://katadata.co.id/berita/nasional/6a2be5ccd46b1/daftar-lima-tuntutan-bem-ui-dalam-demo-hari-ini-salah-satunya-setop-mbg'], ['The Star', 'https://www.thestar.com.my/news/world/2026/06/12/students-hold-heading-to-bankrupt-indonesia-protests-against-prabowo039s-policies']],
    [['Antara', 'https://m.antaranews.com/amp/berita/5609351/wapres-gibran-temui-mahasiswa-yang-berunjuk-rasa'], ['Katadata', 'https://katadata.co.id/berita/nasional/6a354dc6ab90f/pimpinan-dpr-respons-demo-ratusan-mahasiswa-bgn-lakukan-efisiensi-mbg-rp-70-t']],
  ],
  7: [
    [['MKRI', 'https://www.mkri.id/berita/anggaran-mbg-harus-dipisahkan-dari-anggaran-pendidikan-25496'], ['Antara', 'https://www.antaranews.com/berita/5672657'], ['JPNN', 'https://m.jpnn.com/news/putusan-mk-anggaran-mbg-harus-pisah-dari-anggaran-pendidikan']],
    [['Metro TV', 'https://www.metrotvnews.com/read/koGCaEVO-kejaksaan-agung-tahan-febrie-adriansyah-di-rutan-kpk'], ['Bisnis', 'https://kabar24.bisnis.com/read/20260725/16/1991005/fakta-fakta-penahanan-eks-jampidsus-febrie-adriansyah']],
    [['VIVA', 'https://www.viva.co.id/bisnis/1917093-namanya-masuk-bursa-calon-gubernur-bi-pengganti-perry-begini-respons-purbaya'], ['DDTC News', 'https://news.ddtc.co.id/berita/nasional/1821210/mundurnya-perry-dari-gubernur-bi-pengaruhi-pasar-ini-kata-purbaya'], ['Kontan', 'https://insight.kontan.co.id/news/kaleidoskop-2026-pergantian-3-pejabat-strategis-di-tengah-gejolak-ekonomi-1']],
  ],
  8: [
    [['Setkab', 'https://setkab.go.id/evbw'], ['Suara.com', 'https://www.suara.com/entertainment/2026/08/17/134820/bikin-geram-publik-backsound-upacara-hut-ke-81-ri-diduga-pakai-ai-gak-bisa-bayar-pencipta-lagu'], ['Uzone', 'https://uzone.id/serba-serbi-hut-ri-ke-81-foto-ai-kantor-seskab-hingga-lagu-buatan-ai']],
    [['Katadata', 'https://katadata.co.id/berita/nasional/6a76d6d62a4fa/indonesia-gagal-ke-semifinal-piala-aff-2026-media-vietnam-soroti-rekor-buruk'], ['Metro TV', 'https://www.metrotvnews.com/read/Ky6C5pd9-hasil-piala-aff-2026-indonesia-kalah-0-3-dari-vietnam']],
    [['RRI', 'https://rri.co.id/nasional/2623192/bgn-tetapkan-keracunan-mbg-sebagai-kejadian-fatal'], ['Kemenko Pangan', 'https://kemenkopangan.go.id/assets/images/artikel/2d905408418cc152346746a65f3d44b6.pdf'], ['Bloomberg Technoz', 'https://www.bloombergtechnoz.com/detail-news/120514/7-kasus-keracunan-mbg-terjadi-di-era-sudaryono-korban-ratusan/2'], ['Antara', 'https://jogja.antaranews.com/berita/847927/bgn-tutup-permanen-504-dapur-mbg-tidak-layak']],
    [['Kompas', 'https://regional.kompas.com/read/2026/09/01/164643878/sekolah-di-kalteng-terapkan-pjj-akibat-terdampak-kabut-asap-ada-yang'], ['iNews', 'https://barito.inews.id/read/712928/pemprov-kalteng-tetapkan-tanggap-darurat-karhutla-hingga-29-september-2026'], ['Kompas.id', 'https://www.kompas.id/artikel/karhutla-mengepung-kalimantan-bagaimana-pemerintah-mengatasinya']],
  ],
  9: [
    [['Katadata', 'https://katadata.co.id/berita/nasional/6aa014698fea6/lima-jurnalis-hilang-kontak-saat-akan-meliput-erupsi-anak-krakatau'], ['JawaPos', 'https://jawapos.com/nasional/2609210289/hilang-di-selat-sunda-dewan-pers-sebut-5-jurnalis-pahlawan-pers']],
    [['Katadata', 'https://katadata.co.id/lifestyle/varia/6aa2689a983dd/jurnalis-hilang-di-krakatau-5-wartawan-dan-3-orang-lainnya-masih-dicari-tim-sar']],
    [['Metro TV', 'https://www.metrotvnews.com/read/Ky6C5Xen-kemenhut-segel-lahan-karhutla-untuk-ditanam-sawit-di-kalbar'], ['Katadata', 'https://katadata.co.id/ekonomi-hijau/ekonomi-sirkular/6abc86d17082f/klh-segel-57-entitas-usaha-imbas-karhutla-didominasi-perkebunan-kelapa-sawit']],
    [['Kontan', 'https://insight.kontan.co.id/news/kaleidoskop-2026-pergantian-3-pejabat-strategis-di-tengah-gejolak-ekonomi-1'], ['tvOne', 'https://www.tvonenews.com/ekonomi/456413-nama-purbaya-masuk-kandidat-gubernur-bi-menkeu-tegaskan-ikut-perintah-presiden']],
    [['Kompas', 'https://lestari.kompas.com/read/2026/11/04/155200886/karhutla-2026-lebih-parah-dari-2019-puncaknya-bulan-september-di-kalbar'], ['Kompas.id', 'https://www.kompas.id/artikel/napas-balita-tersengal-imbas-asap-tebal-karhutla-kalimantan?open_from=Section_Terbaru'], ['MerahPutih', 'https://www.merahputih.com/post/read/kemenkes-174694-kasus-ispa-karhutla-2026']],
    [['JawaPos', 'https://jawapos.com/nasional/2609210289/hilang-di-selat-sunda-dewan-pers-sebut-5-jurnalis-pahlawan-pers']],
    [['Okezone', 'https://sports.okezone.com/read/2026/12/24/40/3261733/kaleidoskop-2026-dari-luka-piala-thomas-tim-bulu-tangkis-beregu-putra-indonesia-cetak-emas-bersejarah-di-asian-games-2026'], ['Komdigi', 'https://www.komdigi.go.id/berita/artikel-gpr/detail/kaleidoskop-2026-indonesia-raih-112-medali-di-asian-games-dan-asian-para-games-aichi-nagoya']],
  ],
  10: [
    [['Katadata', 'https://katadata.co.id/berita/nasional/6ae1d37471a5c/polisi-cegat-pedemo-di-beberapa-titik-4-ribu-orang-gelar-aksi-di-bundaran-hi'], ['NU Online', 'https://www.nu.or.id/nasional/massa-aksi-indonesia-sadar-kompak-acungkan-tiga-jari-sadar-dipalak-sadar-dibakar-sadar-dimiskinkan-dOYur']],
    [['Setkab', 'https://setkab.go.id/presiden-prabowo-lantik-suyudi-ario-seto-dan-wahyu-hadiningrat-sebagai-kapolri-dan-wakapolri/'], ['Metro TV', 'https://www.metrotvnews.com/read/KvJCyM6r-suyudi-ario-seto-resmi-dilantik-jadi-kapolri']],
    [['Komdigi', 'https://www.komdigi.go.id/berita/artikel-gpr/detail/kaleidoskop-2026-indonesia-raih-112-medali-di-asian-games-dan-asian-para-games-aichi-nagoya'], ['VIVA', 'https://www.viva.co.id/sport/1933076-dari-rahmat-erwin-hingga-bulutangkis-indonesia-torehkan-sejarah-di-asian-games-2026']],
    [['detik', 'https://news.detik.com/berita/d-8813055/kaleidoskop-2026-karhutla-bikin-jutaan-hektare-lahan-hangus-hingga-langit-menguning'], ['Katadata', 'https://katadata.co.id/berita/nasional/6adabab493f82/asap-kebakaran-hutan-kepung-kalimantan-sumatra-polusi-udara-tembus-level-bahaya'], ['NU Online', 'https://www.nu.or.id/nasional/kemenkes-catat-400-ribu-kasus-ispa-di-tujuh-provinsi-akibat-karhutla-OeveL']],
  ],
  11: [
    [['Katadata', 'https://katadata.co.id/berita/nasional/6af6a2b9a9f05/kronologi-gibran-mundur-sebagai-wapres-di-tengah-isu-pemakzulan-dan-penyadapan'], ['Bloomberg Technoz', 'https://www.bloombergtechnoz.com/detail-news/127570/gibran-ungkap-alasan-mundur-dari-wapres-bukan-soal-ijazah/2']],
    [['MerahPutih', 'https://merahputih.com/post/read/sidang-etik-listyo-sigit-prabowo'], ['Katadata', 'https://katadata.co.id/berita/nasional/6b044b3540fd0/dugaan-makar-jenderal-listyo-sigit-penyadapan-hingga-operasi-cyber-troop-medsos'], ['AFU', 'https://afu.id/hukum-kriminal/kuasa-hukum-benarkan-listyo-tulis-surat-pecatan-polisi-di-dalam-rutan-mako-brimob']],
    [['Metro TV', 'https://www.metrotvnews.com/read/kqYC0n0e-jokowi-tunjukkan-ijazah-asli-di-pn-jakarta-timur'], ['Tirto', 'https://tirto.id/momen-jokowi-tunjukkan-ijazah-di-sidang-roy-suryo-hYyt']],
    [['Metro TV', 'https://metrotvnews.com/read/KXyCmlPQ-total-72-orang-utan-di-kalbar-dievakuasi-sepanjang-karhutla'], ['Mongabay', 'https://mongabay.co.id/2026/10/24/bagaimana-nasib-orangutan-kalimantan-yang-terkepung-karhutla/']],
    [['Malay Mail', 'https://www.malaymail.com/news/world/2026/12/11/indonesia-wildfires-scorch-35-million-hectares-in-11-months-fuel-haze-across-region-says-satellite-monitor/246694'], ['Katadata', 'https://katadata.co.id/ekonomi-hijau/investasi-hijau/6af7015e1fc3e/riset-kebakaran-hutan-indonesia-tembus-2-88-juta-hektare-lampaui-rekor-2019'], ['Inilah', 'https://www.inilah.com/rewind-2026-karhutla-terluas-lampaui-rekor-2019']],
  ],
  12: [
    [['Liputan6', 'https://www.liputan6.com/news/read/8357670/amran-dorong-pendekatan-kesejahteraan-dalam-penanganan-papua'], ['AFU', 'https://afu.id/nasional/papua-berduka-kerusuhan-rasial-telan-62-korban-jiwa-dan-11-ribu-warga-mengungsi'], ['SCMP', 'https://scmp.com/week-asia/politics/article/3378631/indonesias-new-vice-president-chases-trust-papua-after-deadly-riots'], ['Titastory', 'https://titastory.id/kerusuhan-kendari-dan-papua-64-orang-meninggal-11-111-mengungsi/']],
    [['Metro TV', 'https://www.metrotvnews.com/play/kM6CgQ9y-wapres-amran-siapkan-pemulihan-ekonomi-di-wamena-pascakerusuhan']],
    [['Rakyat Merdeka', 'https://rm.id/baca-berita/government-action/338812/temui-pengungsi-di-wamena-wapres-kawal-pemulihan-papua'], ['Media Indonesia', 'https://mediaindonesia.com/galleries/detail_galleries/52612-wapres-amran-kunjungan-kerja-ke-wamena']],
    [['CNN Indonesia', 'https://www.cnnindonesia.com/nasional/20261220183649-20-1441155/rangkuman-bencana-19-20-desember-banjir-di-mana-mana'], ['CNN Indonesia, Sidoarjo', 'https://www.cnnindonesia.com/nasional/20261224164928-20-1442707/banjir-rendam-gereja-di-sidoarjo-perayaan-natal-ditunda']],
  ],
  14: [
    [['Antara', 'https://www.antaranews.com/berita/5921969/badak-jawa-kini-hanya-tersisa-di-ujung-kulon-ini-sejarahnya'], ['detik', 'https://news.detik.com/berita/d-8758408/menyimak-lagi-cerita-badak-mustofa-yang-mati-saat-dipindahkan-dari-ujung-kulon'], ['Liputan6', 'https://www.liputan6.com/news/read/8338744/menguji-kesiapan-translokasi-badak-jawa']],
    [['Kemenhut', 'https://www.kehutanan.go.id/news/kemenhut-tegaskan-tidak-ada-rekomendasi-pemindahan-badak-jawa-dari-ujung-kulon'], ['Warta Ekonomi', 'https://wartaekonomi.co.id/read653470/menhut-saya-tidak-akan-pernah-pindahkan-badak-jawa-dari-ujung-kulon-sebelum'], ['Tirto', 'https://tirto.id/ilmuwan-wanti-wanti-wacana-pemindahan-badak-jawa-ke-alas-purwo-ie3j']],
    [['Tempo', 'https://www.tempo.co/cekfakta/benarkah-ini-foto-foto-pemindahan-badak-jawa-dari-ujung-kulon-memakai-truk-tni-2306272'], ['Kompas', 'https://www.kompas.id/artikel/kendaraan-kandang-angkut-bukan-untuk-pindahkan-badak-jawa-ke-alas-purwo']],
    [['Kemenhut', 'https://www.kehutanan.go.id/news/fakta-penting-kondisi-badak-jawa-dan-penguatan-konservasi-di-jrsca-ujung-kulon'], ['Kompas', 'https://regional.kompas.com/read/2026/11/17/091203678/anak-badak-jawa-kembali-lahir-di-ujung-kulon-di-tengah-wacana-pemindahan-ke']],
  ],
};
