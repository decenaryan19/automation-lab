const { test } = require('node:test');
const assert = require('node:assert');
const path = require('node:path');
const wf = require(path.join(__dirname, 'workflow.json'));

const byName = (n) => wf.nodes.find((x) => x.name === n);
const build = (json) => {
  const fn = new Function('$input', byName('Build alert').parameters.jsCode);
  return fn({ first: () => ({ json }) })[0].json;
};
const sample = {
  workflow: { id: '7', name: 'Lead intake' },
  execution: {
    id: '1234',
    url: 'https://n8n.example.com/execution/1234',
    lastNodeExecuted: 'Upsert contact',
    error: { message: 'Request failed with status 401 Bearer abc123.def token=s3cret' },
  },
};

test('has Error Trigger, Build alert and Send to Slack with unique ids', () => {
  assert.deepStrictEqual(wf.nodes.map((n) => n.name), ['Error Trigger', 'Build alert', 'Send to Slack']);
  assert.strictEqual(new Set(wf.nodes.map((n) => n.id)).size, wf.nodes.length);
  assert.strictEqual(byName('Error Trigger').type, 'n8n-nodes-base.errorTrigger');
});

test('connections run Error Trigger -> Build alert -> Send to Slack', () => {
  assert.strictEqual(wf.connections['Error Trigger'].main[0][0].node, 'Build alert');
  assert.strictEqual(wf.connections['Build alert'].main[0][0].node, 'Send to Slack');
  assert.strictEqual(wf.connections['Send to Slack'], undefined);
});

test('every connection points at an existing node', () => {
  const names = new Set(wf.nodes.map((n) => n.name));
  for (const [from, c] of Object.entries(wf.connections)) {
    assert.ok(names.has(from));
    for (const t of c.main.flat()) assert.ok(names.has(t.node));
  }
});

test('Slack node POSTs to a webhook URL from an env var, not a hardcoded one', () => {
  const p = byName('Send to Slack').parameters;
  assert.strictEqual(p.method, 'POST');
  assert.match(p.url, /\$env\.SLACK_WEBHOOK_URL/);
  assert.ok(!JSON.stringify(wf).includes('hooks.slack.com'));
});

test('alert includes workflow, node, error and execution link', () => {
  const out = build(sample);
  assert.strictEqual(out.workflow, 'Lead intake');
  assert.strictEqual(out.node, 'Upsert contact');
  assert.strictEqual(out.executionId, '1234');
  assert.match(out.text, /Lead intake/);
  assert.match(out.text, /Upsert contact/);
  assert.match(out.text, /Open execution/);
});

test('secrets in the error message are redacted', () => {
  const out = build(sample);
  assert.ok(!out.text.includes('abc123.def'));
  assert.ok(!out.text.includes('s3cret'));
  assert.match(out.text, /\[redacted\]/);
});

test('missing fields fall back to safe defaults', () => {
  const out = build({});
  assert.strictEqual(out.workflow, 'unknown workflow');
  assert.strictEqual(out.node, 'unknown node');
  assert.strictEqual(out.executionId, null);
  assert.match(out.text, /No error message/);
});

test('long error messages are truncated', () => {
  const out = build({ execution: { error: { message: 'x'.repeat(1000) } } });
  assert.ok(out.message.length <= 300);
});
