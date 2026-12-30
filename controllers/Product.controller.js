// controllers/Product.controller.js
const path = require('path');
const fs = require('fs');
const Product = require('../models/product.model');
const { sendAdminNotification } = require('../config/telegram');

const PG_INT_MAX = 2147483647;
const VALID_STOK = new Set(['Tersedia', 'Habis']);
const uploadsDir = path.join(__dirname, '..', 'uploads');

const escapeMarkdown = (text = '') => String(text).replace(/([_*`\[])/g, '\\$1');

function parsePositiveId(raw) {
  const str = String(raw ?? '');
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 && num <= PG_INT_MAX ? num : null;
}

function hapusGambarLama(gambarPath) {
  if (typeof gambarPath !== 'string' || !gambarPath.startsWith('/uploads/')) return;
  const filePath = path.join(uploadsDir, path.basename(gambarPath));
  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error('[Hapus Gambar Error]', err.message);
      }
    });
  }
}

// Helper Sanitasi & Validasi Input Produk
function sanitizeAndValidateProduct(body = {}) {
  const safeBody = body && typeof body === 'object' ? body : {};
  const cleanText = (val) =>
    typeof val === 'string'
      ? val.trim().replace(/<[^>]*>/g, '') // Hapus spasi tepi & tag HTML
      : '';

  const nama = cleanText(safeBody.nama);
  const kategori = cleanText(safeBody.kategori);
  const keunggulan = cleanText(safeBody.keunggulan);
  const hargaNum = Number(safeBody.harga);

  const errors = [];
  if (!nama || nama.length < 2) {
    errors.push('Nama produk wajib diisi minimal 2 karakter.');
  }
  if (!kategori) {
    errors.push('Kategori produk wajib diisi.');
  }
  if (
    safeBody.harga === undefined ||
    String(safeBody.harga).trim() === '' ||
    !Number.isInteger(hargaNum) ||
    hargaNum <= 0 ||
    hargaNum > PG_INT_MAX
  ) {
    errors.push('Harga harus berupa bilangan bulat positif maksimal Rp 2.147.483.647.');
  }

  const data = { nama, kategori, harga: hargaNum, keunggulan };

  if (safeBody.status_stok !== undefined && String(safeBody.status_stok).trim() !== '') {
    const statusStok = cleanText(safeBody.status_stok);
    if (!VALID_STOK.has(statusStok)) {
      errors.push('Status stok tidak valid. Pilihan: Tersedia atau Habis.');
    } else {
      data.status_stok = statusStok;
    }
  }

  return { errors, data };
}

// READ ALL - Menampilkan semua produk
exports.getAllProductsAPI = async (req, res) => {
  try {
    const products = await Product.findAll({ order: [['id', 'DESC']] });
    return res.json({ sukses: true, data: products });
  } catch (error) {
    console.error('[Get All Products Error]', error);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
  }
};

// READ ONE - Menampilkan satu produk berdasarkan ID
exports.getProductByIdAPI = async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      return res.status(400).json({ sukses: false, pesan: 'ID produk tidak valid' });
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });
    }

    return res.json({ sukses: true, data: product });
  } catch (error) {
    console.error('[Get Product By ID Error]', error);
    return res.status(500).json({ sukses: false, pesan: 'Terjadi kesalahan pada server.' });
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
      `Nama: ${escapeMarkdown(newProduct.nama)}\n` +
      `Kategori: ${escapeMarkdown(newProduct.kategori)}\n` +
      `Harga: Rp${Number(newProduct.harga).toLocaleString('id-ID')}\n` +
      `Status: Berhasil disimpan`;

    Promise.resolve()
      .then(() => sendAdminNotification(pesan))
      .catch((err) => console.error('[Telegram Produk Error]', err.message));

    return res.status(201).json({ sukses: true, pesan: 'Produk berhasil ditambahkan', data: newProduct });
  } catch (error) {
    console.error('[Create Product Error]', error);
    return res.status(500).json({ sukses: false, pesan: 'Gagal menyimpan produk ke database.' });
  }
};

// UPDATE - Memperbarui produk (Dengan Validasi & Sanitasi)
exports.updateProductAPI = async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      return res.status(400).json({ sukses: false, pesan: 'ID produk tidak valid' });
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });
    }

    const { errors, data } = sanitizeAndValidateProduct(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ sukses: false, pesan: 'Validasi gagal', errors });
    }

    await product.update(data);
    return res.json({ sukses: true, pesan: 'Produk berhasil diperbarui', data: product });
  } catch (error) {
    console.error('[Update Product Error]', error);
    return res.status(500).json({ sukses: false, pesan: 'Gagal memperbarui produk.' });
  }
};

// DELETE - Menghapus produk beserta file gambar lokal
exports.deleteProductAPI = async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      return res.status(400).json({ sukses: false, pesan: 'ID produk tidak valid' });
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).json({ sukses: false, pesan: 'Produk tidak ditemukan' });
    }

    const gambarLama = product.gambar;
    await product.destroy();
    hapusGambarLama(gambarLama);

    return res.json({ sukses: true, pesan: 'Produk berhasil dihapus' });
  } catch (error) {
    console.error('[Delete Product Error]', error);
    return res.status(500).json({ sukses: false, pesan: 'Gagal menghapus produk.' });
  }
};