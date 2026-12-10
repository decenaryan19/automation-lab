const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { maskHeaders, parseBody, buildEntry, createTester, readLog } = require('./webhook-tester');

test('maskHeaders redacts secrets only', () => {
  const h = maskHeaders({ Authorization: 'Bearer abc', 'X-Api-Key': 'k', accept: '*/*' });
  assert.strictEqual(h.Authorization, '[redacted]');
  assert.strictEqual(h['X-Api-Key'], '[redacted]');
  assert.strictEqual(h.accept, '*/*');
});

test('parseBody parses JSON, keeps bad JSON and plain text as strings', () => {
  assert.deepStrictEqual(parseBody('{"a":1}', 'application/json'), { a: 1 });
  assert.strictEqual(parseBody('{bad', 'application/json'), '{bad');
  assert.strictEqual(parseBody('hi', 'text/plain'), 'hi');
  assert.strictEqual(parseBody('', 'application/json'), null);
});

test('buildEntry has time, method, url, headers, body', () => {
  const e = buildEntry({ method: 'POST', url: '/x', headers: { 'content-type': 'application/json' } }, '{"n":2}', new Date('2026-01-01T00:00:00Z'));
  assert.strictEqual(e.time, '2026-01-01T00:00:00.000Z');
  assert.strictEqual(e.method, 'POST');
  assert.deepStrictEqual(e.body, { n: 2 });
});

test('createTester requires logFile', () => {
  assert.throws(() => createTester({}), /logFile/);
});

test('server logs every request to the file and replies 200', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wh-'));
  const logFile = path.join(dir, 'log.jsonl');
  const server = createTester({ logFile });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const r1 = await fetch(base + '/lead?src=fb', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer secret' },
      body: JSON.stringify({ email: 'a@b.com' }),
    });
    assert.strictEqual(r1.status, 200);
    assert.deepStrictEqual(await r1.json(), { ok: true });
    await fetch(base + '/ping');
  } finally {
    await new Promise((r) => server.close(r));
  }
  const log = readLog(logFile);
  assert.strictEqual(log.length, 2);
  assert.strictEqual(log[0].url, '/lead?src=fb');
  assert.deepStrictEqual(log[0].body, { email: 'a@b.com' });
  assert.strictEqual(log[0].headers.authorization, '[redacted]');
  assert.strictEqual(log[1].method, 'GET');
  assert.strictEqual(log[1].body, null);
  assert.ok(!fs.readFileSync(logFile, 'utf8').includes('secret'));
});

test('readLog returns [] when the file does not exist', () => {
  assert.deepStrictEqual(readLog('/nonexistent/none.jsonl'), []);
});
