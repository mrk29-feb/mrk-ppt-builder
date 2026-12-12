/* ==========================================================================
   MRK PPT BUILDER: pembuat .pptx bersignature (pptxgenjs)
   Signature: label pil oranye + keterangan, judul serif (Cambria) yang
   menyatakan pesan, kartu bernomor, kartu angka besar, bilah insight navy,
   baris sumber, footer acara + nomor halaman asli PowerPoint.
   Semua teks, tabel, dan grafik tetap bisa diedit di PowerPoint.
   ========================================================================== */
(function (root) {
  'use strict';
  const D = root.MRKData; const F = root.MRKFormat;
  const W = 13.333; const H = 7.5; const MX = 0.6;
  const Y_JUDUL = 0.92; const Y_ISI = 2.12; const Y_INSIGHT_ATAS = 5.52; const Y_SUMBER = 6.42; const Y_FOOTER = 6.98;
  const BATAS_GAMBAR_SISI = 4.25;

  // ---------- Warna ----------
  const hexKeRgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbKeHex = (a) => a.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const campur = (a, b, t) => rgbKeHex(hexKeRgb(a).map((x, i) => x + (hexKeRgb(b)[i] - x) * t));
  const bersihHex = (h, cadangan) => (/^#?[0-9a-f]{6}$/i.test(h || '') ? h.replace('#', '').toUpperCase() : cadangan);

  function buatTema(p) {
    const t = p.tampilan || {};
    let c = { ...(D.PALET[t.palet] || D.PALET.navy) };
    if (t.palet === 'kustom') {
      const pr = bersihHex(t.warnaPrimer, '1B2A4A'); const ak = bersihHex(t.warnaAksen, 'F2B45A');
      c = { nama: 'Kustom', primer: pr, aksen: ak, sekunder: campur(pr, '4A90D9', 0.55), tersier: campur(pr, '2BA58C', 0.7), kartu: campur(pr, 'FFFFFF', 0.91), garis: campur(pr, 'FFFFFF', 0.8), teks: campur(pr, '111111', 0.55), redup: '6B7280', insight: campur(ak, 'FFFFFF', 0.45) };
    }
    return {
      c, nuansa: D.NUANSA[t.nuansa] || D.NUANSA.umum, kunciNuansa: t.nuansa || 'umum',
      fJ: t.fontJudul || 'Cambria', fI: t.fontIsi || 'Calibri', motifIsi: t.motifIsi !== false,
      gelap: false, seri: [c.primer, c.aksen, c.sekunder, c.tersier, campur(c.primer, 'FFFFFF', 0.45), campur(c.aksen, '000000', 0.25)]
    };
  }
  const warnaTeks = (T) => (T.gelap ? 'FFFFFF' : T.c.teks);
  const warnaJudul = (T) => (T.gelap ? 'FFFFFF' : T.c.primer);
  const warnaRedup = (T) => (T.gelap ? 'D6DCE4' : T.c.redup);

  const dataGambar = (d) => String(d || '').replace(/^data:/, '');

  // ---------- Motif nuansa (garis latar tipis, bisa dihapus di PowerPoint) ----------
  function motif(pptx, s, T, z, kuat) {
    const warna = T.gelap ? 'FFFFFF' : T.c.primer;
    const tr = kuat ? (T.gelap ? 78 : 80) : (T.gelap ? 88 : 90);
    const ln = { color: warna, width: kuat ? 1.25 : 0.9, transparency: tr };
    const C = pptx.ShapeType;
    const garis = (pts) => s.addShape(C.custGeom, { x: z.x, y: z.y, w: z.w, h: z.h, points: pts, line: ln });
    const bulat = (x, y, r, isi) => s.addShape(C.ellipse, { x: x - r, y: y - r, w: r * 2, h: r * 2, line: isi ? undefined : ln, fill: isi ? { color: warna, transparency: tr } : undefined });
    const m = T.nuansa.motif;
    if (m === 'gelombang') {
      const n = kuat ? 4 : 3; const seg = z.w / 4; const amp = z.h * (kuat ? 0.09 : 0.12);
      for (let k = 0; k < n; k++) {
        const y = z.h * (0.35 + k * (0.55 / n)); const pts = [{ x: 0, y }];
        for (let i = 1; i <= 4; i++) pts.push({ x: seg * i, y, curve: { type: 'cubic', x1: seg * (i - 0.75), y1: y - amp * (k % 2 ? -1 : 1), x2: seg * (i - 0.25), y2: y + amp * (k % 2 ? -1 : 1) } });
        garis(pts);
      }
    } else if (m === 'sirkuit') {
      const n = kuat ? 5 : 3;
      for (let k = 0; k < n; k++) {
        const y0 = z.h * (0.15 + k * 0.7 / n); const xb = z.w * (0.25 + (k % 3) * 0.18); const naik = z.h * 0.12 * (k % 2 ? 1 : -1);
        garis([{ x: 0, y: y0 }, { x: xb, y: y0 }, { x: xb + Math.abs(naik), y: y0 + naik }, { x: z.w * 0.92, y: y0 + naik }]);
        bulat(z.x + z.w * 0.92, z.y + y0 + naik, kuat ? 0.06 : 0.04, false);
      }
    } else if (m === 'tren') {
      const pts = []; const n = 7;
      for (let i = 0; i < n; i++) pts.push({ x: (z.w / (n - 1)) * i, y: z.h * (0.85 - (i / (n - 1)) * 0.65 + (i % 2 ? 0.08 : -0.02)) });
      garis(pts);
      if (kuat) { const pts2 = pts.map((q) => ({ x: q.x, y: Math.min(z.h, q.y + z.h * 0.12) })); garis(pts2); pts.forEach((q) => bulat(z.x + q.x, z.y + q.y, 0.05, true)); }
    } else if (m === 'organik') {
      const n = kuat ? 4 : 3;
      for (let k = 0; k < n; k++) { const r = (Math.min(z.w, z.h) * 0.35) + k * (kuat ? 0.45 : 0.25); s.addShape(C.ellipse, { x: z.x + z.w - r * 1.1, y: z.y + z.h - r * 1.1, w: r * 2, h: r * 2, line: ln }); }
    } else if (m === 'pilar') {
      const n = kuat ? 7 : 5; const lebar = z.w / (n * 1.8);
      for (let k = 0; k < n; k++) { const tinggi = z.h * (0.35 + ((k * 37) % 50) / 100); s.addShape(C.rect, { x: z.x + k * lebar * 1.8, y: z.y + z.h - tinggi, w: lebar, h: tinggi, line: ln }); }
    } else if (m === 'kisi') {
      const kol = kuat ? 8 : 5; const brs = kuat ? 5 : 3;
      for (let i = 0; i <= kol; i++) garis([{ x: (z.w / kol) * i, y: 0 }, { x: (z.w / kol) * i, y: z.h }]);
      for (let j = 0; j <= brs; j++) garis([{ x: 0, y: (z.h / brs) * j }, { x: z.w, y: (z.h / brs) * j }]);
    } else if (m === 'diagonal') {
      const n = kuat ? 9 : 5;
      for (let i = 0; i < n; i++) { const x0 = (z.w / n) * i; garis([{ x: x0, y: z.h }, { x: Math.min(z.w, x0 + z.h * 0.8), y: Math.max(0, z.h - (z.w - x0) * 1.2) }]); }
    } else { // titik
      const kol = kuat ? 8 : 5; const brs = kuat ? 6 : 3;
      for (let i = 0; i < kol; i++) for (let j = 0; j < brs; j++) bulat(z.x + (z.w / kol) * (i + 0.5), z.y + (z.h / brs) * (j + 0.5), kuat ? 0.035 : 0.028, true);
    }
  }

  // ---------- Komponen signature ----------
  function lencana(pptx, s, T, x, y, d, teks, warnaIsi, warnaTeksL) {
    const bentuk = T.nuansa.lencana === 'roundRect' ? pptx.ShapeType.roundRect : T.nuansa.lencana === 'hexagon' ? pptx.ShapeType.hexagon : pptx.ShapeType.ellipse;
    s.addText(String(teks), { shape: bentuk, x, y, w: d, h: d, rectRadius: d * 0.22, fill: { color: warnaIsi || T.c.aksen }, color: warnaTeksL || T.c.primer, fontFace: T.fI, bold: true, fontSize: d > 0.5 ? 14 : 11, align: 'center', valign: 'middle', margin: 0 });
  }

  function kepala(pptx, s, T, d, A) {
    const label = (d.BAGIAN || '').toUpperCase();
    let x = A.x;
    if (label) {
      const w = Math.min(6, 0.55 + label.length * 0.1);
      s.addText(label, { shape: pptx.ShapeType.roundRect, rectRadius: 0.16, x, y: 0.42, w, h: 0.34, fill: { color: T.c.aksen }, color: T.c.primer, fontFace: T.fI, fontSize: 10, bold: true, charSpacing: 2, align: 'center', valign: 'middle', margin: 0 });
      x += w + 0.15;
    }
    if (d.KETERANGAN) s.addText(d.KETERANGAN, { x, y: 0.42, w: Math.max(1.5, A.x + A.w - x), h: 0.34, fontFace: T.fI, fontSize: 11, color: warnaRedup(T), valign: 'middle', margin: 0 });
    if (d.JUDUL) {
      const n = d.JUDUL.length; const fs = n <= 55 ? 28 : n <= 80 ? 25 : n <= 100 ? 22 : 20;
      s.addText(d.JUDUL, { x: A.x, y: Y_JUDUL, w: A.w, h: 1.08, fontFace: T.fJ, fontSize: fs, bold: true, color: warnaJudul(T), valign: 'top', margin: 0, lineSpacingMultiple: 0.95, fit: 'shrink' });
    }
  }

  function bilahInsight(pptx, s, T, teks, A, y) {
    const h = 0.78;
    s.addShape(pptx.ShapeType.roundRect, { x: A.x, y, w: A.w, h, rectRadius: 0.08, fill: { color: T.c.primer }, line: T.gelap ? { color: 'FFFFFF', transparency: 70, width: 0.75 } : undefined });
    const tanya = /\?\s*$/.test(teks);
    s.addText(tanya ? '?' : '!', { shape: pptx.ShapeType.ellipse, x: A.x + 0.22, y: y + 0.17, w: 0.44, h: 0.44, fill: { color: T.c.insight }, color: T.c.primer, bold: true, fontFace: T.fI, fontSize: 18, align: 'center', valign: 'middle', margin: 0 });
    s.addText(teks, { x: A.x + 0.82, y, w: A.w - 1.0, h, fontFace: T.fI, fontSize: teks.length > 150 ? 13 : 15, bold: true, color: T.c.insight, valign: 'middle', margin: 0, fit: 'shrink' });
  }

  function barisSumber(s, T, teks, A) {
    if (!teks) return;
    s.addText('Sumber: ' + teks.replace(/^sumber\s*:\s*/i, ''), { x: A.x, y: Y_SUMBER, w: A.w, h: 0.4, fontFace: T.fI, fontSize: 9.5, italic: true, color: warnaRedup(T), valign: 'top', margin: 0, fit: 'shrink' });
  }

  const pecah = (x) => F.pecah(x);
  const ukuranTeks = (panjang, besar, kecil) => (panjang > 140 ? kecil : panjang > 90 ? Math.round((besar + kecil) / 2) : besar);

  // ---------- Tata letak isi ----------
  const R = {};

  R.poin = (pptx, s, T, d, A) => {
    const butir = d.POIN || []; const n = butir.length; const gap = 0.14;
    const h = Math.min(0.95, (A.h - gap * (n - 1)) / n);
    if (d.PENGANTAR) { s.addText(d.PENGANTAR, { x: A.x, y: A.y - 0.05, w: A.w, h: 0.5, fontFace: T.fI, fontSize: 14, color: warnaTeks(T), margin: 0, fit: 'shrink' }); A = { ...A, y: A.y + 0.55, h: A.h - 0.55 }; }
    const hh = Math.min(h, (A.h - gap * (n - 1)) / n);
    butir.forEach((b, i) => {
      const y = A.y + i * (hh + gap); const [j, isi] = pecah(b).length > 1 ? pecah(b) : [null, b];
      s.addShape(pptx.ShapeType.roundRect, { x: A.x, y, w: A.w, h: hh, rectRadius: 0.07, fill: { color: T.c.kartu } });
      lencana(pptx, s, T, A.x + 0.18, y + (hh - 0.42) / 2, 0.42, i + 1);
      const runs = j ? [{ text: j + '  ', options: { bold: true, color: T.c.primer } }, { text: isi, options: { color: T.c.teks } }] : [{ text: b, options: { color: T.c.teks } }];
      s.addText(runs, { x: A.x + 0.8, y, w: A.w - 1.0, h: hh, fontFace: T.fI, fontSize: ukuranTeks(b.length, 16, 13), valign: 'middle', margin: 0, fit: 'shrink' });
    });
  };
  R.agenda = R.poin; R.refleksi = null; // refleksi punya tata sendiri di bawah

  R.kartu = (pptx, s, T, d, A, opsi) => {
    const isi = opsi && opsi.tujuan ? (d.TUJUAN || []) : (d.KARTU || []);
    const n = isi.length; let kol = n <= 4 ? n : 3; if (A.w / kol < 2.5) kol = Math.max(1, Math.ceil(n / 2)); if (A.w / kol < 2.5) kol = 2; const brs = Math.ceil(n / kol); const gap = 0.22;
    const w = (A.w - gap * (kol - 1)) / kol; const h = (A.h - gap * (brs - 1)) / brs;
    const warnaAtas = [T.c.sekunder, T.c.tersier, T.c.aksen, T.c.primer];
    isi.forEach((k, i) => {
      const x = A.x + (i % kol) * (w + gap); const y = A.y + Math.floor(i / kol) * (h + gap); const p = pecah(k);
      s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: T.gelap ? 'FFFFFF' : T.c.kartu } });
      if (opsi && opsi.tujuan) {
        s.addShape(pptx.ShapeType.rect, { x: x + 0.2, y: y + 0.2, w: 0.08, h: 0.42, fill: { color: warnaAtas[i % 4] } });
        s.addText(p[0].toUpperCase(), { x: x + 0.38, y: y + 0.2, w: w - 0.55, h: 0.42, fontFace: T.fI, fontSize: 12, bold: true, charSpacing: 1.5, color: warnaAtas[i % 4] === T.c.aksen ? campur(T.c.aksen, '000000', 0.3) : warnaAtas[i % 4], valign: 'middle', margin: 0 });
        s.addText(p.slice(1).join(' '), { x: x + 0.22, y: y + 0.78, w: w - 0.42, h: h - 0.98, fontFace: T.fI, fontSize: ukuranTeks(p.slice(1).join(' ').length, 15, 12), color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink' });
        return;
      }
      const dL = 0.5; lencana(pptx, s, T, x + 0.2, y + 0.2, dL, i + 1);
      s.addText(p[0], { x: x + 0.82, y: y + 0.18, w: w - 1.0, h: 0.56, fontFace: T.fI, fontSize: w < 3 ? 14 : 16, bold: true, color: T.c.primer, valign: 'middle', margin: 0, fit: 'shrink' });
      const badan = p[1] || ''; const catatan = p[2] || '';
      const hCat = catatan ? 0.6 : 0;
      s.addText(badan, { x: x + 0.22, y: y + 0.88, w: w - 0.42, h: h - 1.05 - hCat, fontFace: T.fI, fontSize: ukuranTeks(badan.length, w < 2.6 ? 13 : w < 3.5 ? 14 : 16, 12), color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink' });
      if (catatan) s.addText(catatan, { x: x + 0.22, y: y + h - 0.72, w: w - 0.42, h: 0.58, fontFace: T.fI, fontSize: 10.5, italic: true, color: T.c.redup, valign: 'bottom', margin: 0, fit: 'shrink' });
    });
  };
  R.tujuan = (pptx, s, T, d, A) => R.kartu(pptx, s, T, d, A, { tujuan: true });

  R.statistik = (pptx, s, T, d, A) => {
    const angka = d.ANGKA || []; const n = angka.length; const gap = 0.3;
    const kol = A.w / n < 2.6 ? 2 : n; const brs = Math.ceil(n / kol);
    const w = (A.w - gap * (kol - 1)) / kol; const warna = [T.c.sekunder, T.c.tersier, campur(T.c.aksen, '000000', 0.08), T.c.primer];
    let y0 = A.y;
    if (d.PENGANTAR) { s.addText(d.PENGANTAR, { x: A.x, y: A.y - 0.05, w: A.w, h: 0.5, fontFace: T.fI, fontSize: 14, color: warnaTeks(T), margin: 0, fit: 'shrink' }); y0 += 0.55; }
    const h = Math.min(3.1, (A.y + A.h - y0 - gap * (brs - 1)) / brs); const kecil = h < 2.4;
    angka.forEach((a, i) => {
      const p = pecah(a); const x = A.x + (i % kol) * (w + gap); const wr = warna[i % 4]; const yK = y0 + Math.floor(i / kol) * (h + gap);
      s.addShape(pptx.ShapeType.roundRect, { x, y: yK, w, h, rectRadius: 0.06, fill: { color: 'FFFFFF' }, line: { color: T.c.garis, width: 1 } });
      s.addShape(pptx.ShapeType.ellipse, { x: x + 0.3, y: yK + 0.3, w: 0.24, h: 0.24, fill: { color: wr } });
      const nilai = p[0]; const fs = nilai.length <= 6 ? 46 : nilai.length <= 9 ? 40 : nilai.length <= 12 ? 32 : 26;
      s.addText(nilai, { x: x + 0.28, y: yK + (kecil ? 0.5 : 0.62), w: w - 0.5, h: kecil ? 0.7 : 0.95, fontFace: T.fI, fontSize: (n === 4 || kecil) ? fs - 8 : fs, bold: true, color: wr, valign: 'middle', margin: 0, fit: 'shrink' });
      s.addText(p[1] || '', { x: x + 0.3, y: yK + (kecil ? 1.2 : 1.62), w: w - 0.55, h: h - (kecil ? 1.65 : 2.2), fontFace: T.fI, fontSize: ukuranTeks((p[1] || '').length, 15, 12), color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink' });
      if (p[2]) s.addText(p[2], { x: x + 0.3, y: yK + h - 0.45, w: w - 0.55, h: 0.34, fontFace: T.fI, fontSize: 11, italic: true, color: T.c.redup, valign: 'middle', margin: 0 });
    });
  };

  R.hook = (pptx, s, T, d, A) => {
    if (d.ANGKA && d.ANGKA.length) return R.statistik(pptx, s, T, d, A);
    if (d.KUTIPAN) {
      s.addText('“', { x: A.x, y: A.y - 0.2, w: 1, h: 1, fontFace: T.fJ, fontSize: 80, color: T.c.aksen, margin: 0 });
      s.addText([{ text: d.KUTIPAN, options: { breakLine: !!d.OLEH } }].concat(d.OLEH ? [{ text: d.OLEH, options: { fontSize: 14, italic: false, bold: true, color: warnaRedup(T) } }] : []), { x: A.x + 0.9, y: A.y, w: A.w - 1.2, h: A.h, fontFace: T.fJ, fontSize: 24, italic: true, color: warnaJudul(T), valign: 'middle', margin: 0, fit: 'shrink' });
      return;
    }
    if (d.POIN) return R.poin(pptx, s, T, d, A);
    if (d.PENGANTAR) s.addText(d.PENGANTAR, { x: A.x, y: A.y, w: A.w, h: A.h, fontFace: T.fJ, fontSize: 22, color: warnaJudul(T), valign: 'middle', margin: 0, fit: 'shrink' });
  };

  R.tabel = (pptx, s, T, d, A) => {
    const kepalaT = pecah(d.TABEL); const kol = kepalaT.length; const baris = (d.BARIS || []).map(pecah);
    const panjang = baris.reduce((m, r) => m + r.join('').length, 0);
    const fs = baris.length > 6 || panjang > 700 ? 10.5 : baris.length > 4 || panjang > 450 ? 11.5 : 13;
    const lebarPertama = kol > 2 ? 0.22 : 0.35; const colW = [A.w * lebarPertama].concat(Array(kol - 1).fill(A.w * (1 - lebarPertama) / (kol - 1)));
    const rows = [kepalaT.map((t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: T.c.primer } } }))]
      .concat(baris.map((r, i) => r.map((t, j) => ({ text: t, options: { bold: j === 0, color: j === 0 ? T.c.primer : T.c.teks, fill: { color: i % 2 ? 'FFFFFF' : T.c.kartu } } }))));
    const rowH = Math.min(0.85, Math.max(0.4, (A.h - 0.05) / rows.length));
    s.addTable(rows, { x: A.x, y: A.y, w: A.w, colW, rowH, fontFace: T.fI, fontSize: fs + (rowH > 0.7 ? 1 : 0), valign: 'middle', border: { type: 'solid', pt: 0.75, color: T.c.garis }, margin: 0.06, autoPage: false });
  };

  R.grafik = (pptx, s, T, d, A) => {
    const g = pecah(d.GRAFIK); const jenis = (g[0] || 'batang').toLowerCase(); const judulG = g.slice(1).join(' | ');
    const kat = pecah(d.KATEGORI); const seri = (d.SERI || []).map((x) => { const p = pecah(x); return { name: p[0], labels: kat, values: p.slice(1).map(F.keAngka) }; });
    const adaKartu = d.ANGKA && d.ANGKA.length; const wG = adaKartu ? A.w * 0.64 : A.w;
    if (judulG) s.addText(judulG, { x: A.x, y: A.y - 0.08, w: wG, h: 0.36, fontFace: T.fI, fontSize: 12, bold: true, color: warnaRedup(T), margin: 0 });
    const desimal = seri.some((x) => x.values.some((v) => Math.round(v) !== v));
    const C = pptx.ChartType;
    const tipe = { batang: C.bar, 'batang-h': C.bar, garis: C.line, area: C.area, pai: C.pie, donat: C.doughnut }[jenis] || C.bar;
    const pai = jenis === 'pai' || jenis === 'donat';
    const warnaTeksG = T.gelap ? 'FFFFFF' : T.c.teks;
    const opt = {
      x: A.x, y: A.y + 0.32, w: wG, h: A.h - 0.32, chartColors: pai ? T.seri.concat(T.seri) : T.seri,
      barDir: jenis === 'batang-h' ? 'bar' : 'col', barGapWidthPct: 60,
      showValue: true, dataLabelFontSize: 10, dataLabelColor: pai ? 'FFFFFF' : warnaTeksG, dataLabelFormatCode: desimal ? '#,##0.0' : '#,##0', dataLabelPosition: pai ? 'ctr' : (jenis === 'garis' ? 't' : 'outEnd'),
      catAxisLabelFontSize: 11, catAxisLabelColor: warnaTeksG, catAxisLabelFontFace: T.fI, valAxisHidden: !pai, valGridLine: { style: 'none' }, catAxisLineShow: true, catAxisLineColor: T.c.garis,
      showLegend: pai || seri.length > 1, legendPos: pai ? 'r' : 't', legendFontSize: 11, legendFontFace: T.fI, legendColor: warnaTeksG,
      lineSize: 2.5, lineDataSymbolSize: 7, holeSize: 55, showPercent: pai, showLabel: false
    };
    if (pai) { opt.showValue = false; opt.dataLabelFormatCode = '0.0%'; opt.dataLabelFontSize = 12; }
    s.addChart(tipe, seri, opt);
    if (adaKartu) {
      const x = A.x + wG + 0.3; const w = A.w - wG - 0.3; const n = d.ANGKA.length; const gap = 0.16; const h = (A.h - gap * (n - 1)) / n;
      d.ANGKA.forEach((a, i) => {
        const p = pecah(a); const y = A.y + i * (h + gap);
        s.addShape(pptx.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.06, fill: { color: T.gelap ? 'FFFFFF' : T.c.kartu } });
        s.addText(p[0], { x: x + 0.2, y: y + 0.1, w: w - 0.4, h: Math.min(0.6, h * 0.45), fontFace: T.fJ, fontSize: 24, bold: true, color: T.c.sekunder, valign: 'middle', margin: 0, fit: 'shrink' });
        s.addText([p[1], p[2]].filter(Boolean).join(' (') + (p[2] ? ')' : ''), { x: x + 0.2, y: y + 0.1 + Math.min(0.6, h * 0.45), w: w - 0.4, h: h - 0.2 - Math.min(0.6, h * 0.45), fontFace: T.fI, fontSize: 11, color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink' });
      });
    }
  };

  R.alur = (pptx, s, T, d, A) => {
    const langkah = d.LANGKAH || []; const n = langkah.length; const tumpang = 0.12;
    if (A.w / n < 1.9) { // area sempit: alur tegak
      const gap = 0.12; const h = Math.min(0.85, (A.h - gap * (n - 1)) / n);
      langkah.forEach((l, i) => {
        const p = pecah(l); const y = A.y + i * (h + gap);
        s.addText(String(i + 1), { shape: pptx.ShapeType.homePlate, x: A.x, y, w: 0.9, h, fill: { color: i % 2 ? T.c.primer : T.c.sekunder }, color: 'FFFFFF', bold: true, fontFace: T.fI, fontSize: 16, align: 'center', valign: 'middle', margin: 0 });
        s.addText([{ text: p[0], options: { bold: true, color: T.c.primer, breakLine: !!p[1] } }].concat(p[1] ? [{ text: p[1], options: { color: T.c.teks } }] : []), { x: A.x + 1.05, y, w: A.w - 1.05, h, fontFace: T.fI, fontSize: 13, valign: 'middle', margin: 0, fit: 'shrink' });
      });
      return;
    }
    const w = (A.w + tumpang * (n - 1)) / n; const h = 1.3; const warna = [T.c.sekunder, T.c.primer];
    const adaKet = langkah.some((l) => pecah(l)[1]);
    const y = adaKet ? A.y + Math.min(0.5, A.h * 0.12) : A.y + (A.h - h) / 2;
    langkah.forEach((l, i) => {
      const p = pecah(l); const x = A.x + i * (w - tumpang);
      s.addText(p[0], { shape: i === 0 ? pptx.ShapeType.homePlate : pptx.ShapeType.chevron, x, y, w, h, fill: { color: warna[i % 2] }, color: 'FFFFFF', bold: true, fontFace: T.fI, fontSize: n > 5 ? 13 : 15, align: 'center', valign: 'middle', margin: 0, fit: 'shrink' });
      if (p[1]) s.addText(p[1], { x: x + 0.08, y: y + h + 0.25, w: w - 0.35, h: A.y + A.h - (y + h + 0.25), fontFace: T.fI, fontSize: ukuranTeks(p[1].length, n > 5 ? 13 : 15, 12), color: warnaTeks(T), valign: 'top', margin: 0, fit: 'shrink' });
    });
  };

  R.banding = (pptx, s, T, d, A) => {
    const gap = 0.6; const w = (A.w - gap) / 2;
    [['KIRI', 'KIRI_POIN', T.c.primer], ['KANAN', 'KANAN_POIN', T.c.sekunder]].forEach(([k, kp, wr], i) => {
      const x = A.x + i * (w + gap);
      s.addText(d[k] || '', { shape: pptx.ShapeType.roundRect, rectRadius: 0.06, x, y: A.y, w, h: 0.6, fill: { color: wr }, color: 'FFFFFF', bold: true, fontFace: T.fI, fontSize: 16, align: 'center', valign: 'middle', margin: 0, fit: 'shrink' });
      s.addShape(pptx.ShapeType.roundRect, { x, y: A.y + 0.7, w, h: A.h - 0.7, rectRadius: 0.06, fill: { color: T.gelap ? 'FFFFFF' : T.c.kartu } });
      const butir = (d[kp] || []).map((b, j, arr) => ({ text: b, options: { bullet: { indent: 16 }, breakLine: j < arr.length - 1, paraSpaceAfter: 8 } }));
      s.addText(butir, { x: x + 0.25, y: A.y + 0.85, w: w - 0.45, h: A.h - 1.0, fontFace: T.fI, fontSize: ukuranTeks((d[kp] || []).join(' ').length / 3, 15, 12.5), color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink' });
    });
    s.addText('vs', { shape: pptx.ShapeType.ellipse, x: A.x + w + gap / 2 - 0.28, y: A.y + 0.03, w: 0.56, h: 0.56, fill: { color: T.c.aksen }, color: T.c.primer, bold: true, fontFace: T.fJ, fontSize: 14, align: 'center', valign: 'middle', margin: 0 });
  };

  R['studi-kasus'] = (pptx, s, T, d, A) => {
    const wK = A.w * 0.56; const xP = A.x + wK + 0.3; const wP = A.w - wK - 0.3;
    s.addShape(pptx.ShapeType.roundRect, { x: A.x, y: A.y, w: wK, h: A.h, rectRadius: 0.06, fill: { color: T.gelap ? 'FFFFFF' : T.c.kartu } });
    s.addShape(pptx.ShapeType.rect, { x: A.x, y: A.y, w: 0.09, h: A.h, fill: { color: T.c.aksen } });
    s.addText('STUDI KASUS', { x: A.x + 0.35, y: A.y + 0.2, w: wK - 0.6, h: 0.32, fontFace: T.fI, fontSize: 11, bold: true, charSpacing: 2, color: T.c.sekunder, margin: 0 });
    s.addText(d.PENGANTAR || '', { x: A.x + 0.35, y: A.y + 0.62, w: wK - 0.6, h: A.h - 0.8, fontFace: T.fI, fontSize: ukuranTeks((d.PENGANTAR || '').length / 3, 17, 14), color: T.c.teks, valign: 'top', margin: 0, fit: 'shrink', paraSpaceAfter: 6 });
    s.addShape(pptx.ShapeType.roundRect, { x: xP, y: A.y, w: wP, h: A.h, rectRadius: 0.06, fill: { color: T.c.primer } });
    s.addText('Pertanyaan analisis', { x: xP + 0.3, y: A.y + 0.2, w: wP - 0.5, h: 0.36, fontFace: T.fI, fontSize: 13, bold: true, color: T.c.aksen, margin: 0 });
    const q = (d.POIN || []).map((b, j, arr) => ({ text: b, options: { bullet: { type: 'number' }, breakLine: j < arr.length - 1, paraSpaceAfter: 10 } }));
    s.addText(q, { x: xP + 0.3, y: A.y + 0.7, w: wP - 0.55, h: A.h - 0.9, fontFace: T.fI, fontSize: 15, color: 'FFFFFF', valign: 'top', margin: 0, fit: 'shrink' });
  };

  R.icebreaking = (pptx, s, T, d, A) => {
    const dB = 2.1;
    s.addShape(pptx.ShapeType.ellipse, { x: A.x, y: A.y + 0.15, w: dB, h: dB, fill: { color: T.c.aksen } });
    s.addText([{ text: 'ICEBREAKING', options: { fontSize: 11, bold: true, charSpacing: 2, breakLine: true } }, { text: d.DURASI || '', options: { fontSize: 22, bold: true } }], { x: A.x, y: A.y + 0.15, w: dB, h: dB, fontFace: T.fI, color: T.c.primer, align: 'center', valign: 'middle', margin: 0 });
    const x = A.x + dB + 0.5; const w = A.w - dB - 0.5; let y = A.y;
    if (d.PENGANTAR) { s.addText(d.PENGANTAR, { x, y, w, h: 0.62, fontFace: T.fI, fontSize: 15, italic: true, color: warnaTeks(T), margin: 0, fit: 'shrink' }); y += 0.72; }
    const ak = d.AKTIVITAS || []; const gap = 0.12; const h = Math.min(0.85, (A.y + A.h - y - gap * (ak.length - 1)) / ak.length);
    ak.forEach((a, i) => {
      const yy = y + i * (h + gap);
      s.addShape(pptx.ShapeType.roundRect, { x, y: yy, w, h, rectRadius: 0.07, fill: { color: T.gelap ? 'FFFFFF' : T.c.kartu } });
      lencana(pptx, s, T, x + 0.15, yy + (h - 0.4) / 2, 0.4, i + 1, T.c.sekunder, 'FFFFFF');
      s.addText(a, { x: x + 0.72, y: yy, w: w - 0.9, h, fontFace: T.fI, fontSize: ukuranTeks(a.length, 15, 12.5), color: T.c.teks, valign: 'middle', margin: 0, fit: 'shrink' });
    });
  };

  R.refleksi = (pptx, s, T, d, A) => {
    const q = d.POIN || []; const gap = 0.2; const h = Math.min(1.0, (A.h - gap * (q.length - 1)) / q.length);
    q.forEach((b, i) => {
      const y = A.y + i * (h + gap);
      s.addText('0' + (i + 1), { x: A.x, y, w: 0.9, h, fontFace: T.fJ, fontSize: 30, bold: true, color: T.c.aksen, valign: 'middle', margin: 0 });
      s.addShape(pptx.ShapeType.line, { x: A.x + 0.95, y: y + 0.12, w: 0, h: h - 0.24, line: { color: T.c.aksen, width: 1.5 } });
      s.addText(b, { x: A.x + 1.15, y, w: A.w - 1.2, h, fontFace: T.fI, fontSize: ukuranTeks(b.length, 18, 14), color: 'FFFFFF', valign: 'middle', margin: 0, fit: 'shrink' });
    });
  };

  R.kutipan = (pptx, s, T, d, A) => {
    s.addText('“', { x: A.x, y: A.y - 0.6, w: 1.2, h: 1.4, fontFace: T.fJ, fontSize: 110, color: T.c.aksen, margin: 0 });
    s.addText(d.KUTIPAN || '', { x: A.x + 0.4, y: A.y + 0.4, w: A.w - 0.8, h: A.h - 1.4, fontFace: T.fJ, fontSize: (d.KUTIPAN || '').length > 160 ? 24 : 30, italic: true, color: 'FFFFFF', valign: 'middle', margin: 0, fit: 'shrink' });
    if (d.OLEH) s.addText(d.OLEH, { x: A.x + 0.4, y: A.y + A.h - 0.9, w: A.w - 0.8, h: 0.5, fontFace: T.fI, fontSize: 15, bold: true, color: T.c.aksen, margin: 0 });
  };

  R.referensi = (pptx, s, T, d, A) => {
    const ref = d.POIN || []; const dua = ref.length > 6; const w = dua ? (A.w - 0.4) / 2 : A.w;
    [ref.slice(0, dua ? Math.ceil(ref.length / 2) : ref.length), dua ? ref.slice(Math.ceil(ref.length / 2)) : []].forEach((daftar, k) => {
      if (!daftar.length) return;
      s.addText(daftar.map((r, j) => ({ text: r, options: { breakLine: j < daftar.length - 1, paraSpaceAfter: 8, indentLevel: 0 } })), { x: A.x + k * (w + 0.4), y: A.y, w, h: A.h, fontFace: T.fI, fontSize: ref.length > 8 ? 10.5 : 12, color: warnaTeks(T), valign: 'top', margin: 0, fit: 'shrink' });
    });
  };

  R.gambar = (pptx, s, T, d, A, opsi) => {
    const g = opsi && opsi.gambar; const hKet = d.PENGANTAR ? 0.55 : 0;
    if (g && g.data) {
      tempatGambar(s, g, A.x, A.y, A.w, A.h - hKet, 'contain');
    } else {
      s.addText('Tempatkan gambar di sini (unggah lewat dashboard atau sisipkan di PowerPoint)', { shape: pptx.ShapeType.roundRect, rectRadius: 0.05, x: A.x, y: A.y, w: A.w, h: A.h - hKet, line: { color: T.c.garis, width: 1.25, dashType: 'dash' }, fill: { color: 'FAFBFC' }, color: T.c.redup, fontFace: T.fI, fontSize: 13, align: 'center', valign: 'middle' });
    }
    if (d.PENGANTAR) s.addText(d.PENGANTAR, { x: A.x, y: A.y + A.h - 0.45, w: A.w, h: 0.45, fontFace: T.fI, fontSize: 12, italic: true, color: warnaRedup(T), margin: 0, fit: 'shrink' });
  };

  // Gambar dengan mode cover (isi bidang, sisi dipotong) atau contain (utuh)
  function tempatGambar(s, g, x, y, w, h, mode) {
    const rasio = g.h && g.w ? g.h / g.w : 0.5625;
    if (mode === 'contain') {
      let ww = w; let hh = w * rasio; if (hh > h) { hh = h; ww = h / rasio; }
      s.addImage({ data: dataGambar(g.data), x: x + (w - ww) / 2, y: y + (h - hh) / 2, w: ww, h: hh });
      return;
    }
    if (g.terpotong) { s.addImage({ data: dataGambar(g.terpotong), x, y, w, h }); return; }
    s.addImage({ data: dataGambar(g.data), x, y, w, h: w * rasio, sizing: { type: 'cover', w, h } });
  }

  // ---------- Pembuat utama ----------
  async function buat(p, opsi) {
    opsi = opsi || {};
    const Pptx = root.PptxGenJS; const pptx = new Pptx();
    const T = buatTema(p); const i = p.info || {}; const t = p.tampilan || {};
    pptx.layout = 'LAYOUT_WIDE'; pptx.author = i.penyaji || 'mrk29'; pptx.company = i.institusi || ''; pptx.title = i.judul || i.topik || 'Presentasi';
    pptx.theme = { headFontFace: T.fJ, bodyFontFace: T.fI };

    const logo = (t.logo || []).filter((l) => l && l.data);
    const footerTeks = [i.acara, t.footerJudul !== false ? (i.judulSingkat || i.judul) : ''].filter(Boolean).join('  |  ');
    const objekMaster = (gelap) => {
      const o = [];
      if (t.footer !== false && footerTeks) o.push({ text: { text: footerTeks, options: { x: MX, y: Y_FOOTER, w: 9.2, h: 0.3, fontFace: T.fI, fontSize: 9.5, color: gelap ? 'D6DCE4' : T.c.redup, valign: 'middle', margin: 0 } } });
      let xKanan = W - MX - 0.65;
      logo.filter((l) => l.footer).reverse().forEach((l) => { const hL = 0.3; const wL = hL * ((l.w || 1) / (l.h || 1)); xKanan -= wL; o.push({ image: { data: dataGambar(l.data), x: xKanan, y: Y_FOOTER, w: wL, h: hL } }); xKanan -= 0.12; });
      let xPojok = W - MX;
      logo.filter((l) => l.pojok).reverse().forEach((l) => { const hL = 0.42; const wL = hL * ((l.w || 1) / (l.h || 1)); xPojok -= wL; o.push({ image: { data: dataGambar(l.data), x: xPojok, y: 0.36, w: wL, h: hL } }); xPojok -= 0.1; });
      return o;
    };
    const nomor = t.nomorHalaman !== false ? { x: W - MX - 0.55, y: Y_FOOTER, w: 0.55, h: 0.3, fontFace: T.fI, fontSize: 10, color: T.c.redup, align: 'right' } : undefined;
    pptx.defineSlideMaster({ title: 'MRK_ISI', background: { color: 'FFFFFF' }, objects: objekMaster(false), slideNumber: nomor });
    pptx.defineSlideMaster({ title: 'MRK_GELAP', background: { color: T.c.primer }, objects: objekMaster(true), slideNumber: nomor ? { ...nomor, color: 'D6DCE4' } : undefined });
    pptx.defineSlideMaster({ title: 'MRK_SAMPUL', background: { color: T.c.primer }, objects: [] });

    const slides = p.outline.slides; const konten = (p.konten && p.konten.slides) || {}; const gambar = p.gambar || {}; const narasi = p.narasi || {};
    const noDaftar = slides.findIndex((s) => s.tata === 'daftar-lampiran') + 1;
    const lampiran = slides.map((s, idx) => ({ s, idx })).filter((x) => /^lampiran/i.test(x.s.bagian) && x.s.tata !== 'daftar-lampiran');
    const sisipNarasi = opsi.denganNarasi !== false;

    for (let idx = 0; idx < slides.length; idx++) {
      const o = slides[idx]; const k = konten[o.no]; const d = (k && k.data) || { TATA: o.tata, BAGIAN: o.bagian, JUDUL: o.judul, POIN: o.poin.length ? o.poin : undefined };
      if (!d.BAGIAN) d.BAGIAN = o.bagian; if (!d.JUDUL && o.tata !== 'kutipan') d.JUDUL = o.judul;
      const tata = d.TATA || o.tata; const g = gambar[o.no];
      let s;
      if (tata === 'sampul') s = await slideSampul(pptx, T, p, d, gambar.sampul || g, opsi);
      else s = await slideIsi(pptx, T, p, d, tata, g, opsi, { noDaftar, lampiran, idx });
      const n = narasi[o.no];
      if (sisipNarasi && n && n.naskah) s.addNotes(n.naskah + (n.transisi ? '\n\nTransisi: ' + n.transisi : ''));
    }
    return pptx;
  }

  async function slideSampul(pptx, T, p, d, g, opsi) {
    const i = p.info || {}; const t = p.tampilan || {}; const gaya = t.sampulGaya || 'panel';
    const s = pptx.addSlide({ masterName: 'MRK_SAMPUL' });
    const terang = gaya === 'terang';
    const TT = { ...T, gelap: !terang };
    const wPanel = gaya === 'penuh' ? W : W * 0.62;
    if (g && g.data) {
      const bg = g.terpotong || (opsi.potong ? await opsi.potong(g.data, 16 / 9) : null);
      if (bg) s.background = { data: dataGambar(bg) };
      else s.background = { data: dataGambar(g.data) };
      if (gaya === 'penuh') s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: T.c.primer, transparency: 30 } });
      else s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: wPanel, h: H, fill: { color: terang ? 'FFFFFF' : T.c.primer, transparency: terang ? 4 : 14 } });
    } else {
      s.background = { color: terang ? 'FFFFFF' : T.c.primer };
      if (gaya !== 'penuh') { s.addShape(pptx.ShapeType.rect, { x: wPanel, y: 0, w: W - wPanel, h: H, fill: { color: terang ? T.c.kartu : campur(T.c.primer, '000000', 0.18) } }); motif(pptx, s, TT, { x: wPanel + 0.4, y: 0.6, w: W - wPanel - 0.8, h: H - 1.2 }, true); }
      else motif(pptx, s, TT, { x: W * 0.6, y: 0.5, w: W * 0.37, h: H - 1 }, true);
    }
    const xT = 0.85; const wT = (gaya === 'penuh' ? (g && g.data ? W * 0.72 : W * 0.56) : wPanel) - xT - 0.45;
    let y = 0.6;
    const logo = ((t.logo || []).filter((l) => l && l.data && l.sampul));
    if (logo.length) { let x = xT; logo.forEach((l) => { const hL = 0.78; const wL = hL * ((l.w || 1) / (l.h || 1)); s.addImage({ data: dataGambar(l.data), x, y, w: wL, h: hL }); x += wL + 0.2; }); y += 1.05; } else y += 0.4;
    const label = (i.labelSampul || '').toUpperCase();
    if (label) { const fsL = label.length > 45 ? 10 : 12; const w = Math.min(wT, 0.6 + label.length * (fsL === 12 ? 0.135 : 0.112)); s.addText(label, { shape: pptx.ShapeType.roundRect, rectRadius: 0.2, x: xT, y, w, h: 0.42, fill: { color: T.c.aksen }, color: T.c.primer, fontFace: T.fI, fontSize: fsL, fit: 'shrink', bold: true, charSpacing: 3, align: 'center', valign: 'middle', margin: 0 }); y += 0.7; }
    const judul = i.judul || d.JUDUL || i.topik || '';
    const fs = judul.length <= 50 ? 40 : judul.length <= 90 ? 34 : judul.length <= 140 ? 28 : 24;
    const hJ = 2.6;
    s.addText(judul, { x: xT, y, w: wT, h: hJ, fontFace: T.fJ, fontSize: fs, bold: true, color: terang ? T.c.primer : 'FFFFFF', valign: 'middle', margin: 0, lineSpacingMultiple: 0.95, fit: 'shrink' });
    y += hJ + 0.1;
    const sub = i.subjudul || d.SUBJUDUL;
    if (sub) { s.addText(sub, { x: xT, y, w: wT, h: 0.6, fontFace: T.fI, fontSize: 16, italic: true, color: terang ? T.c.redup : 'E3E8EF', valign: 'top', margin: 0, fit: 'shrink' }); }
    const yB = H - 1.65;
    const runs = [];
    if (i.penyaji) runs.push({ text: i.penyaji, options: { bold: true, fontSize: 17, color: terang ? T.c.primer : 'FFFFFF', breakLine: true } });
    if (i.institusi) runs.push({ text: i.institusi, options: { fontSize: 12.5, color: terang ? T.c.redup : 'D6DCE4', breakLine: true } });
    if (runs.length) s.addText(runs, { x: xT, y: yB, w: wT, h: 0.8, fontFace: T.fI, valign: 'top', margin: 0, fit: 'shrink' });
    if (i.tanggal) s.addText(i.tanggal, { x: xT, y: H - 0.75, w: wT, h: 0.4, fontFace: T.fI, fontSize: 14, bold: true, charSpacing: 3, color: T.c.aksen, margin: 0 });
    return s;
  }

  async function slideIsi(pptx, T0, p, d, tata, g, opsi, ctx) {
    const gelapSelalu = ['pembatas', 'kutipan', 'refleksi', 'penutup'].includes(tata);
    const posisi = g && g.data ? (g.posisi || 'kanan') : null;
    const latar = posisi === 'latar' && tata !== 'gambar';
    const gelap = gelapSelalu || latar;
    const T = { ...T0, gelap };
    const s = pptx.addSlide({ masterName: gelap ? 'MRK_GELAP' : 'MRK_ISI' });
    // Area isi
    let A = { x: MX, y: Y_ISI, w: W - MX * 2, h: Y_INSIGHT_ATAS - 0.18 - Y_ISI };
    if (latar) {
      const bg = g.terpotong || (opsi.potong ? await opsi.potong(g.data, 16 / 9) : null);
      s.background = { data: dataGambar(bg || g.data) };
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { color: T.c.primer, transparency: 22 } });
    } else if (posisi === 'kanan' || posisi === 'kiri') {
      if (tata !== 'gambar') {
        const xG = posisi === 'kanan' ? W - BATAS_GAMBAR_SISI : 0;
        const gg = { ...g, terpotong: g.terpotong && g.rasioPotong === 'sisi' ? g.terpotong : null };
        if (!gg.terpotong && opsi.potong) gg.terpotong = await opsi.potong(g.data, BATAS_GAMBAR_SISI / 6.8);
        tempatGambar(s, gg, xG, 0, BATAS_GAMBAR_SISI, 6.8, 'cover');
        A = posisi === 'kanan' ? { ...A, w: W - BATAS_GAMBAR_SISI - MX - 0.45 } : { ...A, x: BATAS_GAMBAR_SISI + 0.5, w: W - BATAS_GAMBAR_SISI - 0.5 - MX };
      }
    }
    if (gelapSelalu && !latar) {
      s.background = { color: T.c.primer };
      if (tata === 'pembatas') motif(pptx, s, T, { x: W * 0.64, y: 0.4, w: W * 0.33, h: H - 1.4 }, true);
      else motif(pptx, s, T, { x: W - 3.6, y: 0.25, w: 3.3, h: 1.6 }, false);
    } else if (T.motifIsi && !latar && posisi !== 'kanan') motif(pptx, s, T, { x: W - 2.9, y: 0.12, w: 2.6, h: 0.85 }, false);

    // Tautan lampiran
    if (/^lampiran/i.test(d.BAGIAN || '') && ctx.noDaftar && tata !== 'daftar-lampiran') {
      s.addText([{ text: '← Kembali ke daftar lampiran', options: { hyperlink: { slide: ctx.noDaftar, tooltip: 'Daftar lampiran' } } }], { x: A.x + A.w - 3.2, y: 0.42, w: 3.2, h: 0.34, fontFace: T.fI, fontSize: 10.5, bold: true, color: T.c.sekunder, align: 'right', valign: 'middle', margin: 0 });
    }

    if (tata === 'pembatas') {
      const label = (d.BAGIAN || '').toUpperCase();
      if (label) { const w = Math.min(7, 0.6 + label.length * 0.135); s.addText(label, { shape: pptx.ShapeType.roundRect, rectRadius: 0.2, x: MX + 0.25, y: 2.3, w, h: 0.42, fill: { color: T.c.aksen }, color: T.c.primer, fontFace: T.fI, fontSize: 12, bold: true, charSpacing: 3, align: 'center', valign: 'middle', margin: 0 }); }
      s.addText(d.JUDUL || '', { x: MX + 0.25, y: 2.9, w: W * 0.56, h: 1.7, fontFace: T.fJ, fontSize: 40, bold: true, color: 'FFFFFF', valign: 'top', margin: 0, fit: 'shrink' });
      if (d.PENGANTAR) s.addText(d.PENGANTAR, { x: MX + 0.25, y: 4.7, w: W * 0.55, h: 1.0, fontFace: T.fI, fontSize: 17, italic: true, color: 'D6DCE4', valign: 'top', margin: 0, fit: 'shrink' });
      return s;
    }
    if (tata === 'kutipan') { R.kutipan(pptx, s, T, d, { x: MX + 0.6, y: 1.2, w: W - MX * 2 - 1.2, h: 5.2 }); return s; }
    if (tata === 'daftar-lampiran') {
      kepala(pptx, s, T, { ...d, JUDUL: d.JUDUL || 'Daftar lampiran' }, A);
      const daftar = ctx.lampiran; const kol = daftar.length > 7 ? 2 : 1; const per = Math.ceil(daftar.length / kol); const w = (A.w - 0.4 * (kol - 1)) / kol;
      for (let c = 0; c < kol; c++) {
        const bagian = daftar.slice(c * per, (c + 1) * per); if (!bagian.length) continue;
        const runs = []; bagian.forEach((x, j) => {
          runs.push({ text: `L${c * per + j + 1}  `, options: { bold: true, color: campur(T.c.aksen, '000000', 0.25) } });
          runs.push({ text: x.s.judul, options: { hyperlink: { slide: x.idx + 1, tooltip: 'Buka lampiran' }, color: T.c.sekunder, breakLine: j < bagian.length - 1 } });
        });
        s.addText(runs, { x: A.x + c * (w + 0.4), y: A.y, w, h: Y_SUMBER - A.y, fontFace: T.fI, fontSize: 15, valign: 'top', margin: 0, paraSpaceAfter: 10, fit: 'shrink' });
      }
      return s;
    }
    if (tata === 'penutup') {
      kepala(pptx, s, T, d, A);
      const i = p.info || {}; const yA = Y_ISI + 0.2;
      if (d.KUTIPAN) s.addText(d.KUTIPAN, { x: A.x, y: yA, w: A.w * 0.75, h: 2.4, fontFace: T.fJ, fontSize: 26, italic: true, color: 'FFFFFF', valign: 'top', margin: 0, fit: 'shrink' });
      else if (d.POIN) R.refleksi(pptx, s, T, { POIN: d.POIN }, { x: A.x, y: yA, w: A.w * 0.8, h: 2.9 });
      s.addText([{ text: d.SUBJUDUL || 'Terima kasih', options: { fontFace: T.fJ, fontSize: 24, bold: true, color: T.c.aksen, breakLine: true } }, { text: [i.penyaji, i.kontak].filter(Boolean).join('  |  '), options: { fontSize: 13, color: 'D6DCE4' } }], { x: A.x, y: 5.45, w: A.w, h: 1.0, fontFace: T.fI, valign: 'top', margin: 0 });
      return s;
    }

    kepala(pptx, s, T, d, A);
    const adaInsight = !!d.INSIGHT;
    const AI = { ...A, h: adaInsight ? A.h : (Y_SUMBER - 0.2 - A.y) };
    if (tata === 'refleksi' || tata === 'agenda' || tata === 'poin') {
      if (tata === 'refleksi') { if (d.PENGANTAR) s.addText(d.PENGANTAR, { x: AI.x, y: AI.y - 0.1, w: AI.w, h: 0.5, fontFace: T.fI, fontSize: 15, italic: true, color: 'D6DCE4', margin: 0 }); R.refleksi(pptx, s, T, d, d.PENGANTAR ? { ...AI, y: AI.y + 0.5, h: AI.h - 0.5 } : AI); }
      else R.poin(pptx, s, T, d, AI);
    } else if (R[tata]) R[tata](pptx, s, T, d, AI, { gambar: g });
    if (adaInsight) bilahInsight(pptx, s, T, d.INSIGHT, A, Y_INSIGHT_ATAS);
    barisSumber(s, T, d.SUMBER, A);
    return s;
  }

  // ---------- Naskah narasi (.docx sederhana) ----------
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function paragrafXml(teks, gaya) {
    const run = (t, rpr) => `<w:r>${rpr ? '<w:rPr>' + rpr + '</w:rPr>' : ''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
    const rpr = gaya === 'j1' ? '<w:rFonts w:ascii="Cambria" w:hAnsi="Cambria"/><w:b/><w:sz w:val="32"/>' : gaya === 'j2' ? '<w:rFonts w:ascii="Cambria" w:hAnsi="Cambria"/><w:b/><w:sz w:val="26"/>' : gaya === 'kecil' ? '<w:i/><w:color w:val="666666"/><w:sz w:val="20"/>' : '<w:sz w:val="23"/>';
    return `<w:p><w:pPr><w:spacing w:after="${gaya === 'j2' ? 80 : 160}" w:line="300" w:lineRule="auto"/>${gaya === 'j2' ? '<w:keepNext/>' : ''}</w:pPr>${run(teks, rpr)}</w:p>`;
  }
  async function naskahDocx(p) {
    const i = p.info || {}; const ps = [paragrafXml(`Script narasi: ${i.judul || i.topik || ''}`, 'j1')];
    if (i.penyaji) ps.push(paragrafXml(`${i.penyaji}${i.acara ? ', ' + i.acara : ''}`, 'kecil'));
    p.outline.slides.forEach((o) => {
      const n = (p.narasi || {})[o.no]; const k = p.konten && p.konten.slides && p.konten.slides[o.no];
      const judul = (k && k.data && k.data.JUDUL) || o.judul;
      ps.push(paragrafXml(`Slide ${o.no}. ${judul}`, 'j2'));
      if (n && n.naskah) { n.naskah.split(/\n+/).forEach((x) => x.trim() && ps.push(paragrafXml(x.trim()))); if (n.transisi) ps.push(paragrafXml('Transisi: ' + n.transisi, 'kecil')); if (n.durasi) ps.push(paragrafXml('Durasi: ' + n.durasi, 'kecil')); }
      else ps.push(paragrafXml('(Narasi belum ada)', 'kecil'));
    });
    const zip = new root.JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${ps.join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`);
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  root.MRKPpt = { buat, buatTema, naskahDocx, campur };
})(typeof window !== 'undefined' ? window : globalThis);
