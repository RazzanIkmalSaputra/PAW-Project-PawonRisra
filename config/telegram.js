const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TELEGRAM_BOT_TOKEN;
const adminChatId = process.env.TELEGRAM_CHAT_ID;

let bot = null;

function getBot() {
  if (!bot && token) {
    bot = new TelegramBot(token, { polling: false });
  }
  return bot;
}

async function sendAdminNotification(message) {
  if (!token || !adminChatId) {
    console.warn('[Telegram] TOKEN atau CHAT_ID belum diset di .env, notifikasi dilewati.');
    return;
  }

  try {
    const activeBot = getBot();
    await activeBot.sendMessage(adminChatId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('[Telegram] Gagal mengirim notifikasi:', error.message);
  }
}

module.exports = {
  token,
  adminChatId,
  sendAdminNotification,
};
