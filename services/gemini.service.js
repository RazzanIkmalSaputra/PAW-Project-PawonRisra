const { genAI } = require('../config/gemini');
const Produk = require('../models/product.model');

// Urutan model: yang pertama dicoba dulu, sisanya cadangan
const MODELS = [
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
];

const MAX_RETRY = 2;        // percobaan per model untuk error sementara
const RETRY_DELAY_MS = 1500;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const isTemporaryError = (error) => [429, 500, 503].includes(error.status);

const generateChatResponse = async (userMessage) => {
    try {
        // Mendeteksi otomatis sumber data produk
        let products = [];
        if (typeof Produk.findAll === 'function') {
            products = await Produk.findAll();
        } else if (Array.isArray(Produk)) {
            products = Produk;
        } else if (typeof Produk === 'object') {
            const key = Object.keys(Produk)[0];
            products = Array.isArray(Produk[key]) ? Produk[key] : [];
        }

        // Memformat data produk agar mudah dipahami AI
        const productData = products && products.length > 0
            ? products.map(p => `- ${p.nama}: Rp${p.harga} (Kategori: ${p.kategori}). Detail: ${p.keunggulan}`).join('\n')
            : 'Belum ada produk.';

        // System Prompt / Guardrail untuk membatasi topik AI
        const systemInstruction = `
            Kamu adalah AI Assistant yang ramah untuk aplikasi web toko Pawon Risra.
            Tugas utamamu HANYA memberikan informasi terkait produk camilan yang ada di aplikasi.
            
            Berikut adalah data produk yang tersedia saat ini:
            ${productData}

            ATURAN KETAT:
1. Jika pengguna bertanya di luar konteks produk di atas, TOLAK secara sopan dan arahkan pengguna kembali ke topik camilan Pawon Risra.
2. Berikan jawaban yang singkat, padat, dan ramah.
        `;

        let lastError;

        // Coba tiap model; kalau gagal, pindah ke model cadangan
        for (const modelName of MODELS) {
            const model = genAI.getGenerativeModel({ model: modelName });

            for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
                try {
                    const startTime = Date.now(); // Mulai hitung waktu (ms)

                    const chat = model.startChat({
                        history: [
                            { role: "user", parts: [{ text: systemInstruction }] },
                            { role: "model", parts: [{ text: "Baik, saya mengerti. Saya hanya akan menjawab seputar produk Pawon Risra." }] }
                        ],
                    });

                    const result = await chat.sendMessage(userMessage);
                    const latencyMs = Date.now() - startTime; // Hitung total waktu respons

                    // Ambil data penggunaan token dari respons Gemini API
                    const usage = result.response.usageMetadata;

                    console.log('\n=== LOG EVALUASI AI (WEEK 13) ===');
                    console.log(`Model Aktif   : ${modelName}`);
                    console.log(`Prompt        : "${userMessage}"`);
                    console.log(`Latency       : ${latencyMs} ms`);
                    if (usage) {
                        console.log(`Input Token   : ${usage.promptTokenCount}`);
                        console.log(`Output Token  : ${usage.candidatesTokenCount}`);
                        console.log(`Total Token   : ${usage.totalTokenCount}`);
                    } else {
                        console.log('Info Token    : Tidak tersedia dari provider');
                    }
                    console.log('=================================\n');

                    return result.response.text();
                } catch (error) {
                    lastError = error;
                    console.error(`Model ${modelName} gagal (percobaan ${attempt}): ${error.status || ''} ${error.message}`);

                    // Error permanen (404, 400, 403): langsung ganti model
                    if (!isTemporaryError(error)) break;

                    // Error sementara (503/429/500): tunggu lalu coba lagi
                    if (attempt < MAX_RETRY) await sleep(RETRY_DELAY_MS * attempt);
                }
            }
            console.error('Pindah ke model cadangan berikutnya...');
        }

        throw lastError;

    } catch (error) {
        console.error('Error in Gemini Service:', error);
        throw new Error('Gagal memproses respons dari AI Assistant.');
    }
};

module.exports = { generateChatResponse };