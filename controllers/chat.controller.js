const geminiService = require('../services/gemini.service');

/**
 * Menangani permintaan chat ke Asisten AI Pawon Risra.
 * @param {import('express').Request} req - Objek request Express berisi `body.message`.
 * @param {import('express').Response} res - Objek response Express.
 * @returns {Promise<import('express').Response>} Respons JSON status chat.
 */
const handleChat = async (req, res) => {
  const rawMessage = req.body && req.body.message;
  const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';

  if (!message) {
    return res.status(400).json({
      success: false,
      requestId: req.requestId,
      message: 'Pesan tidak boleh kosong.'
    });
  }

  try {
    const reply = await geminiService.generateChatResponse(message);
    return res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { reply }
    });
  } catch (error) {
    console.error(JSON.stringify({
      level: 'error',
      request_id: req.requestId,
      handler: 'chat.controller.handleChat',
      reason: error.message
    }));

    return res.status(502).json({
      success: false,
      requestId: req.requestId,
      message: 'Terjadi kesalahan pada server atau layanan Gemini sedang tidak tersedia.'
    });
  }
};

module.exports = { handleChat };