const express = require('express');
const router = express.Router();
const sequelize = require('../config/database');
const { getMetricsSnapshot } = require('../middlewares/requestMonitor.middleware');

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

router.get('/api/metrics', (req, res) => {
  res.status(200).json({ sukses: true, data: getMetricsSnapshot() });
});

module.exports = router;