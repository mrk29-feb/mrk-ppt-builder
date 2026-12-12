/* ==========================================================================
   MRK PPT BUILDER: data acuan
   Tujuan presentasi, struktur wajib per tujuan, tata letak (tata) slide,
   palet warna, nuansa tema, dan gaya visual.
   ========================================================================== */
(function (root) {
  'use strict';

  // ---------- Tujuan presentasi dan struktur wajibnya ----------
  // struktur: urutan blok yang WAJIB diikuti AI saat menyusun outline.
  const TUJUAN = {
    mengajar: {
      nama: 'Perkuliahan / mengajar',
      nada: 'pedagogis, sistematis, transformatif dan insightful: mahasiswa diajak berpikir, bukan hanya menerima informasi; ada contoh, ilustrasi, dan kaitan dengan praktik nyata',
      struktur: [
        'sampul: judul pertemuan, label mata kuliah dan pertemuan',
        'tujuan: tujuan pembelajaran 3 sampai 4 butir, tiap butir diberi level taksonomi Bloom (C2 sampai C6) dan kata kerja operasional',
        'hook: satu fakta, data, atau pertanyaan pemantik yang relevan dan tidak berlebihan (tidak bombastis, tidak clickbait), dengan sumber',
        'agenda: peta materi pertemuan (opsional bila materi panjang)',
        'materi tahap 1 (konsep dasar): diawali slide pembatas bagian, lalu kartu/banding/alur/tabel',
        'icebreaking: TEPAT di tengah presentasi (antara 40 dan 60 persen urutan slide), aktivitas singkat 3 sampai 7 menit yang terkait materi',
        'materi tahap 2 (pendalaman dan penerapan): pembatas bagian, analisis, data, regulasi atau kerangka',
        'studi-kasus: satu kasus nyata yang dapat diverifikasi, dengan pertanyaan analisis',
        'refleksi: 2 sampai 4 pertanyaan refleksi yang menghubungkan materi dengan pengalaman atau keputusan nyata',
        'penutup: ringkasan pesan kunci dan jembatan ke pertemuan berikutnya',
        'referensi: daftar pustaka yang benar-benar dirujuk'
      ],
      wajibTata: ['sampul', 'tujuan', 'hook', 'icebreaking', 'refleksi', 'penutup'],
      label: 'LAB / MATA KULIAH  |  KODE  |  PERTEMUAN'
    },
    'riset-pemda': {
      nama: 'Paparan riset ke pemerintah daerah',
      nada: 'formal kebijakan, berbasis data, kredibel; implikasi kebijakan jelas dan dipetakan menurut kewenangan (provinsi, kabupaten/kota, pusat, badan usaha)',
      struktur: [
        'sampul: judul riset, tim, mitra, tahun',
        'hook: pesan inti penelitian (jawaban singkat atas pertanyaan utama) dalam satu kalimat tegas namun tidak berlebihan',
        'latar belakang: konteks dengan angka kunci bersumber',
        'masalah dan celah penelitian',
        'rumusan masalah dan tujuan',
        'landasan dan metodologi: desain, data, informan, analisis',
        'temuan dan pembahasan: beberapa slide, satu temuan per slide, judul slide menyatakan temuan',
        'rekomendasi kebijakan: menurut kewenangan dan jangka waktu',
        'keterbatasan penelitian',
        'penutup: pesan kunci',
        'daftar-lampiran lalu slide lampiran (BAGIAN diawali kata "Lampiran")'
      ],
      wajibTata: ['sampul', 'hook', 'penutup'],
      kataWajib: ['metod', 'temuan', 'rekomendasi', 'keterbatasan'],
      label: 'SEMINAR AKHIR / PAPARAN HASIL'
    },
    'riset-hibah': {
      nama: 'Paparan riset ke pemberi hibah (OJK, BI, kementerian, dll.)',
      nada: 'kredibel, berbasis data, menunjukkan kebaruan, kelayakan, dan dampak; tegas soal luaran dan akuntabilitas',
      struktur: [
        'sampul: judul, tim, pemberi hibah, tahun',
        'hook: urgensi masalah dalam satu fakta bersumber, tidak dramatis',
        'masalah dan urgensi',
        'kebaruan dan posisi riset (state of the art)',
        'tujuan dan luaran yang dijanjikan',
        'metodologi dan rencana kerja',
        'temuan atau progres (bila paparan hasil)',
        'dampak, pemanfaatan, dan keberlanjutan',
        'keterbatasan dan mitigasi risiko',
        'penutup: pesan kunci',
        'daftar-lampiran lalu slide lampiran (BAGIAN diawali kata "Lampiran")'
      ],
      wajibTata: ['sampul', 'hook', 'penutup'],
      kataWajib: ['metod', 'luaran', 'dampak', 'keterbatasan'],
      label: 'PAPARAN HIBAH / LAPORAN KEMAJUAN'
    },
    narasumber: {
      nama: 'Narasumber / pembicara tamu',
      nada: 'akademik profesional namun komunikatif; praktis, ada contoh nyata dan implikasi bagi audiens',
      struktur: [
        'sampul: judul materi, nama acara, penyelenggara',
        'hook: pertanyaan atau fakta pemantik bersumber, tidak berlebihan',
        'agenda: peta pembicaraan',
        'konteks: mengapa topik ini penting sekarang',
        'inti pembahasan: 2 sampai 4 bagian, masing-masing diawali pembatas',
        'studi-kasus: contoh nyata yang dapat diverifikasi',
        'implikasi praktis bagi audiens',
        'penutup: pesan kunci atau kutipan'
      ],
      wajibTata: ['sampul', 'hook', 'penutup'],
      label: 'NAMA ACARA  |  PENYELENGGARA'
    },
    bisnis: {
      nama: 'Bisnis / pitch',
      nada: 'persuasif namun profesional, visual kuat, value proposition menonjol, angka pasar bersumber',
      struktur: [
        'sampul: nama usaha atau produk, tagline',
        'hook: masalah pelanggan dalam satu fakta bersumber',
        'masalah',
        'solusi dan value proposition',
        'pasar: ukuran dan segmen, bersumber',
        'model bisnis dan aliran pendapatan',
        'traksi atau bukti awal',
        'pesaing dan keunggulan (banding)',
        'strategi dan rencana',
        'kebutuhan atau ajakan (ask)',
        'penutup: pesan kunci dan kontak'
      ],
      wajibTata: ['sampul', 'hook', 'penutup'],
      label: 'NAMA USAHA  |  PITCH'
    }
  };

  // ---------- Tata letak slide ----------
  // wajib: kunci yang harus ada. jumlah: batas jumlah baris untuk kunci berulang.
  const TATA = {
    sampul: { nama: 'Sampul', wajib: [], ket: 'Sampul. Teks diambil dari data proyek; gambar latar terpisah.' },
    hook: { nama: 'Hook pembuka', wajib: ['JUDUL', 'INSIGHT'], ket: 'Fakta atau pertanyaan pemantik. Isi ANGKA (1 sampai 3) atau POIN atau KUTIPAN, lalu INSIGHT sebagai pertanyaan atau penegas.' },
    tujuan: { nama: 'Tujuan pembelajaran', wajib: ['JUDUL', 'TUJUAN'], jumlah: { TUJUAN: [2, 5] }, ket: 'TUJUAN: C2 MENJELASKAN | isi tujuan.' },
    agenda: { nama: 'Agenda / peta materi', wajib: ['JUDUL', 'POIN'], jumlah: { POIN: [3, 7] } },
    pembatas: { nama: 'Pembatas bagian', wajib: ['JUDUL'], ket: 'Slide pembuka bagian. JUDUL = nama bagian, PENGANTAR = satu kalimat arah bagian.' },
    poin: { nama: 'Poin bertingkat', wajib: ['JUDUL', 'POIN'], jumlah: { POIN: [2, 6] } },
    kartu: { nama: 'Kartu bernomor', wajib: ['JUDUL', 'KARTU'], jumlah: { KARTU: [2, 6] }, ket: 'KARTU: judul kartu | isi | catatan kecil (opsional).' },
    statistik: { nama: 'Angka besar', wajib: ['JUDUL', 'ANGKA', 'SUMBER'], jumlah: { ANGKA: [2, 4] }, ket: 'ANGKA: nilai | keterangan | periode data.' },
    tabel: { nama: 'Tabel', wajib: ['JUDUL', 'TABEL', 'BARIS'], jumlah: { BARIS: [2, 8] }, ket: 'TABEL: kepala kolom dipisah |, BARIS: isi baris dipisah |, maksimal 5 kolom.' },
    grafik: { nama: 'Grafik', wajib: ['JUDUL', 'GRAFIK', 'KATEGORI', 'SERI', 'SUMBER'], jumlah: { SERI: [1, 4], ANGKA: [0, 3] }, ket: 'GRAFIK: jenis | judul grafik (satuan). Jenis: batang, batang-h, garis, area, pai, donat.' },
    alur: { nama: 'Alur / tahapan', wajib: ['JUDUL', 'LANGKAH'], jumlah: { LANGKAH: [3, 6] }, ket: 'LANGKAH: nama tahap | penjelasan singkat (opsional).' },
    banding: { nama: 'Perbandingan dua sisi', wajib: ['JUDUL', 'KIRI', 'KANAN', 'KIRI_POIN', 'KANAN_POIN'], jumlah: { KIRI_POIN: [2, 5], KANAN_POIN: [2, 5] } },
    'studi-kasus': { nama: 'Studi kasus', wajib: ['JUDUL', 'PENGANTAR', 'POIN', 'SUMBER'], jumlah: { POIN: [2, 4] }, ket: 'PENGANTAR = narasi kasus; POIN = pertanyaan analisis.' },
    icebreaking: { nama: 'Icebreaking', wajib: ['JUDUL', 'AKTIVITAS', 'DURASI'], jumlah: { AKTIVITAS: [1, 4] } },
    refleksi: { nama: 'Refleksi', wajib: ['JUDUL', 'POIN'], jumlah: { POIN: [2, 4] } },
    kutipan: { nama: 'Kutipan / pesan kunci', wajib: ['KUTIPAN'] },
    gambar: { nama: 'Gambar dominan', wajib: ['JUDUL'], ket: 'Slide yang isinya terutama gambar (peta, foto, diagram) yang diunggah. PENGANTAR = keterangan gambar.' },
    penutup: { nama: 'Penutup', wajib: ['JUDUL'], ket: 'Pesan kunci (KUTIPAN atau POIN 2 sampai 4) dan terima kasih.' },
    referensi: { nama: 'Referensi', wajib: ['JUDUL', 'POIN'], jumlah: { POIN: [1, 12] } },
    'daftar-lampiran': { nama: 'Daftar lampiran', wajib: [], ket: 'Dibuat otomatis dari slide ber-BAGIAN "Lampiran ...", lengkap dengan tautan.' }
  };

  // Kunci yang dikenali parser konten
  const KUNCI = ['TATA', 'BAGIAN', 'KETERANGAN', 'JUDUL', 'SUBJUDUL', 'PENGANTAR', 'POIN', 'KARTU', 'TUJUAN', 'ANGKA', 'LANGKAH',
    'KIRI', 'KANAN', 'KIRI_POIN', 'KANAN_POIN', 'TABEL', 'BARIS', 'GRAFIK', 'KATEGORI', 'SERI', 'KUTIPAN', 'OLEH', 'AKTIVITAS',
    'DURASI', 'INSIGHT', 'SUMBER', 'ADEGAN_GAMBAR', 'CATATAN'];
  const KUNCI_ULANG = ['POIN', 'KARTU', 'TUJUAN', 'ANGKA', 'LANGKAH', 'KIRI_POIN', 'KANAN_POIN', 'BARIS', 'SERI', 'AKTIVITAS', 'CATATAN'];

  // Batas panjang (karakter) agar teks muat di slide
  const BATAS = { JUDUL: 110, SUBJUDUL: 160, PENGANTAR: 420, POIN: 190, KARTU: 260, TUJUAN: 170, ANGKA: 150, LANGKAH: 130,
    KIRI_POIN: 150, KANAN_POIN: 150, BARIS: 260, INSIGHT: 210, SUMBER: 230, KUTIPAN: 260, AKTIVITAS: 220, KETERANGAN: 40 };

  // ---------- Palet ----------
  const PALET = {
    navy: { nama: 'Navy (bawaan)', primer: '1B2A4A', aksen: 'F2B45A', sekunder: '2E6DA4', tersier: '2BA58C', kartu: 'EAF0F6', garis: 'D3DCE6', teks: '1F2937', redup: '6B7280', insight: '8FE3CF' },
    maroon: { nama: 'Maroon dan emas', primer: '5E1A24', aksen: 'D9A441', sekunder: '9B3D4B', tersier: '3C7A6B', kartu: 'F5ECEC', garis: 'E3D2D2', teks: '2A1F21', redup: '756566', insight: 'F2D38B' },
    hutan: { nama: 'Hijau hutan', primer: '1E4434', aksen: 'E9B44C', sekunder: '2F7A57', tersier: '3E7CB1', kartu: 'E9F2EC', garis: 'CFE0D5', teks: '1D2A24', redup: '5F6E66', insight: 'B5E6C9' },
    laut: { nama: 'Teal laut', primer: '0E3F4F', aksen: 'F4A259', sekunder: '1C7C8C', tersier: '5B8E3E', kartu: 'E6F1F3', garis: 'CBDFE3', teks: '17282D', redup: '5D7278', insight: '9FE0E8' },
    ungu: { nama: 'Ungu akademik', primer: '33295E', aksen: 'F0B44C', sekunder: '5A4FA0', tersier: '2B9C8A', kartu: 'EEECF6', garis: 'D8D4EA', teks: '221F33', redup: '6A6680', insight: 'C9C1F5' },
    arang: { nama: 'Arang dan terakota', primer: '2B2D33', aksen: 'E07A5F', sekunder: '3D5A80', tersier: '81B29A', kartu: 'F0EFEC', garis: 'DDDAD3', teks: '1E1F23', redup: '6C6C70', insight: 'F2CC8F' },
    biru: { nama: 'Biru dan kuning', primer: '123C7A', aksen: 'F6C445', sekunder: '2F78C4', tersier: '1FA187', kartu: 'E8F0FA', garis: 'CFDDF0', teks: '14243B', redup: '5E6B7E', insight: 'FFE08A' }
  };

  // ---------- Nuansa tema (selain warna) ----------
  // motif: garis latar; lencana: bentuk penanda nomor; gayaGambar: arah gaya untuk prompt gambar.
  const NUANSA = {
    umum: { nama: 'Umum / akademik', motif: 'titik', lencana: 'ellipse', gayaGambar: 'clean editorial photography, soft natural light, academic and professional atmosphere' },
    maritim: { nama: 'Maritim / pelabuhan / kelautan', motif: 'gelombang', lencana: 'ellipse', gayaGambar: 'cinematic maritime photography, harbor and sea at golden hour, calm water reflections' },
    digital: { nama: 'Digital / fintech / teknologi', motif: 'sirkuit', lencana: 'roundRect', gayaGambar: 'modern tech editorial image, subtle network and data light trails, clean futuristic but realistic' },
    ekonomi: { nama: 'Ekonomi / keuangan / perdagangan', motif: 'tren', lencana: 'roundRect', gayaGambar: 'professional finance and trade editorial image, city business district or market activity, crisp light' },
    lingkungan: { nama: 'Lingkungan / ESG / pertanian', motif: 'organik', lencana: 'ellipse', gayaGambar: 'natural landscape photography, lush tropical environment, soft daylight, sustainable atmosphere' },
    kebijakan: { nama: 'Kebijakan publik / pemerintahan', motif: 'pilar', lencana: 'hexagon', gayaGambar: 'documentary style public sector imagery, government building or public infrastructure, balanced composition' },
    pendidikan: { nama: 'Pendidikan / pembelajaran', motif: 'kisi', lencana: 'ellipse', gayaGambar: 'warm educational setting, campus or classroom atmosphere, natural light, candid but not posed' },
    bisnis: { nama: 'Bisnis / kewirausahaan / UMKM', motif: 'diagonal', lencana: 'roundRect', gayaGambar: 'authentic small business and entrepreneurship photography, warm tones, real workplace details' }
  };

  const GAYA = {
    'akademik-profesional': 'Akademik profesional',
    'formal-elegan': 'Formal elegan',
    'modern-minimalis': 'Modern minimalis',
    'bold-impactful': 'Bold dan impactful'
  };

  const GAYA_GAMBAR = {
    foto: 'photorealistic, high detail, natural colors',
    ilustrasi: 'flat vector illustration, clean shapes, limited color palette, no outlines clutter',
    isometrik: '3D isometric illustration, soft shadows, clean background'
  };

  root.MRKData = { TUJUAN, TATA, KUNCI, KUNCI_ULANG, BATAS, PALET, NUANSA, GAYA, GAYA_GAMBAR, VERSI: '1.0.0' };
})(typeof window !== 'undefined' ? window : globalThis);
