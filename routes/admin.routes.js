const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const Product = require('../models/product.model');
const Order = require('../models/order.model');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const PG_INT_MAX = 2147483647;
const VALID_STOK = new Set(['Tersedia', 'Habis']);
const VALID_ORDER_STATUS = new Set(['Baru', 'Diproses', 'Selesai']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXT.has(ext) ? ext : '.jpg';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: function (req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME.has(file.mimetype) || !ALLOWED_EXT.has(ext)) {
      return cb(new Error('Format gambar hanya boleh JPG, JPEG, PNG, atau WEBP.'));
    }
    return cb(null, true);
  },
});

const handleUploadGambar = (req, res, next) => {
  upload.single('gambar')(req, res, (err) => {
    if (!err) return next();
    const pesan =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran gambar maksimal 2 MB.'
        : err.message || 'Upload gambar gagal.';
    return res.status(400).send(renderValidationErrorPage([pesan]));
  });
};

const cekAdmin = (req, res, next) => {
  if (req.session && req.session.isAdmin) return next();
  return res.redirect('/admin/login');
};

function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parsePositiveId(raw) {
  const str = String(raw ?? '');
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 && num <= PG_INT_MAX ? num : null;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderValidationErrorPage(errors) {
  return `
    <div style="font-family:sans-serif;max-width:500px;margin:50px auto;padding:20px;border:1px solid #f87171;background:#fef2f2;border-radius:8px;color:#991b1b;">
      <h3>Validasi Input Gagal</h3>
      <ul>${errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>
      <a href="javascript:history.back()">&larr; Kembali ke Form</a>
    </div>
  `;
}

function hapusFileUpload(file) {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
}

function hapusGambarLama(gambarPath) {
  if (typeof gambarPath !== 'string' || !gambarPath.startsWith('/uploads/')) return;
  const filePath = path.join(uploadsDir, path.basename(gambarPath));
  if (fs.existsSync(filePath)) {
    fs.unlink(filePath, () => {});
  }
}

// Helper Sanitasi & Validasi Input Server-Side
function validasiDanSanitasiProduk(body = {}) {
  const bersihkanTeks = (teks) =>
    typeof teks === 'string'
      ? teks.trim().replace(/<[^>]*>/g, '')
      : '';

  const nama = bersihkanTeks(body.nama);
  const kategori = bersihkanTeks(body.kategori);
  const keunggulan = bersihkanTeks(body.keunggulan);
  const status_stok = bersihkanTeks(body.status_stok) || 'Tersedia';
  const hargaAngka = Number(body.harga);

  const errors = [];
  if (!nama || nama.length < 2) {
    errors.push('Nama produk wajib diisi minimal 2 karakter.');
  }
  if (!kategori) {
    errors.push('Kategori produk wajib diisi.');
  }
  if (
    body.harga === undefined ||
    String(body.harga).trim() === '' ||
    !Number.isInteger(hargaAngka) ||
    hargaAngka <= 0 ||
    hargaAngka > PG_INT_MAX
  ) {
    errors.push('Harga harus berupa angka bulat positif maksimal Rp 2.147.483.647.');
  }
  if (!VALID_STOK.has(status_stok)) {
    errors.push('Status stok tidak valid. Pilihan: Tersedia atau Habis.');
  }

  return {
    errors,
    data: { nama, kategori, harga: hargaAngka, keunggulan, status_stok },
  };
}

// ================= ROUTE LOGIN =================
router.get('/admin/login', (req, res) => {
  res.render('admin-login', { error: null });
});

router.post('/admin/login', (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    return res.status(400).render('admin-login', { error: 'Username dan password wajib diisi!' });
  }

  const validUser = process.env.ADMIN_USERNAME;
  const validPass = process.env.ADMIN_PASSWORD;

  if (!validUser || !validPass) {
    return res.status(500).render('admin-login', {
      error: 'Kredensial admin belum dikonfigurasi di file .env.',
    });
  }

  if (safeCompare(username, validUser) && safeCompare(password, validPass)) {
    req.session.isAdmin = true;
    return res.redirect('/admin/dashboard');
  }

  return res.status(401).render('admin-login', { error: 'Username atau password salah!' });
});

// ================= ROUTE LOGOUT =================
router.get('/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.redirect('/');
  });
});

