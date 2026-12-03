const test = require('node:test');
const assert = require('node:assert');
const { dedupeLeads, emailKey, phoneKey } = require('./dedupe');

test('keys', () => {
  assert.strictEqual(emailKey('  A@B.com '), 'a@b.com');
  assert.strictEqual(emailKey('nope'), null);
  assert.strictEqual(emailKey(null), null);
  assert.strictEqual(phoneKey('+63 917 123 4567'), phoneKey('0917-123-4567'));
  assert.strictEqual(phoneKey('123'), null);
  assert.strictEqual(phoneKey(undefined), null);
});

test('no duplicates leaves leads unchanged', () => {
  const r = dedupeLeads([{ email: 'a@x.com' }, { email: 'b@x.com' }]);
  assert.strictEqual(r.leads.length, 2);
  assert.strictEqual(r.duplicatesRemoved, 0);
});

test('matches by email, case-insensitive', () => {
  const r = dedupeLeads([{ email: 'Maria@x.com', name: 'Maria' }, { email: ' maria@X.com ', phone: '09171234567' }]);
  assert.strictEqual(r.leads.length, 1);
  assert.strictEqual(r.leads[0].name, 'Maria');
  assert.strictEqual(r.leads[0].phone, '09171234567');
  assert.deepStrictEqual(r.leads[0].mergedFrom, [0, 1]);
});

test('matches by phone across formats', () => {
  const r = dedupeLeads([{ phone: '+639171234567', name: 'A' }, { phone: '0917 123 4567', email: 'a@x.com' }]);
  assert.strictEqual(r.leads.length, 1);
  assert.strictEqual(r.leads[0].email, 'a@x.com');
});

test('earlier record wins, empty values are filled', () => {
  const r = dedupeLeads([{ email: 'a@x.com', name: '' , source: 'fb' }, { email: 'a@x.com', name: 'Ana', source: 'web' }]);
  assert.strictEqual(r.leads[0].name, 'Ana');
  assert.strictEqual(r.leads[0].source, 'fb');
});

test('tags are unioned without duplicates', () => {
  const r = dedupeLeads([{ email: 'a@x.com', tags: ['fb', 'new'] }, { email: 'a@x.com', tags: ['new', 'hot'] }]);
  assert.deepStrictEqual(r.leads[0].tags, ['fb', 'new', 'hot']);
});

test('transitive match: A-email-B, B-phone-C', () => {
  const r = dedupeLeads([
    { email: 'a@x.com' },
    { email: 'a@x.com', phone: '09171234567' },
    { phone: '+639171234567', name: 'C' },
    { email: 'z@x.com' },
  ]);
  assert.strictEqual(r.leads.length, 2);
  assert.strictEqual(r.duplicatesRemoved, 2);
  assert.strictEqual(r.leads[0].name, 'C');
});

test('leads without email or phone are never merged', () => {
  const r = dedupeLeads([{ name: 'A' }, { name: 'A' }]);
  assert.strictEqual(r.leads.length, 2);
});

test('does not mutate input and skips junk entries', () => {
  const input = [{ email: 'a@x.com', tags: ['t'] }, null, 'x', { email: 'a@x.com', tags: ['u'] }];
  const copy = JSON.parse(JSON.stringify(input));
  const r = dedupeLeads(input);
  assert.deepStrictEqual(input, copy);
  assert.strictEqual(r.leads.length, 1);
});

test('throws on non-array', () => {
  assert.throws(() => dedupeLeads({}), TypeError);
  assert.deepStrictEqual(dedupeLeads([]), { leads: [], duplicatesRemoved: 0 });
});
