# Dokumentasi Praktikum Week 14 - Integrasi Telegram Bot

## 1. Pembuatan Bot
Bot Telegram dibuat melalui @BotFather dan dijalankan menggunakan mode Long Polling melalui `bot/bot.js` (dengan `node-telegram-bot-api` versi `0.66.0`).

## 2. Konfigurasi Environment
Kredensial disimpan pada file `.env` (tidak di-commit ke GitHub):
- `TELEGRAM_BOT_TOKEN` — token bot dari @BotFather
- `TELEGRAM_CHAT_ID` — ID chat admin penerima notifikasi dan pemilik akses perintah khusus admin

## 3. Notifikasi Otomatis
Notifikasi otomatis ke admin melalui `sendAdminNotification` di `config/telegram.js` diterapkan pada:
- Proses checkout (`POST /api/checkout`) di `server.js`
- Penambahan produk baru (`createProductAPI`) di `controllers/Product.controller.js`

Keduanya memanggil notifikasi secara asinkron dengan penanganan error (`Promise.resolve().then(...).catch(...)`), sehingga kegagalan pengiriman ke Telegram tidak membatalkan penyimpanan pesanan atau produk di PostgreSQL. Selain itu, `config/telegram.js` menangkap error melalui `try/catch` dan menyediakan *fallback* pesan teks biasa jika format Markdown gagal diparse.

## 4. Bot Command
Didaftarkan pada `bot/bot.js`:
- `/start` (`bot/handlers/start.handler.js`) — menampilkan pesan sambutan dan daftar perintah bot.
- `/produk` (`bot/handlers/produk.handler.js`) — mengambil daftar produk, harga, dan status stok dari PostgreSQL (`Product.findAll({ order: [['id', 'DESC']] })`), dibatasi khusus Admin berdasarkan `TELEGRAM_CHAT_ID`.
- `/stok` (`bot/handlers/produk.handler.js`) — menampilkan status stok produk terkini (`Tersedia` / `Habis`), dibatasi khusus Admin berdasarkan `TELEGRAM_CHAT_ID`.

## 5. Pengujian Integrasi
| Skenario | Hasil |
| :--- | :--- |
| Checkout pesanan dari web (`POST /api/checkout`) | Berhasil tersimpan ke PostgreSQL dan notifikasi masuk ke Telegram |
| Tambah produk via API (`POST /api/produk`) | Berhasil tersimpan dan notifikasi produk baru dikirim ke Telegram |
| Kirim `/start` | Bot membalas informasi penggunaan |
| Kirim `/produk` atau `/stok` (Admin) | Bot membalas daftar produk dan status stok dari PostgreSQL |
| Gagal kirim notifikasi Telegram | Proses checkout/API tetap berhasil (error tertangkap di `.catch()` dan `try/catch`) |   