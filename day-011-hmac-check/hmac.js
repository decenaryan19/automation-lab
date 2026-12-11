'use strict';
const crypto = require('crypto');

// Compute the hex HMAC of a raw body.
function sign(rawBody, secret, algorithm = 'sha256') {
  return crypto.createHmac(algorithm, secret).update(rawBody).digest('hex');
}

// Accepts "abc123", "sha256=abc123" (GitHub style) and is case-insensitive.
function parseSignature(header) {
  if (typeof header !== 'string') return null;
  let value = header.trim();
  const eq = value.indexOf('=');
  if (eq !== -1) value = value.slice(eq + 1).trim();
  return /^[0-9a-fA-F]+$/.test(value) ? value.toLowerCase() : null;
}

// Returns { valid, reason }. Never throws on bad input.
// Optional timestamp check (seconds) guards against replayed requests.
function verifySignature({ rawBody, signature, secret, algorithm = 'sha256', timestamp, toleranceSec, now = Date.now() }) {
  if (!secret) return { valid: false, reason: 'missing_secret' };
  if (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody)) return { valid: false, reason: 'missing_body' };
  const given = parseSignature(signature);
  if (!given) return { valid: false, reason: 'missing_or_malformed_signature' };
  if (toleranceSec !== undefined) {
    const ts = Number(timestamp);
    if (!Number.isFinite(ts)) return { valid: false, reason: 'missing_timestamp' };
    if (Math.abs(now / 1000 - ts) > toleranceSec) return { valid: false, reason: 'timestamp_out_of_range' };
  }
  const expected = Buffer.from(sign(rawBody, secret, algorithm), 'hex');
  const actual = Buffer.from(given, 'hex');
  if (expected.length !== actual.length) return { valid: false, reason: 'signature_mismatch' };
  return crypto.timingSafeEqual(expected, actual)
    ? { valid: true, reason: 'ok' }
    : { valid: false, reason: 'signature_mismatch' };
}

module.exports = { sign, parseSignature, verifySignature };

// n8n Code node ("Run Once for All Items"), after a Webhook node with "Raw Body" on:
//   const item = $input.first();
//   const raw = item.binary ? Buffer.from(item.binary.data.data, 'base64').toString('utf8') : JSON.stringify(item.json.body);
//   const r = verifySignature({ rawBody: raw, signature: item.json.headers['x-signature'], secret: $env.WEBHOOK_SECRET });
//   return [{ json: r }];  // then an IF node on {{$json.valid}}; false branch -> Respond 401
// Paste sign, parseSignature and verifySignature above that code (the crypto module is available in n8n self-hosted
// when NODE_FUNCTION_ALLOW_BUILTIN=crypto is set).
