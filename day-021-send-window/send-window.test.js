const test = require('node:test');
const assert = require('node:assert');
const { checkSendWindow, parseTime } = require('./send-window');

test('allowed mid-morning in New York', () => {
  // 15:00 UTC = 10:00 EST
  const r = checkSendWindow({ timeZone: 'America/New_York', now: '2026-01-14T15:00:00Z' });
  assert.deepStrictEqual(r, { allowed: true, reason: 'inside window', sendAt: null });
});

test('too early: 03:00 UTC is 11:00 in Manila (allowed), but 22:00 UTC is 06:00 next day (too early)', () => {
  assert.strictEqual(checkSendWindow({ timeZone: 'Asia/Manila', now: '2026-01-14T03:00:00Z' }).allowed, true);
  const r = checkSendWindow({ timeZone: 'Asia/Manila', now: '2026-01-14T22:00:00Z' });
  assert.strictEqual(r.allowed, false);
  assert.strictEqual(r.reason, 'too early');
  assert.strictEqual(r.sendAt, '2026-01-15T00:00:00.000Z'); // 08:00 Manila
});

test('too late rolls to next morning', () => {
  // 02:00 UTC = 21:00 EST previous day
  const r = checkSendWindow({ timeZone: 'America/New_York', now: '2026-01-15T02:00:00Z' });
  assert.strictEqual(r.reason, 'too late');
  assert.strictEqual(r.sendAt, '2026-01-15T13:00:00.000Z'); // 08:00 EST
});

test('end of window is exclusive, start is inclusive', () => {
  assert.strictEqual(checkSendWindow({ timeZone: 'UTC', now: '2026-01-14T20:00:00Z' }).allowed, false);
  assert.strictEqual(checkSendWindow({ timeZone: 'UTC', now: '2026-01-14T08:00:00Z' }).allowed, true);
  assert.strictEqual(checkSendWindow({ timeZone: 'UTC', now: '2026-01-14T19:59:00Z' }).allowed, true);
});

test('weekdaysOnly pushes Saturday to Monday', () => {
  // 2026-01-17 is a Saturday
  const r = checkSendWindow({ timeZone: 'UTC', weekdaysOnly: true, now: '2026-01-17T10:00:00Z' });
  assert.strictEqual(r.allowed, false);
  assert.strictEqual(r.reason, 'weekend');
  assert.strictEqual(r.sendAt, '2026-01-19T08:00:00.000Z');
});

test('weekdaysOnly: Friday evening goes to Monday morning', () => {
  const r = checkSendWindow({ timeZone: 'UTC', weekdaysOnly: true, now: '2026-01-16T21:00:00Z' });
  assert.strictEqual(r.sendAt, '2026-01-19T08:00:00.000Z');
});

test('weekends are fine when weekdaysOnly is off', () => {
  assert.strictEqual(checkSendWindow({ timeZone: 'UTC', now: '2026-01-17T10:00:00Z' }).allowed, true);
});

test('custom hours', () => {
  const r = checkSendWindow({ timeZone: 'UTC', start: '09:30', end: '17:00', now: '2026-01-14T09:15:00Z' });
  assert.strictEqual(r.reason, 'too early');
  assert.strictEqual(r.sendAt, '2026-01-14T09:30:00.000Z');
});

test('bad input throws clear errors', () => {
  assert.throws(() => checkSendWindow({ now: '2026-01-14T10:00:00Z' }), /timeZone is required/);
  assert.throws(() => checkSendWindow({ timeZone: 'Mars/Base' }), /Unknown timeZone/);
  assert.throws(() => checkSendWindow({ timeZone: 'UTC', start: '20:00', end: '08:00' }), /before end/);
  assert.throws(() => checkSendWindow({ timeZone: 'UTC', now: 'nope' }), /Invalid/);
  assert.throws(() => parseTime('25:00'), /Bad time/);
});
