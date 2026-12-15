const test = require('node:test');
const assert = require('node:assert');
const { generateLeads, EDGE_CASES } = require('./generate');

test('default gives 50 leads', () => {
  assert.strictEqual(generateLeads().length, 50);
});

test('same seed gives identical output, different seed differs', () => {
  assert.deepStrictEqual(generateLeads({ seed: 7 }), generateLeads({ seed: 7 }));
  assert.notDeepStrictEqual(generateLeads({ seed: 7 }), generateLeads({ seed: 8 }));
});

test('ids are unique', () => {
  const ids = generateLeads({ count: 50 }).map((l) => l.id);
  assert.strictEqual(new Set(ids).size, 50);
});

test('every edge case appears in 50 leads', () => {
  const seen = new Set(generateLeads({ count: 50 }).map((l) => l.edgeCase).filter(Boolean));
  for (const ec of EDGE_CASES) assert.ok(seen.has(ec.name), `missing ${ec.name}`);
});

test('edgeRatio 0 gives only clean leads with valid E.164 phones', () => {
  const leads = generateLeads({ count: 20, edgeRatio: 0 });
  for (const l of leads) {
    assert.strictEqual(l.edgeCase, null);
    assert.match(l.phone, /^\+639\d{9}$/);
    assert.match(l.email, /^[^@\s]+@[^@\s]+\.[a-z]+$/);
  }
});

test('edgeRatio 1 makes every lead an edge case', () => {
  assert.ok(generateLeads({ count: 30, edgeRatio: 1 }).every((l) => l.edgeCase));
});

test('duplicate-marker leads share email and phone with a clean lead', () => {
  const leads = generateLeads({ count: 50 });
  const dups = leads.filter((l) => l.edgeCase === 'duplicate-marker');
  assert.ok(dups.length > 0);
  for (const d of dups) {
    assert.ok(leads.some((l) => !l.edgeCase && l.email === d.email && l.phone === d.phone));
  }
});

test('specific edge cases look as described', () => {
  const leads = generateLeads({ count: 50 });
  const by = (n) => leads.find((l) => l.edgeCase === n);
  assert.strictEqual(by('email-empty').email, '');
  assert.strictEqual(by('phone-null').phone, null);
  assert.ok(!by('email-missing-at').email.includes('@'));
  assert.ok(by('name-very-long').firstName.length >= 300);
  assert.ok(by('email-with-spaces').email.startsWith(' '));
});

test('count 0 returns an empty list; bad input throws', () => {
  assert.deepStrictEqual(generateLeads({ count: 0 }), []);
  assert.throws(() => generateLeads({ count: -1 }));
  assert.throws(() => generateLeads({ count: 1.5 }));
  assert.throws(() => generateLeads({ edgeRatio: 2 }));
});
