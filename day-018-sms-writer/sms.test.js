const test = require('node:test');
const assert = require('node:assert');
const { smsInfo, buildPrompt, extractJson, fallbackMessage, writeSms } = require('./sms');

test('smsInfo: 160 GSM chars fit, 161 do not', () => {
  assert.strictEqual(smsInfo('a'.repeat(160)).fits, true);
  assert.strictEqual(smsInfo('a'.repeat(161)).fits, false);
});

test('smsInfo: extended chars count double', () => {
  assert.strictEqual(smsInfo('{}').length, 4);
  assert.strictEqual(smsInfo('[' + 'a'.repeat(159)).fits, false);
  assert.strictEqual(smsInfo('[' + 'a'.repeat(158)).fits, true);
});

test('smsInfo: emoji or curly quote switches to UCS-2 with limit 70', () => {
  const i = smsInfo('Hi 😀');
  assert.strictEqual(i.encoding, 'UCS-2');
  assert.strictEqual(i.limit, 70);
  assert.strictEqual(smsInfo('it’s ' + 'a'.repeat(65)).fits, true);
  assert.strictEqual(smsInfo('it’s ' + 'a'.repeat(66)).fits, false);
});

test('smsInfo: empty and non-string are not fits', () => {
  for (const v of ['', null, undefined, 5]) assert.strictEqual(smsInfo(v).fits, false);
});

test('buildPrompt includes details, limit and JSON instruction', () => {
  const p = buildPrompt({ firstName: 'Ana', business: 'Bright Dental', goal: 'book a visit' });
  assert.match(p, /160 characters/);
  assert.match(p, /"message"/);
  assert.match(p, /Ana/);
  assert.match(p, /Bright Dental/);
  assert.doesNotThrow(() => buildPrompt());
});

test('extractJson handles fenced and bad input', () => {
  assert.deepStrictEqual(extractJson('```json\n{"message":"x"}\n```'), { message: 'x' });
  for (const v of [null, 5, 'nope', '{bad}']) assert.strictEqual(extractJson(v), null);
});

test('writeSms: valid short message is used', () => {
  const r = writeSms({}, '{"message":"Hi Ana, want to book Friday? Reply YES."}');
  assert.strictEqual(r.fallback, false);
  assert.strictEqual(r.message, 'Hi Ana, want to book Friday? Reply YES.');
  assert.strictEqual(r.encoding, 'GSM-7');
});

test('writeSms: too long message falls back and fits', () => {
  const r = writeSms({ firstName: 'Ana', business: 'Bright Dental' }, JSON.stringify({ message: 'a'.repeat(161) }));
  assert.strictEqual(r.fallback, true);
  assert.match(r.reason, /too long: 161\/160/);
  assert.strictEqual(r.fits, true);
  assert.match(r.message, /Ana/);
});

test('writeSms: emoji message over 70 falls back', () => {
  const r = writeSms({}, JSON.stringify({ message: '😀 ' + 'a'.repeat(80) }));
  assert.strictEqual(r.fallback, true);
  assert.match(r.reason, /UCS-2/);
});

test('writeSms: invalid shapes fall back without throwing', () => {
  for (const ai of [null, undefined, '', 'text', '{}', '{"message":""}', '{"message":5}', '[1]']) {
    const r = writeSms({ firstName: 'Ana' }, ai);
    assert.strictEqual(r.fallback, true, String(ai));
    assert.strictEqual(r.fits, true);
  }
  assert.doesNotThrow(() => writeSms(undefined, undefined));
});

test('fallbackMessage always fits, even with a very long business name', () => {
  const m = fallbackMessage({ firstName: 'Ana', business: 'B'.repeat(300) });
  assert.strictEqual(smsInfo(m).fits, true);
  assert.strictEqual(smsInfo(fallbackMessage()).fits, true);
});
