const test = require('node:test');
const assert = require('node:assert');
const { buildUpsertBody, upsertContact } = require('./upsert');
const { createMockGhl } = require('./mock-server');

test('buildUpsertBody drops empty fields and de-duplicates tags', () => {
  const body = buildUpsertBody(
    { firstName: 'Ana', lastName: '', email: 'ana@example.com', phone: null, tags: ['lead', ' lead ', 'warm', ''] },
    'loc1'
  );
  assert.deepStrictEqual(body, { locationId: 'loc1', firstName: 'Ana', email: 'ana@example.com', tags: ['lead', 'warm'] });
});

test('buildUpsertBody omits tags when there are none', () => {
  assert.strictEqual('tags' in buildUpsertBody({ email: 'a@b.co' }, 'loc1'), false);
});

test('buildUpsertBody rejects missing locationId and leads without contact info', () => {
  assert.throws(() => buildUpsertBody({ email: 'a@b.co' }, ''), /locationId/);
  assert.throws(() => buildUpsertBody({ firstName: 'x' }, 'loc1'), /email or a phone/);
  assert.throws(() => buildUpsertBody(null, 'loc1'), /email or a phone/);
});

test('upsertContact requires a token', async () => {
  await assert.rejects(upsertContact({ email: 'a@b.co' }, { locationId: 'l' }), /token/);
});

test('creates a contact, then updates it and merges tags', async () => {
  const mock = createMockGhl();
  const baseUrl = await mock.start();
  try {
    const opts = { token: 'test-token', locationId: 'loc1', baseUrl };
    const first = await upsertContact({ email: 'ana@example.com', phone: '+639171234567', tags: ['new'] }, opts);
    assert.deepStrictEqual(first, { id: 'c1', isNew: true });
    const second = await upsertContact({ email: 'ana@example.com', firstName: 'Ana', tags: ['warm'] }, opts);
    assert.deepStrictEqual(second, { id: 'c1', isNew: false });
    assert.strictEqual(mock.contacts.length, 1);
    assert.deepStrictEqual(mock.contacts[0].tags, ['new', 'warm']);
    assert.strictEqual(mock.contacts[0].firstName, 'Ana');
    assert.strictEqual(mock.contacts[0].phone, '+639171234567');
    const h = mock.requests[0].headers;
    assert.strictEqual(h.authorization, 'Bearer test-token');
    assert.strictEqual(h.version, '2021-07-28');
  } finally {
    await mock.stop();
  }
});

test('matches an existing contact by phone', async () => {
  const mock = createMockGhl();
  const baseUrl = await mock.start();
  try {
    const opts = { token: 'test-token', locationId: 'loc1', baseUrl };
    await upsertContact({ phone: '+639171234567' }, opts);
    const r = await upsertContact({ phone: '+639171234567', email: 'new@example.com' }, opts);
    assert.strictEqual(r.isNew, false);
    assert.strictEqual(mock.contacts.length, 1);
  } finally {
    await mock.stop();
  }
});

test('a wrong token throws an error with status 401', async () => {
  const mock = createMockGhl();
  const baseUrl = await mock.start();
  try {
    await assert.rejects(
      upsertContact({ email: 'a@b.co' }, { token: 'bad', locationId: 'loc1', baseUrl }),
      (err) => err.status === 401 && /Invalid token/.test(err.message)
    );
  } finally {
    await mock.stop();
  }
});

test('a response without a contact id throws', async () => {
  const fakeFetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
  await assert.rejects(
    upsertContact({ email: 'a@b.co' }, { token: 't', locationId: 'l', fetchImpl: fakeFetch }),
    /no contact id/
  );
});
