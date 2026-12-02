const test = require('node:test');
const assert = require('node:assert');
const { cleanEmail, isValidEmail } = require('./email');

const good = [
  ['  Maria.Santos@Gmail.com ', 'maria.santos@gmail.com'],
  ['JOHN@Example.COM', 'john@example.com'],
  ['mailto:lead@company.co.ph', 'lead@company.co.ph'],
  ['<lead@company.com>', 'lead@company.com'],
  ['"lead@company.com".', 'lead@company.com'],
  ['user+promo@mail.example.org', 'user+promo@mail.example.org'],
  ['ana@gmial.com', 'ana@gmail.com'],
  ['ana@yahoo.con', 'ana@yahoo.com'],
  ['ana@hotmial.com', 'ana@hotmail.com'],
  ['o\'brien@example.com', "o'brien@example.com"],
];
for (const [input, expected] of good) {
  test(`clean: ${JSON.stringify(input)} -> ${expected}`, () => {
    assert.strictEqual(cleanEmail(input), expected);
  });
}

const bad = [null, undefined, 42, '', '   ', 'n/a', 'plainaddress', '@example.com',
  'a@', 'a@b', 'a@@b.com', 'a b@example.com', 'a..b@example.com', '.a@example.com',
  'a@-example.com', 'a@example-.com', 'a@example.c', 'a@example.123',
  'a@exa_mple.com', 'a@example..com', `${'x'.repeat(65)}@example.com`];
for (const input of bad) {
  test(`invalid: ${JSON.stringify(input)} -> null`, () => {
    assert.strictEqual(cleanEmail(input), null);
    assert.strictEqual(isValidEmail(input), false);
  });
}

test('isValidEmail is true for a cleanable address', () => {
  assert.strictEqual(isValidEmail(' Lead@Gmail.com '), true);
});
