/* Uji otomatis (Node): pembaca format, pemeriksa, prompt, dan pembuatan .pptx.
   Jalankan: npm i pptxgenjs (sekali, di folder lain) lalu
   NODE_PATH=/path/ke/node_modules node tests/uji_ppt.js [folder-keluaran] */
const path = require('path');
const assert = require('assert');
globalThis.PptxGenJS = require('pptxgenjs');
globalThis.JSZip = require('jszip');
['data', 'format', 'prompt', 'ppt'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const F = globalThis.MRKFormat; const P = globalThis.MRKPrompt; const B = globalThis.MRKPpt;
const contoh = require('./contoh.js')();
const p = contoh.proyek;

// Outline
const o = F.bacaOutline(contoh.outlineTeks);
const cek = F.periksaOutline(o, p);
console.log('Outline:', o.slides.length, 'slide; galat:', cek.galat, 'peringatan:', cek.peringatan.length);
assert.strictEqual(cek.galat.length, 0, 'outline contoh harus lolos');
p.outline = { teks: F.outlineKeTeks(o.slides), slides: o.slides, ok: true };

// Outline buruk harus ditolak
const buruk = F.periksaOutline(F.bacaOutline('=== OUTLINE ===\n#1 | poin | A | Judul — salah\n=== SELESAI ==='), p);
assert.ok(buruk.galat.length >= 3, 'outline buruk harus ditolak');

// Konten
const k = F.bacaKonten(contoh.kontenTeks);
assert.strictEqual(k.galatUmum.length, 0);
let totalGalat = 0;
Object.entries(k.blok).forEach(([no, b]) => {
  const r = F.periksaSlide(+no, b.mentah, o.slides.find((s) => s.no === +no));
  if (r.galat.length) { console.log('Slide', no, r.galat); totalGalat += r.galat.length; }
  p.konten.slides[no] = { mentah: b.mentah, data: r.data, galat: r.galat, peringatan: r.peringatan };
});
assert.strictEqual(totalGalat, 0, 'konten contoh harus lolos');

// Konten buruk: angka tanpa sumber, em dash, tata salah
const kb = F.periksaSlide(3, '=== SLIDE 3 ===\nTATA: statistik\nJUDUL: Uji — salah\nANGKA: 10% | naik | 2025\nANGKA: 5 | turun', o.slides[2]);
assert.ok(kb.galat.some((g) => /SUMBER/.test(g)) && kb.galat.some((g) => /em dash/.test(g)), 'konten buruk harus ditolak');
assert.strictEqual(F.keAngka('5.897'), 5897); assert.strictEqual(F.keAngka('496,3'), 496.3); assert.strictEqual(F.keAngka('1.234,5'), 1234.5);

// Narasi
const n = F.bacaNarasi('=== NARASI 1 ===\nNASKAH: ' + 'kata '.repeat(80) + '\nTRANSISI: Lanjut.\nDURASI: 2 menit\n=== SELESAI ===');
assert.ok(n.hasil[1] && !n.hasil[1].galat.length);
p.narasi = { 1: n.hasil[1] };

// Prompt
['promptAnalisis', 'promptOutline'].forEach((f) => assert.ok(P[f](p).length > 500));
assert.ok(P.promptKonten(p, [1, 2, 3, 4, 5]).includes('=== SLIDE'));
assert.ok(P.promptNarasi(p, [1, 2, 3]).includes('=== NARASI'));
assert.ok(/NO text/.test(P.promptGambar(p, 'sampul')));
const semuaPrompt = [P.promptAnalisis(p), P.promptOutline(p), P.promptKonten(p, [6, 7, 8]), P.promptNarasi(p, [6]), P.promptGambar(p, 6)].join('\n');
assert.ok(!/—|–/.test(semuaPrompt), 'prompt tidak boleh memuat em/en dash');

// Bangun .pptx, tiga variasi
(async () => {
  const keluar = process.argv[2] || '/tmp';
  const variasi = [
    { nama: 'uji-navy-digital', tampilan: { palet: 'navy', nuansa: 'digital', sampulGaya: 'panel' } },
    { nama: 'uji-laut-maritim', tampilan: { palet: 'laut', nuansa: 'maritim', sampulGaya: 'terang', motifIsi: true } },
    { nama: 'uji-kustom-kebijakan', tampilan: { palet: 'kustom', warnaPrimer: '#4A1C40', warnaAksen: '#E8A33D', nuansa: 'kebijakan', sampulGaya: 'penuh' } }
  ];
  ['ekonomi', 'lingkungan', 'pendidikan', 'bisnis', 'umum'].forEach((nu) => variasi.push({ nama: 'uji-' + nu, tampilan: { palet: 'hutan', nuansa: nu, sampulGaya: 'panel' } }));
  for (const v of variasi) {
    const pp = { ...p, tampilan: { ...p.tampilan, ...v.tampilan } };
    const pptx = await B.buat(pp, {});
    await pptx.writeFile({ fileName: path.join(keluar, v.nama + '.pptx') });
    console.log('Ditulis', v.nama + '.pptx');
  }
  const blob = await B.naskahDocx(p);
  console.log('Naskah docx', blob.size || blob.length, 'byte');
  console.log('SEMUA UJI LULUS');
})().catch((e) => { console.error(e); process.exit(1); });

// Uji gambar (opsional): node tests/uji_ppt.js keluar gambar.jpg gambar-sisi.jpg
if (process.argv[3]) {
  (async () => {
    const fs = require('fs');
    const muat = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
    const pp = { ...p, tampilan: { ...p.tampilan, palet: 'laut', nuansa: 'maritim', sampulGaya: 'panel' },
      gambar: { sampul: { data: muat(process.argv[3]), w: 1920, h: 1080 }, 6: { data: muat(process.argv[4] || process.argv[3]), w: 1920, h: 1080, posisi: 'kanan' },
        14: { data: muat(process.argv[3]), w: 1920, h: 1080, posisi: 'latar' }, 20: { data: muat(process.argv[3]), w: 1920, h: 1080, posisi: 'kanan' }, 10: { data: muat(process.argv[3]), w: 1920, h: 1080, posisi: 'kiri' } } };
    pp.tampilan.logo = [{ data: muat(process.argv[4] || process.argv[3]), w: 400, h: 400, sampul: true, footer: true, pojok: false }];
    const pptx = await B.buat(pp, {});
    await pptx.writeFile({ fileName: path.join(process.argv[2], 'uji-gambar.pptx') });
    console.log('Ditulis uji-gambar.pptx');
  })();
}
