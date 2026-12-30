const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const productController = require('../controllers/Product.controller');

function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const requireAdminOrApiKey = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    return next();
  }

  const apiKey = req.headers['x-api-key'];
  if (process.env.ADMIN_API_KEY && safeCompare(apiKey, process.env.ADMIN_API_KEY)) {
    return next();
  }

  return res.status(401).json({
    sukses: false,
    pesan: 'Akses ditolak. Login admin atau header x-api-key yang valid diperlukan.',
  });
};

// Rute REST API CRUD Database (mounted di /api melalui routes/index.js)
router.get('/produk', productController.getAllProductsAPI);
router.get('/produk/:id', productController.getProductByIdAPI);
router.post('/produk', requireAdminOrApiKey, productController.createProductAPI);
router.put('/produk/:id', requireAdminOrApiKey, productController.updateProductAPI);
router.delete('/produk/:id', requireAdminOrApiKey, productController.deleteProductAPI);

module.exports = router;