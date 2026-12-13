// Google Sheets row -> GoHighLevel contact body.
// Header names are matched loosely (case, spaces, underscores ignored) via aliases.
const ALIASES = {
  firstName: ['firstname', 'first', 'givenname'],
  lastName: ['lastname', 'last', 'surname', 'familyname'],
  fullName: ['name', 'fullname', 'contactname'],
  email: ['email', 'emailaddress', 'workemail'],
  phone: ['phone', 'phonenumber', 'mobile', 'cell', 'contactnumber'],
  companyName: ['company', 'companyname', 'business', 'organization'],
  city: ['city'],
  tags: ['tags', 'tag', 'labels'],
  source: ['source', 'leadsource'],
};

const key = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = (v) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim());

function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
}

function cleanEmail(v) {
  const e = clean(v).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

function cleanPhone(v, defaultCountry = 'PH') {
  const s = clean(v);
  if (!s) return null;
  let d = s.replace(/\D/g, '');
  if (s.startsWith('+')) return d.length >= 8 && d.length <= 15 ? '+' + d : null;
  if (defaultCountry === 'PH') {
    if (/^09\d{9}$/.test(d)) return '+63' + d.slice(1);
    if (/^639\d{9}$/.test(d)) return '+' + d;
    if (/^9\d{9}$/.test(d)) return '+63' + d;
  } else if (defaultCountry === 'US') {
    if (/^\d{10}$/.test(d)) return '+1' + d;
    if (/^1\d{10}$/.test(d)) return '+' + d;
  }
  return null;
}

function splitTags(v) {
  const seen = new Set();
  const out = [];
  for (const t of clean(v).split(/[,;|]/)) {
    const tag = clean(t).toLowerCase();
    if (tag && !seen.has(tag)) { seen.add(tag); out.push(tag); }
  }
  return out;
}

// Turn a header row + data row (arrays) into an object keyed by header.
function rowToObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { if (clean(h)) obj[clean(h)] = row[i]; });
  return obj;
}

// Map one row object ({ header: value }) to a GHL contact body.
function mapRow(rowObj, opts = {}) {
  const found = {};
  const customFields = {};
  const aliasToField = {};
  for (const [field, list] of Object.entries(ALIASES)) list.forEach((a) => { aliasToField[a] = field; });

  for (const [header, value] of Object.entries(rowObj || {})) {
    const field = aliasToField[key(header)];
    if (field) {
      if (found[field] === undefined || !clean(found[field])) found[field] = value;
    } else if (clean(value)) {
      customFields[key(header)] = clean(value);
    }
  }

  let firstName = clean(found.firstName);
  let lastName = clean(found.lastName);
  if (!firstName && !lastName && clean(found.fullName)) {
    const parts = clean(found.fullName).split(' ');
    firstName = parts.shift();
    lastName = parts.join(' ');
  }
  firstName = titleCase(firstName);
  lastName = titleCase(lastName);

  const email = cleanEmail(found.email);
  const phone = cleanPhone(found.phone, opts.country || 'PH');
  const tags = splitTags(found.tags).concat((opts.extraTags || []).map((t) => clean(t).toLowerCase()).filter(Boolean));
  const body = {
    firstName, lastName, email, phone,
    companyName: clean(found.companyName) || null,
    city: titleCase(clean(found.city)) || null,
    source: clean(found.source) || opts.defaultSource || 'google_sheets',
    tags: [...new Set(tags)],
    customFields,
  };
  const errors = [];
  if (!email && !phone) errors.push('no valid email or phone');
  if (clean(found.email) && !email) errors.push('invalid email');
  if (clean(found.phone) && !phone) errors.push('invalid phone');
  return { ok: !!(email || phone), contact: body, errors };
}

// Map a whole sheet range (values: array of arrays, first row = headers).
function mapSheet(values, opts) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const headers = values[0];
  return values.slice(1)
    .map((r, i) => ({ r, row: i + 2 }))
    .filter(({ r }) => Array.isArray(r) && r.some((c) => clean(c)))
    .map(({ r, row }) => ({ row, ...mapRow(rowToObject(headers, r), opts) }));
}

module.exports = { mapRow, mapSheet, rowToObject, cleanEmail, cleanPhone, splitTags };

// n8n Code node: paste the functions above, then:
//   const values = $input.first().json.values; // Google Sheets "Get range" output
//   return mapSheet(values, { country: 'PH', extraTags: ['sheet-import'] }).map((r) => ({ json: r }));
