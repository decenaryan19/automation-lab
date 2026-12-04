const test = require('node:test');
const assert = require('node:assert');
const { buildPrompt, extractJson, validate, parseScore, FALLBACK } = require('./score');

test('valid JSON is accepted', () => {
  const r = parseScore('{"score": 82, "category": "hot", "reason": "Asked for a quote"}');
  assert.deepStrictEqual(r, { score: 82, category: 'hot', reason: 'Asked for a quote', fallback: false });
});

test('markdown fences and chatter are tolerated', () => {
  const r = parseScore('Sure!\n```json\n{"score": 30, "category": "cold", "reason": "No budget"}\n```');
  assert.strictEqual(r.category, 'cold');
  assert.strictEqual(r.fallback, false);
});

const badInputs = [
  ['null', null],
  ['undefined', undefined],
  ['empty', ''],
  ['plain text', 'I think this lead is great'],
  ['broken json', '{"score": 80, "category": '],
  ['score as string', '{"score": "80", "category": "hot", "reason": "x"}'],
  ['score float', '{"score": 80.5, "category": "hot", "reason": "x"}'],
  ['score too high', '{"score": 101, "category": "hot", "reason": "x"}'],
  ['score negative', '{"score": -1, "category": "cold", "reason": "x"}'],
  ['bad category', '{"score": 80, "category": "boiling", "reason": "x"}'],
  ['missing reason', '{"score": 80, "category": "hot"}'],
  ['reason too long', JSON.stringify({ score: 80, category: 'hot', reason: 'a'.repeat(201) })],
  ['array', '[1,2,3]'],
];

for (const [name, input] of badInputs) {
  test(`fallback to warm on: ${name}`, () => {
    const r = parseScore(input);
    assert.deepStrictEqual(r, FALLBACK);
    assert.strictEqual(r.category, 'warm');
    assert.strictEqual(r.fallback, true);
  });
}

test('fallback result is a copy, not shared state', () => {
  const r = parseScore('nope');
  r.score = 1;
  assert.strictEqual(parseScore('nope').score, 50);
});

test('validate edge values 0 and 100', () => {
  assert.ok(validate({ score: 0, category: 'cold', reason: '' }));
  assert.ok(validate({ score: 100, category: 'hot', reason: 'ok' }));
});

test('extractJson returns null without braces', () => {
  assert.strictEqual(extractJson('no json'), null);
  assert.strictEqual(extractJson(42), null);
});

test('buildPrompt includes the lead data and the JSON contract', () => {
  const p = buildPrompt({ name: 'Ana', budget: '$500' });
  assert.match(p, /"name":"Ana"/);
  assert.match(p, /"category"/);
  assert.match(p, /ONLY a JSON object/);
});
