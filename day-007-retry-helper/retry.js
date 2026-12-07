'use strict';

const RETRY_STATUS = (s) => s === 429 || (s >= 500 && s <= 599);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Parse a Retry-After header (seconds or HTTP date) into milliseconds, or null.
function parseRetryAfter(value, now = Date.now()) {
  if (value === undefined || value === null || value === '') return null;
  const s = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Math.round(parseFloat(s) * 1000);
  const t = Date.parse(s);
  if (Number.isNaN(t)) return null;
  return Math.max(0, t - now);
}

// Delay for attempt n (0-based): base * 2^n, capped. Retry-After wins when present.
function backoffDelay(attempt, { baseMs = 500, maxMs = 30000, retryAfterMs = null } = {}) {
  if (retryAfterMs !== null) return Math.min(retryAfterMs, maxMs);
  return Math.min(baseMs * 2 ** attempt, maxMs);
}

// Calls fn() until it returns a non-retryable response or retries run out.
// fn must return { status, headers? }. Network errors (thrown) are retried too.
async function withRetry(fn, opts = {}) {
  const { retries = 3, baseMs = 500, maxMs = 30000, sleepFn = sleep, onRetry } = opts;
  let attempt = 0;
  for (;;) {
    let res;
    let err;
    try {
      res = await fn(attempt);
    } catch (e) {
      err = e;
    }
    const retryable = err ? true : RETRY_STATUS(res.status);
    if (!retryable) return res;
    if (attempt >= retries) {
      if (err) throw err;
      return res; // out of retries: hand back the last response so the caller can log it
    }
    const header = res && res.headers && (res.headers['retry-after'] ?? res.headers['Retry-After']);
    const delay = backoffDelay(attempt, { baseMs, maxMs, retryAfterMs: parseRetryAfter(header) });
    if (onRetry) onRetry({ attempt: attempt + 1, delay, status: res && res.status, error: err });
    await sleepFn(delay);
    attempt++;
  }
}

module.exports = { withRetry, backoffDelay, parseRetryAfter, RETRY_STATUS };

// n8n Code node: paste the functions above, then e.g.
//   const res = await withRetry(() => this.helpers.httpRequest({ url, returnFullResponse: true, ignoreHttpStatusErrors: true }));
// (n8n also has "Retry On Fail" in node settings; use this when you need Retry-After or custom logging.)
