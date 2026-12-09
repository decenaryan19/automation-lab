'use strict';

// Builds an Airtable record for a lead (source + score) and logs it through the Airtable REST API.

const SCORES = ['hot', 'warm', 'cold'];

function buildRecord(lead, now = new Date()) {
  if (!lead || typeof lead !== 'object') throw new Error('lead must be an object');
  const email = typeof lead.email === 'string' ? lead.email.trim().toLowerCase() : '';
  const phone = typeof lead.phone === 'string' ? lead.phone.trim() : '';
  if (!email && !phone) throw new Error('lead needs an email or phone');
  const score = typeof lead.score === 'string' && SCORES.includes(lead.score.trim().toLowerCase())
    ? lead.score.trim().toLowerCase()
    : 'warm';
  const source = typeof lead.source === 'string' && lead.source.trim() ? lead.source.trim() : 'unknown';
  const fields = { Source: source, Score: score, 'Logged At': now.toISOString() };
  if (email) fields.Email = email;
  if (phone) fields.Phone = phone;
  if (typeof lead.name === 'string' && lead.name.trim()) fields.Name = lead.name.trim();
  return { fields };
}

// Airtable accepts at most 10 records per request.
function chunk(items, size = 10) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function logLeads(leads, { token, baseId, table, baseUrl = 'https://api.airtable.com', fetchImpl = fetch, now } = {}) {
  if (!token || !baseId || !table) throw new Error('token, baseId and table are required');
  const records = leads.map((l) => buildRecord(l, now));
  const ids = [];
  for (const batch of chunk(records)) {
    const res = await fetchImpl(`${baseUrl}/v0/${baseId}/${encodeURIComponent(table)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ records: batch }),
    });
    if (!res.ok) {
      const err = new Error(`Airtable request failed with status ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    for (const r of data.records || []) ids.push(r.id);
  }
  return { count: ids.length, ids };
}

module.exports = { buildRecord, chunk, logLeads };

// n8n Code node: paste buildRecord() and use it on each item, then send
// { records: [...] } with an HTTP Request node. Keep the token in a credential.
