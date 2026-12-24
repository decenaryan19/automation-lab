const test = require('node:test');
const assert = require('node:assert');
const { mapCustomFields, norm } = require('./field-mapper');

const defs = [
  { id: 'f1', name: 'Budget', fieldKey: 'contact.budget' },
  { id: 'f2', name: 'Preferred Time', fieldKey: 'contact.preferred_time' },
  { id: 'f3', name: 'Lead Source Detail', fieldKey: 'contact.lead_source_detail' },
];

test('norm strips case, spaces and punctuation', () => {
  assert.strictEqual(norm(' Preferred_Time! '), 'preferredtime');
  assert.strictEqual(norm(null), '');
});

test('maps by name ignoring case and separators', () => {
  const r = mapCustomFields({ budget: '5000', 'preferred time': 'morning' }, defs);
  assert.deepStrictEqual(r.customFields, [{ id: 'f1', value: '5000' }, { id: 'f2', value: 'morning' }]);
  assert.strictEqual(r.ok, true);
});

test('maps by fieldKey with or without contact. prefix', () => {
  const r = mapCustomFields({ 'contact.lead_source_detail': 'fb', preferred_time: 'pm' }, defs);
  assert.deepStrictEqual(r.customFields.map((c) => c.id), ['f3', 'f2']);
});

test('maps by id', () => {
  assert.deepStrictEqual(mapCustomFields({ f1: 10 }, defs).customFields, [{ id: 'f1', value: 10 }]);
});

test('unknown fields are reported as missing, not dropped silently', () => {
  const r = mapCustomFields({ Budget: '1', 'Shoe Size': '9' }, defs);
  assert.deepStrictEqual(r.missing, ['Shoe Size']);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.customFields.length, 1);
});

test('empty values are skipped and listed', () => {
  const r = mapCustomFields({ Budget: '  ', 'Preferred Time': null, 'Lead Source Detail': undefined }, defs);
  assert.deepStrictEqual(r.customFields, []);
  assert.deepStrictEqual(r.skipped, ['Budget', 'Preferred Time', 'Lead Source Detail']);
  assert.deepStrictEqual(r.missing, []);
});

test('same field given twice is only sent once', () => {
  const r = mapCustomFields({ Budget: '1', budget: '2' }, defs);
  assert.deepStrictEqual(r.customFields, [{ id: 'f1', value: '1' }]);
});

test('numeric zero and false are kept as values', () => {
  const r = mapCustomFields({ Budget: 0 }, defs);
  assert.deepStrictEqual(r.customFields, [{ id: 'f1', value: 0 }]);
});

test('bad input does not throw', () => {
  assert.deepStrictEqual(mapCustomFields(null, null), { customFields: [], missing: [], skipped: [], ok: true });
  assert.strictEqual(mapCustomFields({ a: 1 }, [null, {}]).missing.length, 1);
});
