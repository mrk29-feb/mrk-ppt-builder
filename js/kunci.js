/* ==========================================================================
   MRK PPT BUILDER: GERBANG KATA SANDI (sederhana)
   Menghalangi pengunjung iseng. Kode situs tetap publik; data proyek hanya
   tersimpan di browser Bapak sendiri (IndexedDB), tidak di server.

   PERTAMA KALI: GARAM dan HASH masih kosong, jadi dashboard menampilkan layar
   "Buat kata sandi". Layar itu menghasilkan dua baris; tempelkan ke berkas ini
   (ganti dua baris const GARAM dan const HASH di bawah), lalu commit.
   Mengganti kata sandi kapan saja: buka alat/ganti-sandi.html.
   ========================================================================== */
(function (root) {
  'use strict';
  const GARAM = '2064e5786cea7653fd0ec71bfb70d875';
  const HASH = '2957e58e5e150910d5b57f5ff769d8ec860292b68087cd711bc27155f3db69fc';
  const ULANGAN = 210000;
  let sandiAktif = ''; // hanya di memori selama tab terbuka (untuk mengunci berkas cadangan)
  root.MRK_SANDI = () => sandiAktif;
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const dariHex = (s) => new Uint8Array(s.match(/../g).map((x) => parseInt(x, 16)));
  async function turunan(sandi, garam) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: ULANGAN }, k, 256));
  }
  root.MRK_BUAT_BARIS_SANDI = async (sandi) => {
    const garam = crypto.getRandomValues(new Uint8Array(16));
    return `  const GARAM = '${hex(garam)}';\n  const HASH = '${await turunan(sandi, garam)}';`;
  };
  root.MRK_SANDI_TERPASANG = !!HASH;

  root.MRK_GERBANG = new Promise((selesai) => {
    const pasang = () => {
      const g = document.createElement('div'); g.id = 'gerbang';
      if (!HASH) {
        g.innerHTML = `<form><h1>MRK PPT Builder</h1>
          <p class="kecil">Kata sandi belum dipasang. Buat sekarang agar dashboard terkunci dari pengunjung lain.</p>
          <input type="password" id="s1" placeholder="Kata sandi baru (min. 12 karakter)" autocomplete="new-password">
          <input type="password" id="s2" placeholder="Ulangi kata sandi" autocomplete="new-password">
          <div class="salah" id="gerbang-salah"></div>
          <button class="utama" type="submit">Buat baris kata sandi</button>
          <div id="hasil" hidden>
            <p class="kecil"><b>Langkah pemasangan:</b></p>
            <ol class="kecil"><li>Salin dua baris di bawah.</li><li>Di GitHub, buka berkas <code>js/kunci.js</code>, klik ikon pensil.</li><li>Ganti baris <code>const GARAM = '';</code> dan <code>const HASH = '';</code> dengan dua baris ini, lalu commit.</li><li>Tunggu 1 sampai 2 menit, muat ulang halaman. Gerbang akan meminta kata sandi itu.</li></ol>
            <pre id="baris"></pre>
            <button type="button" id="salin">Salin dua baris</button>
          </div>
          <button type="button" id="lewati">Buka dashboard tanpa kata sandi dulu</button></form>`;
        document.body.appendChild(g);
        g.querySelector('form').addEventListener('submit', async (e) => {
          e.preventDefault(); const a = g.querySelector('#s1').value; const b = g.querySelector('#s2').value; const salah = g.querySelector('#gerbang-salah');
          if (a.length < 12) { salah.textContent = 'Minimal 12 karakter.'; return; }
          if (a !== b) { salah.textContent = 'Kedua isian tidak sama.'; return; }
          salah.textContent = ''; const baris = await root.MRK_BUAT_BARIS_SANDI(a);
          g.querySelector('#baris').textContent = baris; g.querySelector('#hasil').hidden = false; sandiAktif = a;
        });
        g.querySelector('#salin').addEventListener('click', () => navigator.clipboard.writeText(g.querySelector('#baris').textContent).then(() => { g.querySelector('#salin').textContent = 'Tersalin'; }));
        g.querySelector('#lewati').addEventListener('click', () => { g.remove(); selesai(true); });
        return;
      }
      g.innerHTML = '<form autocomplete="on"><h1>MRK PPT Builder</h1><p class="kecil">Masukkan kata sandi untuk membuka dashboard.</p><input type="text" name="username" value="mrk-ppt" autocomplete="username" hidden><input type="password" id="gerbang-sandi" autocomplete="current-password" placeholder="Kata sandi" required><div class="salah" id="gerbang-salah"></div><button class="utama" type="submit">Buka</button></form>';
      document.body.appendChild(g);
      const inp = g.querySelector('#gerbang-sandi'); inp.focus();
      g.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault(); const btn = g.querySelector('button'); btn.disabled = true; btn.textContent = 'Memeriksa...';
        try {
          if (await turunan(inp.value, dariHex(GARAM)) === HASH) { sandiAktif = inp.value; g.remove(); selesai(true); }
          else { g.querySelector('#gerbang-salah').textContent = 'Kata sandi salah.'; inp.select(); }
        } finally { btn.disabled = false; btn.textContent = 'Buka'; }
      });
    };
    if (document.body) pasang(); else document.addEventListener('DOMContentLoaded', pasang);
  });
})(window);
