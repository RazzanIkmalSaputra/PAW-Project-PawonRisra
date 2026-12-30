const validateChatInput = (req, res, next) => {
  const body = req && req.body && typeof req.body === 'object' ? req.body : {};
  const { message } = body;
  const requestId = req && (req.requestId || (req.headers && req.headers['x-request-id']));

  if (!message || typeof message !== 'string' || message.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Pesan tidak boleh kosong.',
      ...(requestId ? { requestId } : {}),
    });
  }

  req.body.message = message.trim();
  return next();
};

module.exports = validateChatInput;