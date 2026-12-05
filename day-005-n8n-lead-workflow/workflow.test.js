const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const wf = require(path.join(__dirname, 'workflow.json'));

const byName = (n) => wf.nodes.find((x) => x.name === n);
const run = (name, json) => {
  const fn = new Function('$input', byName(name).parameters.jsCode);
  return fn({ first: () => ({ json }) })[0].json;
};

test('has the four expected nodes with unique ids and names', () => {
  assert.deepStrictEqual(wf.nodes.map((n) => n.name), ['Webhook', 'Clean lead', 'Score lead', 'Respond']);
  assert.strictEqual(new Set(wf.nodes.map((n) => n.id)).size, wf.nodes.length);
});

test('webhook is POST and waits for the Respond node', () => {
  const p = byName('Webhook').parameters;
  assert.strictEqual(p.httpMethod, 'POST');
  assert.strictEqual(p.responseMode, 'responseNode');
});

test('connections run Webhook -> Clean -> Score -> Respond', () => {
  const chain = ['Webhook', 'Clean lead', 'Score lead', 'Respond'];
  for (let i = 0; i < chain.length - 1; i++) {
    assert.strictEqual(wf.connections[chain[i]].main[0][0].node, chain[i + 1]);
  }
  assert.strictEqual(wf.connections.Respond, undefined);
});

test('every connection points at an existing node', () => {
  const names = new Set(wf.nodes.map((n) => n.name));
  for (const [from, c] of Object.entries(wf.connections)) {
    assert.ok(names.has(from));
    for (const t of c.main.flat()) assert.ok(names.has(t.node));
  }
});

test('clean node normalizes a PH phone and email', () => {
  const out = run('Clean lead', { body: { name: ' Ana ', email: ' ANA@Example.com ', phone: '0917 123 4567', message: 'hi' } });
  assert.deepStrictEqual(out, { name: 'Ana', email: 'ana@example.com', phone: '+639171234567', message: 'hi' });
});

test('clean node returns null for bad email and phone', () => {
  const out = run('Clean lead', { email: 'nope', phone: '123' });
  assert.strictEqual(out.email, null);
  assert.strictEqual(out.phone, null);
});

test('score node labels hot, warm and cold', () => {
  const hot = run('Score lead', { email: 'a@b.co', phone: '+639171234567', message: 'x'.repeat(30) });
  assert.strictEqual(hot.label, 'hot');
  const warm = run('Score lead', { email: 'a@b.co', phone: '+639171234567', message: '' });
  assert.strictEqual(warm.label, 'warm');
  const cold = run('Score lead', { email: 'a@b.co', phone: null, message: '' });
  assert.strictEqual(cold.label, 'cold');
});
