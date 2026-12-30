const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const sequelize = require('../config/database');
const { getMetricsSnapshot } = require('../middlewares/requestMonitor.middleware');

function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const protectMetrics = (req, res, next) => {
  const mustProtect = process.env.NODE_ENV === 'production' || process.env.PROTECT_METRICS === 'true';
  if (!mustProtect) return next();

  if (req.session && req.session.isAdmin) return next();

  const apiKey = req.headers['x-api-key'];
  if (process.env.ADMIN_API_KEY && safeCompare(apiKey, process.env.ADMIN_API_KEY)) {
    return next();
  }

  return res.status(401).json({ sukses: false, pesan: 'Akses metrics ditolak.' });
};

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime_s: Number(process.uptime().toFixed(1)) });
});

router.get('/ready', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({ status: 'ready', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'not_ready', db: 'disconnected' });
  }
});

router.get('/api/metrics', protectMetrics, (req, res) => {
  res.status(200).json({ sukses: true, data: getMetricsSnapshot() });
});

module.exports = router;