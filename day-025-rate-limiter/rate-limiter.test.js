const test = require('node:test');
const assert = require('node:assert');
const { createRateLimiter } = require('./rate-limiter');

// Fake clock: sleep just advances time.
function fakeClock() {
  const c = { t: 0, slept: [] };
  c.now = () => c.t;
  c.sleep = async (ms) => { c.slept.push(ms); c.t += ms; };
  return c;
}

test('rejects bad options', () => {
  assert.throws(() => createRateLimiter({}), /perSecond/);
  assert.throws(() => createRateLimiter({ perSecond: 0 }), /perSecond/);
  assert.throws(() => createRateLimiter({ perSecond: 1.5 }), /perSecond/);
  assert.throws(() => createRateLimiter({ perSecond: 1, intervalMs: 0 }), /intervalMs/);
});

test('calls under the limit start without waiting', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 3, now: c.now, sleep: c.sleep });
  const r = await Promise.all([1, 2, 3].map((n) => l.schedule(async () => n)));
  assert.deepStrictEqual(r, [1, 2, 3]);
  assert.deepStrictEqual(c.slept, []);
});

test('no more than N calls start per window', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 2, now: c.now, sleep: c.sleep });
  const startTimes = [];
  await Promise.all(Array.from({ length: 5 }, () =>
    l.schedule(async () => { startTimes.push(c.t); })));
  assert.deepStrictEqual(startTimes, [0, 0, 1000, 1000, 2000]);
});

test('keeps call order', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 1, now: c.now, sleep: c.sleep });
  const order = [];
  await Promise.all(['a', 'b', 'c'].map((x) => l.schedule(async () => { order.push(x); })));
  assert.deepStrictEqual(order, ['a', 'b', 'c']);
});

test('a failing call rejects only its own promise', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 1, now: c.now, sleep: c.sleep });
  const bad = l.schedule(async () => { throw new Error('boom'); });
  const good = l.schedule(async () => 'ok');
  await assert.rejects(bad, /boom/);
  assert.strictEqual(await good, 'ok');
});

test('synchronous throw is also captured', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 1, now: c.now, sleep: c.sleep });
  await assert.rejects(l.schedule(() => { throw new Error('sync'); }), /sync/);
});

test('custom interval is respected', async () => {
  const c = fakeClock();
  const l = createRateLimiter({ perSecond: 1, intervalMs: 250, now: c.now, sleep: c.sleep });
  const times = [];
  await Promise.all([0, 1, 2].map(() => l.schedule(async () => { times.push(c.t); })));
  assert.deepStrictEqual(times, [0, 250, 500]);
});

test('works with the real clock', async () => {
  const l = createRateLimiter({ perSecond: 2, intervalMs: 50 });
  const t0 = Date.now();
  await Promise.all([1, 2, 3].map(() => l.schedule(async () => 1)));
  assert.ok(Date.now() - t0 >= 45, 'third call should wait for the next window');
  assert.strictEqual(l.pending(), 0);
});
