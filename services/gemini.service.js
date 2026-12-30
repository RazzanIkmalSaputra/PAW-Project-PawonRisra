const { model } = require('../config/gemini');
const Produk = require('../models/product.model');

const RETRYABLE_STATUS = new Set([429, 500, 503]);

/**
 * Mengambil daftar produk dari model/database dan memformatnya untuk konteks prompt.
 * @returns {Promise<string>} Ringkasan katalog produk Pawon Risra.
 */
async function buildProductContext() {
  let products = [];

  if (Produk && typeof Produk.findAll === 'function') {
    products = await Produk.findAll();
  } else if (Array.isArray(Produk)) {
    products = Produk;
  } else if (Produk && typeof Produk === 'object') {
    const firstArray = Object.values(Produk).find(Array.isArray);
    products = firstArray || [];
  }

  if (!products.length) {
    return 'Belum ada data produk terdaftar.';
  }

  return products
    .map((p) => {
      const hargaFormat = Number.isFinite(Number(p.harga))
        ? Number(p.harga).toLocaleString('id-ID')
        : p.harga;
      const stok = p.status_stok || 'Tersedia';
      return `- ${p.nama}: Rp${hargaFormat} (Kategori: ${p.kategori}, Stok: ${stok}). Detail: ${p.keunggulan || '-'}`;
    })
    .join('\n');
}

/**
 * Menghasilkan balasan chat berbasis konteks katalog produk Pawon Risra.
 * @param {string} userMessage - Pesan dari pengguna.
 * @returns {Promise<string>} Teks balasan Asisten AI.
 */
const generateChatResponse = async (userMessage) => {
  const cleanMessage = typeof userMessage === 'string' ? userMessage.trim() : '';
  if (!cleanMessage) {
    throw new Error('Pesan tidak boleh kosong.');
  }

  const productData = await buildProductContext();
  const systemInstruction = [
    'Kamu adalah AI Assistant yang ramah untuk aplikasi web toko Pawon Risra.',
    'Tugas utamamu HANYA memberikan informasi terkait produk camilan yang ada di aplikasi.',
    'Data produk saat ini:',
    productData,
    'ATURAN KETAT: Tolak secara sopan pertanyaan di luar produk Pawon Risra dan jawab singkat, padat, serta ramah.',
  ].join('\n');

  let lastError;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const chat = model.startChat({
        history: [
          { role: 'user', parts: [{ text: systemInstruction }] },
          { role: 'model', parts: [{ text: 'Baik, saya mengerti. Saya hanya akan menjawab seputar produk Pawon Risra.' }] },
        ],
      });

      const result = await chat.sendMessage(cleanMessage);
      const text = result && result.response && typeof result.response.text === 'function'
        ? result.response.text().trim()
        : '';

      if (!text) {
        throw new Error('EMPTY_AI_RESPONSE');
      }

      return text;
    } catch (err) {
      lastError = err;
      const status = err && (err.status || (err.response && err.response.status));
      if (RETRYABLE_STATUS.has(status) && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }
      break;
    }
  }

  console.error('[Gemini Service Error]', lastError && lastError.message ? lastError.message : lastError);
  throw new Error('Gagal memproses respons dari AI Assistant.');
};

module.exports = { generateChatResponse };