import { describe, it, expect, vi, beforeEach } from 'vitest';
const Product = require('../../../models/product.model');
const productController = require('../../../controllers/Product.controller');
const { mockProducts } = require('../../fixtures/products');

describe('Unit Test - Product Controller', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('getAllProductsAPI harus mengembalikan daftar produk dari database', async () => {
    vi.spyOn(Product, 'findAll').mockResolvedValue(mockProducts);
    const req = {};
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.getAllProductsAPI(req, res);

    expect(Product.findAll).toHaveBeenCalledOnce();
    expect(res.json).toHaveBeenCalledWith({ sukses: true, data: mockProducts });
  });

  it('getProductByIdAPI harus mengembalikan 400 jika ID produk tidak valid', async () => {
    const req = { params: { id: 'abc' } };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.getProductByIdAPI(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ sukses: false, pesan: 'ID produk tidak valid' });
  });

  it('getProductByIdAPI harus mengembalikan 404 jika ID produk tidak ditemukan', async () => {
    vi.spyOn(Product, 'findByPk').mockResolvedValue(null);
    const req = { params: { id: 999 } };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.getProductByIdAPI(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ sukses: false, pesan: 'Produk tidak ditemukan' });
  });

  it('createProductAPI harus menyimpan produk baru dan mengembalikan status 201', async () => {
    const newItem = { nama: 'Keripik Pisang', kategori: 'Keripik', harga: 12000, keunggulan: 'Manis renyah' };
    vi.spyOn(Product, 'create').mockResolvedValue({ id: 3, ...newItem });

    const req = { body: newItem };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.createProductAPI(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      sukses: true,
      pesan: 'Produk berhasil ditambahkan',
      data: { id: 3, ...newItem },
    });
  });

  it('createProductAPI harus menolak harga di luar batas integer PostgreSQL (400)', async () => {
    const req = {
      body: { nama: 'Keripik Sultan', kategori: 'Keripik', harga: 99999999999, keunggulan: 'Mahal' },
    };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.createProductAPI(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        sukses: false,
        pesan: 'Validasi gagal',
        errors: expect.any(Array),
      })
    );
  });

  it('createProductAPI harus membersihkan tag HTML dari nama produk', async () => {
    const createSpy = vi.spyOn(Product, 'create').mockImplementation(async (data) => ({ id: 4, ...data }));
    const req = {
      body: { nama: '<b>Keripik Singkong Balado</b>', kategori: 'Keripik', harga: 15000, keunggulan: '<i>Pedas</i>' },
    };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.createProductAPI(req, res);

    expect(createSpy).toHaveBeenCalledWith({
      nama: 'Keripik Singkong Balado',
      kategori: 'Keripik',
      harga: 15000,
      keunggulan: 'Pedas',
    });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('updateProductAPI harus memperbarui data produk yang ada', async () => {
    const mockInstance = { ...mockProducts[0], update: vi.fn().mockResolvedValue(true) };
    vi.spyOn(Product, 'findByPk').mockResolvedValue(mockInstance);

    const req = {
      params: { id: 1 },
      body: { nama: 'Keripik Singkong Balado', kategori: 'Keripik', harga: 11000, keunggulan: 'Extra pedas' },
    };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.updateProductAPI(req, res);

    expect(mockInstance.update).toHaveBeenCalledOnce();
    expect(res.json).toHaveBeenCalledWith({
      sukses: true,
      pesan: 'Produk berhasil diperbarui',
      data: mockInstance,
    });
  });

  it('deleteProductAPI harus menghapus produk berdasarkan ID', async () => {
    const mockInstance = { ...mockProducts[0], destroy: vi.fn().mockResolvedValue(true) };
    vi.spyOn(Product, 'findByPk').mockResolvedValue(mockInstance);

    const req = { params: { id: 1 } };
    const res = { json: vi.fn(), status: vi.fn().mockReturnThis() };

    await productController.deleteProductAPI(req, res);

    expect(mockInstance.destroy).toHaveBeenCalledOnce();
    expect(res.json).toHaveBeenCalledWith({
      sukses: true,
      pesan: 'Produk berhasil dihapus',
    });
  });
});