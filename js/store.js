/* MRK PPT BUILDER: penyimpanan lokal (IndexedDB, cadangan localStorage)
   Koleksi: proyek (presentasi). Setelan: logo, tampilan bawaan, dll.
   Semua data hanya di browser ini. Cadangan JSON bisa dikunci dengan kata sandi dashboard. */
(function (root) {
  'use strict';
  const NAMA_DB = 'mrk_ppt_builder';
  const APLIKASI = 'mrk-ppt-builder';
  const Store = { db: null, mode: 'idb' };

  Store.buka = () => new Promise((resolve) => {
    try {
      const req = indexedDB.open(NAMA_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('proyek')) db.createObjectStore('proyek', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('setelan')) db.createObjectStore('setelan');
      };
      req.onsuccess = () => { Store.db = req.result; Store.mode = 'idb'; resolve(Store); };
      req.onerror = () => { Store.mode = 'ls'; resolve(Store); };
    } catch (e) { Store.mode = 'ls'; resolve(Store); }
  });

  const tx = (nama, mode, fn) => new Promise((resolve, reject) => {
    const t = Store.db.transaction(nama, mode); fn(t.objectStore(nama));
    t.oncomplete = () => resolve(); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
  });
  const salin = (o) => JSON.parse(JSON.stringify(o));

  Store.semua = async () => {
    if (Store.mode === 'ls') return Object.keys(localStorage).filter((k) => k.startsWith('mp_proyek_')).map((k) => JSON.parse(localStorage.getItem(k)));
    return new Promise((resolve, reject) => { const r = Store.db.transaction('proyek').objectStore('proyek').getAll(); r.onsuccess = () => resolve(r.result || []); r.onerror = () => reject(r.error); });
  };
  Store.simpanProyek = async (o) => {
    o.diubah = new Date().toISOString();
    if (Store.mode === 'ls') { localStorage.setItem('mp_proyek_' + o.id, JSON.stringify(o)); return; }
    await tx('proyek', 'readwrite', (s) => s.put(salin(o)));
  };
  Store.hapusProyek = async (id) => {
    if (Store.mode === 'ls') { localStorage.removeItem('mp_proyek_' + id); return; }
    await tx('proyek', 'readwrite', (s) => s.delete(id));
  };
  Store.ambil = async (k, bawaan) => {
    if (Store.mode === 'ls') { const v = localStorage.getItem('mp_set_' + k); return v == null ? bawaan : JSON.parse(v); }
    return new Promise((resolve) => { const r = Store.db.transaction('setelan').objectStore('setelan').get(k); r.onsuccess = () => resolve(r.result === undefined ? bawaan : r.result); r.onerror = () => resolve(bawaan); });
  };
  Store.simpan = async (k, v) => {
    if (Store.mode === 'ls') { localStorage.setItem('mp_set_' + k, JSON.stringify(v)); return; }
    await tx('setelan', 'readwrite', (s) => s.put(salin(v), k));
  };
  const semuaSetelan = async () => {
    if (Store.mode === 'ls') { const o = {}; Object.keys(localStorage).filter((k) => k.startsWith('mp_set_')).forEach((k) => { o[k.slice(7)] = JSON.parse(localStorage.getItem(k)); }); return o; }
    return new Promise((resolve, reject) => {
      const o = {}; const r = Store.db.transaction('setelan').objectStore('setelan').openCursor();
      r.onsuccess = () => { const c = r.result; if (c) { o[c.key] = c.value; c.continue(); } else resolve(o); }; r.onerror = () => reject(r.error);
    });
  };

  // Cadangan lengkap: semua proyek (termasuk gambar dan logo) + setelan
  Store.ekspor = async () => ({ aplikasi: APLIKASI, versi_data: 1, dibuat: new Date().toISOString(), setelan: await semuaSetelan(), proyek: await Store.semua() });
  // mode 'ganti' menghapus proyek lama; 'gabung' menimpa id yang sama dan mempertahankan sisanya
  Store.impor = async (data, mode) => {
    if (!data || data.aplikasi !== APLIKASI) throw new Error('Berkas ini bukan cadangan MRK PPT Builder.');
    if (data.terenkripsi) throw new Error('Cadangan masih terkunci. Buka dulu dengan kata sandi.');
    if (mode === 'ganti') for (const x of await Store.semua()) await Store.hapusProyek(x.id);
    for (const x of data.proyek || []) {
      if (Store.mode === 'ls') localStorage.setItem('mp_proyek_' + x.id, JSON.stringify(x)); else await tx('proyek', 'readwrite', (s) => s.put(x));
    }
    for (const [k, v] of Object.entries(data.setelan || {})) await Store.simpan(k, v);
  };

  // Enkripsi AES-GCM dengan kunci PBKDF2 dari kata sandi dashboard
  const keB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const dariB64 = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const kunci = async (sandi, garam) => {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: garam, iterations: 210000 }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  Store.kunciCadangan = async (data, sandi) => {
    if (!sandi) throw new Error('Kata sandi dashboard belum tersedia. Muat ulang halaman, masukkan kata sandi, lalu ulangi.');
    const garam = crypto.getRandomValues(new Uint8Array(16)); const iv = crypto.getRandomValues(new Uint8Array(12));
    const isi = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await kunci(sandi, garam), new TextEncoder().encode(JSON.stringify(data)));
    return { aplikasi: APLIKASI, terenkripsi: true, versi_data: data.versi_data, dibuat: data.dibuat, garam: keB64(garam), iv: keB64(iv), data: keB64(new Uint8Array(isi)) };
  };
  Store.bukaCadangan = async (o, sandi) => {
    try { const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dariB64(o.iv) }, await kunci(sandi, dariB64(o.garam)), dariB64(o.data)); return JSON.parse(new TextDecoder().decode(d)); }
    catch (e) { throw new Error('Cadangan tidak bisa dibuka dengan kata sandi ini.'); }
  };

  root.MRKStore = Store;
})(window);
