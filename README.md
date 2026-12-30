# Pawon Risra — Katalog, Pemesanan & Asisten AI UMKM

Aplikasi web full-stack untuk katalog dan pemesanan camilan **Pawon Risra** (keripik singkong pilihan dan kacang bawang gurih), dilengkapi panel admin, REST API CRUD, asisten AI berbasis Google Gemini, notifikasi & bot Telegram, pemantauan performa, serta pengujian otomatis menggunakan Vitest.

## Fitur Utama
- **Katalog & Checkout WhatsApp:** Halaman storefront (EJS + Tailwind CSS) dengan keranjang belanja aman (tanpa `innerHTML` dinamis), penyimpanan pesanan ke PostgreSQL, dan integrasi checkout ke WhatsApp.
- **Panel Admin:** Autentikasi berbasis session, manajemen produk (tambah/edit/hapus + upload gambar JPG/PNG/WEBP maks. 2 MB), dan pembaruan status pesanan (`Baru` → `Diproses` → `Selesai`).
- **REST API CRUD & Validasi:** Endpoint produk dengan sanitasi tag HTML, validasi integer PostgreSQL, serta proteksi session admin atau header `x-api-key` untuk operasi mutasi (`POST`, `PUT`, `DELETE`).
- **Asisten AI (Google Gemini):** Chatbot produk berbasis konteks database PostgreSQL dengan guardrail topik, validasi input, dan *retry* otomatis pada error transien (`429`, `500`, `503`).
- **Bot & Notifikasi Telegram:** Notifikasi otomatis ke admin saat ada produk baru atau pesanan checkout, serta perintah bot `/start`, `/produk`, dan `/stok` (khusus admin).
- **Monitoring & Testing:** Endpoint `/health`, `/ready`, `/api/metrics`, middleware `requestMonitor`, serta *unit/integration testing* dan *code coverage* dengan Vitest.

## Tech Stack
- **Backend:** Node.js, Express, Sequelize ORM, PostgreSQL (`pg`)
- **Frontend:** EJS, Tailwind CSS
- **Integrasi:** `@google/generative-ai`, `node-telegram-bot-api` (`0.66.0`), `multer`, `express-session`
- **Testing:** Vitest, Supertest, `@vitest/coverage-v8`

## Cara Instalasi & Menjalankan Lokal
1. Clone repository dan masuk ke folder proyek:
   ```bash
   git clone [https://github.com/RazzanIkmalSaputra/PAW-Project-PawonRisra.git](https://github.com/RazzanIkmalSaputra/PAW-Project-PawonRisra.git)
   cd PAW-Project-PawonRisra
   ```
2. Install dependency:
   ```bash
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu isi semua kredensial yang diperlukan (PostgreSQL sesuai `config/database.js`, `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `GEMINI_API_KEY`, dan kredensial Telegram jika digunakan).
4. Jalankan server:
   ```bash
   # Mode development (auto-reload)
   npm run dev

   # Mode standar
   npm start
   ```
   Server berjalan di `http://localhost:3000` (atau sesuai `PORT` pada `.env`).

## Perintah Pengujian
```bash
npm test                  # Menjalankan seluruh test (Vitest)
npm run test:unit         # Menjalankan unit test
npm run test:integration  # Menjalankan integration test
npm run test:coverage     # Menjalankan test beserta laporan coverage
```

## Ringkasan Endpoint & Perintah Bot

| Method / Perintah | Path | Akses | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Publik | Halaman katalog, keranjang & chat AI |
| `GET` | `/api/produk` | Publik | Daftar seluruh produk |
| `GET` | `/api/produk/:id` | Publik | Detail satu produk |
| `POST` | `/api/produk` | Admin / `x-api-key` | Tambah produk baru + notifikasi Telegram |
| `PUT` | `/api/produk/:id` | Admin / `x-api-key` | Perbarui data produk |
| `DELETE` | `/api/produk/:id` | Admin / `x-api-key` | Hapus produk |
| `POST` | `/api/checkout` | Publik | Simpan pesanan & kirim notifikasi Telegram |
| `POST` | `/api/chat` | Publik | Kirim pertanyaan ke Asisten AI Gemini |
| `GET` | `/health` | Publik | Cek status server & uptime |
| `GET` | `/ready` | Publik | Cek koneksi database PostgreSQL |
| `GET` | `/api/metrics` | Dev bebas / Prod terkunci | Snapshot metrik latency & status HTTP |
| `GET` / `POST` | `/admin/*` | Session Admin | Login, dashboard produk, pesanan, hapus & ubah status (`POST`) |
| Bot | `/start`, `/produk`, `/stok` | `/produk` & `/stok` khusus Admin | Bantuan bot, katalog harga, dan status stok |

---

## Dokumentasi & Hasil Pengujian

Hasil Di Telegram

<img width="738" height="1600" alt="WhatsApp Image 2026-12-23 at 21 33 41" src="https://github.com/user-attachments/assets/cfb3fa6a-37b2-497a-9e9a-1428a27803da" />

Hasil Unit Testing (`npm run test:unit`)

<img width="1075" height="726" alt="image" src="https://github.com/user-attachments/assets/dd469005-d4a0-48bd-8d20-099fcb3c11af" />

Hasil Integration Testing (`npm run test:integration`)

<img width="1020" height="568" alt="image" src="https://github.com/user-attachments/assets/bedf09d6-e3d3-4ed7-ac47-c846ae842f4f" />

Hasil Code Coverage (`npm run test:coverage`)

<img width="1160" height="842" alt="image" src="https://github.com/user-attachments/assets/f3b44a8e-72a3-42c5-8b1b-0f7e2c41a90e" />

Memasukkan nilai angka ekstrem `999999999999999999999` pada field `harga` dan mengosongkan field wajib setelah menghapus atribut `required` di browser

<img width="1913" height="455" alt="image" src="https://github.com/user-attachments/assets/578ae02d-27cf-4dd0-adff-8ef51b9df66d" />

`<b>Keripik Singkong Balado</b>` (teks dengan spasi berlebih di awal/akhir serta tag HTML)

<img width="1917" height="717" alt="image" src="https://github.com/user-attachments/assets/c757769d-8e67-4a31-baa7-1a2405e8f3b1" />

`<b>apa gitu</b> <img src=x onerror=alert(1)>`

<img width="1917" height="728" alt="image" src="https://github.com/user-attachments/assets/99a634b3-7372-4007-b0b5-8bc424e596bd" />

`3b-html-escaping-raw`

<img width="1475" height="396" alt="image" src="https://github.com/user-attachments/assets/26ddb34e-0d60-47cc-9f05-b23d5b37e9ec" />

`4-sql-injection`

<img width="531" height="497" alt="image" src="https://github.com/user-attachments/assets/43cef64d-9d0e-4f3e-aceb-9e31260f844d" />

`5-xss-aman`

<img width="1492" height="527" alt="image" src="https://github.com/user-attachments/assets/850515c3-f022-4adb-a629-f48ee2f6c287" />