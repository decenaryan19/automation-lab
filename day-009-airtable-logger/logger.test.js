const test = require('node:test');
const assert = require('node:assert');
const { buildRecord, chunk, logLeads } = require('./logger');

const now = new Date('2026-12-09T00:00:00Z');

test('builds fields from a clean lead', () => {
  const r = buildRecord({ name: ' Ana ', email: ' ANA@Example.com ', phone: '+639171234567', source: 'facebook', score: 'Hot' }, now);
  assert.deepStrictEqual(r.fields, {
    Source: 'facebook', Score: 'hot', 'Logged At': '2026-12-09T00:00:00.000Z',
    Email: 'ana@example.com', Phone: '+639171234567', Name: 'Ana',
  });
});

test('invalid score falls back to warm, missing source to unknown', () => {
  const r = buildRecord({ email: 'a@b.co', score: 'super' }, now);
  assert.strictEqual(r.fields.Score, 'warm');
  assert.strictEqual(r.fields.Source, 'unknown');
});

test('throws without email or phone, or without an object', () => {
  assert.throws(() => buildRecord({ name: 'x' }), /email or phone/);
  assert.throws(() => buildRecord(null), /object/);
});

test('chunk splits into groups of 10', () => {
  assert.deepStrictEqual(chunk(Array.from({ length: 23 }, (_, i) => i)).map((c) => c.length), [10, 10, 3]);
});

function fakeFetch(calls, status = 200) {
  return async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return {
      ok: status < 300, status,
      json: async () => ({ records: body.records.map((_, i) => ({ id: `rec${calls.length}_${i}` })) }),
    };
  };
}

test('logLeads sends batches of 10 with auth header and encoded table', async () => {
  const calls = [];
  const leads = Array.from({ length: 12 }, (_, i) => ({ email: `l${i}@x.co`, source: 'web' }));
  const r = await logLeads(leads, { token: 't', baseId: 'app1', table: 'Lead Log', fetchImpl: fakeFetch(calls), now });
  assert.strictEqual(calls.length, 2);
  assert.strictEqual(calls[0].url, 'https://api.airtable.com/v0/app1/Lead%20Log');
  assert.strictEqual(calls[0].opts.headers.Authorization, 'Bearer t');
  assert.strictEqual(calls[0].body.records.length, 10);
  assert.strictEqual(r.count, 12);
});

test('logLeads throws with status on failure', async () => {
  await assert.rejects(
    logLeads([{ email: 'a@b.co' }], { token: 't', baseId: 'b', table: 'T', fetchImpl: fakeFetch([], 401) }),
    (e) => e.status === 401,
  );
});

test('logLeads requires credentials', async () => {
  await assert.rejects(logLeads([], {}), /required/);
});
