/* ==========================================================================
   MRK PPT BUILDER: antarmuka dashboard
   Lima fase: 1 Masukan, 2 Klarifikasi, 3 Outline, 4 Isi slide dan PPT, 5 Narasi.
   Dashboard tidak memanggil AI: Bapak menyalin prompt, menempel jawaban AI,
   dashboard memeriksa formatnya lalu membangun .pptx di browser.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.MRKData; const F = root.MRKFormat; const P = root.MRKPrompt; const B = root.MRKPpt; const SB = root.MRKSumber; const Store = root.MRKStore;
  const S = { proyek: [], aktif: null, tab: 'f1', bawaan: null, tempel: {} };
  const UKURAN_BATCH = 6;

  // ---------------- utilitas ----------------
  const esc = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const salin = (o) => JSON.parse(JSON.stringify(o));
  const idBaru = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const $ = (q) => document.querySelector(q);
  const toast = (t, jenis) => { const el = document.createElement('div'); el.className = 'toast ' + (jenis || ''); el.textContent = t; $('#toasts').appendChild(el); setTimeout(() => el.classList.add('hilang'), jenis === 'galat' ? 6500 : 3200); setTimeout(() => el.remove(), jenis === 'galat' ? 7200 : 3900); };
  const sibuk = async (teks, fn) => { const el = document.createElement('div'); el.className = 'memuat'; el.textContent = teks || 'Memproses...'; document.body.appendChild(el); await new Promise((r) => setTimeout(r, 30)); try { return await fn(); } catch (e) { console.error(e); toast((e && e.message) || String(e), 'galat'); return null; } finally { el.remove(); } };
  const unduh = (blob, nama) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); };
  const salinTeks = async (t, pesan) => { try { await navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } toast(pesan || 'Prompt disalin. Tempel ke AI.', 'ok'); };
  const bacaData = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  const bacaTeks = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
  const muatGambar = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak bisa dibaca.')); i.src = src; });
  const namaBerkas = (p, akhiran) => ((p.info.judulSingkat || p.info.judul || p.info.topik || 'presentasi').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'presentasi') + akhiran;

  // Perkecil gambar unggahan agar proyek tetap ringan
  async function perkecil(dataUrl, maks, png) {
    const i = await muatGambar(dataUrl); const s = Math.min(1, maks / Math.max(i.width, i.height));
    const c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    return { data: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88), w: c.width, h: c.height };
  }
  // Potong tengah sesuai rasio (lebar/tinggi) untuk dipasang penuh tanpa gepeng
  const cachePotong = new Map();
  async function potong(dataUrl, rasio) {
    const kunci = dataUrl.length + ':' + dataUrl.slice(-40) + ':' + rasio.toFixed(3);
    if (cachePotong.has(kunci)) return cachePotong.get(kunci);
    const i = await muatGambar(dataUrl); let w = i.width, h = i.width / rasio;
    if (h > i.height) { h = i.height; w = h * rasio; }
    const s = Math.min(1, 1920 / w); const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext('2d').drawImage(i, (i.width - w) / 2, (i.height - h) / 2, w, h, 0, 0, c.width, c.height);
    const hasil = c.toDataURL('image/jpeg', 0.88); cachePotong.set(kunci, hasil); return hasil;
  }

  // ---------------- model proyek ----------------
  const tampilanBawaan = () => ({ palet: 'navy', warnaPrimer: '#1B2A4A', warnaAksen: '#F2B45A', nuansa: 'umum', sampulGaya: 'panel', motifIsi: true, footer: true, footerJudul: true, nomorHalaman: true, gayaGambar: 'foto', fontJudul: 'Cambria', fontIsi: 'Calibri', logo: [] });
  function proyekBaru() {
    return {
      id: idBaru(), dibuat: new Date().toISOString(), versi: D.VERSI,
      info: { tujuan: 'mengajar', topik: '', judul: '', judulSingkat: '', subjudul: '', penyaji: '', institusi: '', kontak: '', acara: '', labelSampul: '', tanggal: '', targetSlide: 20, bahasa: 'id', audiens: '', catatan: '' },
      klarifikasi: { gaya: 'akademik-profesional', gayaBebas: '', dataWajib: '', penekanan: '', batasan: '', analisis: '' },
      sumber: null, bacaSiap: [],
      outline: { teks: '', slides: [], ok: false, versi: [], galat: [], peringatan: [], mentah: '' },
      konten: { slides: {}, fixed: false },
      gambar: {}, narasi: {},
      tampilan: Object.assign(tampilanBawaan(), salin(S.bawaan || {}))
    };
  }
  const lengkapi = (p) => {
    const b = proyekBaru(); p.info = Object.assign(b.info, p.info); p.klarifikasi = Object.assign(b.klarifikasi, p.klarifikasi);
    p.outline = Object.assign(b.outline, p.outline); p.konten = Object.assign(b.konten, p.konten); p.tampilan = Object.assign(tampilanBawaan(), p.tampilan);
    p.gambar = p.gambar || {}; p.narasi = p.narasi || {}; p.bacaSiap = p.bacaSiap || []; return p;
  };
  const aktif = () => S.proyek.find((x) => x.id === S.aktif);
  const namaProyek = (p) => p.info.judul || p.info.topik || 'Tanpa judul';
  let tundaSimpan = null;
  const simpan = (p, segera) => { p = p || aktif(); if (!p) return; clearTimeout(tundaSimpan); const jalan = () => Store.simpanProyek(p).catch((e) => toast('Gagal menyimpan: ' + e.message, 'galat')); if (segera) return jalan(); tundaSimpan = setTimeout(jalan, 400); return Promise.resolve(); };
  const ambilJalur = (o, j) => j.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  const aturJalur = (o, j, v) => { const k = j.split('.'); const akhir = k.pop(); const t = k.reduce((a, x) => (a[x] = a[x] || {}), o); t[akhir] = v; };

  // Status tiap fase
  const slideWajibIsi = (p) => p.outline.slides.filter((s) => s.tata !== 'daftar-lampiran');
  function statusIsi(p) {
    const wajib = slideWajibIsi(p); let ok = 0, galat = 0, belum = 0, catatan = 0;
    wajib.forEach((s) => { const k = p.konten.slides[s.no]; if (!k) belum++; else if (k.galat.length) galat++; else { ok++; if (k.peringatan.length) catatan++; } });
    return { total: wajib.length, ok, galat, belum, catatan };
  }
  function fase(p) {
    const st = statusIsi(p); const nNarasi = p.outline.slides.filter((s) => p.narasi[s.no] && p.narasi[s.no].naskah).length;
    return {
      f1: p.info.topik || p.info.judul ? 'selesai' : 'proses',
      f2: p.klarifikasi.gaya && (p.klarifikasi.analisis || !p.sumber) ? 'selesai' : 'proses',
      f3: p.outline.ok ? 'selesai' : p.outline.slides.length ? 'proses' : 'belum',
      f4: p.konten.fixed ? 'selesai' : !p.outline.ok ? 'kunci' : st.ok ? 'proses' : 'belum',
      f5: !p.konten.fixed ? 'kunci' : nNarasi && nNarasi >= p.outline.slides.length ? 'selesai' : nNarasi ? 'proses' : 'belum'
    };
  }

  // ---------------- komponen kecil ----------------
  const pilihan = (obj, nilai, label) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}" ${k === nilai ? 'selected' : ''}>${esc(label ? label(v, k) : v)}</option>`).join('');
  const isian = (jalur, label, opsi) => {
    opsi = opsi || {}; const p = aktif(); const v = ambilJalur(p, jalur); const ket = opsi.ket ? `<span class="kecil">${esc(opsi.ket)}</span>` : '';
    if (opsi.area) return `<label>${esc(label)} ${ket}<textarea data-ikat="${jalur}" rows="${opsi.baris || 3}" placeholder="${esc(opsi.ph || '')}">${esc(v || '')}</textarea></label>`;
    if (opsi.pilih) return `<label>${esc(label)} ${ket}<select data-ikat="${jalur}">${opsi.pilih}</select></label>`;
    if (opsi.cek) return `<label class="cek"><input type="checkbox" data-ikat="${jalur}" ${v !== false ? 'checked' : ''}> ${esc(label)}</label>`;
    return `<label>${esc(label)} ${ket}<input type="${opsi.tipe || 'text'}" data-ikat="${jalur}" value="${esc(v == null ? '' : v)}" placeholder="${esc(opsi.ph || '')}" ${opsi.attr || ''}></label>`;
  };
  const daftarPesan = (galat, peringatan) => {
    let h = '';
    if (galat && galat.length) h += `<ul class="pesan galat">${galat.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>`;
    if (peringatan && peringatan.length) h += `<ul class="pesan peringatan">${peringatan.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>`;
    return h;
  };
  const tombolPrompt = (aksi, label, data) => `<button class="utama" data-aksi="${aksi}" ${data || ''}>${esc(label || 'Salin prompt')}</button>`;
  const kotakTempel = (id, aksi, label, ph) => `<textarea class="kode" id="${id}" rows="8" placeholder="${esc(ph || 'Tempel jawaban AI di sini')}">${esc(S.tempel[id] || '')}</textarea><div class="aksi"><button class="utama" data-aksi="${aksi}">${esc(label || 'Periksa dan simpan')}</button></div>`;

  // ---------------- render utama ----------------
  function render() {
    const p = aktif();
    $('#judul-proyek').textContent = p ? namaProyek(p) : '';
    $('#kembali').hidden = !p;
    if (!p) { $('#isi').innerHTML = halDaftar(); return; }
    const st = fase(p);
    const tabs = [['f1', '1. Masukan'], ['f2', '2. Klarifikasi'], ['f3', '3. Outline'], ['f4', '4. Isi slide dan PPT'], ['f5', '5. Narasi'], ['tampilan', 'Tampilan dan logo']];
    const lbl = { selesai: '✓', proses: '•', kunci: '🔒', belum: '' };
    let h = `<nav class="tabs">${tabs.map(([k, n]) => `<button class="tab ${S.tab === k ? 'aktif' : ''} st-${st[k] || ''}" data-aksi="tab" data-tab="${k}">${esc(n)} <span class="tanda">${lbl[st[k]] || ''}</span></button>`).join('')}</nav>`;
    h += ({ f1: halMasukan, f2: halKlarifikasi, f3: halOutline, f4: halIsi, f5: halNarasi, tampilan: halTampilan }[S.tab] || halMasukan)(p);
    $('#isi').innerHTML = h;
  }

  function halDaftar() {
    const urut = S.proyek.slice().sort((a, b) => (b.diubah || '').localeCompare(a.diubah || ''));
    let h = `<div class="panel sorot"><h2>Presentasi</h2><p class="kecil">Alur: isi masukan, salin prompt ke AI (Gemini atau Claude), tempel jawabannya kembali. Dashboard memeriksa format, lalu membangun .pptx yang bisa diedit. Pakai satu percakapan AI yang sama untuk satu proyek.</p>
      <div class="aksi"><button class="utama" data-aksi="proyek-baru">+ Presentasi baru</button></div></div>`;
    if (!urut.length) return h + '<p class="kosong">Belum ada presentasi.</p>';
    h += '<div class="grid-proyek">' + urut.map((p) => {
      const st = fase(p); const tj = D.TUJUAN[p.info.tujuan] || {}; const n = p.outline.slides.length;
      const pal = p.tampilan.palet === 'kustom' ? { primer: (p.tampilan.warnaPrimer || '').replace('#', ''), aksen: (p.tampilan.warnaAksen || '').replace('#', '') } : (D.PALET[p.tampilan.palet] || D.PALET.navy);
      return `<div class="kartu klik" data-aksi="buka" data-id="${p.id}"><div class="pita" style="background:#${esc(pal.primer)};border-bottom:4px solid #${esc(pal.aksen)}"></div>
        <div class="kartu-judul">${esc(namaProyek(p))}</div><div class="kecil">${esc(tj.nama || '')}${n ? ' · ' + n + ' slide' : ''}</div>
        <div class="kecil">${['f1', 'f2', 'f3', 'f4', 'f5'].map((k, i) => `<span class="badge b-${st[k]}">F${i + 1}</span>`).join(' ')}</div>
        <div class="aksi"><button class="kecil" data-aksi="duplikat" data-id="${p.id}">Duplikat</button><button class="kecil bahaya" data-aksi="hapus-proyek" data-id="${p.id}">Hapus</button><span class="kecil">${esc((p.diubah || '').slice(0, 10))}</span></div></div>`;
    }).join('') + '</div>';
    return h;
  }

  // ---------- FASE 1 ----------
  function halMasukan(p) {
    const tj = D.TUJUAN[p.info.tujuan] || D.TUJUAN.mengajar; const s = p.sumber;
    let h = `<div class="panel"><h2>Fase 1: masukan dan konfirmasi</h2>
      <div class="grid2"><div>
        ${isian('info.tujuan', 'Tujuan presentasi', { pilih: pilihan(D.TUJUAN, p.info.tujuan, (v) => v.nama) })}
        <p class="kecil">Struktur wajib: ${esc(tj.struktur.map((x) => x.split(':')[0]).join(' → '))}</p>
        ${isian('info.topik', 'Topik atau judul kerja', { ph: 'Misalnya: Open finance dan bank digital' })}
        ${isian('info.audiens', 'Audiens', { ph: 'Misalnya: mahasiswa S1 semester 5, Bappeda Provinsi' })}
        <div class="baris">${isian('info.bahasa', 'Bahasa', { pilih: pilihan({ id: 'Indonesia', en: 'Inggris', campuran: 'Indonesia + istilah Inggris' }, p.info.bahasa) })}
        ${isian('info.targetSlide', 'Jumlah slide', { tipe: 'number', attr: 'min="15" max="40"', ket: 'min. 15' })}</div>
        ${isian('info.catatan', 'Catatan untuk AI (opsional)', { area: true, baris: 3 })}
      </div><div>
        <h3>Teks sampul dan footer</h3>
        ${isian('info.judul', 'Judul presentasi (sampul)')}
        ${isian('info.subjudul', 'Subjudul (opsional)')}
        <div class="baris">${isian('info.judulSingkat', 'Judul singkat footer', { ph: 'opsional' })}${isian('info.tanggal', 'Tanggal / tempat', { ph: 'Makassar, 12 Desember 2026' })}</div>
        ${isian('info.labelSampul', 'Label kecil di sampul', { ph: tj.label })}
        ${isian('info.acara', p.info.tujuan === 'mengajar' ? 'Mata kuliah (footer)' : 'Nama acara (footer)')}
        <div class="baris">${isian('info.penyaji', 'Penyaji')}${isian('info.institusi', 'Institusi')}</div>
        ${isian('info.kontak', 'Kontak di slide penutup (opsional)')}
      </div></div></div>`;
    h += `<div class="panel"><h2>Dokumen sumber (opsional)</h2>
      <p class="kecil">Unggah .docx, .pdf, .pptx, atau .txt. Teks dibaca di browser ini dan dibagi per bab (kode B1, B2, ...). Tidak dikirim ke mana pun kecuali lewat prompt yang Bapak salin.</p>
      <div class="aksi"><input type="file" id="unggah-sumber" accept=".docx,.pdf,.pptx,.txt,.md" data-unggah="sumber">${s ? '<button class="bahaya kecil" data-aksi="hapus-sumber">Hapus dokumen</button>' : ''}</div>`;
    if (s) {
      h += `<p><b>${esc(s.namaBerkas)}</b> · ${s.teks.length.toLocaleString('id-ID')} karakter · ${s.bagian.length} bagian${P.modeBertahap(p) ? ' · <span class="badge b-proses">dokumen panjang: dikirim bertahap di fase 2</span>' : ''}</p>`;
      h += daftarPesan([], s.peringatan);
      h += `<details><summary>Lihat pembagian bab</summary><table class="tabel"><tr><th>Kode</th><th>Judul bagian</th><th class="kanan">Karakter</th></tr>${s.bagian.map((b) => `<tr><td>${b.kode}</td><td>${esc(b.judul)}</td><td class="kanan">${b.teks.length.toLocaleString('id-ID')}</td></tr>`).join('')}</table></details>`;
    }
    h += '</div><div class="aksi"><button class="utama" data-aksi="tab" data-tab="f2">Lanjut ke klarifikasi →</button></div>';
    return h;
  }

  // ---------- FASE 2 ----------
  function halKlarifikasi(p) {
    const k = p.klarifikasi; const gayaPilih = Object.assign({}, D.GAYA, { lain: 'Lainnya (tulis sendiri)' });
    let h = `<div class="panel"><h2>Fase 2: klarifikasi</h2>
      <div class="grid2"><div>
        ${isian('klarifikasi.gaya', 'Gaya visual dan nada', { pilih: pilihan(gayaPilih, k.gaya) })}
        ${k.gaya === 'lain' ? isian('klarifikasi.gayaBebas', 'Gaya yang diinginkan') : ''}
        <p class="kecil">Jumlah slide: ${esc(p.info.targetSlide)} (diatur di fase 1).</p>
        ${isian('klarifikasi.dataWajib', 'Data atau temuan yang wajib masuk', { area: true, baris: 3, ph: 'Opsional' })}
      </div><div>
        ${isian('klarifikasi.penekanan', 'Bagian yang perlu ditekankan', { area: true, baris: 2, ph: 'Opsional' })}
        ${isian('klarifikasi.batasan', 'Batasan (durasi, hal yang tidak boleh dimuat)', { area: true, baris: 2, ph: 'Opsional' })}
      </div></div></div>`;
    if (P.modeBertahap(p)) {
      const pot = P.potonganBaca(p);
      h += `<div class="panel peringatan"><h3>Kirim dokumen bertahap (${pot.length} bagian)</h3>
        <p class="kecil">Dokumen terlalu panjang untuk satu prompt. Buka satu percakapan baru di AI, kirim bagian berikut berurutan. Tunggu AI menjawab "SIAP BAGIAN n" sebelum mengirim bagian berikutnya. Seluruh prompt selanjutnya kirim di percakapan yang sama.</p>
        <div class="aksi">${pot.map((x, i) => `<button class="${p.bacaSiap.includes(i) ? '' : 'utama'}" data-aksi="salin-baca" data-k="${i}">${p.bacaSiap.includes(i) ? '✓ ' : ''}Bagian ${i + 1} (${x.kode[0]}${x.kode.length > 1 ? ' sampai ' + x.kode[x.kode.length - 1] : ''})</button>`).join('')}</div></div>`;
    }
    h += `<div class="panel"><h3>Bedah bahan (disarankan bila ada dokumen sumber)</h3>
      <p class="kecil">AI merangkum pesan utama, data kunci, celah, dan pertanyaan klarifikasi. Jawab pertanyaannya di kolom "Data wajib" atau "Penekanan" di atas, lalu simpan hasil bedahnya agar dipakai di semua prompt berikutnya.</p>
      <div class="aksi">${tombolPrompt('salin-analisis', 'Salin prompt bedah bahan')}</div>
      ${isian('klarifikasi.analisis', 'Hasil bedah dari AI (boleh disunting)', { area: true, baris: 8, ph: 'Tempel jawaban AI di sini. Hapus bagian yang tidak Bapak setujui.' })}
    </div><div class="aksi"><button class="utama" data-aksi="tab" data-tab="f3">Lanjut ke outline →</button></div>`;
    return h;
  }

  // ---------- FASE 3 ----------
  function halOutline(p) {
    const o = p.outline;
    let h = `<div class="panel"><h2>Fase 3: outline</h2>
      <p class="kecil">Salin prompt, tempel jawaban AI. Outline ditolak bila formatnya salah atau struktur wajib tujuan "${esc((D.TUJUAN[p.info.tujuan] || {}).nama)}" tidak terpenuhi. Revisi sampai Bapak setuju, lalu klik Outline OK.</p>
      <div class="aksi">${tombolPrompt('salin-outline', o.slides.length ? 'Salin prompt outline (mulai ulang)' : 'Salin prompt outline')}</div>
      ${kotakTempel('tempel-outline', 'simpan-outline', 'Periksa dan simpan outline', '=== OUTLINE ===\n#1 | sampul | ...\n=== SELESAI ===')}
      ${daftarPesan(o.galat, o.peringatan)}</div>`;
    if (o.slides.length) {
      h += `<div class="panel ${o.ok ? 'sorot' : ''}"><div class="kepala-panel"><h3>Outline ${o.slides.length} slide ${o.ok ? '<span class="badge b-selesai">OK</span>' : ''}</h3>
        <div class="aksi">${o.ok ? '<button data-aksi="batal-outline-ok">Buka untuk revisi</button>' : `<button class="utama" data-aksi="outline-ok" ${o.galat.length ? 'disabled' : ''}>Outline OK</button>`}</div></div>
        <table class="tabel"><tr><th>#</th><th>Tata</th><th>Bagian</th><th>Judul dan poin</th><th></th></tr>${o.slides.map((s) => `<tr><td>${s.no}</td><td><span class="badge">${esc((D.TATA[s.tata] || {}).nama || s.tata)}</span></td><td class="kecil">${esc(s.bagian)}</td><td><b>${esc(s.judul)}</b>${s.poin.length ? `<div class="kecil">${s.poin.map(esc).join(' · ')}</div>` : ''}</td><td class="kecil">${s.gambar ? '🖼' : ''} ${esc((s.rujukan || []).join(', '))}</td></tr>`).join('')}</table>`;
      if (!o.ok) h += `<h3>Revisi</h3>${isian('outline.catatanRevisi', 'Catatan revisi untuk AI', { area: true, baris: 3, ph: 'Misalnya: gabungkan slide 6 dan 7; tambah slide data ekspor 2024; pindahkan icebreaking setelah slide 10.' })}<div class="aksi">${tombolPrompt('salin-revisi', 'Salin prompt revisi')}<span class="kecil">Lalu tempel outline lengkap hasil revisi di kotak atas.</span></div>`;
      if (o.versi.length > 1) h += `<details><summary>Versi sebelumnya (${o.versi.length})</summary>${o.versi.map((v, i) => `<div class="baris-versi"><span class="kecil">${esc(new Date(v.waktu).toLocaleString('id-ID'))} · ${v.jumlah} slide</span> <button class="kecil" data-aksi="pulihkan-outline" data-i="${i}">Pulihkan</button></div>`).reverse().join('')}</details>`;
      h += '</div>';
    }
    if (o.ok) h += '<div class="aksi"><button class="utama" data-aksi="tab" data-tab="f4">Lanjut ke isi slide →</button></div>';
    return h;
  }

  // ---------- FASE 4 ----------
  const batch = (p) => { const n = p.outline.slides.map((s) => s.no); const out = []; for (let i = 0; i < n.length; i += UKURAN_BATCH) out.push(n.slice(i, i + UKURAN_BATCH)); return out; };
  const perluGambar = (p, s) => s.tata === 'sampul' || s.tata === 'gambar' || s.gambar || !!p.gambar[s.no];

  function halIsi(p) {
    if (!p.outline.ok) return '<div class="panel peringatan">Setujui outline dulu di fase 3 (klik Outline OK).</div>';
    const st = statusIsi(p); const tetap = p.konten.fixed;
    let h = `<div class="panel ${tetap ? 'sorot' : ''}"><div class="kepala-panel"><h2>Fase 4: isi slide dan PPT</h2>
      <div class="aksi"><button class="emas" data-aksi="unduh-pptx">⬇ Unduh .pptx</button>${tetap ? '<button data-aksi="batal-fixed">Buka lagi untuk revisi</button>' : '<button class="utama" data-aksi="tandai-fixed">Tandai PPT fixed</button>'}</div></div>
      <p><span class="badge b-selesai">${st.ok} lolos</span> <span class="badge b-galat">${st.galat} ditolak</span> <span class="badge">${st.belum} belum</span> ${st.catatan ? `<span class="badge b-peringatan">${st.catatan} ada catatan</span>` : ''} dari ${st.total} slide.</p>
      <p class="kecil">.pptx bisa diunduh kapan saja untuk dicek; slide yang belum berisi memakai teks outline. Narasi (fase 5) terbuka setelah PPT ditandai fixed.</p></div>`;
    if (!tetap) {
      h += `<div class="panel"><h3>Prompt isi slide per batch</h3><div class="aksi">${batch(p).map((b, i) => {
        const selesai = b.every((n) => { const s = p.outline.slides.find((x) => x.no === n); const k = p.konten.slides[n]; return s.tata === 'daftar-lampiran' || (k && !k.galat.length); });
        return `<button class="${selesai ? '' : 'utama'}" data-aksi="salin-konten" data-i="${i}">${selesai ? '✓ ' : ''}Slide ${b[0]} sampai ${b[b.length - 1]}</button>`;
      }).join('')}${st.galat ? '<button class="bahaya" data-aksi="salin-perbaikan">Salin prompt perbaikan slide ditolak</button>' : ''}</div>
      ${kotakTempel('tempel-konten', 'simpan-konten', 'Periksa dan simpan isi slide', '=== SLIDE 1 ===\nTATA: sampul\n...\n=== SELESAI ===')}
      <label class="cek"><input type="checkbox" id="perbaiki-pisah" checked> Ganti em dash dan en dash otomatis sebelum diperiksa</label></div>`;
    }
    // daftar slide
    h += '<div class="panel"><h3>Slide</h3>' + p.outline.slides.map((s) => {
      const k = p.konten.slides[s.no]; const otomatis = s.tata === 'daftar-lampiran';
      const status = otomatis ? '<span class="badge b-info">otomatis</span>' : !k ? '<span class="badge">belum</span>' : k.galat.length ? '<span class="badge b-galat">ditolak</span>' : k.peringatan.length ? '<span class="badge b-peringatan">lolos, ada catatan</span>' : '<span class="badge b-selesai">lolos</span>';
      const judul = (k && k.data && k.data.JUDUL) || s.judul;
      let isi = '';
      if (!otomatis) {
        isi += k ? daftarPesan(k.galat, k.peringatan) + pratinjauSlide(k.data) : '<p class="kecil">Belum ada isi dari AI.</p>';
        if (!tetap) isi += `<textarea class="kode" id="mentah-${s.no}" rows="7">${esc(k ? k.mentah : `=== SLIDE ${s.no} ===\nTATA: ${s.tata}\nBAGIAN: ${s.bagian}\nJUDUL: ${s.judul}\n`)}</textarea><div class="aksi"><button data-aksi="periksa-slide" data-no="${s.no}">Periksa ulang hasil suntingan</button>${k ? `<button class="kecil bahaya" data-aksi="hapus-slide" data-no="${s.no}">Kosongkan</button>` : ''}</div>`;
      } else isi = '<p class="kecil">Daftar lampiran dibuat otomatis dari slide ber-BAGIAN "Lampiran ...", lengkap dengan tautan.</p>';
      if (perluGambar(p, s)) isi += blokGambar(p, s);
      return `<details class="temuan" ${k && k.galat.length ? 'open' : ''}><summary><b>${s.no}.</b> ${esc(judul)} <span class="kecil">${esc((D.TATA[s.tata] || {}).nama || s.tata)}</span> ${status} ${perluGambar(p, s) ? (p.gambar[s.tata === 'sampul' ? 'sampul' : s.no] ? '🖼✓' : '🖼') : ''}</summary><div class="isi">${isi}</div></details>`;
    }).join('') + `<div class="aksi"><span class="kecil">Tambah gambar ke slide lain:</span><select id="tambah-gambar-no" style="width:auto">${p.outline.slides.filter((s) => !perluGambar(p, s) && !['daftar-lampiran', 'pembatas', 'kutipan', 'penutup'].includes(s.tata)).map((s) => `<option value="${s.no}">Slide ${s.no}</option>`).join('')}</select><button class="kecil" data-aksi="tambah-gambar">Tambah</button></div></div>`;
    return h;
  }

  function pratinjauSlide(d) {
    if (!d) return '';
    const baris = []; const tampil = (k, label) => { const v = d[k]; if (!v) return; (Array.isArray(v) ? v : [v]).forEach((x) => baris.push(`<div><span class="kode">${label || k}</span> ${esc(x)}</div>`)); };
    ['SUBJUDUL', 'PENGANTAR', 'POIN', 'KARTU', 'TUJUAN', 'ANGKA', 'LANGKAH', 'KIRI', 'KIRI_POIN', 'KANAN', 'KANAN_POIN', 'TABEL', 'BARIS', 'GRAFIK', 'KATEGORI', 'SERI', 'KUTIPAN', 'AKTIVITAS', 'DURASI', 'INSIGHT', 'SUMBER'].forEach((k) => tampil(k));
    return `<div class="pratinjau-slide">${baris.join('')}</div>`;
  }

  function blokGambar(p, s) {
    const kunci = s.tata === 'sampul' ? 'sampul' : s.no; const g = p.gambar[kunci];
    const posisi = s.tata === 'sampul' ? '' : `<label style="max-width:240px">Posisi gambar<select data-aksi-ubah="posisi-gambar" data-kunci="${kunci}">${pilihan({ kanan: 'Kanan', kiri: 'Kiri', latar: 'Latar penuh (overlay gelap)' }, (g && g.posisi) || 'kanan')}</select></label>`;
    return `<div class="blok-gambar"><h4>${s.tata === 'sampul' ? 'Gambar latar sampul' : 'Gambar slide'}</h4>
      <div class="aksi"><button data-aksi="salin-gambar" data-kunci="${kunci}">Salin prompt gambar (16:9, tanpa teks)</button>
      <label class="tombol">Unggah gambar<input type="file" accept="image/*" hidden data-unggah="gambar" data-kunci="${kunci}"></label>
      ${g ? `<button class="kecil bahaya" data-aksi="hapus-gambar" data-kunci="${kunci}">Hapus gambar</button>` : ''}</div>
      ${g ? `<div class="baris-gambar"><img src="${g.data}" alt="" class="mini">${posisi}</div>` : (s.tata === 'sampul' ? '<p class="kecil">Gambar menjadi lapisan latar; judul, nama, dan logo tetap teks yang bisa diedit.</p>' : posisi && '')}</div>`;
  }

  // ---------- FASE 5 ----------
  function halNarasi(p) {
    if (!p.konten.fixed) return '<div class="panel peringatan">Narasi dibuat setelah PPT ditandai fixed di fase 4.</div>';
    const n = p.outline.slides.filter((s) => p.narasi[s.no] && p.narasi[s.no].naskah).length;
    let h = `<div class="panel"><div class="kepala-panel"><h2>Fase 5: script narasi</h2>
      <div class="aksi"><button class="emas" data-aksi="unduh-naskah">⬇ Naskah .docx</button><button data-aksi="unduh-pptx-catatan">⬇ .pptx dengan catatan pembicara</button></div></div>
      <p class="kecil">${n} dari ${p.outline.slides.length} slide sudah bernarasi. Narasi harus sistematis, dengan transisi, mendalam, memakai analogi dan kasus nyata yang valid.</p>
      <div class="aksi">${batch(p).map((b, i) => `<button class="${b.every((x) => p.narasi[x] && p.narasi[x].naskah) ? '' : 'utama'}" data-aksi="salin-narasi" data-i="${i}">${b.every((x) => p.narasi[x] && p.narasi[x].naskah) ? '✓ ' : ''}Narasi slide ${b[0]} sampai ${b[b.length - 1]}</button>`).join('')}</div>
      ${kotakTempel('tempel-narasi', 'simpan-narasi', 'Periksa dan simpan narasi', '=== NARASI 1 ===\nNASKAH: ...\nTRANSISI: ...\nDURASI: 2 menit\n=== SELESAI ===')}</div>`;
    h += '<div class="panel">' + p.outline.slides.map((s) => {
      const x = p.narasi[s.no]; const k = p.konten.slides[s.no]; const judul = (k && k.data && k.data.JUDUL) || s.judul;
      return `<details class="temuan"><summary><b>${s.no}.</b> ${esc(judul)} ${x && x.naskah ? `<span class="badge ${x.galat && x.galat.length ? 'b-galat' : x.peringatan && x.peringatan.length ? 'b-peringatan' : 'b-selesai'}">${x.naskah.split(/\s+/).length} kata${x.durasi ? ' · ' + esc(x.durasi) : ''}</span>` : '<span class="badge">belum</span>'}</summary><div class="isi">
        ${x ? daftarPesan(x.galat, x.peringatan) : ''}
        ${isian(`narasi.${s.no}.naskah`, 'Naskah', { area: true, baris: 6 })}
        <div class="baris">${isian(`narasi.${s.no}.transisi`, 'Transisi')}${isian(`narasi.${s.no}.durasi`, 'Durasi')}</div></div></details>`;
    }).join('') + '</div>';
    return h;
  }

  // ---------- TAMPILAN ----------
  function halTampilan(p) {
    const t = p.tampilan; const pal = Object.assign({}, D.PALET);
    const tema = B.buatTema(p).c;
    let h = `<div class="panel"><h2>Tampilan</h2><p class="kecil">Signature tetap sama (label oranye, judul serif, kartu bernomor, bilah insight, footer, nomor halaman otomatis). Yang berubah: palet warna dan nuansa tema.</p>
      <h3>Palet warna</h3><div class="palet">${Object.entries(pal).map(([k, v]) => `<label class="pilih-palet ${t.palet === k ? 'aktif' : ''}"><input type="radio" name="palet" value="${k}" data-ikat="tampilan.palet" ${t.palet === k ? 'checked' : ''} hidden><span class="swatch"><i style="background:#${v.primer}"></i><i style="background:#${v.aksen}"></i><i style="background:#${v.sekunder}"></i><i style="background:#${v.tersier}"></i></span> ${esc(v.nama)}</label>`).join('')}
        <label class="pilih-palet ${t.palet === 'kustom' ? 'aktif' : ''}"><input type="radio" name="palet" value="kustom" data-ikat="tampilan.palet" ${t.palet === 'kustom' ? 'checked' : ''} hidden><span class="swatch"><i style="background:${esc(t.warnaPrimer)}"></i><i style="background:${esc(t.warnaAksen)}"></i></span> Kustom</label></div>
      ${t.palet === 'kustom' ? `<div class="baris" style="max-width:420px">${isian('tampilan.warnaPrimer', 'Warna utama', { tipe: 'color' })}${isian('tampilan.warnaAksen', 'Warna aksen', { tipe: 'color' })}</div>` : ''}
      <div class="grid3">
        <div>${isian('tampilan.nuansa', 'Nuansa tema (motif garis, bentuk lencana, gaya gambar)', { pilih: pilihan(D.NUANSA, t.nuansa, (v) => v.nama) })}</div>
        <div>${isian('tampilan.sampulGaya', 'Gaya sampul', { pilih: pilihan({ panel: 'Panel gelap di kiri, gambar di kanan', penuh: 'Gambar penuh dengan lapisan gelap', terang: 'Panel terang' }, t.sampulGaya) })}</div>
        <div>${isian('tampilan.gayaGambar', 'Gaya gambar (untuk prompt)', { pilih: pilihan({ foto: 'Foto realistis', ilustrasi: 'Ilustrasi datar', isometrik: 'Isometrik 3D' }, t.gayaGambar) })}</div>
      </div>
      <div class="grid4">${isian('tampilan.motifIsi', 'Motif garis di slide isi', { cek: true })}${isian('tampilan.footer', 'Footer acara', { cek: true })}${isian('tampilan.footerJudul', 'Judul singkat di footer', { cek: true })}${isian('tampilan.nomorHalaman', 'Nomor halaman otomatis', { cek: true })}</div>
      <div class="baris" style="max-width:420px">${isian('tampilan.fontJudul', 'Font judul')}${isian('tampilan.fontIsi', 'Font isi')}</div>
      <h3>Pratinjau warna</h3>
      <div class="mock"><div class="mock-sampul" style="background:#${tema.primer}"><span class="mock-pill" style="background:#${tema.aksen};color:#${tema.primer}">LABEL</span><b style="font-family:${esc(t.fontJudul)},serif">Judul presentasi</b><i style="border-color:#${tema.aksen}"></i></div>
        <div class="mock-isi"><span class="mock-pill" style="background:#${tema.aksen};color:#${tema.primer}">BAGIAN</span><b style="color:#${tema.primer};font-family:${esc(t.fontJudul)},serif">Judul menyatakan pesan</b>
        <div class="mock-kartu">${[1, 2, 3].map((x) => `<div style="background:#${tema.kartu}"><span style="background:#${tema.primer}">${x}</span></div>`).join('')}</div><div class="mock-insight" style="background:#${tema.primer};color:#${tema.insight}">Insight</div></div></div>
      <div class="aksi"><button data-aksi="simpan-bawaan">Jadikan bawaan untuk presentasi baru (termasuk logo)</button></div></div>`;
    h += `<div class="panel"><h2>Logo</h2><p class="kecil">PNG transparan paling rapi. Centang tempat tiap logo muncul.</p>
      <div class="aksi"><label class="tombol utama">+ Unggah logo<input type="file" accept="image/*" hidden multiple data-unggah="logo"></label></div>
      ${t.logo.length ? `<table class="tabel"><tr><th>Logo</th><th>Sampul</th><th>Footer tiap slide</th><th>Pojok kanan atas tiap slide</th><th></th></tr>${t.logo.map((l, i) => `<tr><td><img src="${l.data}" class="logo-mini" alt=""></td>${['sampul', 'footer', 'pojok'].map((k) => `<td><input type="checkbox" data-ikat="tampilan.logo.${i}.${k}" ${l[k] ? 'checked' : ''}></td>`).join('')}<td><button class="kecil" data-aksi="geser-logo" data-i="${i}" ${i ? '' : 'disabled'}>↑</button> <button class="kecil bahaya" data-aksi="hapus-logo" data-i="${i}">Hapus</button></td></tr>`).join('')}</table>` : '<p class="kosong">Belum ada logo.</p>'}</div>`;
    return h;
  }

  // ---------------- aksi ----------------
  const A = {};
  A.tab = (el) => { S.tab = el.dataset.tab; render(); window.scrollTo(0, 0); };
  A['proyek-baru'] = async () => { const p = proyekBaru(); S.proyek.push(p); S.aktif = p.id; S.tab = 'f1'; await simpan(p, true); render(); };
  A.buka = (el, e) => { if (e.target.closest('button')) return; S.aktif = el.dataset.id; S.tab = 'f1'; render(); };
  A.kembali = () => { S.aktif = null; render(); };
  A.duplikat = async (el) => { const a = S.proyek.find((x) => x.id === el.dataset.id); const p = salin(a); p.id = idBaru(); p.dibuat = new Date().toISOString(); p.info.judul = (namaProyek(a)) + ' (salinan)'; S.proyek.push(p); await simpan(p, true); render(); toast('Diduplikat.', 'ok'); };
  A['hapus-proyek'] = async (el) => { const p = S.proyek.find((x) => x.id === el.dataset.id); if (!confirm(`Hapus "${namaProyek(p)}"? Tidak bisa dibatalkan (kecuali dari cadangan).`)) return; await Store.hapusProyek(p.id); S.proyek = S.proyek.filter((x) => x !== p); render(); };

  A['hapus-sumber'] = () => { const p = aktif(); if (!confirm('Hapus dokumen sumber dari proyek ini?')) return; p.sumber = null; p.bacaSiap = []; simpan(p); render(); };
  A['salin-baca'] = (el) => { const p = aktif(); const k = +el.dataset.k; salinTeks(P.promptBaca(p, k), `Bagian ${k + 1} disalin. Kirim ke AI, tunggu "SIAP BAGIAN ${k + 1}".`); if (!p.bacaSiap.includes(k)) p.bacaSiap.push(k); simpan(p); render(); };
  A['salin-analisis'] = () => { const p = aktif(); if (P.modeBertahap(p) && p.bacaSiap.length < P.potonganBaca(p).length) toast('Kirim semua bagian dokumen ke AI dulu.', 'peringatan'); salinTeks(P.promptAnalisis(p)); };

  A['salin-outline'] = () => { const p = aktif(); if (!p.info.topik && !p.info.judul) return toast('Isi topik di fase 1 dulu.', 'peringatan'); salinTeks(P.promptOutline(p)); };
  A['salin-revisi'] = () => { const p = aktif(); const c = (p.outline.catatanRevisi || '').trim(); if (!c) return toast('Tulis catatan revisi dulu.', 'peringatan'); salinTeks(P.promptRevisiOutline(p, c)); };
  A['simpan-outline'] = () => {
    const p = aktif(); const teks = $('#tempel-outline').value; if (!teks.trim()) return toast('Tempel jawaban AI dulu.', 'peringatan');
    const hasil = F.bacaOutline(teks); const cek = hasil.slides.length ? F.periksaOutline(hasil, p) : { galat: [], peringatan: [] };
    const galat = hasil.galat.concat(cek.galat); const peringatan = hasil.peringatan.concat(cek.peringatan);
    if (!hasil.slides.length) { p.outline.galat = galat.length ? galat : ['Tidak ada slide yang terbaca.']; p.outline.peringatan = []; simpan(p); render(); return toast('Outline ditolak.', 'galat'); }
    const adaIsi = Object.keys(p.konten.slides).length;
    p.outline.slides = hasil.slides; p.outline.teks = F.outlineKeTeks(hasil.slides); p.outline.galat = galat; p.outline.peringatan = peringatan; p.outline.ok = false;
    p.outline.versi.push({ waktu: new Date().toISOString(), teks: p.outline.teks, jumlah: hasil.slides.length }); if (p.outline.versi.length > 12) p.outline.versi.shift();
    if (adaIsi) p.outline.peringatan.push('Proyek ini sudah punya isi slide. Isi lama tetap dipasang menurut nomor slide; periksa kembali di fase 4.');
    S.tempel['tempel-outline'] = ''; simpan(p); render();
    toast(galat.length ? `Outline ditolak: ${galat.length} masalah. Minta AI memperbaiki.` : 'Outline lolos pemeriksaan.', galat.length ? 'galat' : 'ok');
  };
  A['pulihkan-outline'] = (el) => { const p = aktif(); const v = p.outline.versi[+el.dataset.i]; S.tempel['tempel-outline'] = v.teks; render(); toast('Versi dimuat ke kotak tempel. Klik "Periksa dan simpan".'); };
  A['outline-ok'] = () => { const p = aktif(); if (p.outline.galat.length) return; p.outline.ok = true; simpan(p); render(); toast('Outline disetujui. Lanjut ke isi slide.', 'ok'); };
  A['batal-outline-ok'] = () => { const p = aktif(); p.outline.ok = false; p.konten.fixed = false; simpan(p); render(); };

  // isi slide
  function prosesBlok(p, no, mentah, autoPisah) {
    const s = p.outline.slides.find((x) => x.no === no); if (!s) return null;
    const m = autoPisah ? F.perbaikiPisah(mentah) : mentah; const r = F.periksaSlide(no, m, s);
    p.konten.slides[no] = { mentah: m, data: r.data, galat: r.galat, peringatan: r.peringatan }; return p.konten.slides[no];
  }
  A['salin-konten'] = (el) => { const p = aktif(); salinTeks(P.promptKonten(p, batch(p)[+el.dataset.i])); };
  A['salin-perbaikan'] = () => {
    const p = aktif(); const daftar = Object.entries(p.konten.slides).filter(([, k]) => k.galat.length).map(([no, k]) => ({ no: +no, galat: k.galat, mentah: k.mentah, tata: k.data && k.data.TATA }));
    if (!daftar.length) return toast('Tidak ada slide yang ditolak.'); salinTeks(P.promptPerbaikanKonten(p, daftar));
  };
  A['simpan-konten'] = () => {
    const p = aktif(); const teks = $('#tempel-konten').value; if (!teks.trim()) return toast('Tempel jawaban AI dulu.', 'peringatan');
    const auto = $('#perbaiki-pisah') && $('#perbaiki-pisah').checked; const r = F.bacaKonten(teks);
    if (!Object.keys(r.blok).length) return toast(r.galatUmum.join(' ') || 'Tidak ada slide terbaca.', 'galat');
    let ok = 0, tolak = 0; const asing = [];
    Object.entries(r.blok).forEach(([no, b]) => { const k = prosesBlok(p, +no, b.mentah, auto); if (!k) asing.push(no); else if (k.galat.length) tolak++; else ok++; });
    S.tempel['tempel-konten'] = ''; simpan(p); render();
    toast(`${ok} slide lolos, ${tolak} ditolak.${asing.length ? ' Nomor tidak ada di outline: ' + asing.join(', ') + '.' : ''}${r.galatUmum.length ? ' ' + r.galatUmum.join(' ') : ''}`, tolak || asing.length ? 'peringatan' : 'ok');
  };
  A['periksa-slide'] = (el) => {
    const p = aktif(); const no = +el.dataset.no; let m = $('#mentah-' + no).value;
    if (!/===\s*SLIDE/i.test(m)) m = `=== SLIDE ${no} ===\n` + m;
    const k = prosesBlok(p, no, m, $('#perbaiki-pisah') && $('#perbaiki-pisah').checked); simpan(p); render();
    toast(k.galat.length ? 'Masih ditolak.' : 'Slide lolos.', k.galat.length ? 'galat' : 'ok');
  };
  A['hapus-slide'] = (el) => { const p = aktif(); delete p.konten.slides[+el.dataset.no]; simpan(p); render(); };
  A['tandai-fixed'] = () => {
    const p = aktif(); const st = statusIsi(p);
    if (st.galat) return toast(`${st.galat} slide masih ditolak. Perbaiki dulu.`, 'galat');
    if (st.belum && !confirm(`${st.belum} slide belum berisi dan akan memakai teks outline. Tetap tandai fixed?`)) return;
    p.konten.fixed = true; simpan(p); S.tab = 'f5'; render(); toast('PPT fixed. Lanjut ke narasi.', 'ok');
  };
  A['batal-fixed'] = () => { const p = aktif(); p.konten.fixed = false; simpan(p); render(); };

  async function bangunPptx(p, denganNarasi) {
    if (!root.PptxGenJS) throw new Error('Pustaka PPT belum termuat. Muat ulang halaman.');
    const pptx = await B.buat(p, { potong, denganNarasi });
    const blob = await pptx.write({ outputType: 'blob' });
    unduh(blob, namaBerkas(p, '.pptx'));
  }
  A['unduh-pptx'] = () => sibuk('Membangun .pptx...', () => bangunPptx(aktif(), false));
  A['unduh-pptx-catatan'] = () => sibuk('Membangun .pptx dengan catatan...', () => bangunPptx(aktif(), true));
  A['unduh-naskah'] = () => sibuk('Menyusun naskah...', async () => { const p = aktif(); unduh(await B.naskahDocx(p), namaBerkas(p, '-narasi.docx')); });

  // gambar
  A['salin-gambar'] = (el) => { const p = aktif(); const k = el.dataset.kunci; salinTeks(P.promptGambar(p, k === 'sampul' ? 'sampul' : +k), 'Prompt gambar disalin. Tempel ke AI gambar, lalu unggah hasilnya.'); };
  A['hapus-gambar'] = (el) => { const p = aktif(); delete p.gambar[el.dataset.kunci]; simpan(p); render(); };
  A['tambah-gambar'] = () => { const p = aktif(); const sel = $('#tambah-gambar-no'); if (!sel || !sel.value) return; const s = p.outline.slides.find((x) => x.no === +sel.value); s.gambar = true; p.outline.teks = F.outlineKeTeks(p.outline.slides); simpan(p); render(); toast('Blok gambar ditambahkan di slide ' + sel.value + '.'); };

  // narasi
  A['salin-narasi'] = (el) => { const p = aktif(); salinTeks(P.promptNarasi(p, batch(p)[+el.dataset.i])); };
  A['simpan-narasi'] = () => {
    const p = aktif(); const teks = F.perbaikiPisah($('#tempel-narasi').value); if (!teks.trim()) return toast('Tempel jawaban AI dulu.', 'peringatan');
    const r = F.bacaNarasi(teks); const nomor = Object.keys(r.hasil);
    if (!nomor.length) return toast(r.galat.join(' '), 'galat');
    nomor.forEach((no) => { p.narasi[no] = r.hasil[no]; });
    S.tempel['tempel-narasi'] = ''; simpan(p); render();
    const tolak = nomor.filter((no) => r.hasil[no].galat.length).length;
    toast(`${nomor.length} narasi disimpan${tolak ? ', ' + tolak + ' perlu diperbaiki' : ''}.${r.galat.length ? ' ' + r.galat.join(' ') : ''}`, tolak || r.galat.length ? 'peringatan' : 'ok');
  };

  // tampilan
  A['simpan-bawaan'] = async () => { const p = aktif(); S.bawaan = salin(p.tampilan); await Store.simpan('tampilanBawaan', S.bawaan); toast('Disimpan sebagai bawaan.', 'ok'); };
  A['hapus-logo'] = (el) => { const p = aktif(); p.tampilan.logo.splice(+el.dataset.i, 1); simpan(p); render(); };
  A['geser-logo'] = (el) => { const p = aktif(); const i = +el.dataset.i; const l = p.tampilan.logo; [l[i - 1], l[i]] = [l[i], l[i - 1]]; simpan(p); render(); };

  // cadangan
  A.cadangan = () => {
    const ada = !!root.MRK_SANDI();
    modal('Cadangan data', `<p class="kecil">Data hanya tersimpan di browser ini. Unduh cadangan secara berkala (termasuk gambar dan logo), atau untuk pindah perangkat.</p>
      <label class="cek"><input type="checkbox" id="cad-kunci" ${ada ? 'checked' : 'disabled'}> Kunci cadangan dengan kata sandi dashboard${ada ? '' : ' (tersedia setelah kata sandi dipasang)'}</label>
      <div class="aksi"><button class="utama" data-aksi="ekspor">⬇ Unduh cadangan</button></div><hr>
      <h3>Pulihkan dari cadangan</h3><label>Mode<select id="cad-mode"><option value="gabung">Gabung (proyek dengan ID sama ditimpa)</option><option value="ganti">Ganti semua (hapus proyek di browser ini)</option></select></label>
      <input type="file" accept=".json" data-unggah="cadangan">`);
  };
  A.ekspor = () => sibuk('Menyiapkan cadangan...', async () => {
    let data = await Store.ekspor(); const kunci = $('#cad-kunci') && $('#cad-kunci').checked;
    if (kunci) data = await Store.kunciCadangan(data, root.MRK_SANDI());
    unduh(new Blob([JSON.stringify(data)], { type: 'application/json' }), `cadangan-mrk-ppt-${new Date().toISOString().slice(0, 10)}${kunci ? '-terkunci' : ''}.json`);
    await Store.simpan('cadanganTerakhir', new Date().toISOString());
  });
  A['tutup-modal'] = () => { const m = $('#modal'); if (m) m.remove(); };
  function modal(judul, isi) {
    A['tutup-modal'](); const el = document.createElement('div'); el.className = 'modal-latar'; el.id = 'modal';
    el.innerHTML = `<div class="modal"><div class="kepala-panel"><h2>${esc(judul)}</h2><button class="kecil" data-aksi="tutup-modal">Tutup</button></div>${isi}</div>`;
    el.addEventListener('mousedown', (e) => { if (e.target === el) A['tutup-modal'](); }); document.body.appendChild(el);
  }

  // ---------------- unggahan ----------------
  const UNGGAH = {};
  UNGGAH.sumber = async (input) => {
    const f = input.files[0]; if (!f) return; const p = aktif();
    await sibuk('Membaca dokumen...', async () => {
      const s = await SB.baca(f); if (!s.teks || !s.teks.trim()) { toast((s.peringatan || []).join(' ') || 'Dokumen tidak berisi teks yang bisa dibaca.', 'galat'); }
      p.sumber = s; p.bacaSiap = []; await simpan(p, true); render(); toast(`Dokumen terbaca: ${s.bagian.length} bagian.`, 'ok');
    });
  };
  UNGGAH.gambar = async (input) => {
    const f = input.files[0]; if (!f) return; const p = aktif(); const k = input.dataset.kunci;
    await sibuk('Memproses gambar...', async () => { const g = await perkecil(await bacaData(f), 1920, false); const lama = p.gambar[k] || {}; p.gambar[k] = { ...g, posisi: lama.posisi || (k === 'sampul' ? 'latar' : 'kanan') }; await simpan(p, true); render(); });
  };
  UNGGAH.logo = async (input) => {
    const p = aktif();
    await sibuk('Memproses logo...', async () => { for (const f of input.files) { const g = await perkecil(await bacaData(f), 800, true); p.tampilan.logo.push({ ...g, sampul: true, footer: false, pojok: false }); } await simpan(p, true); render(); });
  };
  UNGGAH.cadangan = async (input) => {
    const f = input.files[0]; if (!f) return; const mode = $('#cad-mode').value;
    await sibuk('Memulihkan...', async () => {
      let data = JSON.parse(await bacaTeks(f));
      if (data.terenkripsi) { const s = root.MRK_SANDI() || prompt('Kata sandi untuk membuka cadangan:'); if (!s) return; data = await Store.bukaCadangan(data, s); }
      if (mode === 'ganti' && !confirm('Semua proyek di browser ini akan diganti isi cadangan. Lanjutkan?')) return;
      await Store.impor(data, mode); await muat(); A['tutup-modal'](); S.aktif = null; render(); toast(`Dipulihkan: ${(data.proyek || []).length} proyek.`, 'ok');
    });
  };

  // ---------------- pengikatan ----------------
  function ikat(el) {
    const p = aktif(); if (!p) return; const j = el.dataset.ikat;
    let v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.type === 'number') v = Math.max(15, Math.min(40, parseInt(v, 10) || 20));
    if (el.type === 'radio' && !el.checked) return;
    if (j.startsWith('narasi.')) { const no = j.split('.')[1]; p.narasi[no] = p.narasi[no] || { naskah: '', transisi: '', durasi: '', galat: [], peringatan: [] }; }
    aturJalur(p, j, v); simpan(p);
    if (j === 'info.judul' || j === 'info.topik') $('#judul-proyek').textContent = namaProyek(p);
  }

  async function muat() {
    S.proyek = (await Store.semua()).map(lengkapi);
    S.bawaan = await Store.ambil('tampilanBawaan', null);
  }

  async function mulai() {
    await root.MRK_GERBANG;
    await Store.buka(); await muat();
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-aksi]'); if (!el || el.tagName === 'SELECT') return;
      const f = A[el.dataset.aksi]; if (f) { e.preventDefault(); f(el, e); }
    });
    document.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset && el.dataset.ikat && !['checkbox', 'radio', 'color'].includes(el.type) && el.tagName !== 'SELECT') ikat(el);
      if (el.id && el.id.startsWith('tempel-')) S.tempel[el.id] = el.value;
    });
    document.addEventListener('change', (e) => {
      const el = e.target;
      if (el.dataset.unggah) { UNGGAH[el.dataset.unggah](el).finally(() => { el.value = ''; }); return; }
      if (el.dataset.ikat && (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT' || el.type === 'color')) { ikat(el); if (el.type === 'radio' || el.tagName === 'SELECT' || el.type === 'color') render(); }
      if (el.dataset.aksiUbah === 'posisi-gambar') { const p = aktif(); p.gambar[el.dataset.kunci].posisi = el.value; simpan(p); }
    });
    window.addEventListener('beforeunload', () => { if (aktif()) Store.simpanProyek(aktif()); });
    if (Store.mode === 'ls') toast('Penyimpanan IndexedDB tidak tersedia; memakai localStorage (kapasitas kecil, gambar besar bisa gagal tersimpan).', 'peringatan');
    render();
  }
  root.MRKApp = { S, render };
  document.addEventListener('DOMContentLoaded', mulai);
})(window);
