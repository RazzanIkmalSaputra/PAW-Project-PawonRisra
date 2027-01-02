# Dokumentasi Praktikum Week 12 - Keamanan Web (Validasi, Sanitasi, SQLi & XSS)

## 1. Tujuan & Cakupan Pengujian
Dokumentasi pengujian keamanan aplikasi web **Pawon Risra** (Express.js, EJS, Sequelize ORM, PostgreSQL) yang mencakup:
- Validasi input *server-side* (field wajib dan batas tipe/rentang integer PostgreSQL)
- Sanitasi tag HTML dan *HTML escaping* pada output
- Pengujian SQL Injection dan Cross-Site Scripting (XSS)
- Hardening autentikasi admin, otorisasi endpoint REST API, keamanan upload file, dan penggunaan method `POST` untuk aksi mutasi data

## 2. Skenario & Bukti Pengujian

### 2.1 Validasi Input Ekstrem & Field Wajib
Memasukkan nilai angka ekstrem `999999999999999999999` pada field `harga` serta mengosongkan field wajib setelah menghapus atribut `required` di browser. Pengujian memastikan validasi *server-side* menolak input tidak valid dan tidak meneruskannya menjadi error database.

<img width="1913" height="455" alt="Validasi input ekstrem dan field wajib kosong" src="https://github.com/user-attachments/assets/578ae02d-27cf-4dd0-adff-8ef51b9df66d" />

### 2.2 Sanitasi Tag HTML & Spasi Berlebih
Menguji input `<b>Keripik Singkong Balado</b>` dengan spasi berlebih di awal/akhir serta tag HTML untuk memverifikasi pembersihan teks sebelum data disimpan dan ditampilkan.

<img width="1917" height="717" alt="Sanitasi spasi dan tag HTML pada nama produk" src="https://github.com/user-attachments/assets/c757769d-8e67-4a31-baa7-1a2405e8f3b1" />

### 2.3 Input Campuran Tag HTML & Payload Event Handler
Menguji input `<b>apa gitu</b> <img src=x onerror=alert(1)>` untuk memastikan payload `onerror` tidak dieksekusi sebagai skrip di browser.

<img width="1917" height="728" alt="Pengujian payload img onerror" src="https://github.com/user-attachments/assets/99a634b3-7372-4007-b0b5-8bc424e596bd" />

### 2.4 HTML Escaping (`3b-html-escaping-raw`)
Memastikan karakter HTML mentah ditampilkan sebagai teks biasa (*escaped*) dan tidak dirender sebagai elemen HTML aktif.

<img width="1475" height="396" alt="3b-html-escaping-raw" src="https://github.com/user-attachments/assets/26ddb34e-0d60-47cc-9f05-b23d5b37e9ec" />

### 2.5 Pengujian SQL Injection (`4-sql-injection`)
Pengujian input payload SQL Injection terhadap query database berbasis Sequelize ORM (*parameterized queries*).

<img width="531" height="497" alt="4-sql-injection" src="https://github.com/user-attachments/assets/43cef64d-9d0e-4f3e-aceb-9e31260f844d" />

### 2.6 Pengujian XSS (`5-xss-aman`)
Verifikasi akhir bahwa halaman katalog dan antarmuka aplikasi aman dari eksekusi skrip XSS.

<img width="1492" height="527" alt="5-xss-aman" src="https://github.com/user-attachments/assets/850515c3-f022-4adb-a629-f48ee2f6c287" />

### 2.7 Verifikasi Proteksi Endpoint Mutasi API (Postman)
Pengiriman request `POST http://localhost:3000/api/produk` tanpa login session admin maupun header `x-api-key` ditolak dengan status **`401 Unauthorized`** dan respons `{"sukses":false,"pesan":"Akses ditolak. Login admin atau header x-api-key yang valid diperlukan."}`.

## 3. Implementasi Keamanan & Perbaikan yang Diterapkan
- **Validasi *server-side* & batas PostgreSQL:** Fungsi `parsePositiveId` dan validasi input pada `controllers/Product.controller.js`, `routes/admin.routes.js`, serta `POST /api/checkout` di `server.js` membatasi angka pada rentang integer positif PostgreSQL (`PG_INT_MAX = 2147483647`), memeriksa *allowlist* status stok (`Tersedia`, `Habis`), dan status pesanan (`Baru`, `Diproses`, `Selesai`).
- **Sanitasi & *output escaping*:** Input teks dibersihkan dari tag HTML dan spasi tepi; halaman EJS memakai `<%= %>` (termasuk `escapeHtml` pada halaman error validasi admin); render dinamis keranjang dan chat AI di `views/index.ejs` menghindari `innerHTML` dengan DOM API + `textContent`; form hapus di `views/admin.ejs` memakai atribut `data-nama` dengan *event listener* JS terpisah.
- **Pencegahan SQL Injection:** Seluruh akses data produk dan pesanan menggunakan method Sequelize ORM (`findAll`, `findByPk`, `create`, `update`, `destroy`) tanpa penyusunan string SQL mentah.
- **Autentikasi, otorisasi & keamanan session:** `express-session` dikonfigurasi dengan `httpOnly: true`, `sameSite: 'lax'`, serta wajib `SESSION_SECRET` pada mode production. Perbandingan kredensial admin dan `x-api-key` menggunakan `crypto.timingSafeEqual` (`safeCompare`). Endpoint mutasi (`POST`/`PUT`/`DELETE /api/produk`) dilindungi `requireAdminOrApiKey`, aksi hapus produk dan ubah status pesanan di panel admin menggunakan `POST` (bukan `GET`), serta `/api/metrics` terkunci saat `NODE_ENV=production` atau `PROTECT_METRICS=true`.
- **Keamanan upload & penghapusan file:** `multer` membatasi ukuran gambar maks. `2 MB` dengan *allowlist* MIME dan ekstensi (`jpg`, `jpeg`, `png`, `webp`). Penghapusan gambar lokal memakai `path.basename` (mencegah *path traversal*) pada `routes/admin.routes.js` dan `controllers/Product.controller.js`.

## 4. Catatan Keterbatasan (Rencana Perbaikan Lanjutan)
- Belum diterapkan *rate limiting* pada endpoint `/admin/login` dan `/api/chat`.
- Penyimpanan session masih menggunakan *MemoryStore* bawaan `express-session` (memadai untuk pengujian lokal, perlu *store* eksternal untuk produksi).
- Perhitungan `total_harga` pada `POST /api/checkout` masih mengambil nilai kiriman klien dan belum dihitung ulang dari tabel produk di server.
- Data produk uji coba `id: 3` (`<b>apa gitu</b> <img src=x onerror=alert(1)>`) disarankan dihapus melalui tombol **Hapus** di `/admin/dashboard` agar tidak terbaca oleh Asisten AI.