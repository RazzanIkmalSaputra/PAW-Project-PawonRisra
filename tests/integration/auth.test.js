import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../server');
const Product = require('../../models/product.model');
const { mockProducts, adminCredentials } = require('../fixtures/products');

describe('Integration Test - Autentikasi & Dashboard Admin', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /admin/login dengan kredensial benar harus redirect ke /admin/dashboard', async () => {
    const res = await request(app)
      .post('/admin/login')
      .type('form')
      .send(adminCredentials.valid);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/admin/dashboard');
  });

  it('POST /admin/login dengan password salah harus menampilkan pesan error', async () => {
    const res = await request(app)
      .post('/admin/login')
      .type('form')
      .send(adminCredentials.invalid);

    expect(res.status).toBe(200);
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
});