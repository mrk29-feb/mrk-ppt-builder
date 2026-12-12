# MRK PPT Builder

Dashboard pribadi untuk menyusun presentasi bersama AI (Gemini, Claude, dll.) lalu mengunduhnya sebagai .pptx yang bisa diedit. Situs statis (GitHub Pages), tanpa server dan tanpa API: dashboard hanya membuat prompt, memeriksa jawaban AI, dan membangun PPT di browser.

## Alur
1. **Masukan**: tujuan (mengajar, riset ke pemda, riset ke pemberi hibah, narasumber, bisnis), topik, audiens, bahasa, jumlah slide, teks sampul, dokumen sumber (.docx/.pdf/.pptx/.txt).
2. **Klarifikasi**: gaya, data wajib, penekanan, batasan, dan bedah bahan oleh AI. Dokumen panjang dikirim bertahap.
3. **Outline**: tempel jawaban AI, diperiksa otomatis (format dan struktur wajib), revisi sampai OK.
4. **Isi slide dan PPT**: prompt per 6 slide, jawaban yang salah format ditolak per slide, prompt perbaikan, prompt gambar 16:9 tanpa teks, unggah gambar, unduh .pptx, tandai fixed.
5. **Narasi**: setelah PPT fixed. Unduh naskah .docx atau .pptx dengan catatan pembicara.

Tab **Tampilan dan logo**: palet (bawaan navy, atau warna sendiri), nuansa tema, gaya sampul, logo di sampul, footer, atau pojok.

## Kata sandi
Pertama kali dibuka, dashboard meminta Bapak membuat kata sandi dan menampilkan dua baris `GARAM` dan `HASH`. Tempel keduanya ke `js/kunci.js` lewat GitHub (ikon pensil), lalu commit. Untuk mengganti kata sandi kapan saja: buka `alat/ganti-sandi.html`.

## Data
Semua proyek tersimpan di browser ini (IndexedDB). Unduh cadangan lewat tombol **Cadangan** (bisa dikunci dengan kata sandi dashboard).

© mrk29
