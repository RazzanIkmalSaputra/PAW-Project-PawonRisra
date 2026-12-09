import { describe, it, expect, vi, beforeEach } from 'vitest';
const Produk = require('../../../models/product.model');
const { genAI } = require('../../../config/gemini');
const geminiService = require('../../../services/gemini.service');
const { mockProducts } = require('../../fixtures/products');

describe('Unit Test - Gemini Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('harus menghasilkan balasan AI berdasarkan daftar produk dari database', async () => {
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(genAI, 'getGenerativeModel').mockReturnValue({
      startChat: vi.fn().mockReturnValue({
        sendMessage: vi.fn().mockResolvedValue({
          response: { text: () => 'Keripik Singkong Pedas harganya Rp10.000.' },
        }),
      }),
    });

    const hasil = await geminiService.generateChatResponse('Berapa harga keripik singkong?');

    expect(Produk.findAll).toHaveBeenCalledOnce();
    expect(hasil).toBe('Keripik Singkong Pedas harganya Rp10.000.');
  });

  it('harus melempar error jika layanan Gemini gagal merespons', async () => {
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(genAI, 'getGenerativeModel').mockImplementation(() => {
      throw new Error('503 Service Unavailable');
    });

    await expect(geminiService.generateChatResponse('Halo')).rejects.toThrow(
      'Gagal memproses respons dari AI Assistant.'
    );
  });
});