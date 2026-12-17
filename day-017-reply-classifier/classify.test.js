const test = require('node:test');
const assert = require('node:assert');
const { buildPrompt, extractJson, validate, classify, isStopKeyword, LABELS } = require('./classify');

test('valid AI output is accepted', () => {
  const r = classify('Yes, book me Friday', '{"label":"interested","confidence":0.9,"reason":"Wants Friday"}');
  assert.deepStrictEqual(r, { label: 'interested', confidence: 0.9, reason: 'Wants Friday', fallback: false, source: 'ai' });
});

test('fenced output with chatter is tolerated', () => {
  const r = classify('maybe next month', 'Here you go:\n```json\n{"label":"not_now","confidence":0.8,"reason":"Later"}\n```');
  assert.strictEqual(r.label, 'not_now');
  assert.strictEqual(r.source, 'ai');
});

test('every label is accepted', () => {
  for (const label of LABELS) {
    assert.strictEqual(validate({ label, confidence: 0.5, reason: 'x' }), true);
  }
});

for (const word of ['STOP', 'stop.', 'Unsubscribe', 'opt out', 'please remove me', 'Do not text me again', "don't contact me"]) {
  test(`stop keyword: ${word}`, () => {
    assert.strictEqual(isStopKeyword(word), true);
    // keyword wins even if the AI says something else or fails
    assert.strictEqual(classify(word, '{"label":"interested","confidence":1,"reason":"x"}').label, 'stop');
    assert.strictEqual(classify(word, null).source, 'keyword');
  });
}

for (const text of ['Please stop by tomorrow', 'What is the price?', '', null, undefined, 42]) {
  test(`not a stop keyword: ${String(text)}`, () => {
    assert.strictEqual(isStopKeyword(text), false);
  });
}

const bad = [
  ['null', null],
  ['empty', ''],
  ['plain text', 'This person is interested'],
  ['broken json', '{"label": "stop", '],
  ['unknown label', '{"label":"maybe","confidence":0.5,"reason":"x"}'],
  ['confidence string', '{"label":"stop","confidence":"0.5","reason":"x"}'],
  ['confidence too high', '{"label":"stop","confidence":1.5,"reason":"x"}'],
  ['confidence negative', '{"label":"stop","confidence":-0.1,"reason":"x"}'],
  ['reason missing', '{"label":"stop","confidence":0.5}'],
  ['reason too long', JSON.stringify({ label: 'stop', confidence: 0.5, reason: 'x'.repeat(121) })],
  ['array', '[{"label":"stop"}]'],
];
for (const [name, text] of bad) {
  test(`invalid AI output falls back to question: ${name}`, () => {
    const r = classify('hello there', text);
    assert.strictEqual(r.label, 'question');
    assert.strictEqual(r.fallback, true);
    assert.strictEqual(r.confidence, 0);
  });
}

test('classify never throws on odd input', () => {
  assert.doesNotThrow(() => classify(undefined, undefined));
  assert.doesNotThrow(() => classify({}, {}));
});

test('extractJson returns null without braces', () => {
  assert.strictEqual(extractJson('nope'), null);
  assert.strictEqual(extractJson(5), null);
});

test('prompt contains the reply as a JSON string and all labels', () => {
  const p = buildPrompt('Call me "later"');
  assert.ok(p.includes('"Call me \\"later\\""'));
  for (const l of LABELS) assert.ok(p.includes(l));
  assert.ok(buildPrompt(null).endsWith('""'));
});
