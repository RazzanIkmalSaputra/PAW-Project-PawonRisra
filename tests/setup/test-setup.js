process.env.NODE_ENV = 'test';
process.env.GEMINI_API_KEY = 'dummy-api-key-for-testing';
process.env.SESSION_SECRET = 'test-session-secret';
process.env.COOKIE_SECURE = 'false';
process.env.ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'risra123';
process.env.ADMIN_API_KEY = 'test-admin-api-key';

// Kosongkan agar dotenv.config() tidak menimpa dari .env asli saat npm test berjalan
process.env.TELEGRAM_BOT_TOKEN = '';
process.env.TELEGRAM_CHAT_ID = '';