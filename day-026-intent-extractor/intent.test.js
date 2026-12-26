const test = require('node:test');
const assert = require('node:assert');
const { INTENTS, buildPrompt, extractJson, validate, extractIntent } = require('./intent');

const good = (o = {}) => JSON.stringify({ intent: 'booking', confidence: 0.9, urgency: 'normal', summary: 'Wants Friday slot', ...o });

test('valid output passes through', () => {
  assert.deepStrictEqual(extractIntent(good()), {
    intent: 'booking', confidence: 0.9, urgency: 'normal', summary: 'Wants Friday slot', fallback: false,
  });
});

for (const intent of INTENTS) {
  test(`intent "${intent}" is accepted`, () => {
    assert.strictEqual(extractIntent(good({ intent })).intent, intent);
  });
}

test('markdown-fenced JSON is accepted', () => {
  const r = extractIntent('```json\n' + good({ intent: 'pricing' }) + '\n```');
  assert.strictEqual(r.intent, 'pricing');
  assert.strictEqual(r.fallback, false);
});

test('JSON with chatter around it is accepted', () => {
  assert.strictEqual(extractIntent('Sure! ' + good({ intent: 'support' }) + ' Hope it helps.').intent, 'support');
});

const bad = [
  null, undefined, '', 'not json', '[]', '{}', '{"intent":',
  good({ intent: 'sales' }),
  good({ intent: 'BOOKING' }),
  good({ confidence: 1.5 }),
  good({ confidence: -0.1 }),
  good({ confidence: '0.9' }),
  good({ urgency: 'urgent' }),
  good({ summary: 42 }),
  good({ summary: 'x'.repeat(121) }),
  42,
  {},
];

bad.forEach((input, i) => {
  test(`invalid output #${i} falls back to "other"`, () => {
    const r = extractIntent(input);
    assert.strictEqual(r.intent, 'other');
    assert.strictEqual(r.fallback, true);
    assert.strictEqual(r.confidence, 0);
  });
});

test('fallback result is a fresh object each time', () => {
  const a = extractIntent(null);
  a.intent = 'booking';
  assert.strictEqual(extractIntent(null).intent, 'other');
});

test('boundary confidences 0 and 1 are valid', () => {
  assert.strictEqual(validate(JSON.parse(good({ confidence: 0 }))), true);
  assert.strictEqual(validate(JSON.parse(good({ confidence: 1 }))), true);
});

test('extractJson returns null for non-strings', () => {
  assert.strictEqual(extractJson(null), null);
  assert.strictEqual(extractJson(5), null);
});

test('prompt lists intents and quotes the message safely', () => {
  const p = buildPrompt('Hi "there"\nhow much?');
  for (const i of INTENTS) assert.ok(p.includes(i));
  assert.ok(p.includes(JSON.stringify('Hi "there"\nhow much?')));
  assert.ok(p.includes('ONLY a JSON object'));
});

test('prompt handles null message', () => {
  assert.ok(buildPrompt(null).endsWith('""'));
});
