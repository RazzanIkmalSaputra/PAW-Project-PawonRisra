const { getAdminChatId, escapeMarkdown } = require('../../config/telegram');
const Product = require('../../models/product.model');

async function handleProduk(bot, msg) {
  const chatId = msg.chat.id;
  const adminChatId = getAdminChatId();

  // Pembatasan akses khusus admin
  if (!adminChatId || String(chatId) !== String(adminChatId)) {
    return bot.sendMessage(
      chatId,
      '⛔ Maaf, perintah ini hanya dapat diakses oleh Admin Pawon Risra.'
    );
  }

  try {
    const products = await Product.findAll({ order: [['id', 'DESC']] });

    if (!products || products.length === 0) {
      return bot.sendMessage(chatId, '📦 Belum ada data produk di database.');
    }

    let pesan = `📦 *DAFTAR PRODUK & STOK PAWON RISRA*\n\n`;
    products.forEach((p, index) => {
      const nama = escapeMarkdown(p.nama);
      const kategori = escapeMarkdown(p.kategori);
      const harga = Number(p.harga).toLocaleString('id-ID');
      const statusStok = escapeMarkdown(p.status_stok || 'Tersedia');
      const ikonStok = p.status_stok === 'Habis' ? '🔴' : '🟢';

      pesan += `${index + 1}. *${nama}* (${kategori})\n   Harga: Rp${harga} | Stok: ${ikonStok} ${statusStok}\n`;
    });

    pesan += `\nTotal: ${products.length} produk.`;
    await bot.sendMessage(chatId, pesan, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('[Telegram /produk] Error:', error.message);
    await bot.sendMessage(chatId, '❌ Gagal mengambil data produk dari database.');
  }
}

module.exports = { handleProduk };