import { describe, it, expect, vi } from 'vitest';
const validateChatInput = require('../../../middlewares/validateChatInput.middleware');

describe('Unit Test - Middleware validateChatInput', () => {
  it('harus memanggil next() jika pesan chat valid', () => {
    const req = { body: { message: 'Halo, keripik singkong ready?' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('harus mengembalikan status 400 jika pesan kosong atau hanya spasi', () => {
    const req = { body: { message: '   ' } };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Pesan tidak boleh kosong.',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('harus mengembalikan status 400 jika properti message tidak dikirim', () => {
    const req = { body: {} };
    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    validateChatInput(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
});