// ================= ROUTE CRUD WEB ADMIN =================
router.get('/admin/dashboard', cekAdmin, async (req, res) => {
  try {
    const produk = await Product.findAll({ order: [['id', 'DESC']] });
    return res.render('admin', { action: 'dashboard', produk });
  } catch (error) {
    console.error('[Admin Dashboard Error]', error);
    return res.status(500).send('Terjadi kesalahan server saat memuat dashboard.');
  }
});

router.get('/admin/pesanan', cekAdmin, async (req, res) => {
  try {
    const pesanan = await Order.findAll({ order: [['id', 'DESC']] });
    return res.render('admin', { action: 'pesanan', pesanan });
  } catch (error) {
    console.error('[Admin Pesanan Error]', error);
    return res.status(500).send('Terjadi kesalahan server saat memuat daftar pesanan.');
  }
});

router.post('/admin/pesanan/:id/status/:status', cekAdmin, async (req, res) => {
  try {
    const orderId = parsePositiveId(req.params.id);
    const status = typeof req.params.status === 'string' ? req.params.status.trim() : '';

    if (!orderId) {
      return res.status(400).send('ID pesanan tidak valid.');
    }
    if (!VALID_ORDER_STATUS.has(status)) {
      return res.status(400).send('Status pesanan tidak valid.');
    }

    const pesanan = await Order.findByPk(orderId);
    if (!pesanan) {
      return res.status(404).send('Pesanan tidak ditemukan.');
    }

    await pesanan.update({ status_pesanan: status });
    return res.redirect('/admin/pesanan');
  } catch (error) {
    console.error('[Admin Update Status Error]', error);
    return res.status(500).send('Terjadi kesalahan server saat memperbarui status pesanan.');
  }
});

router.get('/admin/tambah', cekAdmin, (req, res) => {
  res.render('admin', { action: 'tambah' });
});

router.post('/admin/tambah', cekAdmin, handleUploadGambar, async (req, res) => {
  try {
    const { errors, data } = validasiDanSanitasiProduk(req.body);
    if (errors.length > 0) {
      hapusFileUpload(req.file);
      return res.status(400).send(renderValidationErrorPage(errors));
    }

    const gambar = req.file ? '/uploads/' + req.file.filename : null;
    await Product.create({ ...data, gambar });
    return res.redirect('/admin/dashboard');
  } catch (error) {
    hapusFileUpload(req.file);
    console.error('[Admin Tambah Produk Error]', error);
    return res.status(500).send('Terjadi kesalahan pada server saat menyimpan produk.');
  }
});

router.get('/admin/edit/:id', cekAdmin, async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      return res.status(400).send('ID produk tidak valid.');
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.status(404).send('Produk tidak ditemukan.');
    }

    return res.render('admin', { action: 'edit', product });
  } catch (error) {
    console.error('[Admin Form Edit Error]', error);
    return res.status(500).send('Terjadi kesalahan server saat membuka form edit.');
  }
});

router.post('/admin/edit/:id', cekAdmin, handleUploadGambar, async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      hapusFileUpload(req.file);
      return res.status(400).send('ID produk tidak valid.');
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      hapusFileUpload(req.file);
      return res.status(404).send('Produk tidak ditemukan.');
    }

    const { errors, data } = validasiDanSanitasiProduk(req.body);
    if (errors.length > 0) {
      hapusFileUpload(req.file);
      return res.status(400).send(renderValidationErrorPage(errors));
    }

    const gambarLama = product.gambar;
    const gambarBaru = req.file ? '/uploads/' + req.file.filename : gambarLama;

    await product.update({ ...data, gambar: gambarBaru });

    if (req.file && gambarLama && gambarLama !== gambarBaru) {
      hapusGambarLama(gambarLama);
    }

    return res.redirect('/admin/dashboard');
  } catch (error) {
    hapusFileUpload(req.file);
    console.error('[Admin Update Produk Error]', error);
    return res.status(500).send('Terjadi kesalahan pada server saat memperbarui produk.');
  }
});

router.post('/admin/hapus/:id', cekAdmin, async (req, res) => {
  try {
    const productId = parsePositiveId(req.params.id);
    if (!productId) {
      return res.status(400).send('ID produk tidak valid.');
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      return res.redirect('/admin/dashboard');
    }

    const gambarLama = product.gambar;
    await product.destroy();
    hapusGambarLama(gambarLama);

    return res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('[Admin Hapus Produk Error]', error);
    return res.status(500).send('Terjadi kesalahan pada server saat menghapus produk.');
  }
});

module.exports = router;