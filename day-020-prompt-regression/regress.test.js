const test = require('node:test');
const assert = require('node:assert');
const { extractJson, checkOutput, runSuite, diffRuns } = require('./regress');

const cases = [
  { name: 'stop', input: 'STOP texting me', expect: { oneOf: { label: ['stop'] }, keys: ['label'] } },
  { name: 'interested', input: 'Yes, send a quote', expect: { equals: { label: 'interested' } } },
];

test('extractJson handles fences and junk', () => {
  assert.deepStrictEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  for (const v of [null, 3, 'nope', '{bad}']) assert.strictEqual(extractJson(v), null);
});

test('checkOutput passes good JSON', () => {
  assert.deepStrictEqual(checkOutput('{"label":"stop","text":"ok"}', { keys: ['label'], oneOf: { label: ['stop'] }, maxLength: { text: 5 } }), []);
});

test('checkOutput reports each problem', () => {
  const p = checkOutput('{"label":"maybe","text":"too long text"}', { keys: ['label', 'x'], equals: { label: 'stop' }, oneOf: { label: ['stop'] }, maxLength: { text: 5 } });
  assert.strictEqual(p.length, 4);
  assert.match(p.join('|'), /missing key "x"/);
});

test('checkOutput handles empty, non-JSON and regex rules', () => {
  assert.deepStrictEqual(checkOutput('', {}), ['output is empty']);
  assert.deepStrictEqual(checkOutput(null, {}), ['output is empty']);
  assert.match(checkOutput('plain text', { json: true })[0], /not a JSON object/);
  assert.match(checkOutput('[1]', { json: true })[0], /not a JSON object/);
  assert.deepStrictEqual(checkOutput('Hi Ana', { mustMatch: /Ana/, mustNotMatch: /sorry/i }), []);
  assert.strictEqual(checkOutput('Sorry!', { mustNotMatch: /sorry/i }).length, 1);
  assert.strictEqual(checkOutput('Hi', { mustMatch: /Ana/ }).length, 1);
});

test('runSuite counts passes', async () => {
  const r = await runSuite(cases, async (i) => JSON.stringify({ label: /stop/i.test(i) ? 'stop' : 'interested' }));
  assert.strictEqual(r.total, 2);
  assert.strictEqual(r.passed, 2);
  assert.strictEqual(r.failed, 0);
});

test('runSuite records failures and thrown errors without crashing', async () => {
  const r = await runSuite(cases, async (i) => { if (/stop/i.test(i)) throw new Error('timeout'); return 'not json'; });
  assert.strictEqual(r.failed, 2);
  assert.match(r.results[0].problems[0], /generate failed: timeout/);
  assert.match(r.results[1].problems[0], /not a JSON object/);
});

test('diffRuns finds regressions, fixes and new cases', async () => {
  const good = async () => JSON.stringify({ label: 'stop' });
  const baseline = await runSuite(cases, async (i) => JSON.stringify({ label: /stop/i.test(i) ? 'stop' : 'interested' }));
  const current = await runSuite([...cases, { name: 'new', input: 'x', expect: { json: true } }], async (i) => /stop/i.test(i) ? 'broken' : JSON.stringify({ label: 'interested' }));
  const d = diffRuns(baseline, current);
  assert.deepStrictEqual(d.regressions, ['stop']);
  assert.deepStrictEqual(d.added, ['new']);
  assert.deepStrictEqual(d.fixed, []);
  const fixedRun = await runSuite(cases, good);
  assert.deepStrictEqual(diffRuns(current, fixedRun).fixed, ['stop']);
});
