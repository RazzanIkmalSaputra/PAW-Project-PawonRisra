const { adminChatId } = require('../../config/telegram');
const Product = require('../../models/product.model');

async function handleProduk(bot, msg) {
  const chatId = msg.chat.id;

  // Pembatasan akses khusus admin
  if (String(chatId) !== String(adminChatId)) {
    return bot.sendMessage(
      chatId,
      '⛔ Maaf, perintah ini hanya dapat diakses oleh Admin Pawon Risra.'
    );
  }

  try {
    const products = await Product.findAll();

    if (!products || products.length === 0) {
      return bot.sendMessage(chatId, '📦 Belum ada data produk di database.');
    }

    let pesan = `📦 *DAFTAR PRODUK PAWON RISRA*\n\n`;
    products.forEach((p, index) => {
      pesan += `${index + 1}. *${p.nama}* (${p.kategori}) — Rp${Number(p.harga).toLocaleString('id-ID')}\n`;
    });

    pesan += `\nTotal: ${products.length} produk.`;
    await bot.sendMessage(chatId, pesan, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('[Telegram /produk] Error:', error.message);
    await bot.sendMessage(chatId, '❌ Gagal mengambil data produk dari database.');
  }
}

module.exports = { handleProduk };
