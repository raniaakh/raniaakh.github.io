# Catatan Rania

Situs personal di https://raniaakh.github.io/. Isinya diambil dari Google Sheet `database-rania` dan Google Doc tiap tulisan.

## Cara menerbitkan tulisan
1. Tulis di Google Doc. Set aksesnya ke "Anyone with the link can view".
2. Tambah satu baris di Sheet: `title`, `content` (smart chip ke Doc), `category`, `published_date`, `status` = `published`.
   - `is_featured` = `y` untuk tulisan pilihan di beranda.
   - Kategori Serial: isi `eps` (dan `series` untuk nama serial).
3. Di folder ini jalankan `npm run deploy`. Situs ter-update dalam 1–2 menit.
   (Pages: Settings → Pages → Source: Deploy from a branch → `gh-pages` / root.)

## Mengubah teks situs
Judul, kalimat pembuka, email, dan urutan kategori ada di `config.mjs`.

## Build lokal
```
npm ci
npm run build
```
Hasilnya ada di folder `dist/`.
