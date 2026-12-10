'use strict';
const http = require('node:http');
const fs = require('node:fs');

// Headers that may carry secrets are masked before anything is written to disk.
const SENSITIVE = ['authorization', 'x-api-key', 'cookie', 'x-hub-signature-256'];

function maskHeaders(headers) {
  const out = {};
  for (const [k, v] of Object.entries(headers || {})) {
    out[k] = SENSITIVE.includes(k.toLowerCase()) ? '[redacted]' : v;
  }
  return out;
}

function parseBody(raw, contentType) {
  if (!raw) return null;
  if (/json/i.test(contentType || '')) {
    try { return JSON.parse(raw); } catch (e) { return raw; }
  }
  return raw;
}

// Builds one log entry (one JSON line) for a request.
function buildEntry(req, raw, now = new Date()) {
  return {
    time: now.toISOString(),
    method: req.method,
    url: req.url,
    headers: maskHeaders(req.headers),
    body: parseBody(raw, req.headers && req.headers['content-type']),
  };
}

// Starts a server that answers 200 {"ok":true} and appends each request to logFile (JSON Lines).
function createTester({ logFile, status = 200 } = {}) {
  if (!logFile) throw new Error('logFile is required');
  return http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const entry = buildEntry(req, Buffer.concat(chunks).toString('utf8'));
      fs.appendFileSync(logFile, JSON.stringify(entry) + '\n');
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    });
  });
}

function readLog(logFile) {
  if (!fs.existsSync(logFile)) return [];
  return fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

module.exports = { maskHeaders, parseBody, buildEntry, createTester, readLog };

// CLI: node webhook-tester.js [port] [logfile]
if (require.main === module) {
  const port = Number(process.argv[2]) || 3000;
  const logFile = process.argv[3] || 'webhook-log.jsonl';
  createTester({ logFile }).listen(port, () => console.log(`Listening on :${port}, logging to ${logFile}`));
}
