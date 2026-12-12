/* ==========================================================================
   MRK PPT BUILDER: pembaca dan pemeriksa jawaban AI
   Tiga format: OUTLINE, SLIDE (konten), NARASI. Jawaban yang tidak sesuai
   format ditolak dengan pesan galat per slide.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.MRKData;

  // ---------- Utilitas teks ----------
  const bersihkan = (t) => String(t || '')
    .replace(/\r\n?/g, '\n')
    .replace(/^```[a-zA-Z]*\s*$/gm, '') // pagar kode markdown
    .replace(/\*\*([^*]+)\*\*/g, '$1') // tebal markdown
    .replace(/[​﻿]/g, '');

  // Tanda pisah: em dash dilarang. En dash dan " - " sebagai tanda pisah juga ditandai.
  function cekPisah(teks) {
    const out = [];
    if (/—/.test(teks)) out.push({ jenis: 'galat', pesan: 'Ada em dash (—). Gunakan koma, titik dua, atau kalimat baru.' });
    if (/–/.test(teks)) out.push({ jenis: 'galat', pesan: 'Ada en dash (–). Tulis rentang dengan kata "sampai".' });
    if (/\S \- \S/.test(teks)) out.push({ jenis: 'peringatan', pesan: 'Ada " - " yang dipakai sebagai tanda pisah. Tanda hubung hanya untuk kata ulang.' });
    return out;
  }
  // Perbaikan otomatis (opsional, atas pilihan pengguna)
  const perbaikiPisah = (t) => String(t)
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 sampai $2')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*–\s*/g, ', ')
    .replace(/(\S) \- (\S)/g, '$1, $2');

  const PENANDA_CEK = /\[(PERLU CEK|DATA TIDAK TERSEDIA)[^\]]*\]/gi;
  const ANGKA_DATA = /(\d[\d.,]*\s?(%|persen|juta|miliar|triliun|ribu|ton|kali|unit|orang|jiwa))|((Rp|US\$|USD|IDR)\s?\d)/i;

  // ---------- OUTLINE ----------
  // #3 | tata | Bagian | Judul slide
  // - poin
  // GAMBAR: ya
  // RUJUKAN: B2, B3
  function bacaOutline(teks) {
    const t = bersihkan(teks);
    const galat = []; const peringatan = []; const slides = [];
    if (!/===\s*OUTLINE\s*===/i.test(t)) galat.push('Penanda awal "=== OUTLINE ===" tidak ditemukan.');
    if (!/===\s*SELESAI\s*===/i.test(t)) galat.push('Penanda akhir "=== SELESAI ===" tidak ditemukan (jawaban mungkin terpotong).');
    const badan = t.replace(/[\s\S]*?===\s*OUTLINE\s*===/i, '').replace(/===\s*SELESAI\s*===[\s\S]*/i, '');
    let kini = null;
    badan.split('\n').forEach((baris, i) => {
      const b = baris.trim();
      if (!b) return;
      const m = b.match(/^#\s*(\d+)\s*\|\s*([a-z-]+)\s*\|\s*([^|]*)\|\s*(.+)$/i);
      if (m) {
        kini = { no: +m[1], tata: m[2].toLowerCase().trim(), bagian: m[3].trim(), judul: m[4].trim(), poin: [], gambar: false, rujukan: [] };
        slides.push(kini); return;
      }
      if (/^#\s*\d+/.test(b)) { galat.push(`Baris ${i + 1}: format kepala slide salah. Harus "#nomor | tata | bagian | judul".`); return; }
      if (!kini) return;
      const g = b.match(/^GAMBAR\s*:\s*(.+)$/i); if (g) { kini.gambar = /^(ya|yes|y|perlu)/i.test(g[1].trim()); return; }
      const r = b.match(/^RUJUKAN\s*:\s*(.+)$/i); if (r) { kini.rujukan = r[1].split(/[,;]/).map((x) => x.trim().toUpperCase()).filter((x) => /^B\d+$/.test(x)); return; }
      const p = b.match(/^[-*•]\s*(.+)$/); if (p) { kini.poin.push(p[1].trim()); return; }
      kini.poin.push(b);
    });
    return { slides, galat, peringatan };
  }

  function periksaOutline(hasil, proyek) {
    const { slides } = hasil; const galat = hasil.galat.slice(); const peringatan = hasil.peringatan.slice();
    const info = proyek.info || {}; const tj = D.TUJUAN[info.tujuan] || D.TUJUAN.mengajar;
    if (!slides.length) { galat.push('Tidak ada slide yang terbaca.'); return { galat, peringatan }; }
    slides.forEach((s, i) => {
      if (s.no !== i + 1) galat.push(`Nomor slide tidak urut: ditemukan #${s.no} pada urutan ke-${i + 1}.`);
      if (!D.TATA[s.tata]) galat.push(`Slide #${s.no}: tata "${s.tata}" tidak dikenal. Pilihan: ${Object.keys(D.TATA).join(', ')}.`);
      if (s.tata !== 'sampul' && s.tata !== 'daftar-lampiran' && !s.poin.length && s.tata !== 'pembatas') peringatan.push(`Slide #${s.no}: belum ada poin utama.`);
      cekPisah([s.judul, s.bagian].concat(s.poin).join(' ')).forEach((x) => (x.jenis === 'galat' ? galat : peringatan).push(`Slide #${s.no}: ${x.pesan}`));
    });
    const n = slides.length; const target = +info.targetSlide || 20;
    if (n < 15) galat.push(`Baru ${n} slide. Minimal 15 slide agar komprehensif.`);
    if (Math.abs(n - target) > 4) peringatan.push(`Jumlah slide ${n}, target ${target}.`);
    if (slides[0] && slides[0].tata !== 'sampul') galat.push('Slide #1 harus bertata "sampul".');
    const idxHook = slides.findIndex((s) => s.tata === 'hook');
    if (idxHook < 0) galat.push('Belum ada slide "hook" di awal.');
    else if (idxHook > 3) galat.push(`Slide hook ada di #${idxHook + 1}; letakkan paling lambat di slide #4.`);
    (tj.wajibTata || []).forEach((w) => { if (!slides.some((s) => s.tata === w)) galat.push(`Tata wajib "${w}" untuk tujuan ${tj.nama} belum ada.`); });
    if (info.tujuan === 'mengajar') {
      const ib = slides.findIndex((s) => s.tata === 'icebreaking');
      if (ib >= 0) { const pos = (ib + 1) / n; if (pos < 0.35 || pos > 0.68) galat.push(`Icebreaking di slide #${ib + 1} (${Math.round(pos * 100)}% urutan). Letakkan di tengah, sekitar 40 sampai 60 persen.`); }
      const tu = slides.findIndex((s) => s.tata === 'tujuan'); if (tu > 4) peringatan.push('Tujuan pembelajaran sebaiknya di slide #2 sampai #4.');
    }
    (tj.kataWajib || []).forEach((k) => { if (!slides.some((s) => (s.bagian + ' ' + s.judul).toLowerCase().includes(k))) peringatan.push(`Belum tampak bagian yang memuat "${k}..." (cek struktur).`); });
    const lampiran = slides.filter((s) => /^lampiran/i.test(s.bagian) && s.tata !== 'daftar-lampiran');
    if (lampiran.length && !slides.some((s) => s.tata === 'daftar-lampiran')) galat.push('Ada slide lampiran tetapi belum ada slide "daftar-lampiran" sebelumnya.');
    const daftarIdx = slides.findIndex((s) => s.tata === 'daftar-lampiran');
    if (daftarIdx >= 0 && !lampiran.length) peringatan.push('Ada slide daftar-lampiran tetapi tidak ada slide dengan BAGIAN "Lampiran ...".');
    const pen = slides.findIndex((s) => s.tata === 'penutup');
    const akhirInti = daftarIdx >= 0 ? daftarIdx : n;
    if (pen >= 0 && pen < akhirInti - 2 && !slides.slice(pen + 1, akhirInti).every((s) => s.tata === 'referensi')) peringatan.push('Penutup sebaiknya menjadi slide terakhir sebelum referensi atau lampiran.');
    const kodeBagian = (proyek.sumber && proyek.sumber.bagian || []).map((b) => b.kode);
    if (kodeBagian.length) slides.forEach((s) => s.rujukan.forEach((r) => { if (!kodeBagian.includes(r)) peringatan.push(`Slide #${s.no}: rujukan ${r} tidak ada di dokumen sumber.`); }));
    return { galat, peringatan };
  }

  const outlineKeTeks = (slides) => '=== OUTLINE ===\n' + slides.map((s) => {
    let o = `#${s.no} | ${s.tata} | ${s.bagian} | ${s.judul}`;
    s.poin.forEach((p) => { o += `\n- ${p}`; });
    if (s.gambar) o += '\nGAMBAR: ya';
    if (s.rujukan && s.rujukan.length) o += `\nRUJUKAN: ${s.rujukan.join(', ')}`;
    return o;
  }).join('\n') + '\n=== SELESAI ===';

  // ---------- KONTEN SLIDE ----------
  // Satu jawaban bisa berisi beberapa blok "=== SLIDE n ===" ... sampai blok berikutnya atau "=== SELESAI ===".
  function bacaKonten(teks) {
    const t = bersihkan(teks);
    const blok = {}; const galatUmum = [];
    if (!/===\s*SLIDE\s+\d+\s*===/i.test(t)) { galatUmum.push('Tidak ada penanda "=== SLIDE nomor ===".'); return { blok, galatUmum }; }
    if (!/===\s*SELESAI\s*===/i.test(t)) galatUmum.push('Penanda akhir "=== SELESAI ===" tidak ditemukan (jawaban mungkin terpotong). Slide terakhir diperiksa dengan hati-hati.');
    const bagian = t.split(/===\s*SLIDE\s+(\d+)\s*===/i);
    for (let i = 1; i < bagian.length; i += 2) {
      const no = +bagian[i]; const isi = bagian[i + 1].replace(/===\s*SELESAI\s*===[\s\S]*/i, '').trim();
      blok[no] = { mentah: `=== SLIDE ${no} ===\n${isi}` };
    }
    return { blok, galatUmum };
  }

  // Ubah teks satu blok menjadi objek {KUNCI: nilai | [nilai...]}
  function uraiBlok(mentah) {
    const data = {}; let kunciAkhir = null;
    const pola = new RegExp('^(' + D.KUNCI.join('|') + ')\\s*:\\s*(.*)$');
    String(mentah).split('\n').forEach((baris) => {
      const b = baris.replace(/\s+$/, '');
      if (/^===/.test(b.trim())) return;
      const m = b.trim().match(pola);
      if (m) {
        const k = m[1]; const v = m[2].trim(); kunciAkhir = k;
        if (D.KUNCI_ULANG.includes(k)) (data[k] = data[k] || []).push(v);
        else data[k] = data[k] ? data[k] + ' ' + v : v;
        return;
      }
      if (!b.trim() || !kunciAkhir) return;
      // baris lanjutan
      const lanjut = b.trim().replace(/^[-*•]\s*/, '');
      if (D.KUNCI_ULANG.includes(kunciAkhir)) {
        if (/^[-*•]/.test(b.trim()) && ['POIN', 'AKTIVITAS', 'KIRI_POIN', 'KANAN_POIN', 'CATATAN'].includes(kunciAkhir)) data[kunciAkhir].push(lanjut);
        else { const a = data[kunciAkhir]; a[a.length - 1] = (a[a.length - 1] + ' ' + lanjut).trim(); }
      } else data[kunciAkhir] = (data[kunciAkhir] + (kunciAkhir === 'PENGANTAR' || kunciAkhir === 'KUTIPAN' ? '\n' : ' ') + lanjut).trim();
    });
    // buang item kosong
    Object.keys(data).forEach((k) => { if (Array.isArray(data[k])) data[k] = data[k].filter((x) => x.trim()); });
    return data;
  }

  const pecah = (s) => String(s || '').split('|').map((x) => x.trim());
  // Angka gaya Indonesia: 1.234,5 -> 1234.5 ; juga terima 1234.5
  function keAngka(s) {
    let x = String(s).trim().replace(/[^\d.,-]/g, '');
    if (!x) return NaN;
    if (/,\d+$/.test(x)) x = x.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(x)) x = x.replace(/\./g, '');
    else x = x.replace(/,/g, '');
    return parseFloat(x);
  }

  function periksaSlide(no, mentah, slideOutline) {
    const data = uraiBlok(mentah); const galat = []; const peringatan = [];
    const tata = (data.TATA || (slideOutline && slideOutline.tata) || '').toLowerCase().trim();
    data.TATA = tata;
    const def = D.TATA[tata];
    if (!def) { galat.push(`TATA "${tata || '(kosong)'}" tidak dikenal.`); return { data, galat, peringatan }; }
    if (slideOutline && slideOutline.tata !== tata) peringatan.push(`TATA berbeda dari outline (${slideOutline.tata}).`);
    def.wajib.forEach((k) => { const v = data[k]; if (!v || (Array.isArray(v) && !v.length)) galat.push(`Kunci ${k} wajib untuk tata ${tata}.`); });
    Object.entries(def.jumlah || {}).forEach(([k, [min, maks]]) => {
      const n = (data[k] || []).length;
      if (n && (n < min || n > maks)) galat.push(`${k} berjumlah ${n}; harus ${min} sampai ${maks}.`);
    });
    if (tata === 'hook' && !data.ANGKA && !data.POIN && !data.KUTIPAN && !data.PENGANTAR) galat.push('Hook perlu ANGKA, POIN, KUTIPAN, atau PENGANTAR.');
    if (data.ANGKA && data.ANGKA.length > 4) galat.push('ANGKA maksimal 4.');
    if (tata === 'penutup' && !data.KUTIPAN && !data.POIN) peringatan.push('Penutup sebaiknya memuat KUTIPAN atau POIN pesan kunci.');
    // struktur pipa
    (data.KARTU || []).forEach((k, i) => { if (pecah(k).length < 2) galat.push(`KARTU ke-${i + 1} harus "judul | isi".`); });
    (data.TUJUAN || []).forEach((k, i) => { if (pecah(k).length < 2) galat.push(`TUJUAN ke-${i + 1} harus "LEVEL KATA KERJA | isi".`); });
    (data.ANGKA || []).forEach((k, i) => { const p = pecah(k); if (p.length < 2) galat.push(`ANGKA ke-${i + 1} harus "nilai | keterangan | periode".`); else if (p[0].length > 14) peringatan.push(`ANGKA ke-${i + 1}: nilai "${p[0]}" terlalu panjang untuk angka besar.`); });
    if (data.TABEL) {
      const kol = pecah(data.TABEL).length;
      if (kol < 2 || kol > 5) galat.push(`TABEL harus 2 sampai 5 kolom (sekarang ${kol}).`);
      (data.BARIS || []).forEach((b, i) => { const n = pecah(b).length; if (n !== kol) galat.push(`BARIS ke-${i + 1} punya ${n} sel, kepala tabel ${kol} kolom.`); });
    }
    if (data.GRAFIK) {
      const jenis = pecah(data.GRAFIK)[0].toLowerCase();
      if (!['batang', 'batang-h', 'garis', 'area', 'pai', 'donat'].includes(jenis)) galat.push(`Jenis grafik "${jenis}" tidak dikenal.`);
      const kat = pecah(data.KATEGORI);
      (data.SERI || []).forEach((s, i) => {
        const p = pecah(s); const nilai = p.slice(1);
        if (nilai.length !== kat.length) galat.push(`SERI ke-${i + 1} punya ${nilai.length} nilai, KATEGORI ${kat.length}.`);
        nilai.forEach((v) => { if (isNaN(keAngka(v))) galat.push(`SERI ke-${i + 1}: "${v}" bukan angka.`); });
      });
      if (['pai', 'donat'].includes(jenis) && (data.SERI || []).length > 1) galat.push('Grafik pai/donat hanya boleh satu SERI.');
    }
    // panjang teks
    Object.entries(D.BATAS).forEach(([k, maks]) => {
      const v = data[k]; if (!v) return;
      (Array.isArray(v) ? v : [v]).forEach((x, i) => { if (x.length > maks) peringatan.push(`${k}${Array.isArray(v) ? ' ke-' + (i + 1) : ''} ${x.length} karakter (batas ${maks}); bisa terpotong.`); });
    });
    // sumber data
    const semua = Object.entries(data).filter(([k]) => !['TATA', 'SUMBER', 'ADEGAN_GAMBAR', 'CATATAN'].includes(k)).map(([, v]) => (Array.isArray(v) ? v.join(' ') : v)).join(' ');
    const butuhSumber = data.ANGKA || data.GRAFIK || (data.TABEL && (data.BARIS || []).some((b) => ANGKA_DATA.test(b))) || ANGKA_DATA.test(semua);
    if (butuhSumber && !data.SUMBER && !['sampul', 'tujuan', 'referensi', 'icebreaking'].includes(tata)) galat.push('Ada angka atau data tetapi SUMBER kosong. Setiap angka wajib bersumber.');
    if (data.SUMBER && /^(tidak ada|-|n\/a)$/i.test(data.SUMBER.trim()) && butuhSumber) galat.push('SUMBER berisi "tidak ada" padahal slide memuat angka.');
    cekPisah(semua + ' ' + (data.SUMBER || '')).forEach((x) => (x.jenis === 'galat' ? galat : peringatan).push(x.pesan));
    const tanda = semua.match(PENANDA_CEK); if (tanda) peringatan.push(`Ada ${tanda.length} penanda ${[...new Set(tanda.map((x) => x.toUpperCase()))].join(', ')} yang perlu Bapak verifikasi.`);
    if (slideOutline && slideOutline.gambar && !data.ADEGAN_GAMBAR) peringatan.push('Outline meminta gambar, tetapi ADEGAN_GAMBAR kosong. Prompt gambar dibuat dari judul.');
    return { data, galat, peringatan };
  }

  // ---------- NARASI ----------
  function bacaNarasi(teks) {
    const t = bersihkan(teks); const hasil = {}; const galat = [];
    if (!/===\s*NARASI\s+\d+\s*===/i.test(t)) { galat.push('Tidak ada penanda "=== NARASI nomor ===".'); return { hasil, galat }; }
    if (!/===\s*SELESAI\s*===/i.test(t)) galat.push('Penanda akhir "=== SELESAI ===" tidak ditemukan (jawaban mungkin terpotong).');
    const b = t.split(/===\s*NARASI\s+(\d+)\s*===/i);
    for (let i = 1; i < b.length; i += 2) {
      const no = +b[i]; const isi = b[i + 1].replace(/===\s*SELESAI\s*===[\s\S]*/i, '').trim();
      const o = { naskah: '', transisi: '', durasi: '', galat: [], peringatan: [] }; let k = null;
      isi.split('\n').forEach((baris) => {
        const m = baris.trim().match(/^(NASKAH|TRANSISI|DURASI)\s*:\s*(.*)$/);
        if (m) { k = m[1].toLowerCase(); o[k] = m[2].trim(); return; }
        if (k) o[k] = (o[k] + '\n' + baris.trim()).trim();
      });
      if (!o.naskah) o.galat.push('NASKAH kosong.');
      else if (o.naskah.split(/\s+/).length < 60) o.peringatan.push('Naskah kurang dari 60 kata; minta narasi yang lebih utuh.');
      cekPisah(o.naskah + ' ' + o.transisi).forEach((x) => o[x.jenis === 'galat' ? 'galat' : 'peringatan'].push(x.pesan));
      const tanda = (o.naskah.match(PENANDA_CEK) || []).length; if (tanda) o.peringatan.push(`${tanda} penanda PERLU CEK.`);
      hasil[no] = o;
    }
    return { hasil, galat };
  }

  root.MRKFormat = { bersihkan, cekPisah, perbaikiPisah, bacaOutline, periksaOutline, outlineKeTeks, bacaKonten, uraiBlok, periksaSlide, bacaNarasi, pecah, keAngka, PENANDA_CEK };
})(typeof window !== 'undefined' ? window : globalThis);
