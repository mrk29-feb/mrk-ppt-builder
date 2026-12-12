/* ==========================================================================
   MRK PPT BUILDER: pembuat prompt untuk AI luar (Gemini, Claude, dll.)
   Dashboard tidak memanggil AI. Bapak menyalin prompt, menempel jawaban AI.
   Semua prompt ketat: format tetap, setiap angka bersumber, tanpa mengarang.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.MRKData;
  const BATAS_PENUH = 45000; // karakter sumber yang masih dimasukkan utuh ke satu prompt
  const BATAS_BAGIAN = 24000; // ukuran tiap potongan dokumen untuk mode bertahap

  const bahasaTeks = (b) => ({ id: 'Bahasa Indonesia baku yang lugas (EYD)', en: 'English (formal academic)', campuran: 'Bahasa Indonesia, dengan istilah teknis bahasa Inggris dicetak apa adanya bila memang lazim' }[b] || 'Bahasa Indonesia baku yang lugas (EYD)');

  function konteks(p) {
    const i = p.info || {}; const k = p.klarifikasi || {}; const tj = D.TUJUAN[i.tujuan] || D.TUJUAN.mengajar;
    const baris = [
      `Tujuan presentasi: ${tj.nama}`,
      `Topik: ${i.topik || i.judul || '-'}`,
      i.judul ? `Judul kerja: ${i.judul}` : '',
      `Audiens: ${i.audiens || '-'}`,
      `Bahasa konten: ${bahasaTeks(i.bahasa)}`,
      i.acara ? `Acara/mata kuliah: ${i.acara}` : '',
      i.penyaji ? `Penyaji: ${i.penyaji}${i.institusi ? ', ' + i.institusi : ''}` : '',
      `Target jumlah slide: ${i.targetSlide || 20} (minimal 15)`,
      `Gaya: ${D.GAYA[k.gaya] || k.gaya || 'Akademik profesional'}${k.gayaBebas ? ' (' + k.gayaBebas + ')' : ''}`,
      `Nada: ${tj.nada}`,
      k.dataWajib ? `Data/temuan yang WAJIB masuk: ${k.dataWajib}` : '',
      k.penekanan ? `Bagian yang perlu ditekankan: ${k.penekanan}` : '',
      k.batasan ? `Batasan konten: ${k.batasan}` : '',
      i.catatan ? `Catatan penyaji: ${i.catatan}` : '',
      k.analisis ? `Hasil bedah dokumen sebelumnya (sudah disetujui penyaji):\n${k.analisis}` : ''
    ];
    return baris.filter(Boolean).join('\n');
  }

  function aturanUmum(p) {
    const ada = p.sumber && p.sumber.teks;
    return `ATURAN KETAT (wajib dipatuhi seluruhnya):
1. ${ada ? 'Gunakan dokumen sumber yang diberikan sebagai rujukan utama. Data, angka, nama regulasi, dan temuan HANYA boleh diambil dari dokumen sumber atau dari sumber publik yang benar-benar ada dan Anda sebutkan jelas.' : 'Gunakan hanya fakta yang dapat diverifikasi dari sumber publik yang jelas (lembaga resmi, jurnal, laporan resmi).'}
2. Jangan mengarang fakta, angka, kutipan, nama orang, nama regulasi, atau referensi. Bila data tidak tersedia, tulis [DATA TIDAK TERSEDIA]. Bila Anda tidak yakin, tambahkan penanda [PERLU CEK] tepat setelah klaim itu.
3. Setiap angka atau data wajib disertai SUMBER (lembaga atau penulis, judul ringkas, tahun, dan bila ada halaman atau tabel).
4. Jangan gunakan em dash atau en dash sama sekali. Ganti dengan koma, titik dua, atau kalimat baru. Rentang ditulis dengan kata "sampai" (contoh: 2021 sampai 2025). Tanda hubung hanya untuk kata ulang (contoh: kata-kata).
5. Tulis jawaban secara eksplisit, lugas, dan langsung ke isi. Tanpa basa-basi pembuka, tanpa penutup, tanpa komentar di luar format.
6. Ikuti format jawaban PERSIS seperti diminta, termasuk penanda awal dan akhir. Jawaban di luar format akan ditolak otomatis oleh sistem.
7. Jangan memakai markdown (tanpa **tebal**, tanpa #judul, tanpa tabel markdown).`;
  }

  // ---------- Sumber ----------
  const modeBertahap = (p) => !!(p.sumber && p.sumber.teks && p.sumber.teks.length > BATAS_PENUH);

  function petaSumber(p) {
    const s = p.sumber; if (!s || !s.bagian || !s.bagian.length) return '';
    return 'PETA DOKUMEN SUMBER (kode bagian):\n' + s.bagian.map((b) => `${b.kode}: ${b.judul} (${b.teks.length.toLocaleString('id-ID')} karakter)`).join('\n');
  }

  function blokSumberPenuh(p) {
    const s = p.sumber; if (!s || !s.teks) return '';
    return `DOKUMEN SUMBER: "${s.namaBerkas}"\n${petaSumber(p)}\n\n<<<AWAL DOKUMEN>>>\n${s.bagian.map((b) => `[${b.kode}] ${b.judul}\n${b.teks}`).join('\n\n')}\n<<<AKHIR DOKUMEN>>>`;
  }

  // Potongan dokumen untuk mode bertahap (setiap potongan maks. BATAS_BAGIAN karakter)
  function potonganBaca(p) {
    const s = p.sumber; if (!s || !s.bagian) return [];
    const out = []; let kini = { kode: [], teks: '' };
    s.bagian.forEach((b) => {
      const blok = `[${b.kode}] ${b.judul}\n${b.teks}\n\n`;
      if (kini.teks && kini.teks.length + blok.length > BATAS_BAGIAN) { out.push(kini); kini = { kode: [], teks: '' }; }
      kini.kode.push(b.kode); kini.teks += blok;
    });
    if (kini.teks) out.push(kini);
    return out;
  }

  function promptBaca(p, k) {
    const pot = potonganBaca(p); const x = pot[k];
    return `Saya akan mengirim dokumen sumber "${p.sumber.namaBerkas}" dalam ${pot.length} bagian karena panjang. Ini bagian ${k + 1} dari ${pot.length} (${x.kode.join(', ')}).
Baca dan ingat isinya dengan cermat, termasuk angka, tabel, nama regulasi, dan kode bagian [B..] di awal tiap bagian. Jangan merangkum dan jangan menanggapi isinya dulu.
Jawab HANYA dengan satu baris: SIAP BAGIAN ${k + 1}

${k === 0 ? petaSumber(p) + '\n\n' : ''}<<<AWAL BAGIAN ${k + 1}>>>
${x.teks}<<<AKHIR BAGIAN ${k + 1}>>>`;
  }

  function sumberUntukPrompt(p, kodeDipakai) {
    if (!p.sumber || !p.sumber.teks) return 'Tidak ada dokumen sumber. Kembangkan dari topik dengan fakta yang dapat diverifikasi.';
    if (!modeBertahap(p)) return blokSumberPenuh(p);
    const pilih = (p.sumber.bagian || []).filter((b) => kodeDipakai && kodeDipakai.includes(b.kode));
    let teks = `Dokumen sumber "${p.sumber.namaBerkas}" sudah saya kirim bertahap di percakapan ini. Gunakan isinya.\n${petaSumber(p)}`;
    if (pilih.length) {
      let isi = ''; pilih.forEach((b) => { if (isi.length < 30000) isi += `[${b.kode}] ${b.judul}\n${b.teks.slice(0, 30000 - isi.length)}\n\n`; });
      teks += `\n\nUntuk slide-slide ini, bagian yang paling relevan saya tempel ulang:\n<<<AWAL KUTIPAN>>>\n${isi}<<<AKHIR KUTIPAN>>>`;
    }
    return teks;
  }

  // ---------- FASE 2: bedah dokumen ----------
  function promptAnalisis(p) {
    return `Anda adalah analis senior yang membantu saya menyiapkan presentasi. Sebelum menyusun outline, bedah dulu bahan berikut.

KONTEKS PRESENTASI
${konteks(p)}

${aturanUmum(p)}

${modeBertahap(p) ? sumberUntukPrompt(p, []) : sumberUntukPrompt(p)}

TUGAS
Hasilkan bedah bahan dengan lima bagian berikut, persis dengan judul bagian ini:
PESAN UTAMA: satu kalimat inti yang paling layak dibawa audiens pulang.
RINGKASAN: 5 sampai 8 poin isi terpenting, masing-masing dengan kode bagian sumber [B..].
DATA KUNCI: daftar angka atau fakta terpenting, format: angka | arti | sumber dan kode bagian.
CELAH DAN AMBIGUITAS: hal yang tidak jelas, data yang hilang, atau klaim yang perlu dicek.
PERTANYAAN KLARIFIKASI: 3 sampai 6 pertanyaan untuk saya (penyaji) yang jawabannya akan mengubah isi presentasi.
Gunakan ${bahasaTeks((p.info || {}).bahasa)}. Tanpa em dash.`;
  }

  // ---------- FASE 3: outline ----------
  function daftarTata(tujuan) {
    const urut = ['sampul', 'hook', 'tujuan', 'agenda', 'pembatas', 'poin', 'kartu', 'statistik', 'tabel', 'grafik', 'alur', 'banding', 'studi-kasus', 'icebreaking', 'refleksi', 'kutipan', 'gambar', 'penutup', 'referensi', 'daftar-lampiran'];
    return urut.filter((t) => !(tujuan !== 'mengajar' && ['icebreaking', 'tujuan', 'refleksi'].includes(t)))
      .map((t) => `- ${t}: ${D.TATA[t].nama}${D.TATA[t].ket ? '. ' + D.TATA[t].ket : ''}`).join('\n');
  }

  function formatOutline() {
    return `FORMAT JAWABAN (wajib persis, satu slide = satu kepala + poin):
=== OUTLINE ===
#1 | sampul | Pembuka | Judul presentasi
- poin utama
GAMBAR: ya
#2 | hook | Mengapa ini penting | Judul slide yang menyatakan pesan
- poin utama 1
- poin utama 2
RUJUKAN: B1, B3
... (lanjutkan sampai slide terakhir)
=== SELESAI ===

Keterangan format:
- Kepala slide: #nomor | tata | BAGIAN | judul. Nomor urut mulai 1 tanpa lompat. Tanda | hanya sebagai pemisah.
- BAGIAN adalah label kecil di pojok kiri atas slide (contoh: Latar Belakang, Bagian A, Temuan dan Pembahasan). Slide lampiran memakai BAGIAN yang diawali kata "Lampiran".
- Judul slide berupa kalimat yang menyatakan pesan atau temuan, bukan sekadar topik (contoh baik: "Nilai ekspor turun 49 persen karena harga, bukan volume").
- 2 sampai 5 poin utama per slide, tiap poin satu baris diawali "- ".
- GAMBAR: ya hanya untuk slide yang benar-benar terbantu gambar ilustratif (sampul selalu ya). Selain itu jangan tulis baris GAMBAR.
- RUJUKAN: kode bagian dokumen sumber yang menjadi dasar slide (bila ada dokumen sumber).`;
  }

  function promptOutline(p) {
    const i = p.info || {}; const tj = D.TUJUAN[i.tujuan] || D.TUJUAN.mengajar;
    return `Anda adalah perancang presentasi ${i.tujuan === 'mengajar' ? 'pembelajaran transformatif' : 'akademik dan kebijakan'} kelas atas. Susun OUTLINE presentasi yang sistematis, terstruktur, profesional akademis, komprehensif, dan insightful.

KONTEKS PRESENTASI
${konteks(p)}

${aturanUmum(p)}

STRUKTUR WAJIB untuk ${tj.nama} (ikuti urutannya; boleh menambah slide isi di antara blok):
${tj.struktur.map((s, n) => `${n + 1}. ${s}`).join('\n')}

PRINSIP
- Hook di awal harus tajam namun tidak berlebihan: fakta bersumber atau pertanyaan yang relevan, tanpa sensasi.
- Alur logis dan bertahap; setiap slide punya satu pesan.${i.tujuan === 'mengajar' ? `
- Pembelajaran transformatif: ajak mahasiswa membandingkan, menganalisis, menilai, dan mengaitkan dengan keputusan nyata; bukan sekadar definisi.
- Icebreaking diletakkan tepat di tengah (40 sampai 60 persen urutan slide), terkait materi, 3 sampai 7 menit.` : `
- Temuan dan rekomendasi harus berbasis data, dengan implikasi yang jelas bagi audiens.`}
- Variasikan tata letak (jangan banyak slide berturut-turut dengan tata yang sama). Gunakan statistik, grafik, atau tabel bila ada data angka.
- Jumlah slide ${i.targetSlide || 20}, tidak boleh kurang dari 15.

TATA YANG TERSEDIA (pakai nama tata persis seperti ini):
${daftarTata(i.tujuan)}

${sumberUntukPrompt(p, (p.sumber && p.sumber.bagian || []).map((b) => b.kode))}

${formatOutline()}`;
  }

  function promptRevisiOutline(p, catatan) {
    return `Revisi OUTLINE presentasi berikut sesuai catatan revisi. Pertahankan semua aturan dan format sebelumnya. Kirim ULANG OUTLINE LENGKAP (semua slide), bukan hanya bagian yang berubah.

KONTEKS PRESENTASI
${konteks(p)}

${aturanUmum(p)}

CATATAN REVISI DARI PENYAJI
${catatan}

OUTLINE SAAT INI
${p.outline.teks}

${formatOutline()}`;
  }

  // ---------- FASE 4: konten slide ----------
  const SPESIFIKASI = {
    hook: 'ANGKA: nilai | keterangan | periode (1 sampai 3 baris) ATAU POIN (2 sampai 3) ATAU KUTIPAN; INSIGHT: pertanyaan pemantik atau penegas (wajib); SUMBER bila ada angka.',
    tujuan: 'TUJUAN: C2 MENJELASKAN | rumusan tujuan (3 sampai 4 baris, level Bloom C1 sampai C6 dan kata kerja operasional huruf kapital); INSIGHT opsional (kaitan RPS/CPMK).',
    agenda: 'POIN: 3 sampai 7 butir agenda; PENGANTAR opsional.',
    pembatas: 'JUDUL: nama bagian; PENGANTAR: satu kalimat arah bagian ini.',
    poin: 'POIN: 2 sampai 6 butir; tiap butir boleh "judul singkat | penjelasan"; INSIGHT opsional; SUMBER bila ada data.',
    kartu: 'KARTU: judul kartu | isi 1 sampai 2 kalimat | catatan kecil atau contoh (opsional), 2 sampai 6 baris; INSIGHT opsional; SUMBER bila ada data.',
    statistik: 'ANGKA: nilai singkat (maks 12 karakter, contoh Rp43,28 T) | keterangan | periode data, 2 sampai 4 baris; INSIGHT: makna angka-angka itu; SUMBER wajib.',
    tabel: 'TABEL: kepala kolom dipisah | (2 sampai 5 kolom); BARIS: isi tiap baris dipisah | (2 sampai 8 baris, jumlah sel sama dengan kolom); INSIGHT opsional; SUMBER bila ada data.',
    grafik: 'GRAFIK: jenis | judul grafik dengan satuan (jenis: batang, batang-h, garis, area, pai, donat); KATEGORI: label sumbu dipisah |; SERI: nama seri | nilai | nilai ... (angka saja, desimal pakai koma; 1 sampai 4 seri; pai/donat hanya 1 seri); ANGKA opsional 1 sampai 3 kartu angka pendamping; INSIGHT; SUMBER wajib.',
    alur: 'LANGKAH: nama tahap | penjelasan singkat (3 sampai 6 baris); INSIGHT opsional.',
    banding: 'KIRI: judul sisi kiri; KIRI_POIN: butir (2 sampai 5 baris); KANAN: judul sisi kanan; KANAN_POIN: butir (2 sampai 5 baris); INSIGHT opsional.',
    'studi-kasus': 'PENGANTAR: narasi kasus nyata yang dapat diverifikasi (3 sampai 5 kalimat, sebut pihak, waktu, angka); POIN: 2 sampai 4 pertanyaan analisis; SUMBER wajib.',
    icebreaking: 'AKTIVITAS: langkah aktivitas (1 sampai 4 baris); DURASI: contoh 5 menit; PENGANTAR opsional (instruksi singkat); INSIGHT: kaitan aktivitas dengan materi.',
    refleksi: 'POIN: 2 sampai 4 pertanyaan refleksi; INSIGHT opsional.',
    kutipan: 'KUTIPAN: kalimat kutipan atau pesan kunci; OLEH: nama dan sumber kutipan (wajib bila kutipan tokoh, kutipan harus asli dan dapat diverifikasi).',
    gambar: 'PENGANTAR: keterangan gambar; SUMBER bila gambar berupa data/peta; ADEGAN_GAMBAR bila gambar ilustratif.',
    penutup: 'KUTIPAN: pesan kunci penutup ATAU POIN: 2 sampai 4 pesan kunci; SUBJUDUL opsional (contoh: Terima kasih).',
    referensi: 'POIN: satu referensi per baris dalam gaya APA 7, hanya referensi yang benar-benar dirujuk dan nyata.',
    sampul: 'JUDUL dan SUBJUDUL (opsional, hanya bila ingin mengusulkan judul yang lebih baik); ADEGAN_GAMBAR wajib.'
  };

  function formatKonten(tataDipakai) {
    return `FORMAT JAWABAN (wajib persis):
=== SLIDE 5 ===
TATA: kartu
BAGIAN: Landasan dan Metodologi
KETERANGAN: Desain penelitian
JUDUL: Metode campuran konvergen: data sekunder, dokumen, dan suara pemangku kepentingan dipertemukan
KARTU: Data sekunder | BPS dan UN Comtrade periode 2021 sampai 2025 | Ekspor menurut pelabuhan
KARTU: Kajian dokumen | RIPN dan Permenko 16/2025 | Status formal simpul
KARTU: Data primer | 25 informan pada empat lokus | Wawancara dan AHP
INSIGHT: Tiga jenis data dipertemukan agar temuan tidak bergantung pada satu sumber.
SUMBER: Laporan akhir penelitian (2026), Bab 3
=== SLIDE 6 ===
...
=== SELESAI ===

Aturan format:
- Setiap baris diawali KUNCI huruf kapital diikuti titik dua. Kunci berulang (POIN, KARTU, ANGKA, dll.) ditulis satu baris per butir.
- Kunci yang dikenali: ${D.KUNCI.filter((k) => k !== 'CATATAN').join(', ')}.
- TATA harus sama dengan outline. BAGIAN sama dengan outline. KETERANGAN = keterangan kecil di samping label (maks 4 kata, opsional).
- JUDUL berupa kalimat pesan, maks 110 karakter.
- INSIGHT = satu kalimat penegas yang tampil pada bilah gelap di bawah slide (maks 200 karakter).
- SUMBER wajib bila slide memuat angka atau data.
- ADEGAN_GAMBAR (bahasa Inggris, 1 sampai 2 kalimat) hanya untuk slide yang outline-nya GAMBAR: ya: gambarkan adegan visual yang akurat dan relevan, tanpa teks di dalam gambar.
- Spesifikasi per tata pada batch ini:
${tataDipakai.map((t) => `  ${t}: ${SPESIFIKASI[t] || ''}`).join('\n')}`;
  }

  function promptKonten(p, nomor) {
    const i = p.info || {}; const sl = p.outline.slides.filter((s) => nomor.includes(s.no));
    const kode = [...new Set(sl.flatMap((s) => s.rujukan || []))];
    const tata = [...new Set(sl.map((s) => s.tata))].filter((t) => t !== 'daftar-lampiran');
    const nomorLampiran = p.outline.slides.filter((s) => s.tata === 'daftar-lampiran').map((s) => s.no);
    return `Anda adalah perancang presentasi dan peneliti yang teliti. Tuliskan ISI SLIDE untuk slide nomor ${nomor[0]} sampai ${nomor[nomor.length - 1]} berdasarkan outline yang sudah disetujui. Isi harus substantif, mendalam, dan insightful, bukan poin kosong.

KONTEKS PRESENTASI
${konteks(p)}

${aturanUmum(p)}

OUTLINE LENGKAP YANG DISETUJUI (untuk menjaga alur; kerjakan hanya slide yang diminta)
${p.outline.teks}

SLIDE YANG DIMINTA PADA BATCH INI: ${nomor.filter((n) => !nomorLampiran.includes(n)).join(', ')}${nomorLampiran.some((n) => nomor.includes(n)) ? `\n(Slide ${nomorLampiran.join(', ')} adalah daftar-lampiran dan dibuat otomatis; jangan ditulis.)` : ''}

${sumberUntukPrompt(p, kode)}

ARAHAN ISI
- ${i.tujuan === 'mengajar' ? 'Pedagogis dan transformatif: beri contoh, analogi yang tepat, kaitan dengan praktik di Indonesia, dan pertanyaan yang memancing analisis.' : i.tujuan === 'bisnis' ? 'Persuasif dan profesional: value proposition menonjol, angka pasar bersumber.' : 'Berbasis data dan kredibel: implikasi kebijakan jelas, sebut kewenangan dan jangka waktu bila relevan.'}
- Teks harus muat di slide: ringkas tetapi berisi. Patuhi batas jumlah butir per tata.
- Jangan menulis ulang slide yang tidak diminta.

${formatKonten(tata)}`;
  }

  function promptPerbaikanKonten(p, daftar) {
    return `Beberapa slide pada jawaban Anda sebelumnya ditolak sistem pemeriksa format. Perbaiki HANYA slide berikut dan kirim ulang dalam format yang sama (=== SLIDE n === ... === SELESAI ===). Aturan tetap berlaku: tanpa em dash, setiap angka bersumber, tanpa mengarang.

${daftar.map((d) => `SLIDE ${d.no} ditolak karena:\n${d.galat.map((g) => '- ' + g).join('\n')}\nIsi sebelumnya:\n${d.mentah}`).join('\n\n')}

${formatKonten([...new Set(daftar.map((d) => d.tata).filter(Boolean))])}`;
  }

  // ---------- FASE 5: narasi ----------
  function ringkasSlide(p, no) {
    const k = p.konten && p.konten.slides && p.konten.slides[no];
    const o = p.outline.slides.find((s) => s.no === no) || {};
    if (!k || !k.data) return `${o.judul || ''}\n${(o.poin || []).join('\n')}`;
    return k.mentah.replace(/^=== SLIDE \d+ ===\n?/, '').replace(/^ADEGAN_GAMBAR:.*$/m, '').trim();
  }

  function promptNarasi(p, nomor) {
    const i = p.info || {}; const tj = D.TUJUAN[i.tujuan] || D.TUJUAN.mengajar;
    return `Anda adalah penulis naskah presentasi profesional. Tuliskan SCRIPT NARASI per slide untuk slide nomor ${nomor[0]} sampai ${nomor[nomor.length - 1]}. Isi slide sudah final.

KONTEKS PRESENTASI
${konteks(p)}

${aturanUmum(p)}

KETENTUAN NARASI
- Sistematis: mengalir logis dari slide ke slide, dengan kalimat transisi ke slide berikutnya.
- Komprehensif dan mendalam: setiap slide punya narasi penuh (sekitar 120 sampai 250 kata), tidak ringkas dan tidak dangkal.
- Insightful dan menarik: jangan membacakan isi slide; jelaskan makna, alasan, dan implikasinya.
- Sertakan ilustrasi, analogi, dan contoh kasus nyata yang valid pada bagian yang relevan. Contoh kasus harus dapat diverifikasi; bila ragu, tandai [PERLU CEK].
- Nada: ${tj.nada}.
- Bahasa: ${bahasaTeks(i.bahasa)}, ditulis untuk diucapkan (kalimat lisan yang rapi).
- Semua informasi harus valid dan dapat dipertanggungjawabkan. Jangan mengarang data.

ISI SLIDE
${nomor.map((n) => `--- Slide ${n} ---\n${ringkasSlide(p, n)}`).join('\n\n')}

${nomor[0] > 1 ? 'Slide sebelum batch ini sudah dinarasikan; mulai langsung dari slide yang diminta.\n\n' : ''}FORMAT JAWABAN (wajib persis):
=== NARASI ${nomor[0]} ===
NASKAH: paragraf narasi (boleh beberapa paragraf, tiap paragraf di baris baru)
TRANSISI: satu kalimat jembatan ke slide berikutnya
DURASI: perkiraan, contoh 2 menit
=== NARASI ${nomor[0] + 1} ===
...
=== SELESAI ===`;
  }

  // ---------- Prompt gambar (tidak perlu AI teks; langsung dibawa ke AI gambar) ----------
  function promptGambar(p, no) {
    const i = p.info || {}; const t = p.tampilan || {};
    const nu = D.NUANSA[t.nuansa] || D.NUANSA.umum; const pal = D.PALET[t.palet] || D.PALET.navy;
    const gaya = D.GAYA_GAMBAR[t.gayaGambar] || D.GAYA_GAMBAR.foto;
    let adegan = ''; let tata = '';
    if (no === 'sampul') {
      const k = p.konten && p.konten.slides && Object.values(p.konten.slides).find((x) => x.data && x.data.TATA === 'sampul');
      adegan = (k && k.data.ADEGAN_GAMBAR) || `a scene that represents the topic "${i.topik || i.judul || ''}"`;
      tata = 'sampul';
    } else {
      const k = p.konten && p.konten.slides && p.konten.slides[no]; const o = (p.outline.slides || []).find((s) => s.no === no) || {};
      adegan = (k && k.data && k.data.ADEGAN_GAMBAR) || `a visual metaphor for: "${(k && k.data && k.data.JUDUL) || o.judul || ''}"`;
      tata = (k && k.data && k.data.TATA) || o.tata;
    }
    const posisi = ((p.gambar || {})[no] || {}).posisi || (no === 'sampul' ? 'latar' : 'kanan');
    const komposisi = no === 'sampul'
      ? 'Composition: wide 16:9 background. Keep the LEFT 55 percent calm, low in detail and slightly darker (clean negative space), because editable title text will be placed over it; place the main subject on the RIGHT side.'
      : posisi === 'latar'
        ? 'Composition: wide 16:9 background with even, low-contrast detail across the frame so overlaid text stays readable; no strong focal point in the center.'
        : 'Composition: the main subject centered with generous margins, so the image still works when cropped to a vertical 3:4 area.';
    return `Create a 16:9 landscape image, 1920 x 1080 pixels.
Subject: ${adegan}
Context: illustration for a ${tata === 'sampul' ? 'presentation cover' : 'presentation slide'} about "${i.topik || i.judul || ''}"${i.audiens ? ' for ' + i.audiens : ''}. Depict it accurately and realistically for an Indonesian context where relevant.
Style: ${gaya}; ${nu.gayaGambar}.
Color mood: harmonious with a deep #${pal.primer} and warm accent #${pal.aksen} palette, natural and not oversaturated.
${komposisi}
Strict rules: absolutely NO text, letters, numbers, captions, labels, watermarks, logos, flags with writing, or signage with readable words anywhere in the image. No user interface elements. No identifiable real people or celebrities. No distorted hands or faces. No borders or frames.`;
  }

  root.MRKPrompt = { promptAnalisis, promptOutline, promptRevisiOutline, promptKonten, promptPerbaikanKonten, promptNarasi, promptGambar, promptBaca, potonganBaca, modeBertahap, BATAS_PENUH };
})(typeof window !== 'undefined' ? window : globalThis);
