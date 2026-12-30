const TelegramBot = require('node-telegram-bot-api');

let bot = null;
let cachedToken = null;

function getToken() {
  return process.env.TELEGRAM_BOT_TOKEN || '';
}

function getAdminChatId() {
  return process.env.TELEGRAM_CHAT_ID || '';
}

function escapeMarkdown(text = '') {
  return String(text).replace(/([_*`\[])/g, '\\$1');
}

function getBot() {
  const currentToken = getToken();
  if (!currentToken) return null;

  if (!bot || cachedToken !== currentToken) {
    bot = new TelegramBot(currentToken, { polling: false });
    cachedToken = currentToken;
  }
  return bot;
}

async function sendAdminNotification(message, options = {}) {
  const currentToken = getToken();
  const currentAdminId = getAdminChatId();

  if (!currentToken || !currentAdminId) {
    console.warn('[Telegram] TOKEN atau CHAT_ID belum diset di .env, notifikasi dilewati.');
    return false;
  }

  const activeBot = getBot();
  try {
    await activeBot.sendMessage(currentAdminId, message, {
      parse_mode: 'Markdown',
      ...options,
    });
    return true;
  } catch (error) {
    if (error.message && error.message.toLowerCase().includes("can't parse entities")) {
      try {
        await activeBot.sendMessage(currentAdminId, message);
        return true;
      } catch (fallbackErr) {
        console.error('[Telegram] Gagal mengirim notifikasi fallback:', fallbackErr.message);
        return false;
      }
    }
    console.error('[Telegram] Gagal mengirim notifikasi:', error.message);
    return false;
  }
}

module.exports = {
  get token() {
    return getToken();
  },
  get adminChatId() {
    return getAdminChatId();
  },
  getToken,
  getAdminChatId,
  escapeMarkdown,
  sendAdminNotification,
};