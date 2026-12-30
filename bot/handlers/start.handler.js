const { escapeMarkdown } = require('../../config/telegram');

async function handleStart(bot, msg) {
  const chatId = msg.chat.id;
  const rawName = (msg.from && msg.from.first_name) ? msg.from.first_name : 'Admin';
  const nama = escapeMarkdown(rawName);

  const pesan =
    `Halo, *${nama}*! 👋\n` +
    `Selamat datang di *Bot Pawon Risra*.\n\n` +
    `*Perintah yang tersedia:*\n` +
    `• /start — Menampilkan pesan sambutan & daftar perintah\n` +
    `• /produk — Menampilkan daftar produk & harga _(khusus Admin)_\n` +
    `• /stok — Menampilkan status stok produk terkini _(khusus Admin)_\n\n` +
    `Bot ini juga otomatis mengirim notifikasi ke Admin saat ada pesanan checkout atau produk baru.`;

  try {
    await bot.sendMessage(chatId, pesan, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('[Telegram /start] Error:', error.message);
    await bot.sendMessage(chatId, 'Halo! Selamat datang di Bot Pawon Risra. Gunakan /start, /produk, atau /stok.');
  }
}

module.exports = { handleStart };