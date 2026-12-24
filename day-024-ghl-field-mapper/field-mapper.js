'use strict';

// Normalizes a name for matching: lowercase, letters and digits only.
function norm(s) {
  return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '');
}

// fieldDefs: [{ id, name, fieldKey? }] as returned by the GHL custom-fields API.
// Builds a lookup that matches by name, by fieldKey ("contact.budget") or by id.
function buildIndex(fieldDefs) {
  const index = new Map();
  for (const def of Array.isArray(fieldDefs) ? fieldDefs : []) {
    if (!def || !def.id) continue;
    for (const k of [def.name, def.fieldKey, def.fieldKey && String(def.fieldKey).replace(/^contact\./, ''), def.id]) {
      const n = norm(k);
      if (n && !index.has(n)) index.set(n, def.id);
    }
  }
  return index;
}

// values: { "Budget": "5000", "preferred time": "morning" }
// Returns { customFields: [{ id, value }], missing: [names], skipped: [names] }
function mapCustomFields(values, fieldDefs) {
  const index = buildIndex(fieldDefs);
  const customFields = [];
  const missing = [];
  const skipped = [];
  const used = new Set();
  for (const [name, value] of Object.entries(values && typeof values === 'object' ? values : {})) {
    if (value === null || value === undefined || String(value).trim() === '') {
      skipped.push(name);
      continue;
    }
    const id = index.get(norm(name));
    if (!id) {
      missing.push(name);
    } else if (!used.has(id)) {
      used.add(id);
      customFields.push({ id, value: typeof value === 'string' ? value.trim() : value });
    }
  }
  return { customFields, missing, skipped, ok: missing.length === 0 };
}

module.exports = { mapCustomFields, buildIndex, norm };

// n8n Code node ("Run Once for All Items"):
//   const defs = $('Get Custom Fields').first().json.customFields;
//   const r = mapCustomFields($json.fields, defs);
//   return [{ json: { ...r } }];
// Paste norm, buildIndex and mapCustomFields above that code.
