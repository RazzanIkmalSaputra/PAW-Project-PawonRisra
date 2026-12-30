import { describe, it, expect, vi, beforeEach } from 'vitest';
const Produk = require('../../../models/product.model');
const { model } = require('../../../config/gemini');
const geminiService = require('../../../services/gemini.service');
const { mockProducts } = require('../../fixtures/products');

describe('Unit Test - Gemini Service', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('harus menghasilkan balasan AI berdasarkan daftar produk dari database', async () => {
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(model, 'startChat').mockReturnValue({
      sendMessage: vi.fn().mockResolvedValue({
        response: { text: () => 'Keripik Singkong Pedas harganya Rp10.000.' },
      }),
    });

    const hasil = await geminiService.generateChatResponse('Berapa harga keripik singkong?');

    expect(Produk.findAll).toHaveBeenCalledOnce();
    expect(hasil).toBe('Keripik Singkong Pedas harganya Rp10.000.');
  });

  it('harus melakukan retry satu kali jika Gemini mengembalikan error status 503', async () => {
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    const startChatSpy = vi
      .spyOn(model, 'startChat')
      .mockImplementationOnce(() => {
        const err = new Error('503 Service Unavailable');
        err.status = 503;
        throw err;
      })
      .mockReturnValueOnce({
        sendMessage: vi.fn().mockResolvedValue({
          response: { text: () => 'Keripik Singkong Pedas tersedia.' },
        }),
      });

    const hasil = await geminiService.generateChatResponse('Stok keripik masih ada?');

    expect(startChatSpy).toHaveBeenCalledTimes(2);
    expect(hasil).toBe('Keripik Singkong Pedas tersedia.');
  });

  it('harus melempar error jika layanan Gemini gagal merespons', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(model, 'startChat').mockImplementation(() => {
      throw new Error('503 Service Unavailable');
    });

    await expect(geminiService.generateChatResponse('Halo')).rejects.toThrow(
      'Gagal memproses respons dari AI Assistant.'
    );
  });

  it('harus melempar error jika balasan Gemini kosong', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Produk, 'findAll').mockResolvedValue(mockProducts);
    vi.spyOn(model, 'startChat').mockReturnValue({
      sendMessage: vi.fn().mockResolvedValue({
        response: { text: () => '   ' },
      }),
    });

    await expect(geminiService.generateChatResponse('Halo')).rejects.toThrow(
      'Gagal memproses respons dari AI Assistant.'
    );
  });

  it('harus menolak pesan kosong atau hanya spasi', async () => {
    await expect(geminiService.generateChatResponse('   ')).rejects.toThrow(
      'Pesan tidak boleh kosong.'
    );
  });
});