const TelegramBot = require('node-telegram-bot-api');
const { getToken } = require('../config/telegram');
const { handleStart } = require('./handlers/start.handler');
const { handleProduk } = require('./handlers/produk.handler');

let botInstance = null;

function startBot() {
  const token = getToken();
  if (!token) {
    console.warn('[Telegram Bot] TELEGRAM_BOT_TOKEN belum diset di .env. Bot tidak dijalankan.');
    return null;
  }

  if (botInstance) {
    return botInstance;
  }

  botInstance = new TelegramBot(token, { polling: true });
  console.log('[Telegram Bot] Berjalan dengan mode Long Polling...');

  botInstance.onText(/^\/start(?:@\w+)?(?:\s|$)/, (msg) => handleStart(botInstance, msg));
  botInstance.onText(/^\/produk(?:@\w+)?(?:\s|$)/, (msg) => handleProduk(botInstance, msg));
  botInstance.onText(/^\/stok(?:@\w+)?(?:\s|$)/, (msg) => handleProduk(botInstance, msg));

  botInstance.on('polling_error', (err) => {
    console.error('[Telegram Bot] Polling error:', err.message);
  });

  return botInstance;
}

module.exports = { startBot };