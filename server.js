require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const config = require('./config');
const logger = require('./middlewares/logger');
const { requestMonitor } = require('./middlewares/requestMonitor.middleware');
const routes = require('./routes');
const sequelize = require('./config/database');
const chatRoutes = require('./routes/chat.routes');
const healthRoutes = require('./routes/health.routes');
const adminRoutes = require('./routes/admin.routes');
const { sendAdminNotification } = require('./config/telegram');
const { startBot } = require('./bot/bot');
const Order = require('./models/order.model');

const app = express();
const PG_INT_MAX = 2147483647;

const escapeMarkdown = (text = '') => String(text).replace(/([_*`\[])/g, '\\$1');
const sanitizeText = (val) => (typeof val === 'string' ? val.trim().replace(/<[^>]*>/g, '') : '');

// 1. MIDDLEWARE GLOBAL
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestMonitor);
app.use(logger);

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 2. VIEW ENGINE & SESSION
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;
if (isProduction && !sessionSecret) {
  throw new Error('SESSION_SECRET wajib diisi di environment pada mode production.');
}

if (process.env.COOKIE_SECURE === 'true') {
  app.set('trust proxy', 1);
}

app.use(session({
  secret: sessionSecret || 'dev-session-secret-pawon-risra',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: 1000 * 60 * 60 * 24,
  },
}));

// API Checkout + Notifikasi Telegram
app.post('/api/checkout', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const nama_pelanggan = sanitizeText(body.nama_pelanggan);
    const alamat = sanitizeText(body.alamat);
    const detail_pesanan = sanitizeText(body.detail_pesanan);
    const totalHarga = Number(body.total_harga);

    if (
      !nama_pelanggan ||
      !alamat ||
      !detail_pesanan ||
      body.total_harga === undefined ||
      String(body.total_harga).trim() === '' ||
      !Number.isInteger(totalHarga) ||
      totalHarga <= 0 ||
      totalHarga > PG_INT_MAX
    ) {
      return res.status(400).json({
        success: false,
        error: 'Data checkout tidak valid. Pastikan nama, alamat, detail pesanan, dan total harga bulat positif terisi.',
      });
    }

    const newOrder = await Order.create({
      nama_pelanggan,
      alamat,
      detail_pesanan,
      total_harga: totalHarga,
    });

    const pesanTelegram =
      `🛒 *PESANAN BARU - PAWON RISRA*\n\n` +
      `ID Pesanan: #${newOrder.id}\n` +
      `Nama Pelanggan: ${escapeMarkdown(nama_pelanggan)}\n` +
      `Alamat: ${escapeMarkdown(alamat)}\n` +
      `Detail: ${escapeMarkdown(detail_pesanan)}\n` +
      `Total: Rp${totalHarga.toLocaleString('id-ID')}\n\n` +
      `Status: Berhasil dibuat`;

    Promise.resolve()
      .then(() => sendAdminNotification(pesanTelegram))
      .catch((err) => console.error('[Telegram Checkout Error]', err.message));

    return res.status(200).json({ success: true, orderId: newOrder.id });
  } catch (err) {
    console.error('[Checkout Error]', err);
    return res.status(500).json({
      success: false,
      error: 'Gagal memproses pesanan. Silakan coba lagi.',
    });
  }
});

// 3. ROUTES (monitoring di atas sebelum catch-all / 404)
app.use('/', healthRoutes);
app.use(adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/', routes);

// 4. HANDLER 404
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ sukses: false, pesan: 'Endpoint tidak ditemukan' });
  }
  return res.status(404).send('Halaman tidak ditemukan');
});

// 5. SINKRONISASI DATABASE & START SERVER + BOT
if (require.main === module) {
  sequelize.sync({ alter: true })
    .then(() => console.log('Database PostgreSQL terhubung dan tersinkronisasi.'))
    .catch((err) => console.error('Gagal terhubung ke database:', err));

  app.listen(config.port, () => {
    console.log(`Server jalan di http://localhost:${config.port}`);
    startBot();
  });
}

module.exports = app;