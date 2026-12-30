const crypto = require('crypto');

const metricsState = {
  totalRequests: 0,
  error5xx: 0,
  durationsMs: [],
  byStatus: {}
};

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

/**
 * Middleware pemantau request, X-Request-Id, durasi respons, dan metrik dasar.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requestMonitor(req, res, next) {
  const start = process.hrtime.bigint();
  const requestId = req.get('X-Request-Id') || `req-${crypto.randomBytes(4).toString('hex')}`;
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const status = res.statusCode;

    metricsState.totalRequests += 1;
    metricsState.byStatus[status] = (metricsState.byStatus[status] || 0) + 1;
    if (status >= 500) metricsState.error5xx += 1;

    metricsState.durationsMs.push(durationMs);
    if (metricsState.durationsMs.length > 5000) {
      metricsState.durationsMs.shift();
    }

    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      request_id: requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status,
      response_time_ms: Number(durationMs.toFixed(2))
    }));
  });

  next();
}

function getMetricsSnapshot() {
  const mem = process.memoryUsage();
  return {
    total_request: metricsState.totalRequests,
    error_5xx: metricsState.error5xx,
    http_status: metricsState.byStatus,
    p50_ms: Number(percentile(metricsState.durationsMs, 50).toFixed(2)),
    p95_ms: Number(percentile(metricsState.durationsMs, 95).toFixed(2)),
    p99_ms: Number(percentile(metricsState.durationsMs, 99).toFixed(2)),
    memory_rss_mb: Number((mem.rss / 1024 / 1024).toFixed(2))
  };
}

module.exports = { requestMonitor, getMetricsSnapshot };