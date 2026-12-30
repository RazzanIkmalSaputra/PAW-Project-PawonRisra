function handleStart(bot, msg) {
  const chatId = msg.chat.id;
  const nama = msg.from.first_name || 'Admin';

  const pesan =
    `Halo, ${nama}! 👋\n` +
    `Selamat datang di *Bot Admin Pawon Risra*.\n\n` +
    `*Perintah yang tersedia:*\n` +
    `/start - Menampilkan informasi & bantuan bot\n` +
    `/produk - Melihat daftar produk & harga dari database`;

  bot.sendMessage(chatId, pesan, { parse_mode: 'Markdown' });
}

module.exports = { handleStart };
