/* Proyek contoh untuk uji otomatis: mencakup semua tata slide. */
module.exports = function contohProyek() {
  const outline = `=== OUTLINE ===
#1 | sampul | Pembuka | Open Finance, Embedded Finance dan Bank Digital
- Sampul pertemuan
GAMBAR: ya
#2 | tujuan | Pendahuluan | Tujuan pembelajaran
- Empat tujuan
#3 | hook | Mengapa ini penting | Bank yang tidak terlihat
- Angka paylater
#4 | agenda | Peta materi | Empat bagian pertemuan hari ini
- Agenda
#5 | pembatas | Bagian A | Dari closed ke open
- Pembatas
#6 | kartu | Bagian A | Spektrum keterbukaan layanan keuangan
- Empat tahap
#7 | tabel | Bagian A | Screen scraping dan open API berbeda pada empat aspek
- Tabel
#8 | grafik | Temuan | Nilai ekspor ke tiga mitra turun karena harga
- Grafik
#9 | icebreaking | Jeda | Tebak layanan di balik aplikasi
- Aktivitas
#10 | alur | Bagian B | Lima tahap pelaksanaan riset
- Alur
#11 | banding | Bagian B | Open banking dan open finance
- Banding
#12 | statistik | Bagian B | Tiga angka kunci bank digital
- Angka
#13 | studi-kasus | Bagian C | Paylater di platform belanja
- Kasus
#14 | poin | Bagian C | Tiga risiko perlindungan konsumen
- Poin
#15 | refleksi | Refleksi | Apa artinya bagi keputusan Anda
- Pertanyaan
#16 | kutipan | Penutup | Pesan kunci
- Kutipan
#17 | penutup | Penutup | Pesan kunci pertemuan
- Penutup
#18 | referensi | Referensi | Daftar pustaka
- Referensi
#19 | daftar-lampiran | Lampiran | Daftar lampiran
- Otomatis
#20 | gambar | Lampiran 1 | Peta wilayah studi
- Peta
#21 | grafik | Lampiran 2 | Komposisi ekspor 2025
- Pai
=== SELESAI ===`;
  const konten = `=== SLIDE 1 ===
TATA: sampul
JUDUL: Open Finance, Embedded Finance dan Bank Digital
ADEGAN_GAMBAR: A smartphone on a cafe table showing a payment moment, warm light, city in background.
=== SLIDE 2 ===
TATA: tujuan
BAGIAN: Pendahuluan
JUDUL: Tujuan pembelajaran
TUJUAN: C2 MENJELASKAN | Konsep open banking, open finance, dan embedded finance beserta perbedaannya
TUJUAN: C4 MENGANALISIS | Arsitektur dan regulasi pendukung di Indonesia: SNAP, BSPI 2030, dan UU PDP
TUJUAN: C5 MENGEVALUASI | Model bisnis, kinerja, dan tantangan bank digital di Indonesia
TUJUAN: C4 MEMETAKAN | Alur uang, data, dan persetujuan pada satu kasus embedded finance
INSIGHT: Kaitan RPS: bahan kajian 5, CPMK-2.
=== SLIDE 3 ===
TATA: hook
BAGIAN: Mengapa ini penting
JUDUL: Bank yang tidak terlihat
ANGKA: Rp43,28 T | outstanding paylater gabungan bank dan perusahaan pembiayaan | Mei 2026
ANGKA: 32,80 juta | rekening paylater di perbankan, tumbuh 33,54% secara tahunan | Juni 2026
ANGKA: Rp940 ribu | rata-rata utang paylater per rekening di bank | Juni 2026
INSIGHT: Sebagian besar pengguna mungkin tidak merasa meminjam dari bank. Mengapa bisa begitu?
SUMBER: OJK, dikutip Katadata (8 Juli 2026) dan CNBC Indonesia (4 Agustus 2026)
=== SLIDE 4 ===
TATA: agenda
BAGIAN: Peta materi
JUDUL: Empat bagian pertemuan hari ini
POIN: Dari closed ke open | spektrum keterbukaan layanan keuangan
POIN: Arsitektur dan regulasi | API, SNAP, dan perlindungan data
POIN: Bank digital | model bisnis dan kinerja
POIN: Studi kasus | paylater di platform belanja
=== SLIDE 5 ===
TATA: pembatas
BAGIAN: Bagian A
JUDUL: Dari closed ke open
PENGANTAR: Bagaimana data dan layanan keuangan mulai mengalir keluar dari bank.
=== SLIDE 6 ===
TATA: kartu
BAGIAN: Bagian A
KETERANGAN: Dari closed ke open
JUDUL: Spektrum keterbukaan layanan keuangan
KARTU: Closed banking | Bank menguasai data, produk, dan seluruh antarmuka | Rekening hanya lewat kanal bank
KARTU: Open banking | Bank membuka akses rekening melalui API atas persetujuan nasabah | Aplikasi lain memulai pembayaran
KARTU: Open finance | Keterbukaan diperluas ke asuransi, investasi, pensiun | Satu aplikasi, seluruh portofolio
KARTU: Embedded finance | Layanan keuangan melebur ke platform non-keuangan | Paylater di checkout
INSIGHT: Semakin ke kanan, data makin mengalir dan perlindungan konsumen makin rumit.
=== SLIDE 7 ===
TATA: tabel
BAGIAN: Bagian A
JUDUL: Screen scraping dan open API berbeda pada empat aspek
TABEL: Aspek | Screen scraping | Open API
BARIS: Cara akses | Pengguna menyerahkan username dan kata sandi | Token akses terbatas atas persetujuan
BARIS: Cakupan | Seluruh isi akun terbuka | Hanya data yang diizinkan
BARIS: Pencabutan | Harus mengganti kata sandi | Izin dapat dicabut kapan saja
BARIS: Keamanan | Rentan dan sulit diawasi | Terstandar dan dapat diaudit
=== SLIDE 8 ===
TATA: grafik
BAGIAN: Temuan dan Pembahasan
KETERANGAN: SQ1 Potensi
JUDUL: Nilai ekspor ke tiga mitra turun 49,0 persen karena harga, sedangkan muatan nonbahan bakar tetap sempit
GRAFIK: batang | Nilai ekspor (US$ juta)
KATEGORI: 2022 | 2023 | 2024 | 2025
SERI: Nilai total | 5.897 | 4.097 | 3.437 | 3.009
SERI: Nonbahan bakar | 496,3 | 311,0 | 260,6 | 521,3
ANGKA: 17,3% | nonbahan bakar dari arus ke tiga mitra | 2025
ANGKA: 96,8% | peti kemas Kariangau arus domestik | 2025
INSIGHT: Volume naik, nilai turun: masalahnya harga, bukan permintaan.
SUMBER: BPS (2026), UN Comtrade (2026)
=== SLIDE 9 ===
TATA: icebreaking
BAGIAN: Jeda
JUDUL: Tebak layanan keuangan di balik aplikasi favorit Anda
AKTIVITAS: Buka satu aplikasi belanja atau transportasi di ponsel Anda
AKTIVITAS: Catat semua fitur keuangan yang Anda temukan
AKTIVITAS: Bandingkan dengan teman sebelah: siapa penyedia sebenarnya?
DURASI: 5 menit
INSIGHT: Layanan keuangan sering hadir tanpa logo bank.
=== SLIDE 10 ===
TATA: alur
BAGIAN: Bagian B
JUDUL: Lima tahap pelaksanaan riset
LANGKAH: Data sekunder | BPS dan UN Comtrade
LANGKAH: Data primer | Wawancara 25 informan
LANGKAH: Analisis | Tematik dan AHP
LANGKAH: Sintesis | Pertemukan kuantitatif dan kualitatif
LANGKAH: Luaran | Instrumen dan skenario
=== SLIDE 11 ===
TATA: banding
BAGIAN: Bagian B
JUDUL: Open banking dan open finance berbeda cakupan
KIRI: Open banking
KIRI_POIN: Rekening dan pembayaran
KIRI_POIN: Data dipegang bank
KIRI_POIN: Tantangan: standar API antarbank
KANAN: Open finance
KANAN_POIN: Seluruh layanan keuangan
KANAN_POIN: Data di banyak lembaga
KANAN_POIN: Tantangan: koordinasi lintas regulator
INSIGHT: Data keuangan adalah milik nasabah, bukan lembaga penyimpannya.
=== SLIDE 12 ===
TATA: statistik
BAGIAN: Bagian B
JUDUL: Tiga angka kunci bank digital
ANGKA: 2 koridor | Kaltim termuat pada Central dan East Economic Corridor | Mei 2026
ANGKA: 271,46 juta ton | ekspor provinsi 2024 | 2024
ANGKA: 34,18% | pangsa pertambangan dalam PDRB | 2025
SUMBER: BPS Kaltim (2026)
=== SLIDE 13 ===
TATA: studi-kasus
BAGIAN: Bagian C
JUDUL: Paylater di platform belanja
PENGANTAR: Pada 2026 outstanding paylater gabungan mencapai Rp43,28 triliun. Banyak transaksi terjadi di checkout platform belanja, dengan bank sebagai pemberi dana di belakang layar.
POIN: Siapa yang menanggung risiko kredit?
POIN: Data apa yang mengalir dan atas persetujuan siapa?
POIN: Apa peran regulator?
SUMBER: OJK (2026) [PERLU CEK]
=== SLIDE 14 ===
TATA: poin
BAGIAN: Bagian C
JUDUL: Tiga risiko perlindungan konsumen
POIN: Utang tak terasa | transaksi kecil menumpuk menjadi beban besar
POIN: Data berlebih | izin akses lebih luas dari kebutuhan
POIN: Sengketa | nasabah bingung harus mengadu ke mana
INSIGHT: Kemudahan dan perlindungan harus tumbuh bersama.
=== SLIDE 15 ===
TATA: refleksi
BAGIAN: Refleksi
JUDUL: Apa artinya bagi keputusan Anda
POIN: Kapan terakhir Anda memakai layanan keuangan tanpa sadar?
POIN: Data apa yang rela Anda bagikan demi kemudahan?
POIN: Jika menjadi regulator, aturan apa yang Anda buat pertama?
=== SLIDE 16 ===
TATA: kutipan
BAGIAN: Penutup
KUTIPAN: Data keuangan adalah milik nasabah, bukan milik lembaga yang menyimpannya.
OLEH: Ringkasan materi pertemuan
=== SLIDE 17 ===
TATA: penutup
BAGIAN: Penutup
JUDUL: Pesan kunci pertemuan
POIN: Keterbukaan data membuka inovasi
POIN: Embedded finance memindahkan bank ke balik layar
POIN: Perlindungan konsumen adalah syarat, bukan tambahan
SUBJUDUL: Terima kasih
=== SLIDE 18 ===
TATA: referensi
BAGIAN: Referensi
JUDUL: Daftar pustaka
POIN: Bank Indonesia. (2019). Blueprint Sistem Pembayaran Indonesia 2025. Bank Indonesia.
POIN: Otoritas Jasa Keuangan. (2026). Statistik Perbankan Indonesia. OJK.
=== SLIDE 20 ===
TATA: gambar
BAGIAN: Lampiran 1
JUDUL: Peta wilayah studi
PENGANTAR: Wilayah simpul Gateway dan Hinterland.
=== SLIDE 21 ===
TATA: grafik
BAGIAN: Lampiran 2
JUDUL: Komposisi ekspor 2025
GRAFIK: donat | Komposisi ekspor (%)
KATEGORI: Batu bara | Sawit | Lainnya
SERI: Pangsa | 70,5 | 18,2 | 11,3
SUMBER: BPS (2026)
=== SELESAI ===`;
  return {
    outlineTeks: outline, kontenTeks: konten,
    proyek: {
      id: 'uji', nama: 'Uji',
      info: { tujuan: 'mengajar', topik: 'Open finance', judul: 'Open Finance, Embedded Finance & Bank Digital', subjudul: 'Ketika layanan keuangan keluar dari gedung bank dan melebur ke dalam aplikasi sehari-hari', penyaji: 'Muhammad Ramadhani Kesuma, S.E., M.M., BKP.', institusi: 'Program Studi S1 Manajemen, FEB Universitas Mulawarman', acara: 'Lab. Teknologi Keuangan (MNJ-S1-038)  |  Pertemuan 7', labelSampul: 'Lab. Teknologi Keuangan  |  MNJ-S1-038  |  Pertemuan 7', tanggal: '2026', targetSlide: 21, bahasa: 'id' },
      klarifikasi: { gaya: 'akademik-profesional' },
      tampilan: { palet: 'navy', nuansa: 'digital', sampulGaya: 'panel', nomorHalaman: true, footer: true, logo: [] },
      outline: {}, konten: { slides: {} }, gambar: {}, narasi: {}
    }
  };
};
