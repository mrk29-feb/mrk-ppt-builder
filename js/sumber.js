/* ==========================================================================
   MRK PPT BUILDER: ekstraksi dokumen sumber di browser
   .docx (mammoth), .pdf (pdf.js), .pptx (JSZip), .txt/.md
   Dokumen dipecah per bab/subbab menjadi bagian B1, B2, ... agar prompt rapi.
   Isi dokumen tidak dikirim ke mana pun; hanya tersimpan di browser Bapak.
   ========================================================================== */
(function (root) {
  'use strict';
  const MAKS_BAGIAN = 12000; // bagian yang lebih panjang dipecah lagi

  const muatSkrip = (src) => new Promise((ok, gagal) => {
    if (document.querySelector(`script[data-src="${src}"]`)) return ok();
    const s = document.createElement('script'); s.src = src; s.dataset.src = src; s.onload = ok; s.onerror = () => gagal(new Error('Gagal memuat ' + src)); document.head.appendChild(s);
  });

  // Kenali judul bab dari baris teks biasa (PDF, txt)
  const POLA_JUDUL = [
    /^BAB\s+([IVXLC]+|\d+)\b.*$/i,
    /^(CHAPTER|BAGIAN)\s+([IVXLC]+|\d+)\b.*$/i,
    /^(\d+(\.\d+){0,2})\.?\s+[A-Z][^.!?]{2,90}$/,
    /^[A-Z][A-Z0-9 ,&()/:-]{4,80}$/
  ];
  const tampakJudul = (b) => b.length <= 100 && POLA_JUDUL.some((p) => p.test(b.trim())) && !/[.,;]$/.test(b.trim());

  function pecahBagian(daftar) {
    // daftar: [{judul, teks}] -> potong yang terlalu panjang, beri kode
    const out = [];
    daftar.forEach((d) => {
      const teks = d.teks.trim(); if (!teks && !d.judul) return;
      if (teks.length <= MAKS_BAGIAN) { out.push({ judul: d.judul || 'Tanpa judul', teks }); return; }
      const par = teks.split(/\n{2,}|\n(?=\S)/); let kini = ''; let ke = 1;
      par.forEach((x) => {
        if (kini && kini.length + x.length > MAKS_BAGIAN) { out.push({ judul: `${d.judul || 'Bagian'} (lanjutan ${ke++})`.replace(' (lanjutan 1)', ''), teks: kini.trim() }); kini = ''; }
        kini += x + '\n';
      });
      if (kini.trim()) out.push({ judul: `${d.judul || 'Bagian'}${ke > 1 ? ' (lanjutan ' + ke + ')' : ''}`, teks: kini.trim() });
    });
    // gabungkan bagian yang sangat pendek ke bagian berikutnya
    const rapat = [];
    out.forEach((b) => {
      const akhir = rapat[rapat.length - 1];
      if (akhir && akhir.teks.length < 400 && akhir.teks.length + b.teks.length < MAKS_BAGIAN) { akhir.teks += `\n\n${b.judul}\n${b.teks}`; }
      else rapat.push({ ...b });
    });
    return rapat.map((b, i) => ({ kode: 'B' + (i + 1), judul: b.judul.slice(0, 120), teks: b.teks }));
  }

  function dariBaris(teks) {
    const baris = teks.split('\n'); const daftar = []; let kini = { judul: 'Awal dokumen', teks: '' };
    baris.forEach((b) => {
      const t = b.trim();
      if (t && /^BAB\s+([IVXLC]+|\d+)\b/i.test(t) || (t && tampakJudul(t) && kini.teks.length > 600)) { daftar.push(kini); kini = { judul: t, teks: '' }; }
      else kini.teks += b + '\n';
    });
    daftar.push(kini);
    return pecahBagian(daftar);
  }

  async function bacaDocx(buf) {
    await muatSkrip('js/vendor/mammoth.browser.min.js');
    const hasil = await root.mammoth.convertToHtml({ arrayBuffer: buf });
    const doc = new DOMParser().parseFromString(hasil.value, 'text/html');
    const daftar = []; let kini = { judul: 'Awal dokumen', teks: '' }; const semua = [];
    doc.body.childNodes.forEach((n) => {
      const tag = (n.tagName || '').toLowerCase(); const txt = (n.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt) return;
      if (/^h[1-2]$/.test(tag) || (/^h3$/.test(tag) && kini.teks.length > 6000)) { daftar.push(kini); kini = { judul: txt, teks: '' }; semua.push(txt); return; }
      let baris = txt;
      if (tag === 'table') baris = [...n.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('td,th')].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).join(' | ')).join('\n');
      else if (tag === 'ul' || tag === 'ol') baris = [...n.querySelectorAll('li')].map((li) => '- ' + li.textContent.replace(/\s+/g, ' ').trim()).join('\n');
      else if (/^h\d$/.test(tag)) baris = '\n' + txt;
      kini.teks += baris + '\n\n'; semua.push(baris);
    });
    daftar.push(kini);
    const teks = semua.join('\n');
    // Bila dokumen tidak memakai gaya Heading, pakai deteksi baris
    const bagian = daftar.length > 2 ? pecahBagian(daftar) : dariBaris(teks);
    return { teks, bagian, peringatan: hasil.messages && hasil.messages.length ? ['Sebagian format Word diabaikan saat dibaca (teks tetap terbaca).'] : [] };
  }

  async function bacaPdf(buf) {
    await muatSkrip('js/vendor/pdf.min.js');
    root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
    const pdf = await root.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const halaman = []; let kosong = 0;
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i); const isi = await pg.getTextContent();
      // susun baris dari posisi y
      let teks = ''; let yAkhir = null;
      isi.items.forEach((it) => { const y = it.transform[5]; if (yAkhir !== null && Math.abs(y - yAkhir) > 2) teks += '\n'; else if (teks && !teks.endsWith(' ')) teks += ' '; teks += it.str; yAkhir = y; });
      teks = teks.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
      if (teks.replace(/\s/g, '').length < 30) kosong++;
      halaman.push(teks);
    }
    const peringatan = [];
    if (kosong === pdf.numPages) peringatan.push('PDF ini tampaknya hasil pindai (gambar), tidak ada teks yang bisa dibaca. Gunakan versi Word/PDF asli, atau jalankan OCR dulu.');
    else if (kosong > pdf.numPages * 0.3) peringatan.push(`${kosong} dari ${pdf.numPages} halaman tidak memiliki teks (kemungkinan hasil pindai). Isi halaman itu tidak terbaca.`);
    const teks = halaman.map((h, i) => `[hlm ${i + 1}]\n${h}`).join('\n\n');
    return { teks, bagian: dariBaris(teks), peringatan, halaman: pdf.numPages };
  }

  async function bacaPptx(buf) {
    const zip = await root.JSZip.loadAsync(buf);
    const nama = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => (+a.match(/\d+/g).pop()) - (+b.match(/\d+/g).pop()));
    const daftar = [];
    for (const n of nama) {
      const xml = await zip.file(n).async('string');
      const par = xml.split(/<\/a:p>/).map((p) => (p.match(/<a:t>([^<]*)<\/a:t>/g) || []).map((t) => t.replace(/<\/?a:t>/g, '')).join('')).filter((x) => x.trim());
      const dek = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
      daftar.push({ judul: `Slide ${n.match(/\d+/g).pop()}: ${dek(par[0] || '').slice(0, 80)}`, teks: par.map(dek).join('\n') });
    }
    const teks = daftar.map((d) => `${d.judul}\n${d.teks}`).join('\n\n');
    // kelompokkan 4 slide per bagian
    const grup = []; for (let i = 0; i < daftar.length; i += 4) grup.push({ judul: daftar.slice(i, i + 4).map((d) => d.judul.split(':')[0]).join(', '), teks: daftar.slice(i, i + 4).map((d) => `${d.judul}\n${d.teks}`).join('\n\n') });
    return { teks, bagian: pecahBagian(grup), peringatan: [] };
  }

  async function baca(berkas) {
    const nama = berkas.name.toLowerCase(); const buf = await berkas.arrayBuffer();
    let h;
    if (nama.endsWith('.docx')) h = await bacaDocx(buf);
    else if (nama.endsWith('.pdf')) h = await bacaPdf(buf);
    else if (nama.endsWith('.pptx')) h = await bacaPptx(buf);
    else if (/\.(txt|md)$/.test(nama)) { const t = new TextDecoder().decode(buf); h = { teks: t, bagian: dariBaris(t), peringatan: [] }; }
    else if (nama.endsWith('.doc')) throw new Error('Format .doc lama belum didukung. Simpan ulang sebagai .docx di Word.');
    else throw new Error('Format belum didukung. Gunakan .docx, .pdf, .pptx, atau .txt.');
    if (h.teks.replace(/\s/g, '').length < 50 && !h.peringatan.length) h.peringatan.push('Teks yang terbaca sangat sedikit. Periksa berkasnya.');
    return { namaBerkas: berkas.name, jenis: nama.split('.').pop(), ukuran: berkas.size, dibaca: new Date().toISOString(), ...h };
  }

  root.MRKSumber = { baca, dariBaris, pecahBagian, muatSkrip };
})(typeof window !== 'undefined' ? window : globalThis);
