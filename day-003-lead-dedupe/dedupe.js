'use strict';

const isEmpty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ||
  (Array.isArray(v) && v.length === 0);

function emailKey(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase();
  return s.includes('@') ? s : null;
}

// Compare phones by their last 10 digits so "+63 917 123 4567" and "0917 123 4567" match.
function phoneKey(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const digits = String(v).replace(/\D/g, '');
  return digits.length >= 7 ? digits.slice(-10) : null;
}

// Merge a group of records. Earlier records win; later ones only fill empty fields.
// Arrays (e.g. tags) are combined without duplicates.
function mergeRecords(records) {
  const out = {};
  for (const rec of records) {
    for (const [k, v] of Object.entries(rec)) {
      if (Array.isArray(v)) {
        out[k] = [...new Set([...(out[k] || []), ...v])];
      } else if (isEmpty(out[k]) && !isEmpty(v)) {
        out[k] = v;
      } else if (!(k in out)) {
        out[k] = v;
      }
    }
  }
  return out;
}

function dedupeLeads(leads) {
  if (!Array.isArray(leads)) throw new TypeError('leads must be an array');
  const items = leads.filter((l) => l && typeof l === 'object' && !Array.isArray(l));
  const parent = items.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a, b) => { parent[find(b)] = find(a); };

  const seen = new Map();
  items.forEach((lead, i) => {
    const keys = [];
    const e = emailKey(lead.email);
    const p = phoneKey(lead.phone);
    if (e) keys.push(`e:${e}`);
    if (p) keys.push(`p:${p}`);
    for (const key of keys) {
      if (seen.has(key)) union(seen.get(key), i);
      else seen.set(key, i);
    }
  });

  const groups = new Map();
  items.forEach((lead, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(i);
  });

  const merged = [...groups.values()]
    .sort((a, b) => a[0] - b[0])
    .map((idx) => ({ ...mergeRecords(idx.map((i) => items[i])), mergedFrom: idx }));
  return { leads: merged, duplicatesRemoved: items.length - merged.length };
}

module.exports = { dedupeLeads, emailKey, phoneKey, mergeRecords };

// n8n Code node ("Run Once for All Items"):
//   const { leads } = dedupeLeads($input.all().map((i) => i.json));
//   return leads.map((json) => ({ json }));
