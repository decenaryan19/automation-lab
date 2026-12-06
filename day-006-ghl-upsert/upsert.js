'use strict';

const DEFAULT_BASE_URL = 'https://services.leadconnectorhq.com';

// Builds the body for POST /contacts/upsert. Drops empty fields, de-duplicates tags.
function buildUpsertBody(lead, locationId) {
  if (!locationId) throw new Error('locationId is required');
  if (!lead || (!lead.email && !lead.phone)) throw new Error('lead needs an email or a phone');
  const tags = [...new Set((lead.tags || []).map((t) => String(t).trim()).filter(Boolean))];
  const body = {
    locationId,
    firstName: lead.firstName,
    lastName: lead.lastName,
    email: lead.email,
    phone: lead.phone,
    source: lead.source,
    tags,
  };
  for (const key of Object.keys(body)) {
    const v = body[key];
    if (v === undefined || v === null || v === '') delete body[key];
  }
  if (!body.tags.length) delete body.tags;
  return body;
}

// Sends the lead to GHL. Returns { id, isNew }. Throws an Error with .status on HTTP errors.
async function upsertContact(lead, { token, locationId, baseUrl = DEFAULT_BASE_URL, fetchImpl = fetch }) {
  if (!token) throw new Error('token is required');
  const res = await fetchImpl(`${baseUrl}/contacts/upsert`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Version: '2021-07-28',
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(buildUpsertBody(lead, locationId)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`GHL upsert failed: ${res.status} ${data.message || ''}`.trim());
    err.status = res.status;
    throw err;
  }
  if (!data.contact || !data.contact.id) throw new Error('GHL response has no contact id');
  return { id: data.contact.id, isNew: data.new === true };
}

module.exports = { buildUpsertBody, upsertContact };

// n8n Code node: paste the two functions above, then
//   const r = await upsertContact($json, { token: $env.GHL_TOKEN, locationId: $env.GHL_LOCATION_ID, fetchImpl: this.helpers ? undefined : fetch });
//   return { json: { ...$json, ghlContactId: r.id, ghlIsNew: r.isNew } };
// Or use an HTTP Request node with the same URL, headers and body from buildUpsertBody.
