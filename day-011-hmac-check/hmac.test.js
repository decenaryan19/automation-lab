const test = require('node:test');
const assert = require('node:assert');
const { sign, parseSignature, verifySignature } = require('./hmac');

const secret = 'test-secret';
const body = '{"email":"a@b.com"}';

test('sign matches a known HMAC-SHA256 vector', () => {
  assert.strictEqual(
    sign('The quick brown fox jumps over the lazy dog', 'key'),
    'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8'
  );
});

test('valid signature passes', () => {
  assert.deepStrictEqual(verifySignature({ rawBody: body, signature: sign(body, secret), secret }), { valid: true, reason: 'ok' });
});

test('sha256= prefix and uppercase are accepted', () => {
  const sig = 'sha256=' + sign(body, secret).toUpperCase();
  assert.strictEqual(verifySignature({ rawBody: body, signature: sig, secret }).valid, true);
});

test('Buffer body works', () => {
  assert.strictEqual(verifySignature({ rawBody: Buffer.from(body), signature: sign(body, secret), secret }).valid, true);
});

test('tampered body fails', () => {
  const r = verifySignature({ rawBody: body + ' ', signature: sign(body, secret), secret });
  assert.deepStrictEqual(r, { valid: false, reason: 'signature_mismatch' });
});

test('wrong secret fails', () => {
  assert.strictEqual(verifySignature({ rawBody: body, signature: sign(body, 'other'), secret }).valid, false);
});

test('missing or malformed signature fails without throwing', () => {
  for (const sig of [undefined, null, '', 'zzzz', 'sha256=', 123]) {
    assert.strictEqual(verifySignature({ rawBody: body, signature: sig, secret }).reason, 'missing_or_malformed_signature');
  }
});

test('short signature fails (length mismatch)', () => {
  assert.strictEqual(verifySignature({ rawBody: body, signature: 'abcd', secret }).reason, 'signature_mismatch');
});

test('missing secret and body are reported', () => {
  assert.strictEqual(verifySignature({ rawBody: body, signature: 'ab', secret: '' }).reason, 'missing_secret');
  assert.strictEqual(verifySignature({ rawBody: undefined, signature: 'ab', secret }).reason, 'missing_body');
});

test('sha1 algorithm option', () => {
  const sig = sign(body, secret, 'sha1');
  assert.strictEqual(verifySignature({ rawBody: body, signature: sig, secret, algorithm: 'sha1' }).valid, true);
  assert.strictEqual(verifySignature({ rawBody: body, signature: sig, secret }).valid, false);
});

test('timestamp tolerance', () => {
  const now = 1_700_000_000_000;
  const sig = sign(body, secret);
  const base = { rawBody: body, signature: sig, secret, toleranceSec: 300, now };
  assert.strictEqual(verifySignature({ ...base, timestamp: 1_700_000_000 - 100 }).valid, true);
  assert.strictEqual(verifySignature({ ...base, timestamp: 1_700_000_000 - 1000 }).reason, 'timestamp_out_of_range');
  assert.strictEqual(verifySignature({ ...base }).reason, 'missing_timestamp');
});

test('parseSignature', () => {
  assert.strictEqual(parseSignature(' sha256=ABcd12 '), 'abcd12');
  assert.strictEqual(parseSignature('xyz'), null);
});
