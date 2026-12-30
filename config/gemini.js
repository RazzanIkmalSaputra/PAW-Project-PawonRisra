const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

if (!process.env.GEMINI_API_KEY && process.env.NODE_ENV !== 'test') {
  console.warn('[Gemini Config] GEMINI_API_KEY belum diatur di file .env.');
}

const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: modelName });

module.exports = { model, genAI, modelName };