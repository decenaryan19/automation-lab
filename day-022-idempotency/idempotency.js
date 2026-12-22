'use strict';
const crypto = require('node:crypto');

// Build a stable key for a webhook delivery. Prefers an explicit id
// (event id / delivery id); otherwise hashes the payload with sorted keys,
// so key order does not matter.
function stableStringify(value) {
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort()
      .map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}

function makeKey(payload, { idFields = ['id', 'eventId', 'event_id', 'deliveryId'], ignore = [] } = {}) {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    for (const f of idFields) {
      const v = payload[f];
      if (typeof v === 'string' || typeof v === 'number') {
        if (String(v) !== '') return `id:${v}`;
      }
    }
    const copy = { ...payload };
    for (const f of ignore) delete copy[f];
    payload = copy;
  }
  return 'hash:' + crypto.createHash('sha256').update(stableStringify(payload)).digest('hex');
}

// In-memory store with TTL. In n8n use $getWorkflowStaticData('global') instead (see note below).
function createStore({ ttlMs = 24 * 60 * 60 * 1000, now = () => Date.now() } = {}) {
  const seen = new Map();
  function prune() {
    const t = now();
    for (const [k, exp] of seen) if (exp <= t) seen.delete(k);
  }
  return {
    // Returns { duplicate, key }. First call records the key.
    check(payload, opts) {
      prune();
      const key = makeKey(payload, opts);
      if (seen.has(key)) return { duplicate: true, key };
      seen.set(key, now() + ttlMs);
      return { duplicate: false, key };
    },
    size() { prune(); return seen.size; },
  };
}

module.exports = { makeKey, createStore, stableStringify };

// n8n Code node: paste the functions above, then
//   const store = $getWorkflowStaticData('global');
//   store.seen = store.seen || {};
//   const key = makeKey($json.body);
//   if (store.seen[key] > Date.now()) return [];   // duplicate: stop here
//   store.seen[key] = Date.now() + 24*3600*1000;
//   return $input.all();
