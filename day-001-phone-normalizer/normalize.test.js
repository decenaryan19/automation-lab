const test = require('node:test');
const assert = require('node:assert');
const { normalizePhone } = require('./normalize');

const ph = [
  ['0917 123 4567', '+639171234567'],
  ['09171234567', '+639171234567'],
  ['9171234567', '+639171234567'],
  ['639171234567', '+639171234567'],
  ['+63 917-123-4567', '+639171234567'],
  ['0063 917 123 4567', '+639171234567'],
  ['(0917) 123.4567', '+639171234567'],
];

for (const [input, expected] of ph) {
  test(`PH: "${input}" -> ${expected}`, () => {
    assert.strictEqual(normalizePhone(input), expected);
  });
}

test('US: 10 digits get +1', () => {
  assert.strictEqual(normalizePhone('(415) 555-0132', 'US'), '+14155550132');
  assert.strictEqual(normalizePhone('1 415 555 0132', 'US'), '+14155550132');
});

test('a number with + keeps its own country', () => {
  assert.strictEqual(normalizePhone('+1 415 555 0132', 'PH'), '+14155550132');
});

const bad = [null, undefined, '', '   ', 'n/a', '12345', '0917 123 456', '+63 917 123 45678', '+0 123 456 789'];
for (const input of bad) {
  test(`rejects ${JSON.stringify(input)}`, () => {
    assert.strictEqual(normalizePhone(input), null);
  });
}
