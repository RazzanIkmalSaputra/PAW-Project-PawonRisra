# Dokumentasi Praktikum Week 14 - Integrasi Telegram Bot

## 1. Pembuatan Bot
Bot Telegram dibuat melalui @BotFather dengan username bot @<username_bot_kamu>.
*(Lampirkan screenshot chat dengan @BotFather - sensor bagian token!)*

## 2. Konfigurasi Environment
Kredensial disimpan pada file .env (tidak di-commit ke GitHub):
- TELEGRAM_BOT_TOKEN=your_bot_token
- TELEGRAM_CHAT_ID=your_chat_id

## 3. Notifikasi Otomatis
Integrasi diterapkan pada:
- Proses checkout (POST /api/checkout) di server.js
- Penambahan produk baru di controllers/product.controller.js

*(Lampirkan screenshot proses di web dan notifikasi yang masuk ke Telegram)*

## 4. Bot Command
- /start - Menampilkan pesan sambutan & daftar perintah bot.
- /produk - Mengambil daftar produk langsung dari database PostgreSQL (Product.findAll()), dibatasi khusus Admin berdasarkan TELEGRAM_CHAT_ID.

*(Lampirkan screenshot command dan balasan bot)*

## 5. Pengujian Integrasi
| Skenario | Hasil |
| --- | --- |
| Checkout pesanan dari web | Berhasil tersimpan & notifikasi masuk ke Telegram |
| Kirim /start | Bot membalas informasi penggunaan |
| Kirim /produk (Admin) | Bot membalas daftar produk dari PostgreSQL |
| Simulasi gagal kirim notifikasi | Proses checkout tetap berhasil (error tertangkap di try/catch) |
