const http = require('http');

const BASE_URL = process.env.TARGET_URL || 'http://localhost:3000';
const TOTAL_REQUESTS = Number(process.env.REQUESTS || 200);
const CONCURRENCY = Number(process.env.CONCURRENCY || 20);
const ENDPOINTS = ['/health', '/'];

function requestOnce(path) {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    const req = http.get(`${BASE_URL}${path}`, (res) => {
      res.resume();
      res.on('end', () => {
        const ms = Number(process.hrtime.bigint() - start) / 1e6;
        resolve({ status: res.statusCode, ms });
      });
    });
    req.on('error', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      resolve({ status: 'ERR', ms });
    });
  });
}

function pct(values, p) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.max(0, Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1))];
}

async function runEndpoint(path) {
  const durations = [];
  const statuses = {};
  let index = 0;
  const t0 = Date.now();

  async function worker() {
    while (index < TOTAL_REQUESTS) {
      index += 1;
      const r = await requestOnce(path);
      durations.push(r.ms);
      statuses[r.status] = (statuses[r.status] || 0) + 1;
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const elapsedSec = Math.max(0.001, (Date.now() - t0) / 1000);

  return {
    Endpoint: path,
    p50: `${pct(durations, 50).toFixed(1)} ms`,
    p95: `${pct(durations, 95).toFixed(1)} ms`,
    p99: `${pct(durations, 99).toFixed(1)} ms`,
    RPS: (TOTAL_REQUESTS / elapsedSec).toFixed(1),
    'HTTP Status': Object.entries(statuses).map(([k, v]) => `${k}: ${v}`).join(', ')
  };
}

(async () => {
  const rows = [];
  for (const ep of ENDPOINTS) rows.push(await runEndpoint(ep));
  console.table(rows);
})();
