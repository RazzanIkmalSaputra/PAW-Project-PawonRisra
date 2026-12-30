import { describe, it, expect, vi, beforeEach } from 'vitest';
const request = require('supertest');
const app = require('../../server');
const Produk = require('../../models/product.model');
const { model } = require('../../config/gemini');
const { mockProducts } = require('../fixtures/products');

describe('Integration Test - Endpoint Fitur Chat AI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/chat dengan pesan valid harus mengembalikan respons AI (200)', async () => {
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(model, 'startChat').mockReturnValue({
      sendMessage: vi.fn().mockResolvedValue({
        response: { text: () => 'Halo! Kami punya Keripik Singkong Pedas dan Kacang Bawang.' },
      }),
    });

    const res = await request(app).post('/api/chat').send({ message: 'Ada camilan apa saja?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reply).toContain('Keripik Singkong Pedas');
  });

  it('POST /api/chat dengan pesan kosong harus ditolak middleware (400)', async () => {
    const res = await request(app).post('/api/chat').send({ message: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Pesan tidak boleh kosong.');
  });

  it('POST /api/chat saat Gemini gagal harus mengembalikan error 502', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(model, 'startChat').mockImplementation(() => {
      throw new Error('Service Unavailable');
    });

    const res = await request(app).post('/api/chat').send({ message: 'Ada keripik?' });

    // Sesuaikan ke 500 jika controllers/chat.controller.js belum memakai status 502
    expect(res.status).toBe(502);
    expect(res.body.success).toBe(false);
  });
});