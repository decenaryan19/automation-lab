const test = require('node:test');
const assert = require('node:assert');
const { buildAlert, toSlack, toEmail, redact } = require('./alert');

const at = '2026-12-08T01:00:00Z';

test('buildAlert: basic fields and ISO time', () => {
  const a = buildAlert({ workflow: 'Lead intake', node: 'Score lead', error: new Error('boom'), at });
  assert.deepStrictEqual(a, { level: 'error', workflow: 'Lead intake', node: 'Score lead', message: 'boom', context: {}, at: '2026-12-08T01:00:00.000Z' });
});

test('buildAlert: string error, missing error, default time', () => {
  assert.strictEqual(buildAlert({ workflow: 'w', error: 'bad' }).message, 'bad');
  assert.strictEqual(buildAlert({ workflow: 'w' }).message, 'Unknown error');
  assert.ok(!isNaN(Date.parse(buildAlert({ workflow: 'w' }).at)));
});

test('buildAlert: requires workflow and a valid level', () => {
  assert.throws(() => buildAlert({}), /workflow is required/);
  assert.throws(() => buildAlert({ workflow: 'w', level: 'meh' }), /level must be/);
});

test('redact: hides secret keys, including nested', () => {
  const r = redact({ email: 'a@b.com', apiKey: 'sk-1', headers: { Authorization: 'Bearer x', ok: 1 } });
  assert.strictEqual(r.apiKey, '[redacted]');
  assert.strictEqual(r.headers.Authorization, '[redacted]');
  assert.strictEqual(r.headers.ok, 1);
  assert.strictEqual(r.email, 'a@b.com');
});

test('redact: truncates long strings and long arrays', () => {
  assert.strictEqual(redact('x'.repeat(300)).length, 201);
  assert.strictEqual(redact(Array.from({ length: 50 }, (_, i) => i)).length, 10);
});

test('toSlack: contains workflow, node, message, context', () => {
  const t = toSlack(buildAlert({ workflow: 'Lead intake', node: 'GHL', error: 'HTTP 500', context: { leadId: 7 }, level: 'critical', at })).text;
  for (const s of ['CRITICAL', 'Lead intake', 'node: GHL', 'HTTP 500', 'leadId: 7']) assert.ok(t.includes(s), s);
});

test('toEmail: subject and body', () => {
  const m = toEmail(buildAlert({ workflow: 'Lead intake', error: 'HTTP 500', context: { token: 'abc' }, at }), 'me@example.com');
  assert.strictEqual(m.to, 'me@example.com');
  assert.strictEqual(m.subject, '[ERROR] Lead intake failed');
  assert.ok(m.text.includes('Node: -'));
  assert.ok(!m.text.includes('abc'));
});
