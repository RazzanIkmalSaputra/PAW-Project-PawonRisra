import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../server');
const Product = require('../../models/product.model');
const { mockProducts, adminCredentials } = require('../fixtures/products');

describe('Integration Test - Autentikasi & Dashboard Admin', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.ADMIN_USERNAME = adminCredentials.valid.username;
    process.env.ADMIN_PASSWORD = adminCredentials.valid.password;
  });

  it('POST /admin/login dengan kredensial benar harus redirect ke /admin/dashboard', async () => {
    const res = await request(app)
      .post('/admin/login')
      .type('form')
      .send(adminCredentials.valid);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/dashboard');
  });

  it('POST /admin/login dengan input kosong harus mengembalikan 400', async () => {
    const res = await request(app)
      .post('/admin/login')
      .type('form')
      .send({ username: '', password: '' });

    expect(res.status).toBe(400);
    expect(res.text).toContain('Username dan password wajib diisi!');
  });

  it('POST /admin/login dengan password salah harus mengembalikan 401 dan pesan error', async () => {
    const res = await request(app)
      .post('/admin/login')
      .type('form')
      .send(adminCredentials.invalid);

    expect(res.status).toBe(401);
    expect(res.text).toContain('Username atau password salah!');
  });

  it('GET /admin/dashboard tanpa login harus ditolak dan redirect ke /admin/login', async () => {
    const res = await request(app).get('/admin/dashboard');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/login');
  });

  it('GET /admin/dashboard setelah login sukses harus menampilkan halaman manajemen produk', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(mockProducts);
    const agent = request.agent(app);

    await agent.post('/admin/login').type('form').send(adminCredentials.valid);
    const res = await agent.get('/admin/dashboard');

    expect(res.status).toBe(200);
    expect(res.text).toContain('Manajemen Produk');
    expect(res.text).toContain('Keripik Singkong Pedas');
  });

  it('POST /api/produk tanpa login atau API key harus ditolak (401)', async () => {
    const res = await request(app)
      .post('/api/produk')
      .send({ nama: 'Tes Produk', kategori: 'Keripik', harga: 10000, keunggulan: 'Renyah' });

    expect(res.status).toBe(401);
    expect(res.body.sukses).toBe(false);
  });
});