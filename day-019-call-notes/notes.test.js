const test = require('node:test');
const assert = require('node:assert');
const { buildPrompt, extractJson, checkNote, formatNote, summarizeCall } = require('./notes');

const good = { summary: 'Wants a quote for 3 locations.', outcome: 'interested', actionItems: ['Send quote'], followUpDate: '2026-12-22' };

test('prompt contains rules and transcript', () => {
  const p = buildPrompt({ transcript: 'Hello there', contactName: 'Ana' });
  assert.match(p, /"outcome"/);
  assert.match(p, /Hello there/);
  assert.match(p, /Ana/);
  assert.doesNotThrow(() => buildPrompt());
});

test('extractJson handles fences and junk', () => {
  assert.deepStrictEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  for (const v of [null, 5, 'nope', '{bad}']) assert.strictEqual(extractJson(v), null);
});

test('valid note passes', () => {
  const r = checkNote(good);
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.note, good);
});

test('missing optional fields default', () => {
  const r = checkNote({ summary: 'x', outcome: 'no_answer' });
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.note.actionItems, []);
  assert.strictEqual(r.note.followUpDate, null);
});

test('invalid fields are reported', () => {
  assert.match(checkNote({ ...good, summary: '' }).errors.join(), /summary missing/);
  assert.match(checkNote({ ...good, summary: 'a'.repeat(501) }).errors.join(), /too long/);
  assert.match(checkNote({ ...good, outcome: 'maybe' }).errors.join(), /outcome/);
  assert.match(checkNote({ ...good, actionItems: 'x' }).errors.join(), /actionItems/);
  assert.match(checkNote({ ...good, actionItems: ['1', '2', '3', '4', '5', '6'] }).errors.join(), /too many/);
  assert.match(checkNote({ ...good, followUpDate: '2026-02-30' }).errors.join(), /followUpDate/);
  assert.match(checkNote({ ...good, followUpDate: 'tomorrow' }).errors.join(), /followUpDate/);
  for (const v of [null, [], 'x', 5]) assert.strictEqual(checkNote(v).ok, false);
});

test('formatNote builds plain text', () => {
  const t = formatNote(good, 'Ana');
  assert.match(t, /^Call summary - Ana/);
  assert.match(t, /Outcome: interested/);
  assert.match(t, /- Send quote/);
  assert.match(t, /Follow up: 2026-12-22/);
  assert.doesNotMatch(formatNote({ ...good, actionItems: [], followUpDate: null }), /Action items|Follow up/);
});

test('summarizeCall uses valid AI output', () => {
  const r = summarizeCall({ contactName: 'Ana' }, JSON.stringify(good));
  assert.strictEqual(r.fallback, false);
  assert.strictEqual(r.note.outcome, 'interested');
  assert.match(r.text, /Ana/);
});

test('summarizeCall falls back on bad output and never throws', () => {
  for (const ai of [null, undefined, '', 'text', '{}', '{"summary":"x","outcome":"bad"}']) {
    const r = summarizeCall({}, ai);
    assert.strictEqual(r.fallback, true, String(ai));
    assert.strictEqual(r.note.outcome, 'follow_up');
    assert.ok(r.reason);
  }
  assert.doesNotThrow(() => summarizeCall(undefined, undefined));
});
