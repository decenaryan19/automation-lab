const test = require('node:test');
const assert = require('node:assert');
const { mapRow, mapSheet, cleanPhone, cleanEmail, splitTags } = require('./sheet-map');

test('maps a clean row with loose header names', () => {
  const r = mapRow({ 'First Name': ' juan ', 'LAST_NAME': 'DELA CRUZ', 'Email Address': ' Juan@Example.COM ', Mobile: '0917 123 4567', Company: 'Acme' });
  assert.equal(r.ok, true);
  assert.equal(r.contact.firstName, 'Juan');
  assert.equal(r.contact.lastName, 'Dela Cruz');
  assert.equal(r.contact.email, 'juan@example.com');
  assert.equal(r.contact.phone, '+639171234567');
  assert.equal(r.contact.companyName, 'Acme');
  assert.equal(r.contact.source, 'google_sheets');
});

test('splits a full name when first/last are missing', () => {
  const r = mapRow({ Name: 'maria  clara santos', Email: 'm@x.io' });
  assert.equal(r.contact.firstName, 'Maria');
  assert.equal(r.contact.lastName, 'Clara Santos');
});

test('tags are split, lowercased, de-duplicated and extended', () => {
  assert.deepEqual(splitTags('Hot, hot ; Webinar|  '), ['hot', 'webinar']);
  const r = mapRow({ Email: 'a@b.co', Tags: 'Hot' }, { extraTags: ['Sheet-Import', 'hot'] });
  assert.deepEqual(r.contact.tags, ['hot', 'sheet-import']);
});

test('unknown columns go to customFields, empty ones are dropped', () => {
  const r = mapRow({ Email: 'a@b.co', 'Budget (PHP)': '5000', 'Notes': '' });
  assert.deepEqual(r.contact.customFields, { budgetphp: '5000' });
});

test('invalid email and phone become null with errors', () => {
  const r = mapRow({ Email: 'nope', Phone: '123' });
  assert.equal(r.ok, false);
  assert.equal(r.contact.email, null);
  assert.equal(r.contact.phone, null);
  assert.deepEqual(r.errors, ['no valid email or phone', 'invalid email', 'invalid phone']);
});

test('one valid channel is enough', () => {
  const r = mapRow({ Email: 'bad', Phone: '(415) 555-0132' }, { country: 'US' });
  assert.equal(r.ok, true);
  assert.equal(r.contact.phone, '+14155550132');
  assert.deepEqual(r.errors, ['invalid email']);
});

test('phone helper handles PH, +, and rejects junk', () => {
  assert.equal(cleanPhone('639171234567'), '+639171234567');
  assert.equal(cleanPhone('+44 20 7946 0958'), '+442079460958');
  assert.equal(cleanPhone('abc'), null);
  assert.equal(cleanEmail(null), null);
});

test('mapSheet maps rows, skips blank rows and reports sheet row numbers', () => {
  const out = mapSheet([
    ['Name', 'Email', 'Phone'],
    ['Ana Reyes', 'ana@x.io', '09171234567'],
    ['', '', ''],
    ['Bad Row', 'bad', ''],
  ], { defaultSource: 'sheet-a' });
  assert.equal(out.length, 2);
  assert.equal(out[0].row, 2);
  assert.equal(out[0].contact.source, 'sheet-a');
  assert.equal(out[1].row, 4);
  assert.equal(out[1].ok, false);
});

test('empty or bad input does not throw', () => {
  assert.deepEqual(mapSheet(null), []);
  assert.deepEqual(mapSheet([['Email']]), []);
  assert.equal(mapRow(undefined).ok, false);
});
