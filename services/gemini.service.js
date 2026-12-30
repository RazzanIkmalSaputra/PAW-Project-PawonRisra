const { model } = require('../config/gemini');
const Produk = require('../models/produkModel');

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
    .map((p) => `- ${p.nama}: Rp${p.harga} (Kategori: ${p.kategori}). Detail: ${p.keunggulan}`)
    .join('\n');
}

/**
 * Menghasilkan balasan chat berbasis konteks katalog produk Pawon Risra.
 * @param {string} userMessage - Pesan dari pengguna.
 * @returns {Promise<string>} Teks balasan Asisten AI.
 */
const generateChatResponse = async (userMessage) => {
  const productData = await buildProductContext();
  const systemInstruction = [
    'Kamu adalah AI Assistant yang ramah untuk aplikasi web toko Pawon Risra.',
    'Tugas utamamu HANYA memberikan informasi terkait produk camilan yang ada di aplikasi.',
    'Data produk saat ini:',
    productData,
    'ATURAN KETAT: Tolak secara sopan pertanyaan di luar produk Pawon Risra dan jawab singkat, padat, serta ramah.'
  ].join('\n');

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: systemInstruction }] },
      { role: 'model', parts: [{ text: 'Baik, saya mengerti. Saya hanya akan menjawab seputar produk Pawon Risra.' }] }
    ]
  });

  const result = await chat.sendMessage(userMessage);
  const text = result && result.response && typeof result.response.text === 'function'
    ? result.response.text().trim()
    : '';

  if (!text) {
    throw new Error('EMPTY_AI_RESPONSE');
  }

  return text;
};

module.exports = { generateChatResponse };