const test = require('node:test');
const assert = require('node:assert');
const { withRetry, backoffDelay, parseRetryAfter, RETRY_STATUS } = require('./retry');

const noSleep = () => { const d = []; const f = async (ms) => { d.push(ms); }; f.delays = d; return f; };

test('RETRY_STATUS: 429 and 5xx only', () => {
  for (const s of [429, 500, 502, 503, 599]) assert.ok(RETRY_STATUS(s), s);
  for (const s of [200, 201, 400, 401, 404, 422]) assert.ok(!RETRY_STATUS(s), s);
});

test('backoffDelay doubles and caps', () => {
  assert.strictEqual(backoffDelay(0, { baseMs: 100 }), 100);
  assert.strictEqual(backoffDelay(1, { baseMs: 100 }), 200);
  assert.strictEqual(backoffDelay(3, { baseMs: 100 }), 800);
  assert.strictEqual(backoffDelay(10, { baseMs: 100, maxMs: 1000 }), 1000);
  assert.strictEqual(backoffDelay(0, { retryAfterMs: 2500 }), 2500);
  assert.strictEqual(backoffDelay(0, { retryAfterMs: 99999, maxMs: 5000 }), 5000);
});

test('parseRetryAfter: seconds, date, junk', () => {
  assert.strictEqual(parseRetryAfter('2'), 2000);
  assert.strictEqual(parseRetryAfter(3), 3000);
  assert.strictEqual(parseRetryAfter('Wed, 21 Oct 2026 07:28:05 GMT', Date.parse('Wed, 21 Oct 2026 07:28:00 GMT')), 5000);
  assert.strictEqual(parseRetryAfter('Wed, 21 Oct 2026 07:28:00 GMT', Date.parse('Thu, 22 Oct 2026 07:28:00 GMT')), 0);
  assert.strictEqual(parseRetryAfter('soon'), null);
  assert.strictEqual(parseRetryAfter(undefined), null);
  assert.strictEqual(parseRetryAfter(''), null);
});

test('returns first success without sleeping', async () => {
  const s = noSleep();
  let calls = 0;
  const res = await withRetry(async () => { calls++; return { status: 200 }; }, { sleepFn: s });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(calls, 1);
  assert.deepStrictEqual(s.delays, []);
});

test('retries 503 then succeeds, with exponential delays', async () => {
  const s = noSleep();
  const seq = [503, 502, 200];
  let i = 0;
  const res = await withRetry(async () => ({ status: seq[i++] }), { baseMs: 100, sleepFn: s });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(s.delays, [100, 200]);
});

test('does not retry 4xx other than 429', async () => {
  const s = noSleep();
  let calls = 0;
  const res = await withRetry(async () => { calls++; return { status: 404 }; }, { sleepFn: s });
  assert.strictEqual(res.status, 404);
  assert.strictEqual(calls, 1);
});

test('honors Retry-After on 429', async () => {
  const s = noSleep();
  const seq = [{ status: 429, headers: { 'retry-after': '2' } }, { status: 200 }];
  let i = 0;
  await withRetry(async () => seq[i++], { sleepFn: s });
  assert.deepStrictEqual(s.delays, [2000]);
});

test('gives back the last response when retries run out', async () => {
  const s = noSleep();
  let calls = 0;
  const res = await withRetry(async () => { calls++; return { status: 500 }; }, { retries: 2, baseMs: 10, sleepFn: s });
  assert.strictEqual(res.status, 500);
  assert.strictEqual(calls, 3);
  assert.deepStrictEqual(s.delays, [10, 20]);
});

test('retries thrown network errors, then rethrows when exhausted', async () => {
  const s = noSleep();
  let calls = 0;
  const ok = await withRetry(async () => { if (calls++ < 1) throw new Error('ECONNRESET'); return { status: 200 }; }, { baseMs: 5, sleepFn: s });
  assert.strictEqual(ok.status, 200);
  await assert.rejects(
    withRetry(async () => { throw new Error('boom'); }, { retries: 1, sleepFn: noSleep() }),
    /boom/
  );
});

test('onRetry gets attempt, delay and status', async () => {
  const events = [];
  const seq = [500, 200];
  let i = 0;
  await withRetry(async () => ({ status: seq[i++] }), { baseMs: 50, sleepFn: noSleep(), onRetry: (e) => events.push(e) });
  assert.deepStrictEqual(events, [{ attempt: 1, delay: 50, status: 500, error: undefined }]);
});
