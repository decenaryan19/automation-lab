const test = require('node:test');
const assert = require('node:assert');
const { makeKey, createStore } = require('./idempotency');

test('uses explicit id when present', () => {
  assert.strictEqual(makeKey({ id: 'evt_1', a: 1 }), 'id:evt_1');
  assert.strictEqual(makeKey({ eventId: 42 }), 'id:42');
});

test('hash ignores key order, including nested', () => {
  assert.strictEqual(makeKey({ a: 1, b: { x: 1, y: 2 } }), makeKey({ b: { y: 2, x: 1 }, a: 1 }));
});

test('different payloads give different keys', () => {
  assert.notStrictEqual(makeKey({ a: 1 }), makeKey({ a: 2 }));
});

test('ignore list drops noisy fields from the hash', () => {
  assert.strictEqual(
    makeKey({ email: 'a@b.com', sentAt: 1 }, { ignore: ['sentAt'] }),
    makeKey({ email: 'a@b.com', sentAt: 2 }, { ignore: ['sentAt'] }));
});

test('empty id falls back to hash', () => {
  assert.match(makeKey({ id: '', a: 1 }), /^hash:/);
});

test('store flags the second delivery as duplicate', () => {
  const s = createStore();
  assert.strictEqual(s.check({ id: 'x' }).duplicate, false);
  assert.strictEqual(s.check({ id: 'x' }).duplicate, true);
  assert.strictEqual(s.check({ id: 'y' }).duplicate, false);
});

test('keys expire after the ttl', () => {
  let t = 1000;
  const s = createStore({ ttlMs: 100, now: () => t });
  s.check({ id: 'x' });
  t += 99;
  assert.strictEqual(s.check({ id: 'x' }).duplicate, true);
  t += 200;
  assert.strictEqual(s.check({ id: 'x' }).duplicate, false);
  assert.strictEqual(s.size(), 1);
});

test('handles non-object payloads', () => {
  assert.strictEqual(makeKey('hello'), makeKey('hello'));
  assert.strictEqual(makeKey(null), makeKey(null));
  assert.notStrictEqual(makeKey([1, 2]), makeKey([2, 1]));
});
