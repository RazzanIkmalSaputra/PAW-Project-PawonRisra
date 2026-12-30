import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../server');
const Product = require('../../models/product.model');
const Order = require('../../models/order.model');
const { mockProducts } = require('../fixtures/products');

describe('Integration Test - Endpoint API Produk & Checkout', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/produk harus mengembalikan status 200 dan list produk', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(mockProducts);

    const res = await request(app).get('/api/produk');

    expect(res.status).toBe(200);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data).toHaveLength(2);
  });

  it('POST /api/produk harus menambahkan produk baru lewat endpoint API', async () => {
    const payload = { nama: 'Basreng Pedas', kategori: 'Camilan', harga: 15000, keunggulan: 'Daun jeruk' };
    vi.spyOn(Product, 'create').mockResolvedValue({ id: 3, ...payload });

    const res = await request(app)
      .post('/api/produk')
      .set('x-api-key', process.env.ADMIN_API_KEY)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.sukses).toBe(true);
    expect(res.body.data.nama).toBe('Basreng Pedas');
  });

  it('GET /api/produk/999 harus mengembalikan 404 saat produk tidak ada', async () => {
    vi.spyOn(Product, 'findByPk').mockResolvedValue(null);

    const res = await request(app).get('/api/produk/999');

    expect(res.status).toBe(404);
    expect(res.body.pesan).toBe('Produk tidak ditemukan');
  });

  it('POST /api/checkout harus menyimpan pesanan ke database dan mengembalikan success true', async () => {
    vi.spyOn(Order, 'create').mockResolvedValue({ id: 1 });

    const res = await request(app).post('/api/checkout').send({
      nama_pelanggan: 'Jamila',
      alamat: 'Jl. Brawijaya No. 10, Bantul',
      detail_pesanan: '1. Keripik Singkong Pedas (2x) = Rp 20.000',
      total_harga: 20000,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});