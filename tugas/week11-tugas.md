# Dokumentasi Praktikum Week 11 - Software Testing & Code Coverage

## 1. Tujuan & Tooling
Pengujian otomatis pada aplikasi web **Pawon Risra** untuk memverifikasi fungsi unit, integrasi endpoint REST API/autentikasi/chat AI, serta mengukur *code coverage* menggunakan:
- **Test Runner:** Vitest (`v5.1.2`)
- **HTTP Integration Testing:** Supertest
- **Code Coverage:** `@vitest/coverage-v8` (`v8`)

## 2. Struktur File Pengujian
Daftar file pada folder `tests/` (dijalankan dengan isolasi environment melalui `tests/setup/test-setup.js`):
- `tests/setup/test-setup.js` — konfigurasi environment pengujian (termasuk isolasi variabel Telegram agar `.env` lokal tidak terpanggil saat pengujian)
- `tests/fixtures/products.js` — data *mock/fixture* produk
- **Unit Test:**
  - `tests/unit/utils/validateChatInput.test.js`
  - `tests/unit/services/gemini.service.test.js`
  - `tests/unit/controllers/product.controller.test.js`
- **Integration Test:**
  - `tests/integration/products.test.js`
  - `tests/integration/chat.test.js`
  - `tests/integration/auth.test.js`

## 3. Ringkasan Hasil Pengujian Terbaru (2 Januari 2027)

| Perintah | Test Files | Tests | Hasil | Durasi |
| :--- | :---: | :---: | :---: | :---: |
| `npm run test:unit` | 3 passed (3) | 16 passed (16) | Lulus | 5.33s |
| `npm run test:integration` | 3 passed (3) | 13 passed (13) | Lulus | 4.27s |
| `npm run test:coverage` | 6 passed (6) | 29 passed (29) | Lulus | 3.56s |

### 3.1 Rincian Unit Test (`16 passed`)
- `tests/unit/utils/validateChatInput.test.js` — **3 tests** lulus (`8ms`)
- `tests/unit/services/gemini.service.test.js` — **5 tests** lulus (`532ms`), termasuk skenario *retry* satu kali saat Gemini mengembalikan error status `503` (`504ms`)
- `tests/unit/controllers/product.controller.test.js` — **8 tests** lulus (`29ms`), termasuk penyimpanan produk baru (`201`) dan pembersihan tag HTML pada nama produk

### 3.2 Rincian Integration Test (`13 passed`)
- **`tests/integration/products.test.js` (4 tests, `109ms`):**
  1. `GET /api/produk` mengembalikan status `200` dan list produk
  2. `POST /api/produk` menambahkan produk baru lewat endpoint API (`201`)
  3. `GET /api/produk/999` mengembalikan `404` saat produk tidak ada
  4. `POST /api/checkout` menyimpan pesanan ke database dan mengembalikan `success true` (`200`)
- **`tests/integration/chat.test.js` (3 tests, `130ms`):**
  1. `POST /api/chat` dengan pesan valid mengembalikan respons AI (`200`)
  2. `POST /api/chat` dengan pesan kosong ditolak middleware (`400`)
  3. `POST /api/chat` saat Gemini gagal mengembalikan error `502`
- **`tests/integration/auth.test.js` (6 tests, `189ms`):**
  1. `POST /admin/login` dengan kredensial benar redirect ke `/admin/dashboard` (`302`)
  2. `POST /admin/login` dengan input kosong mengembalikan `400`
  3. `POST /admin/login` dengan password salah mengembalikan `401` dan pesan error
  4. `GET /admin/dashboard` tanpa login ditolak dan redirect ke `/admin/login` (`302`)
  5. `GET /admin/dashboard` setelah login sukses menampilkan halaman manajemen produk (`200`)
  6. `POST /api/produk` tanpa login atau API key ditolak (`401`)

## 4. Ringkasan Code Coverage (`@vitest/coverage-v8`)
- **All files:** `56.93%` Statements | `46.25%` Branch | `53.84%` Functions | `57.48%` Lines
- **Cakupan tertinggi:** `validateChatInput.middleware.js`, `chat.routes.js`, `routes/index.js`, dan `routes/web.js` (`100%` Stmts/Lines), disusul `api.js` (`91.66%`), `chat.controller.js` (`91.66%`), dan `gemini.service.js` (`85.71%`).
- **Area belum tercakup:** `admin.routes.js` (`29.56%`), `HomeController.js` (`28.57%`), dan `health.routes.js` (`28.12%`).

## 5. Catatan Perbaikan
Setelah uji awal, ditambahkan pengujian validasi ID produk, pembersihan tag HTML, penolakan login kosong/password salah, skenario retry `503` dan respons `502` pada chat AI, isolasi variabel Telegram di `tests/setup/test-setup.js`, serta penanganan header kosong pada `validateChatInput`.