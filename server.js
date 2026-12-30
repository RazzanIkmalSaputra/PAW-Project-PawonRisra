const express = require('express');
const path = require('path');
const session = require('express-session');
const config = require('./config');
const logger = require('./middlewares/logger');
const { requestMonitor } = require('./middlewares/requestMonitor.middleware');
const routes = require('./routes');
const sequelize = require('./config/database');
const productRoutes = require('./routes/api');
const chatRoutes = require('./routes/chat.routes');
const healthRoutes = require('./routes/health.routes');
const adminRoutes = require('./routes/admin.routes');
const { sendAdminNotification } = require('./config/telegram');
const { startBot } = require('./bot/bot');
const Order = require('./models/order.model');

const app = express();

// 1. MIDDLEWARE GLOBAL
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestMonitor);
app.use(logger);

// Static files
app.use('/uploads', express.static('uploads'));

// 2. VIEW ENGINE & SESSION
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
  secret: 'kunci-rahasia-pawon-risra',
  resave: false,
  saveUninitialized: true
}));

// API Checkout + Notifikasi Telegram
app.post('/api/checkout', async (req, res) => {
  try {
    const { nama_pelanggan, alamat, detail_pesanan, total_harga } = req.body;
    const newOrder = await Order.create({ nama_pelanggan, alamat, detail_pesanan, total_harga });

    const pesanTelegram =
      `🛒 *PESANAN BARU - PAWON RISRA*\n\n` +
      `ID Pesanan: #${newOrder.id}\n` +
      `Nama Pelanggan: ${nama_pelanggan}\n` +
      `Alamat: ${alamat}\n` +
      `Detail: ${detail_pesanan}\n` +
      `Total: Rp${Number(total_harga).toLocaleString('id-ID')}\n\n` +
      `Status: Berhasil dibuat`;

    sendAdminNotification(pesanTelegram);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. ROUTES (monitoring di atas sebelum catch-all / 404)
app.use('/', healthRoutes);
app.use(adminRoutes);
app.use(productRoutes);
app.use('/api/chat', chatRoutes);
app.use('/', routes);

// 4. HANDLER 404
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ sukses: false, pesan: 'Endpoint tidak ditemukan' });
  }
  res.status(404).send('Halaman tidak ditemukan');
});

// 5. SINKRONISASI DATABASE & START SERVER + BOT
if (require.main === module) {
  sequelize.sync({ alter: true })
    .then(() => console.log('Database PostgreSQL terhubung dan tersinkronisasi.'))
    .catch(err => console.error('Gagal terhubung ke database:', err));

  app.listen(config.port, () => {
    console.log(`Server jalan di http://localhost:${config.port}`);
    startBot();
  });
}

module.exports = app;