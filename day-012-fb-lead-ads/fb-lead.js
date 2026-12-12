// Facebook Lead Ads (Graph API lead object) -> clean lead object.
const FIELD_MAP = {
  email: 'email', work_email: 'email',
  phone_number: 'phone', phone: 'phone', work_phone_number: 'phone',
  full_name: 'fullName', name: 'fullName',
  first_name: 'firstName', last_name: 'lastName',
  company_name: 'company', city: 'city', state: 'state', zip_code: 'zip',
};

function clean(v) {
  if (v === undefined || v === null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

function cleanEmail(v) {
  const e = clean(v).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

function cleanPhone(v) {
  const s = clean(v);
  if (!s) return null;
  const digits = s.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return (s.startsWith('+') ? '+' : '') + digits;
}

// Facebook "p:+63917..." prefix on phone numbers is stripped by cleanPhone's digit filter,
// but we drop it first so "p:" never leaks into the value.
function stripPrefix(v) {
  return clean(v).replace(/^p:/i, '');
}

function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

// Pull lead ids out of the webhook notification (entry[].changes[].value.leadgen_id).
function extractLeadIds(webhook) {
  const ids = [];
  for (const entry of (webhook && webhook.entry) || []) {
    for (const ch of entry.changes || []) {
      if (ch.field === 'leadgen' && ch.value && ch.value.leadgen_id) ids.push(String(ch.value.leadgen_id));
    }
  }
  return ids;
}

function cleanLead(raw) {
  const out = {
    leadId: raw && raw.id ? String(raw.id) : null,
    createdAt: raw && raw.created_time ? raw.created_time : null,
    formId: raw && raw.form_id ? String(raw.form_id) : null,
    adId: raw && raw.ad_id ? String(raw.ad_id) : null,
    source: 'facebook_lead_ads',
    extra: {},
  };
  const f = {};
  for (const item of (raw && raw.field_data) || []) {
    const name = clean(item.name).toLowerCase();
    const value = stripPrefix(Array.isArray(item.values) ? item.values[0] : item.values);
    if (!name || !value) continue;
    if (FIELD_MAP[name]) { if (!f[FIELD_MAP[name]]) f[FIELD_MAP[name]] = value; }
    else out.extra[name] = value;
  }
  let first = f.firstName ? titleCase(f.firstName) : '';
  let last = f.lastName ? titleCase(f.lastName) : '';
  if (!first && !last && f.fullName) {
    const parts = titleCase(f.fullName).split(' ');
    first = parts.shift();
    last = parts.join(' ');
  }
  out.firstName = first || null;
  out.lastName = last || null;
  out.email = cleanEmail(f.email);
  out.phone = cleanPhone(f.phone);
  out.company = f.company || null;
  out.city = f.city || null;
  out.state = f.state || null;
  out.zip = f.zip || null;
  out.contactable = Boolean(out.email || out.phone);
  return out;
}

module.exports = { cleanLead, extractLeadIds, cleanEmail, cleanPhone };

// n8n: Webhook (Facebook) -> Code (extractLeadIds) -> HTTP Request GET graph.facebook.com/<id>?access_token=...
//   -> Code node: return $input.all().map(i => ({ json: cleanLead(i.json) }));
// Paste the functions above into the Code node. Keep the token in n8n credentials, never in the code.
