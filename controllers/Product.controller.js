// controllers/product.controller.js
const Product = require('../models/product.model');
const { sendAdminNotification } = require('../config/telegram');

// Helper Sanitasi & Validasi Input Produk
function sanitizeAndValidateProduct(body) {
  const cleanText = (val) =>
    typeof val === 'string'
      ? val.trim().replace(/<[^>]*>/g, '') // Hapus spasi tepi & tag HTML
      : '';

  const nama = cleanText(body.nama);
  const kategori = cleanText(body.kategori);
  const keunggulan = cleanText(body.keunggulan);
  const hargaNum = Number(body.harga);

  const errors = [];
  if (!nama || nama.length < 2) {
    errors.push('Nama produk wajib diisi minimal 2 karakter.');
  }
  if (!kategori) {
    errors.push('Kategori produk wajib diisi.');
  }
  if (
    body.harga === undefined ||
    body.harga === '' ||
    !Number.isInteger(hargaNum) ||
    hargaNum <= 0 ||
    hargaNum > 2147483647
  ) {
    errors.push('Harga harus berupa bilangan bulat positif maksimal Rp 2.147.483.647.');
  }

  return {
    errors,
    data: { nama, kategori, harga: hargaNum, keunggulan }
  };
}

// READ ALL - Menampilkan semua produk
exports.getAllProductsAPI = async (req, res) => {
  try {
    const products = await Product.findAll();
    res.json({ sukses: true, data: products });
  } catch (error) {
    res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

// READ ONE - Menampilkan satu produk berdasarkan ID
exports.getProductByIdAPI = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });
    res.json({ sukses: true, data: product });
  } catch (error) {
    res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

// CREATE - Menambah produk baru (Dengan Validasi, Sanitasi & Notifikasi Telegram)
exports.createProductAPI = async (req, res) => {
  try {
    const { errors, data } = sanitizeAndValidateProduct(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal', errors });
    }

    const newProduct = await Product.create(data);

    // Kirim notifikasi ke Telegram Admin setelah produk berhasil dibuat
    const pesan =
      `🆕 *PRODUK BARU DITAMBAHKAN*\n\n` +
      `Nama: ${newProduct.nama}\n` +
      `Kategori: ${newProduct.kategori}\n` +
      `Harga: Rp${Number(newProduct.harga).toLocaleString('id-ID')}\n` +
      `Status: Berhasil disimpan`;

    sendAdminNotification(pesan);

    res.status(201).json({ sukses: true, pesan: 'Produk berhasil ditambahkan', data: newProduct });
  } catch (error) {
    res.status(500).json({ sukses: false, pesan: 'Gagal menyimpan produk ke database.' });
  }
};

// UPDATE - Memperbarui produk (Dengan Validasi & Sanitasi)
exports.updateProductAPI = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });

    const { errors, data } = sanitizeAndValidateProduct(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal', errors });
    }

    await product.update(data);
    res.json({ sukses: true, pesan: 'Produk berhasil diperbarui', data: product });
  } catch (error) {
    res.status(500).json({ sukses: false, pesan: 'Gagal memperbarui produk.' });
  }
};

// DELETE - Menghapus produk
exports.deleteProductAPI = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });

    await product.destroy();
    res.json({ sukses: true, pesan: 'Produk berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ sukses: false, pesan: 'Gagal menghapus produk.' });
  }
};
