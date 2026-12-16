const test = require('node:test');
const assert = require('node:assert');
const { checkContract, leadWebhookSchema } = require('./contract');

const good = {
  email: 'ana@example.com',
  phone: '+639171234567',
  name: 'Ana',
  source: 'facebook',
  score: 80,
  tags: ['new'],
};

test('valid payload passes', () => {
  assert.deepStrictEqual(checkContract(good, leadWebhookSchema), { valid: true, errors: [] });
});

test('optional fields can be missing; phone can be null', () => {
  assert.strictEqual(checkContract({ email: 'a@b.co', source: 'website', phone: null }, leadWebhookSchema).valid, true);
});

test('missing required field is reported with its path', () => {
  const r = checkContract({ source: 'website' }, leadWebhookSchema);
  assert.strictEqual(r.valid, false);
  assert.deepStrictEqual(r.errors, [{ path: '$.email', message: 'is required' }]);
});

test('wrong type is reported', () => {
  const r = checkContract({ ...good, score: '80' }, leadWebhookSchema);
  assert.strictEqual(r.errors[0].path, '$.score');
  assert.match(r.errors[0].message, /expected integer, got string/);
});

test('float is rejected for integer', () => {
  assert.strictEqual(checkContract({ ...good, score: 80.5 }, leadWebhookSchema).valid, false);
});

test('range, enum and pattern checks', () => {
  assert.strictEqual(checkContract({ ...good, score: 101 }, leadWebhookSchema).valid, false);
  assert.strictEqual(checkContract({ ...good, source: 'tiktok' }, leadWebhookSchema).valid, false);
  assert.strictEqual(checkContract({ ...good, phone: '0917 123 4567' }, leadWebhookSchema).valid, false);
});

test('bad email format is reported', () => {
  const r = checkContract({ ...good, email: 'not-an-email' }, leadWebhookSchema);
  assert.deepStrictEqual(r.errors, [{ path: '$.email', message: 'not a valid email' }]);
});

test('unexpected fields are caught when additionalProperties is false', () => {
  const r = checkContract({ ...good, extra: 1 }, leadWebhookSchema);
  assert.deepStrictEqual(r.errors, [{ path: '$.extra', message: 'unexpected field' }]);
});

test('array items are checked with indexed paths', () => {
  const r = checkContract({ ...good, tags: ['ok', 5] }, leadWebhookSchema);
  assert.strictEqual(r.errors[0].path, '$.tags[1]');
});

test('collects several errors at once', () => {
  const r = checkContract({ email: 'x', source: 'tiktok', score: -1 }, leadWebhookSchema);
  assert.strictEqual(r.errors.length, 3);
});

test('non-object payload fails', () => {
  assert.strictEqual(checkContract('hello', leadWebhookSchema).valid, false);
  assert.strictEqual(checkContract(null, leadWebhookSchema).valid, false);
});
