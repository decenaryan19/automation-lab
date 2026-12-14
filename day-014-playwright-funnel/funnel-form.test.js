const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = path.join(__dirname, 'funnel-form.pw.js');
const src = fs.readFileSync(file, 'utf8');

test('spec file parses as valid JavaScript', () => {
  assert.doesNotThrow(() => new vm.Script(src, { filename: file }));
});

test('imports test and expect from @playwright/test', () => {
  assert.match(src, /require\(['"]@playwright\/test['"]\)/);
  assert.match(src, /const \{[^}]*\btest\b[^}]*\bexpect\b[^}]*\} = require/);
});

test('has at least 3 tests and every test has an assertion', () => {
  const blocks = src.split(/\n\s*test\(/).slice(1);
  assert.ok(blocks.length >= 3, `found ${blocks.length} tests`);
  for (const b of blocks) assert.match(b, /expect\(/);
});

test('every test awaits page.goto before interacting', () => {
  const blocks = src.split(/\n\s*test\(/).slice(1);
  for (const b of blocks) assert.match(b, /await page\.goto\(/);
});

test('checks the thank-you page after a valid submit', () => {
  assert.match(src, /toHaveURL/);
  assert.match(src, /thank you/i);
});

test('has negative cases (empty and bad email)', () => {
  assert.match(src, /empty submit/);
  assert.match(src, /bad email/);
  assert.match(src, /not-an-email/);
});

test('URL comes from env, no hardcoded secrets', () => {
  assert.match(src, /process\.env\.FUNNEL_URL/);
  assert.doesNotMatch(src, /(api[_-]?key|token|password)\s*[:=]/i);
});

test('braces and parentheses are balanced', () => {
  for (const [o, c] of [['{', '}'], ['(', ')'], ['[', ']']]) {
    assert.strictEqual(src.split(o).length, src.split(c).length, `${o}${c} balance`);
  }
});
