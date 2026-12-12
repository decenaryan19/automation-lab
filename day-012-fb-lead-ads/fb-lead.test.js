const test = require('node:test');
const assert = require('node:assert');
const { cleanLead, extractLeadIds, cleanEmail, cleanPhone } = require('./fb-lead');

const raw = {
  id: '444', created_time: '2026-12-01T10:00:00+0000', form_id: '9', ad_id: '7',
  field_data: [
    { name: 'full_name', values: ['  JUAN   dela CRUZ '] },
    { name: 'email', values: [' Juan@Example.COM '] },
    { name: 'phone_number', values: ['p:+639171234567'] },
    { name: 'company_name', values: ['Acme'] },
    { name: 'What_service_do_you_need', values: ['Chatbot'] },
  ],
};

test('cleans a full lead', () => {
  const l = cleanLead(raw);
  assert.strictEqual(l.firstName, 'Juan');
  assert.strictEqual(l.lastName, 'Dela Cruz');
  assert.strictEqual(l.email, 'juan@example.com');
  assert.strictEqual(l.phone, '+639171234567');
  assert.strictEqual(l.company, 'Acme');
  assert.strictEqual(l.leadId, '444');
  assert.strictEqual(l.source, 'facebook_lead_ads');
  assert.strictEqual(l.contactable, true);
  assert.deepStrictEqual(l.extra, { what_service_do_you_need: 'Chatbot' });
});

test('first_name / last_name win over full_name', () => {
  const l = cleanLead({ field_data: [
    { name: 'first_name', values: ['ana'] }, { name: 'last_name', values: ["o'neil"] }, { name: 'full_name', values: ['x y'] },
  ] });
  assert.strictEqual(l.firstName, 'Ana');
  assert.strictEqual(l.lastName, "O'Neil");
});

test('invalid email and phone become null; lead not contactable', () => {
  const l = cleanLead({ field_data: [
    { name: 'email', values: ['not-an-email'] }, { name: 'phone_number', values: ['123'] },
  ] });
  assert.strictEqual(l.email, null);
  assert.strictEqual(l.phone, null);
  assert.strictEqual(l.contactable, false);
});

test('empty or missing input does not throw', () => {
  assert.strictEqual(cleanLead({}).contactable, false);
  assert.strictEqual(cleanLead(null).leadId, null);
  assert.strictEqual(cleanLead({ field_data: [{ name: 'email', values: [] }] }).email, null);
});

test('phone without plus keeps digits only', () => {
  assert.strictEqual(cleanPhone('0917 123 4567'), '09171234567');
  assert.strictEqual(cleanPhone(''), null);
  assert.strictEqual(cleanEmail(''), null);
});

test('extractLeadIds reads webhook notifications', () => {
  const hook = { entry: [
    { changes: [{ field: 'leadgen', value: { leadgen_id: 123 } }, { field: 'other', value: { leadgen_id: 5 } }] },
    { changes: [{ field: 'leadgen', value: { leadgen_id: '456' } }] },
  ] };
  assert.deepStrictEqual(extractLeadIds(hook), ['123', '456']);
  assert.deepStrictEqual(extractLeadIds({}), []);
  assert.deepStrictEqual(extractLeadIds(null), []);
});
