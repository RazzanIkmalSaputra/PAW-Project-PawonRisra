const express = require('express');
const router = express.Router();
const Product = require('../models/product.model');
const Order = require('../models/order.model');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

if (!fs.existsSync('./uploads')) {
    fs.mkdirSync('./uploads');
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, './uploads'); },
    filename: function (req, file, cb) { cb(null, Date.now() + path.extname(file.originalname)); }
});
const upload = multer({ storage: storage });

const cekAdmin = (req, res, next) => {
    if (req.session && req.session.isAdmin) next();
    else res.redirect('/admin/login');
};

// Helper Sanitasi & Validasi Input Server-Side
function validasiDanSanitasiProduk(body) {
    const bersihkanTeks = (teks) =>
        typeof teks === 'string'
            ? teks.trim().replace(/<[^>]*>/g, '') // Hilangkan spasi tepi & tag HTML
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
        hargaAngka > 2147483647
    ) {
        errors.push('Harga harus berupa angka bulat positif maksimal Rp 2.147.483.647.');
    }

    return {
        errors,
        data: { nama, kategori, harga: hargaAngka, keunggulan, status_stok }
    };
}

// ================= ROUTE LOGIN =================
router.get('/admin/login', (req, res) => {
    res.render('admin-login', { error: null });
});

router.post('/admin/login', (req, res) => {
    const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!username || !password) {
        return res.status(400).render('admin-login', { error: 'Username dan password wajib diisi!' });
    }

    if (username === 'admin' && password === 'risra123') {
        req.session.isAdmin = true;
        res.redirect('/admin/dashboard');
    } else {
        res.status(401).render('admin-login', { error: 'Username atau password salah!' });
    }
});

// ================= ROUTE LOGOUT =================
router.get('/admin/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// ================= ROUTE CRUD WEB ADMIN =================
router.get('/admin/dashboard', cekAdmin, async (req, res) => {
    const produk = await Product.findAll({ order: [['id', 'DESC']] });
    res.render('admin', { action: 'dashboard', produk });
});

router.get('/admin/pesanan', cekAdmin, async (req, res) => {
    const pesanan = await Order.findAll({ order: [['id', 'DESC']] });
    res.render('admin', { action: 'pesanan', pesanan });
});

router.get('/admin/pesanan/:id/status/:status', cekAdmin, async (req, res) => {
    const pesanan = await Order.findByPk(req.params.id);
    if (pesanan) {
        await pesanan.update({ status_pesanan: req.params.status });
    }
    res.redirect('/admin/pesanan');
});

router.get('/admin/tambah', cekAdmin, (req, res) => {
    res.render('admin', { action: 'tambah' });
});

router.post('/admin/tambah', cekAdmin, upload.single('gambar'), async (req, res) => {
    try {
        const { errors, data } = validasiDanSanitasiProduk(req.body);
        if (errors.length > 0) {
            return res.status(400).send(`
                <div style="font-family:sans-serif;max-width:500px;margin:50px auto;padding:20px;border:1px solid #f87171;background:#fef2f2;border-radius:8px;color:#991b1b;">
                    <h3>Validasi Input Gagal</h3>
                    <ul>${errors.map(e => `<li>${e}</li>`).join('')}</ul>
                    <a href="javascript:history.back()">&larr; Kembali ke Form</a>
                </div>
            `);
        }

        const gambar = req.file ? '/uploads/' + req.file.filename : null;
        await Product.create({ ...data, gambar });
        res.redirect('/admin/dashboard');
    } catch (error) {
        res.status(500).send('Terjadi kesalahan pada server saat menyimpan produk.');
    }
});

router.get('/admin/edit/:id', cekAdmin, async (req, res) => {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).send('Produk tidak ditemukan');
    res.render('admin', { action: 'edit', product });
});

router.post('/admin/edit/:id', cekAdmin, upload.single('gambar'), async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.status(404).send('Produk tidak ditemukan');

        const { errors, data } = validasiDanSanitasiProduk(req.body);
        if (errors.length > 0) {
            return res.status(400).send(`
                <div style="font-family:sans-serif;max-width:500px;margin:50px auto;padding:20px;border:1px solid #f87171;background:#fef2f2;border-radius:8px;color:#991b1b;">
                    <h3>Validasi Input Gagal</h3>
                    <ul>${errors.map(e => `<li>${e}</li>`).join('')}</ul>
                    <a href="javascript:history.back()">&larr; Kembali ke Form</a>
                </div>
            `);
        }

        let gambar = product.gambar;
        if (req.file) gambar = '/uploads/' + req.file.filename;

        await product.update({ ...data, gambar });
        res.redirect('/admin/dashboard');
    } catch (error) {
        res.status(500).send('Terjadi kesalahan pada server saat memperbarui produk.');
    }
});

router.get('/admin/hapus/:id', cekAdmin, async (req, res) => {
    const product = await Product.findByPk(req.params.id);
    if (product) await product.destroy();
    res.redirect('/admin/dashboard');
});

module.exports = router;